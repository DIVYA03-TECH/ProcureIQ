import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  LifeBuoy,
  Mail,
  Minus,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingCart,
} from 'lucide-react';
import {
  FAQ_ITEMS,
  ONBOARDING_STEPS,
  ROLE_CARDS,
  SAMPLE_COPILOT_PROMPTS,
  WHY_FEATURES,
  WORKFLOW_STAGES,
  type RoleCardItem,
} from './landingData.ts';
import { AnimatedTickIcon, motionTokens } from '../../motion.tsx';

function SectionHeader({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  dark = false,
}: {
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: string;
  align?: 'center' | 'left';
  dark?: boolean;
}) {
  const isCenter = align === 'center';
  return (
    <div className={isCenter ? 'text-center max-w-3xl mx-auto' : 'max-w-xl'}>
      {eyebrow && (
        <div
          className={`inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.15em] ${
            dark ? 'text-landing-mint' : 'text-landing-primary'
          }`}
        >
          {isCenter && (
            <span
              aria-hidden="true"
              className={`w-6 h-px ${dark ? 'bg-landing-mint/45' : 'bg-landing-primary/40'}`}
            />
          )}
          <span>{eyebrow}</span>
          <span
            aria-hidden="true"
            className={`w-6 h-px ${dark ? 'bg-landing-mint/45' : 'bg-landing-primary/40'}`}
          />
        </div>
      )}
      <h2
        className={`mt-4 font-display text-[1.875rem] sm:text-[2.25rem] lg:text-[2.5rem] font-semibold tracking-[-0.025em] leading-[1.15] text-balance ${
          dark ? 'text-white' : 'text-landing-text'
        }`}
      >
        {title}
      </h2>
      {subtitle && (
        <p
          className={`mt-4 text-[15px] sm:text-[17px] leading-relaxed ${
            isCenter ? 'max-w-2xl mx-auto' : ''
          } ${dark ? 'text-white/80' : 'text-landing-muted'}`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}

const REVEAL = {
  initial: { opacity: 0, y: 12 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 } as const,
  transition: { duration: 0.35, ease: motionTokens.ease.out },
};

/* -------------------------------------------------------------------------- */
/* 4. WHY PROCUREIQ SECTION (Light Mint #F5FAF9)                              */
/* -------------------------------------------------------------------------- */
export function WhyProcureIqSection() {
  return (
    <section
      id="why-procureiq"
      className="relative overflow-hidden scroll-mt-[68px] py-20 sm:py-24 bg-landing-bg border-b border-landing-border"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_0%,rgba(234,245,241,0.9),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35] bg-[linear-gradient(to_right,var(--color-landing-border)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-landing-border)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_65%_55%_at_50%_20%,black,transparent)]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="WHY PROCUREIQ"
          title={
            <>
              Everything you need to manage procurement,{' '}
              <span className="text-landing-primary">in one place.</span>
            </>
          }
          subtitle="Simplify purchasing operations, automate approvals and gain complete visibility into your procure-to-pay lifecycle."
        />

        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {WHY_FEATURES.map((item, idx) => {
            const Icon = item.icon;
            const num = String(idx + 1).padStart(2, '0');
            return (
              <motion.article
                key={item.title}
                {...REVEAL}
                className="group relative flex flex-col h-full rounded-[16px] bg-landing-surface border border-landing-border p-7 overflow-hidden shadow-[0_1px_2px_rgba(6,78,74,0.03)] transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-1 hover:border-landing-primary/45 hover:shadow-[0_12px_28px_-14px_rgba(6,78,74,0.18),0_2px_6px_-2px_rgba(6,78,74,0.05)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-landing-primary/0 transition-colors duration-200 ease-out group-hover:bg-landing-primary/80"
                />

                <div className="flex items-start justify-between gap-4">
                  <div className="w-[52px] h-[52px] rounded-[12px] bg-landing-mint-soft text-landing-primary border border-landing-border/80 flex items-center justify-center shrink-0 transition-[transform,background-color,color,border-color] duration-200 ease-out group-hover:scale-105 group-hover:bg-landing-primary group-hover:text-white group-hover:border-landing-primary">
                    <Icon className="w-7 h-7" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-medium tracking-wider text-landing-muted/65 tabular-nums pt-1 transition-colors duration-200 group-hover:text-landing-primary"
                  >
                    {num}
                  </span>
                </div>

                <h3 className="mt-6 font-display text-[1.125rem] font-semibold tracking-[-0.015em] leading-snug text-landing-text">
                  {item.title}
                </h3>

                <p className="mt-2.5 text-[15px] text-landing-muted leading-[1.6] flex-1">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. HOW IT WORKS SECTION (White)                                            */
/* -------------------------------------------------------------------------- */
export function HowItWorksSection() {
  return (
    <section
      id="how-it-works"
      className="scroll-mt-[68px] py-20 sm:py-24 bg-landing-surface border-b border-landing-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="OUR WORKFLOW"
          title="From purchase request to payment, seamlessly."
          subtitle="Connect every stage of procurement through one intelligent workflow."
        />

        <div className="mt-14 relative">
          {/* Desktop horizontal connecting line */}
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-7 left-[10%] right-[10%] h-[2px] bg-landing-border"
          />

          {/* Mobile / tablet vertical connecting line */}
          <div
            aria-hidden="true"
            className="lg:hidden absolute left-7 top-7 bottom-7 w-[2px] bg-landing-border"
          />

          <ol className="grid grid-cols-1 lg:grid-cols-5 gap-8 lg:gap-5 relative z-10">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <motion.li
                  key={stage.step}
                  {...REVEAL}
                  className="group flex flex-row lg:flex-col items-start lg:items-center gap-5 lg:gap-0 lg:text-center"
                >
                  {/* Numbered node circle */}
                  <div className="relative w-14 h-14 rounded-full bg-landing-surface border-2 border-landing-primary text-landing-dark flex items-center justify-center shrink-0 shadow-[0_2px_8px_-2px_rgba(6,78,74,0.12)] transition-[transform,background-color,color] duration-200 ease-out group-hover:scale-105 group-hover:bg-landing-primary group-hover:text-white">
                    <span className="font-display text-base font-semibold tabular-nums">
                      {stage.number}
                    </span>
                  </div>

                  {/* Stage card */}
                  <div className="flex-1 w-full lg:mt-6 rounded-[16px] bg-landing-bg border border-landing-border p-5 transition-[transform,border-color,box-shadow,background-color] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:bg-landing-surface group-hover:border-landing-primary/45 group-hover:shadow-[0_10px_24px_-14px_rgba(6,78,74,0.18)] lg:flex lg:flex-col lg:items-center">
                    <div className="w-10 h-10 rounded-[10px] bg-landing-mint-soft text-landing-primary flex items-center justify-center mb-3">
                      <Icon className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-[1.0625rem] font-semibold tracking-[-0.015em] text-landing-text leading-snug">
                      {stage.title}
                    </h3>
                    <p className="mt-2 text-[14.5px] text-landing-muted leading-relaxed">
                      {stage.description}
                    </p>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. HOW TO USE SECTION (Light Mint #F5FAF9) - Alternating Preview Layout    */
/* -------------------------------------------------------------------------- */
function PreviewFrame({
  title,
  label,
  children,
}: {
  title: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[18px] bg-landing-surface border border-landing-border shadow-[0_12px_32px_-20px_rgba(6,78,74,0.18)] overflow-hidden">
      <div className="px-4 py-3 bg-landing-deep text-white flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-landing-mint shrink-0" aria-hidden="true" />
          <span className="text-xs font-semibold tracking-tight truncate">{title}</span>
        </div>
        <span className="text-[11px] text-landing-mint whitespace-nowrap shrink-0">
          {label}
        </span>
      </div>
      <div className="p-5 sm:p-6 bg-landing-surface">{children}</div>
    </div>
  );
}

export function HowToUseSection({ onLoginClick }: { onLoginClick: () => void }) {
  const row1Steps = ONBOARDING_STEPS.slice(0, 2);
  const row2Steps = ONBOARDING_STEPS.slice(2, 4);
  const row3Steps = ONBOARDING_STEPS.slice(4, 6);

  const renderStepBlock = (step: (typeof ONBOARDING_STEPS)[number]) => (
    <div
      key={step.number}
      className="rounded-[14px] bg-landing-surface border border-landing-border p-5 shadow-[0_1px_2px_rgba(6,78,74,0.03)]"
    >
      <div className="font-mono text-xs font-semibold uppercase tracking-wider text-landing-primary">
        {step.number}
      </div>
      <h3 className="mt-1.5 font-display text-[1.125rem] font-semibold tracking-[-0.015em] text-landing-text">
        {step.title}
      </h3>
      <p className="mt-1.5 text-[15px] text-landing-muted leading-relaxed">
        {step.description}
      </p>
    </div>
  );

  return (
    <section
      id="how-to-use"
      className="scroll-mt-[68px] py-20 sm:py-24 bg-landing-bg border-b border-landing-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="GETTING STARTED"
          title="Everything starts with a few simple steps."
          subtitle="Learn how to navigate ProcureIQ and manage your procurement activities."
        />

        <div className="mt-16 space-y-16 lg:space-y-20">
          {/* Alternating Row 1: Steps 1-2 left, Dashboard UI preview right */}
          <motion.div
            {...REVEAL}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
          >
            <div className="lg:col-span-5 space-y-4">
              {row1Steps.map(renderStepBlock)}
            </div>
            <div className="lg:col-span-7">
              <PreviewFrame title="ProcureIQ · Executive Dashboard" label="Illustrative UI">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-landing-text">
                        Workspace Overview
                      </div>
                      <div className="text-xs text-landing-muted">
                        Modules shown adapt to your assigned role
                      </div>
                    </div>
                    <span className="h-7 px-3 rounded-lg bg-landing-mint-soft text-landing-primary text-xs font-semibold inline-flex items-center">
                      Role-scoped
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {['Pending Approvals', 'Delayed POs', 'Pending Invoices', 'Avg Stage Time'].map(
                      (lbl, i) => (
                        <div
                          key={lbl}
                          className="rounded-[12px] bg-landing-bg border border-landing-border p-3"
                        >
                          <div className="text-[11px] font-medium text-landing-muted leading-tight">
                            {lbl}
                          </div>
                          <div
                            className={`mt-2 h-2.5 rounded-full ${
                              i === 0
                                ? 'w-2/3 bg-landing-primary/65'
                                : i === 1
                                  ? 'w-1/2 bg-landing-coral'
                                  : 'w-3/5 bg-landing-border'
                            }`}
                          />
                        </div>
                      )
                    )}
                  </div>
                  <div className="rounded-[12px] bg-landing-bg border border-landing-border p-4 space-y-2.5">
                    <div className="text-xs font-medium text-landing-muted">
                      Stage Cycle Summary
                    </div>
                    <div className="flex items-end gap-2.5 h-20 pt-1">
                      {[40, 68, 52, 82, 60, 74, 48].map((h, idx) => (
                        <div
                          key={idx}
                          className={`flex-1 rounded-t-[4px] ${
                            idx % 3 === 0
                              ? 'bg-landing-primary'
                              : idx % 3 === 1
                                ? 'bg-landing-mint'
                                : 'bg-landing-coral'
                          }`}
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </PreviewFrame>
            </div>
          </motion.div>

          {/* Alternating Row 2: Purchase Request & Approval UI left, Steps 3-4 right */}
          <motion.div
            {...REVEAL}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
          >
            <div className="lg:col-span-7 order-2 lg:order-1">
              <PreviewFrame title="Purchase Requests & Approvals" label="Illustrative UI">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-[12px] bg-landing-bg border border-landing-border p-4 space-y-3">
                    <div className="text-xs font-semibold text-landing-text">
                      New Requisition Form
                    </div>
                    {['Department', 'Preferred Vendor', 'Item & Quantity', 'Estimated Total'].map(
                      (field) => (
                        <div key={field} className="space-y-1">
                          <div className="text-[11px] font-medium text-landing-muted">
                            {field}
                          </div>
                          <div className="h-8 rounded-lg bg-landing-surface border border-landing-border" />
                        </div>
                      )
                    )}
                  </div>
                  <div className="rounded-[12px] bg-landing-bg border border-landing-border p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-landing-text">
                        Routing Tiers
                      </div>
                      {[
                        { label: 'Tier 1 · Manager Review', state: 'Auto-routed' },
                        { label: 'Tier 2 · Finance Check', state: 'By limit' },
                        { label: 'Decision Audit Trail', state: 'Logged' },
                      ].map((row) => (
                        <div
                          key={row.label}
                          className="rounded-lg bg-landing-surface border border-landing-border px-3 py-2.5 flex items-center justify-between gap-2"
                        >
                          <span className="text-xs font-medium text-landing-text truncate">
                            {row.label}
                          </span>
                          <span className="text-[11px] font-semibold text-landing-primary whitespace-nowrap">
                            {row.state}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-[11px] text-landing-muted leading-snug">
                      Approve, Return for Modification or Reject actions record reviewer comments.
                    </p>
                  </div>
                </div>
              </PreviewFrame>
            </div>
            <div className="lg:col-span-5 order-1 lg:order-2 space-y-4">
              {row2Steps.map(renderStepBlock)}
            </div>
          </motion.div>

          {/* Alternating Row 3: Steps 5-6 left, Transactions & Copilot UI preview right */}
          <motion.div
            {...REVEAL}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center"
          >
            <div className="lg:col-span-5 space-y-4">
              {row3Steps.map(renderStepBlock)}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 text-[15px] font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-[12px] shadow-[0_1px_2px_rgba(6,78,74,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary focus-visible:ring-offset-2"
                >
                  <span>Go to Login</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="lg:col-span-7">
              <PreviewFrame title="Transactions & AI Assistant" label="Illustrative UI">
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { icon: ShoppingCart, label: 'Purchase Orders' },
                      { icon: ClipboardCheck, label: 'Goods Receipts' },
                      { icon: CreditCard, label: 'Invoices & Pay' },
                    ].map(({ icon: Icon, label }) => (
                      <div
                        key={label}
                        className="rounded-[12px] bg-landing-bg border border-landing-border p-3 text-center"
                      >
                        <div className="w-8 h-8 rounded-lg bg-landing-mint-soft text-landing-primary flex items-center justify-center mx-auto mb-2">
                          <Icon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </div>
                        <div className="text-xs font-semibold text-landing-text">{label}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-[12px] bg-landing-deep text-white p-4 flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-landing-mint/15 text-landing-mint flex items-center justify-center shrink-0">
                      <Bot className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs font-semibold text-landing-mint">
                        ProcureIQ Assistant
                      </div>
                      <p className="text-xs text-white/85 leading-relaxed">
                        Ask questions about uploaded procurement policies, approval tiers or transaction records with source references shown inline.
                      </p>
                    </div>
                  </div>
                </div>
              </PreviewFrame>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. ROLES & RESPONSIBILITIES SECTION (White)                                */
/* -------------------------------------------------------------------------- */
const ROLE_TONE_CLASSES: Record<
  RoleCardItem['tone'],
  { iconWrap: string; badgeText: string; topRule: string }
> = {
  mint: {
    iconWrap: 'bg-landing-mint-soft text-landing-primary border-landing-border',
    badgeText: 'text-landing-primary',
    topRule: 'bg-landing-primary/60',
  },
  teal: {
    iconWrap: 'bg-landing-bg text-landing-dark border-landing-border',
    badgeText: 'text-landing-dark',
    topRule: 'bg-landing-dark/70',
  },
  coral: {
    iconWrap: 'bg-landing-coral-soft text-landing-text border-landing-coral/50',
    badgeText: 'text-landing-text',
    topRule: 'bg-landing-coral',
  },
  deep: {
    iconWrap: 'bg-landing-deep text-landing-mint border-landing-deep',
    badgeText: 'text-landing-primary',
    topRule: 'bg-landing-deep',
  },
};

export function RolesSection() {
  return (
    <section
      id="roles"
      className="scroll-mt-[68px] py-20 sm:py-24 bg-landing-surface border-b border-landing-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="BUILT FOR EVERY TEAM"
          title="One platform. Different roles. Connected workflows."
          subtitle="Permissions follow each user’s assigned role, so teams see only the modules and actions relevant to their responsibilities."
        />

        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {ROLE_CARDS.map((card) => {
            const Icon = card.icon;
            const tone = ROLE_TONE_CLASSES[card.tone];
            return (
              <motion.article
                key={card.role}
                {...REVEAL}
                className="group relative overflow-hidden rounded-[16px] bg-landing-bg border border-landing-border p-6 flex flex-col h-full transition-[transform,border-color,box-shadow,background-color] duration-200 ease-out hover:-translate-y-1 hover:bg-landing-surface hover:border-landing-primary/45 hover:shadow-[0_12px_28px_-14px_rgba(6,78,74,0.16)]"
              >
                <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-[3px] ${tone.topRule}`} />

                <div
                  className={`w-12 h-12 rounded-[12px] border flex items-center justify-center mb-5 ${tone.iconWrap}`}
                >
                  <Icon className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
                </div>

                <div className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${tone.badgeText}`}>
                  {card.badge}
                </div>
                <h3 className="mt-1 font-display text-[1.125rem] font-semibold tracking-[-0.015em] text-landing-text">
                  {card.role}
                </h3>
                <p className="mt-1.5 text-sm text-landing-muted leading-relaxed">
                  {card.summary}
                </p>

                <ul className="mt-5 pt-5 border-t border-landing-border space-y-2.5 text-[14.5px] text-landing-text flex-1">
                  {card.permissions.map((perm) => (
                    <li key={perm} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-4 h-4 text-landing-primary shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span className="leading-snug">{perm}</span>
                    </li>
                  ))}
                </ul>
              </motion.article>
            );
          })}
        </div>

        <p className="mt-10 text-center text-sm text-landing-muted flex items-center justify-center gap-2">
          <ShieldCheck className="w-4 h-4 text-landing-primary shrink-0" aria-hidden="true" />
          <span>
            Access to screens, policy documents and approval actions is enforced by assigned role permissions.
          </span>
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. AI COPILOT SECTION (Deep Teal #073F3D)                                  */
/* -------------------------------------------------------------------------- */
export function AiCopilotShowcaseSection() {
  const [selectedId, setSelectedId] = useState(SAMPLE_COPILOT_PROMPTS[0].id);
  const [queryInput, setQueryInput] = useState('');
  const [queryHint, setQueryHint] = useState<string | null>(null);

  const active =
    SAMPLE_COPILOT_PROMPTS.find((p) => p.id === selectedId) ?? SAMPLE_COPILOT_PROMPTS[0];

  const handlePreviewSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = queryInput.trim().toLowerCase();
    if (!clean) return;

    const match = SAMPLE_COPILOT_PROMPTS.find(
      (p) =>
        p.question.toLowerCase().includes(clean) ||
        p.answer.toLowerCase().includes(clean) ||
        (clean.includes('invoice') && p.id === 'pending-invoices') ||
        (clean.includes('vendor') && p.id === 'vendor-onboarding') ||
        (clean.includes('manager') && p.id === 'awaiting-manager') ||
        (clean.includes('limit') && p.id === 'approval-limit') ||
        (clean.includes('approval') && p.id === 'approval-limit')
    );

    if (match) {
      setSelectedId(match.id);
      setQueryHint(`Showing closest illustrative preview: "${match.question}"`);
    } else {
      setQueryHint(
        'This is an interactive preview. Sign in after Admin approval to query your organization’s uploaded documents.'
      );
    }
    setQueryInput('');
  };

  return (
    <section
      id="ai-copilot"
      className="relative overflow-hidden scroll-mt-[68px] py-20 sm:py-24 bg-landing-deep text-white border-b border-white/10"
    >
      {/* Subtle architectural dark-teal grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,var(--color-landing-mint)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-landing-mint)_1px,transparent_1px)] bg-[size:64px_64px]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left copy & suggested prompts */}
          <div className="lg:col-span-5">
            <SectionHeader
              eyebrow="INTELLIGENT PROCUREMENT"
              title="Meet your procurement intelligence assistant."
              subtitle="Get answers to procurement questions using your organization's policies, uploaded documents and available ERP information."
              align="left"
              dark
            />

            <p className="mt-7 text-xs font-semibold uppercase tracking-[0.12em] text-landing-mint">
              Suggested prompts
            </p>
            <div className="mt-3 flex flex-col gap-2.5">
              {SAMPLE_COPILOT_PROMPTS.map((item) => {
                const isSelected = item.id === active.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedId(item.id);
                      setQueryHint(null);
                    }}
                    className={`w-full text-left px-4 py-3 rounded-[12px] border text-sm font-medium transition-colors duration-200 flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'bg-landing-mint text-landing-deep border-landing-mint font-semibold'
                        : 'bg-white/[0.06] text-white border-white/[0.14] hover:bg-white/[0.1] hover:border-landing-mint/50'
                    }`}
                  >
                    <span>{item.question}</span>
                    <ArrowRight
                      className={`w-4 h-4 shrink-0 ${
                        isSelected ? 'text-landing-deep' : 'text-landing-mint'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right realistic chat interface + source citation panel */}
          <div className="lg:col-span-7">
            <div className="rounded-[18px] bg-landing-surface text-landing-text border border-white/15 shadow-[0_24px_56px_-24px_rgba(0,0,0,0.45)] overflow-hidden">
              {/* Chat header */}
              <div className="px-5 py-3.5 bg-landing-dark text-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-landing-mint/15 text-landing-mint flex items-center justify-center">
                    <Bot className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <div className="leading-tight">
                    <div className="text-sm font-semibold">ProcureIQ Assistant</div>
                    <div className="text-[11px] text-landing-mint">Interactive preview</div>
                  </div>
                </div>
                <span className="text-[11px] text-white/75 whitespace-nowrap">
                  Live queries require login
                </span>
              </div>

              {/* Chat + citations split */}
              <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Chat thread */}
                <div className="md:col-span-8 p-5 sm:p-6 space-y-5">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={active.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease.out }}
                      className="space-y-4"
                    >
                      {/* User bubble */}
                      <div className="flex justify-end">
                        <div className="max-w-md rounded-[14px] rounded-br-sm bg-landing-deep text-white px-4 py-3 text-sm leading-relaxed">
                          {active.question}
                        </div>
                      </div>

                      {/* Assistant bubble */}
                      <div className="rounded-[14px] rounded-bl-sm bg-landing-bg border border-landing-border p-4 sm:p-5 space-y-3">
                        <div className="text-xs font-semibold text-landing-primary">
                          {active.category}
                        </div>
                        <p className="text-sm text-landing-text leading-relaxed font-medium">
                          {active.answer}
                        </p>
                        <ul className="space-y-1.5 text-sm text-landing-muted leading-relaxed">
                          {active.details.map((d) => (
                            <li key={d} className="flex items-start gap-2">
                              <span
                                aria-hidden="true"
                                className="w-1.5 h-1.5 rounded-full bg-landing-primary shrink-0 mt-2"
                              />
                              <span>{d}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Preview prompt input bar */}
                  <form onSubmit={handlePreviewSearch} className="space-y-2 pt-1">
                    <div className="flex items-center gap-2 rounded-[12px] bg-landing-bg border border-landing-border px-3 py-1.5 focus-within:border-landing-primary focus-within:ring-2 focus-within:ring-landing-primary/20">
                      <Search className="w-4 h-4 text-landing-muted shrink-0" aria-hidden="true" />
                      <input
                        type="text"
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        aria-label="Preview a procurement question"
                        placeholder="Filter sample questions (e.g., invoices, approval, vendor)..."
                        className="flex-1 min-w-0 h-8 bg-transparent text-sm text-landing-text placeholder:text-landing-muted/75 focus:outline-none"
                      />
                      <button
                        type="submit"
                        aria-label="Preview matching answer"
                        className="h-8 px-3 rounded-lg bg-landing-primary hover:bg-landing-primary-hover text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
                      >
                        <span>Preview</span>
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    {queryHint && (
                      <p className="text-xs text-landing-primary font-medium">{queryHint}</p>
                    )}
                  </form>
                </div>

                {/* Source citation panel */}
                <aside className="md:col-span-4 bg-landing-mint-soft/70 border-t md:border-t-0 md:border-l border-landing-border p-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-landing-dark">
                    <BookOpen className="w-4 h-4 text-landing-primary" aria-hidden="true" />
                    <span>Source Citations</span>
                  </div>
                  <div className="space-y-2.5">
                    {active.sources.map((src) => (
                      <div
                        key={src.name}
                        className="rounded-[12px] bg-landing-surface border border-landing-border p-3 space-y-1"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-landing-text">
                          <FileText className="w-3.5 h-3.5 text-landing-primary shrink-0" aria-hidden="true" />
                          <span className="truncate">{src.name}</span>
                        </div>
                        <div className="text-[11px] font-medium text-landing-primary">
                          {src.page}
                        </div>
                        <div className="text-[11px] text-landing-muted">{src.note}</div>
                      </div>
                    ))}
                  </div>
                  <p className="pt-2 border-t border-landing-border text-[11px] text-landing-muted leading-relaxed">
                    Illustrative references only. Live answers cite your organization’s uploaded documents after login.
                  </p>
                </aside>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. FAQ SECTION (Light Mint-Gray #F5FAF9) - White Cards + Plus/Minus        */
/* -------------------------------------------------------------------------- */
export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="scroll-mt-[68px] py-20 sm:py-24 bg-landing-bg border-b border-landing-border"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="NEED HELP?"
          title="Frequently Asked Questions."
          subtitle="Everything you need to know about using ProcureIQ."
        />

        <div className="mt-12 space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const buttonId = `faq-btn-${idx}`;
            return (
              <div
                key={item.question}
                className={`rounded-[14px] bg-landing-surface border transition-colors duration-200 overflow-hidden ${
                  isOpen
                    ? 'border-landing-primary/45 shadow-[0_6px_20px_-14px_rgba(6,78,74,0.16)]'
                    : 'border-landing-border hover:border-landing-primary/30'
                }`}
              >
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full px-5 sm:px-6 py-4.5 text-left flex items-center justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-landing-primary"
                  >
                    <span className="text-[15px] sm:text-base font-semibold text-landing-text">
                      {item.question}
                    </span>
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-200 ${
                        isOpen
                          ? 'bg-landing-primary text-white'
                          : 'bg-landing-mint-soft text-landing-primary'
                      }`}
                    >
                      {isOpen ? (
                        <Minus className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Plus className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease.out }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-5 pt-0.5 text-[15px] text-landing-muted leading-relaxed">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. CONTACT SECTION (White)                                                */
/* -------------------------------------------------------------------------- */
const CONTACT_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    subject?: string;
    message?: string;
  }>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Enter your full name.';
    if (!email.trim()) next.email = 'Enter your work email.';
    else if (!CONTACT_EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!subject.trim()) next.subject = 'Enter a subject.';
    if (!message.trim()) next.message = 'Enter your message.';
    else if (message.trim().length < 10) next.message = 'Please enter at least 10 characters.';

    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitted(true);
    setName('');
    setEmail('');
    setSubject('');
    setMessage('');
  };

  const fieldCls =
    'w-full px-3.5 text-[15px] text-landing-text bg-landing-surface border rounded-[12px] placeholder:text-landing-muted/65 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary/25 focus:border-landing-primary';

  return (
    <section
      id="contact"
      className="scroll-mt-[68px] py-20 sm:py-24 bg-landing-surface border-b border-landing-border"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Left support & product info */}
          <div className="lg:col-span-5 space-y-6">
            <SectionHeader
              eyebrow="CONTACT"
              title="Have questions? Let's connect."
              subtitle="Get in touch with the ProcureIQ team."
              align="left"
            />

            <p className="text-[15px] text-landing-muted leading-relaxed">
              ProcureIQ brings purchase requests, approval routing, purchase orders, goods receipts, three-way invoice matching and AI-assisted policy answers into one controlled workspace.
            </p>

            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-3.5 rounded-[14px] bg-landing-bg border border-landing-border p-4">
                <div className="w-10 h-10 rounded-[10px] bg-landing-mint-soft text-landing-primary flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-landing-text">
                    General &amp; Onboarding Inquiries
                  </h3>
                  <p className="mt-0.5 text-sm text-landing-muted leading-relaxed">
                    Submit your question using the form for workflow, role access or onboarding guidance.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 rounded-[14px] bg-landing-bg border border-landing-border p-4">
                <div className="w-10 h-10 rounded-[10px] bg-landing-mint-soft text-landing-primary flex items-center justify-center shrink-0">
                  <LifeBuoy className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-landing-text">
                    Workspace Support
                  </h3>
                  <p className="mt-0.5 text-sm text-landing-muted leading-relaxed">
                    Existing members can sign in above and open the in-app Help / User Manual for role-specific instructions.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right validated contact form */}
          <div className="lg:col-span-7">
            <div className="rounded-[18px] bg-landing-bg border border-landing-border p-6 sm:p-8">
              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="py-8 text-center space-y-3"
                  role="status"
                >
                  <div className="w-12 h-12 rounded-full bg-landing-mint-soft text-landing-primary flex items-center justify-center mx-auto">
                    <AnimatedTickIcon className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-landing-text">
                    Message validated
                  </h3>
                  <p className="text-sm text-landing-muted max-w-md mx-auto leading-relaxed">
                    Thank you for reaching out. Your message details were validated in this session preview. No external email service is connected in this environment.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-2 inline-flex items-center justify-center h-10 px-5 text-sm font-semibold text-landing-primary bg-landing-surface border border-landing-border rounded-[12px] hover:bg-landing-mint-soft"
                  >
                    Send another message
                  </button>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-[13px] font-semibold text-landing-text mb-1.5"
                      >
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Jane Doe"
                        aria-invalid={Boolean(errors.name)}
                        className={`${fieldCls} h-11 ${errors.name ? 'border-status-red-text' : 'border-landing-border'}`}
                      />
                      {errors.name && (
                        <p role="alert" className="mt-1 text-xs text-status-red-text font-medium">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-[13px] font-semibold text-landing-text mb-1.5"
                      >
                        Work Email
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        aria-invalid={Boolean(errors.email)}
                        className={`${fieldCls} h-11 ${errors.email ? 'border-status-red-text' : 'border-landing-border'}`}
                      />
                      {errors.email && (
                        <p role="alert" className="mt-1 text-xs text-status-red-text font-medium">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-subject"
                      className="block text-[13px] font-semibold text-landing-text mb-1.5"
                    >
                      Subject
                    </label>
                    <input
                      id="contact-subject"
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="Onboarding, approvals, or policy questions"
                      aria-invalid={Boolean(errors.subject)}
                      className={`${fieldCls} h-11 ${errors.subject ? 'border-status-red-text' : 'border-landing-border'}`}
                    />
                    {errors.subject && (
                      <p role="alert" className="mt-1 text-xs text-status-red-text font-medium">
                        {errors.subject}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-[13px] font-semibold text-landing-text mb-1.5"
                    >
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us how we can help..."
                      aria-invalid={Boolean(errors.message)}
                      className={`${fieldCls} py-3 resize-y ${errors.message ? 'border-status-red-text' : 'border-landing-border'}`}
                    />
                    {errors.message && (
                      <p role="alert" className="mt-1 text-xs text-status-red-text font-medium">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-6 text-[15px] font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-[12px] shadow-[0_1px_2px_rgba(6,78,74,0.12)] focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary focus-visible:ring-offset-2"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span>Submit message</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
