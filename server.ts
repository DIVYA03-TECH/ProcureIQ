import dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { runProcessAnalyst } from './server/analytics/processAnalyst.ts';
import {
  isInitialAdminEmail,
  normalizeEmail,
  validateEmailFormat,
} from './server/auth/policy.ts';
import {
  loginEmailLimiter,
  loginIpLimiter,
  registerIpLimiter,
  resetEmailLimiter,
  resetIpLimiter,
} from './server/auth/rateLimiter.ts';
import { runCopilotChat } from './server/copilot/service.ts';
import { getActiveLlmProvider } from './server/llm/geminiProvider.ts';
import {
  fetchOwnUserProfile,
  requireFirebaseAuth,
  requireFirebaseTokenAny,
  type AuthenticatedRequest,
} from './server/middleware/auth.ts';
import { chunkPages, extractDocumentPages } from './server/rag/documentParser.ts';
import { getActiveEmbeddingProvider } from './server/rag/embeddingProvider.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Memory-only upload handler (strict 12 MB limit, allowlisted extensions)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 12 * 1024 * 1024 },
});

// ---- Health & Provider Info ----
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'procureiq-api' });
});

// ---- Auth Security Helpers (Rate Limiting + Server-Side Initial Admin Check) ----
function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 80);
  }
  return (req.socket.remoteAddress || 'unknown').slice(0, 80);
}

app.get('/api/auth/session-status', requireFirebaseTokenAny, async (req: AuthenticatedRequest, res) => {
  const user = req.user!;
  const initialAdmin = isInitialAdminEmail(user.email, user.emailVerified);
  try {
    const profile = await fetchOwnUserProfile(user.uid, user.idToken);
    res.json({
      isInitialAdmin: initialAdmin,
      emailVerified: user.emailVerified,
      profileExists: Boolean(profile),
      role: initialAdmin ? 'Admin' : profile?.role ?? 'Employee',
      status: initialAdmin ? 'Active' : profile?.status ?? 'Pending',
    });
  } catch (err) {
    console.warn('Session status check failed:', err instanceof Error ? err.message : String(err));
    res.json({
      isInitialAdmin: initialAdmin,
      emailVerified: user.emailVerified,
      profileExists: false,
      role: initialAdmin ? 'Admin' : 'Employee',
      status: initialAdmin ? 'Active' : 'Pending',
    });
  }
});

app.post('/api/auth/login-check', (req, res) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const emailErr = validateEmailFormat(email);
  if (emailErr) {
    res.status(400).json({ error: emailErr });
    return;
  }

  const ip = getClientIp(req);
  const ipStatus = loginIpLimiter.check(`ip:${ip}`);
  const emailStatus = loginEmailLimiter.check(`email:${email}`);

  if (!ipStatus.allowed || !emailStatus.allowed) {
    const retryAfterSeconds = Math.max(ipStatus.retryAfterSeconds, emailStatus.retryAfterSeconds);
    const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: `Too many failed login attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds,
    });
    return;
  }

  res.json({ allowed: true, remaining: Math.min(ipStatus.remaining, emailStatus.remaining) });
});

app.post('/api/auth/login-result', async (req, res) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const success = Boolean(req.body?.success);
  if (!email || validateEmailFormat(email)) {
    res.status(400).json({ error: 'Valid email is required.' });
    return;
  }

  const ip = getClientIp(req);
  if (success) {
    // Only reset per-email failure count when backed by a verified Firebase ID token for that email
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const { getAuth } = await import('firebase-admin/auth');
        const decoded = await getAuth().verifyIdToken(authHeader.slice('Bearer '.length).trim());
        if (decoded.email && normalizeEmail(decoded.email) === email) {
          loginEmailLimiter.reset(`email:${email}`);
          res.json({ ok: true, reset: true });
          return;
        }
      } catch {
        // Ignore invalid token; do not reset counter
      }
    }
    res.status(401).json({ error: 'Verified token required to clear login rate limit.' });
    return;
  }

  const ipRec = loginIpLimiter.record(`ip:${ip}`);
  const emailRec = loginEmailLimiter.record(`email:${email}`);
  if (!ipRec.allowed || !emailRec.allowed) {
    const retryAfterSeconds = Math.max(ipRec.retryAfterSeconds, emailRec.retryAfterSeconds);
    const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: `Too many failed login attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds,
      remaining: 0,
    });
    return;
  }

  res.json({ ok: true, remaining: Math.min(ipRec.remaining, emailRec.remaining) });
});

app.post('/api/auth/register-check', (req, res) => {
  const fullName = String(req.body?.fullName ?? '').trim();
  const email = normalizeEmail(String(req.body?.email ?? ''));
  if (!fullName || fullName.length < 2 || fullName.length > 120) {
    res.status(400).json({ error: 'Enter your full name (2 to 120 characters).' });
    return;
  }
  const emailErr = validateEmailFormat(email);
  if (emailErr) {
    res.status(400).json({ error: emailErr });
    return;
  }

  const ip = getClientIp(req);
  const status = registerIpLimiter.record(`reg:${ip}`);
  if (!status.allowed) {
    const minutes = Math.max(1, Math.ceil(status.retryAfterSeconds / 60));
    res.setHeader('Retry-After', String(status.retryAfterSeconds));
    res.status(429).json({
      error: `Too many sign-up attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds: status.retryAfterSeconds,
    });
    return;
  }

  res.json({ allowed: true });
});

app.post('/api/auth/password-reset-check', (req, res) => {
  const email = normalizeEmail(String(req.body?.email ?? ''));
  const emailErr = validateEmailFormat(email);
  if (emailErr) {
    res.status(400).json({ error: emailErr });
    return;
  }

  const ip = getClientIp(req);
  const ipRec = resetIpLimiter.record(`reset-ip:${ip}`);
  const emailRec = resetEmailLimiter.record(`reset-email:${email}`);
  if (!ipRec.allowed || !emailRec.allowed) {
    const retryAfterSeconds = Math.max(ipRec.retryAfterSeconds, emailRec.retryAfterSeconds);
    const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
    res.setHeader('Retry-After', String(retryAfterSeconds));
    res.status(429).json({
      error: `Too many password reset requests. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
      retryAfterSeconds,
    });
    return;
  }

  res.json({ allowed: true });
});

app.get('/api/settings/providers', requireFirebaseAuth, (_req, res) => {
  const llm = getActiveLlmProvider();
  const emb = getActiveEmbeddingProvider();
  res.json({
    llm: { provider: llm.name, model: llm.model, configured: Boolean(process.env.GEMINI_API_KEY) },
    embedding: { provider: emb.name, model: emb.model, configured: Boolean(process.env.GEMINI_API_KEY) },
  });
});

// ---- RAG Document Extraction, Chunking & Embedding ----
app.post(
  '/api/rag/process-document',
  requireFirebaseAuth,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    try {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file uploaded. Provide a PDF, DOCX, or TXT file.' });
        return;
      }

      const ext = path.extname(file.originalname).toLowerCase();
      let fileType: 'PDF' | 'DOCX' | 'TXT';
      if (ext === '.pdf') fileType = 'PDF';
      else if (ext === '.docx') fileType = 'DOCX';
      else if (ext === '.txt') fileType = 'TXT';
      else {
        res.status(400).json({ error: 'Unsupported file format. Only PDF, DOCX, and TXT are allowed.' });
        return;
      }

      const pages = await extractDocumentPages(file.buffer, fileType);
      const chunks = chunkPages(pages, 1100, 180);

      if (chunks.length === 0) {
        res.status(400).json({ error: 'No text chunks could be extracted from this document.' });
        return;
      }

      if (chunks.length > 200) {
        res.status(400).json({
          error: `Document produced ${chunks.length} chunks, which exceeds the 200-chunk per-document limit. Split the document into smaller files.`,
        });
        return;
      }

      const embProvider = getActiveEmbeddingProvider();
      const vectors = await embProvider.embedTexts(chunks.map((c) => c.text));

      res.json({
        fileName: path.basename(file.originalname),
        fileType,
        sizeBytes: file.size,
        pageCount: pages.length,
        embeddingModel: embProvider.model,
        chunks: chunks.map((c, idx) => ({
          ...c,
          embedding: vectors[idx],
        })),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Document processing failed.';
      console.error('RAG processing error:', message);
      res.status(500).json({ error: message });
    }
  }
);

// ---- ProcureIQ Assistant (RAG + Read-only Tool Calling) ----
const copilotBodySchema = z.object({
  question: z.string().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(12000),
      })
    )
    .max(20)
    .optional(),
  snapshot: z.object({
    userRole: z.string().min(1).max(40),
    userDepartment: z.string().max(120).optional(),
    currency: z.string().min(1).max(10).default('INR'),
    settings: z.record(z.string(), z.unknown()).optional(),
    departments: z.array(z.record(z.string(), z.unknown())).optional(),
    vendors: z.array(z.record(z.string(), z.unknown())).optional(),
    purchaseRequests: z.array(z.record(z.string(), z.unknown())).optional(),
    purchaseOrders: z.array(z.record(z.string(), z.unknown())).optional(),
    goodsReceipts: z.array(z.record(z.string(), z.unknown())).optional(),
    invoices: z.array(z.record(z.string(), z.unknown())).optional(),
    payments: z.array(z.record(z.string(), z.unknown())).optional(),
    processLogs: z.array(z.record(z.string(), z.unknown())).optional(),
    approvals: z.array(z.record(z.string(), z.unknown())).optional(),
    chunks: z
      .array(
        z.object({
          id: z.string(),
          docId: z.string(),
          documentName: z.string(),
          category: z.string(),
          pageNumber: z.number(),
          chunkIndex: z.number(),
          text: z.string(),
          embedding: z.array(z.number()).optional(),
          embeddingModel: z.string().optional(),
          docStatus: z.string().optional(),
          allowedRoles: z.array(z.string()),
        })
      )
      .optional(),
  }),
});

app.post('/api/copilot/chat', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = copilotBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid copilot request payload.', issues: parsed.error.issues });
      return;
    }

    const result = await runCopilotChat(
      parsed.data.question,
      parsed.data.history ?? [],
      parsed.data.snapshot
    );
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Copilot request failed.';
    console.error('Copilot error:', message);
    res.status(502).json({ error: message });
  }
});

// ---- AI Process Analyst ----
const analystBodySchema = z.object({
  mode: z.enum(['rules', 'daily', 'weekly']).default('rules'),
  snapshot: copilotBodySchema.shape.snapshot,
});

app.post('/api/ai-insights/analyze', requireFirebaseAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const parsed = analystBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analyst request payload.', issues: parsed.error.issues });
      return;
    }

    const result = await runProcessAnalyst(parsed.data.snapshot, parsed.data.mode);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Process analyst run failed.';
    console.error('Process analyst error:', message);
    res.status(502).json({ error: message });
  }
});

// ---- Start Vite middleware (dev) or static build (prod) ----
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ProcureIQ server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start ProcureIQ server:', err);
  process.exit(1);
});
