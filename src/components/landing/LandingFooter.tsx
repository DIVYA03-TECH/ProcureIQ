import { useState } from 'react';
import { Modal } from '../Modal.tsx';

export interface LandingFooterProps {
  onLoginClick: () => void;
}

type LegalModal = 'privacy' | 'terms' | null;

export function LandingFooter({ onLoginClick }: LandingFooterProps) {
  const [legal, setLegal] = useState<LegalModal>(null);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <footer className="bg-landing-deep text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-landing-surface text-landing-dark border border-landing-mint/80 font-display text-[13px] font-bold tracking-tight"
              >
                PQ
              </span>
              <span className="flex flex-col leading-tight">
                <span className="font-display text-base font-semibold tracking-tight text-white">
                  ProcureIQ
                </span>
                <span className="text-xs text-landing-mint">
                  AI-powered Procure-to-Pay
                </span>
              </span>
            </div>
            <p className="text-sm text-white/75 leading-relaxed max-w-xs">
              Enterprise procurement management for purchase requests, approvals, orders, goods receipts, invoices and payments.
            </p>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-landing-mint mb-4">
              Product
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button type="button" onClick={() => scrollTo('why-procureiq')} className="hover:text-landing-mint transition-colors">
                  Centralized Procurement
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('how-it-works')} className="hover:text-landing-mint transition-colors">
                  Approval Workflows
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('why-procureiq')} className="hover:text-landing-mint transition-colors">
                  Three-Way Invoice Matching
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('ai-copilot')} className="hover:text-landing-mint transition-colors">
                  AI Procurement Assistant
                </button>
              </li>
            </ul>
          </div>

          {/* Quick Navigation */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-landing-mint mb-4">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button type="button" onClick={onLoginClick} className="hover:text-landing-mint transition-colors">
                  Login / Sign up
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('how-to-use')} className="hover:text-landing-mint transition-colors">
                  How to Use
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('roles')} className="hover:text-landing-mint transition-colors">
                  Roles &amp; Responsibilities
                </button>
              </li>
            </ul>
          </div>

          {/* Support & Legal */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-landing-mint mb-4">
              Support &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm text-white/80">
              <li>
                <button type="button" onClick={() => scrollTo('faq')} className="hover:text-landing-mint transition-colors">
                  FAQ
                </button>
              </li>
              <li>
                <button type="button" onClick={() => scrollTo('contact')} className="hover:text-landing-mint transition-colors">
                  Contact
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegal('privacy')} className="hover:text-landing-mint transition-colors">
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => setLegal('terms')} className="hover:text-landing-mint transition-colors">
                  Terms and Conditions
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
          <span>© {new Date().getFullYear()} ProcureIQ. All rights reserved.</span>
          <span>AI-powered Procure-to-Pay</span>
        </div>
      </div>

      <Modal
        open={legal === 'privacy'}
        title="Privacy Policy"
        subtitle="How ProcureIQ handles account and procurement workspace data"
        onClose={() => setLegal(null)}
        footer={
          <button
            type="button"
            onClick={() => setLegal(null)}
            className="px-4 py-2 text-sm font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-lg"
          >
            Close
          </button>
        }
      >
        <div className="space-y-3 text-sm text-body leading-relaxed">
          <p>
            ProcureIQ uses authenticated work credentials and role-based access rules to keep procurement records, approval decisions and uploaded policy documents scoped to authorized organization users.
          </p>
          <p>
            Account profiles store your display name, email address, assigned role and approval status. All procurement data and policy queries are evaluated against your organization’s active access rules.
          </p>
          <p>
            Your organization Admin manages user access and can deactivate accounts under Settings → Users &amp; Roles.
          </p>
        </div>
      </Modal>

      <Modal
        open={legal === 'terms'}
        title="Terms and Conditions"
        subtitle="Usage guidelines for authorized ProcureIQ workspace members"
        onClose={() => setLegal(null)}
        footer={
          <button
            type="button"
            onClick={() => setLegal(null)}
            className="px-4 py-2 text-sm font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-lg"
          >
            Close
          </button>
        }
      >
        <div className="space-y-3 text-sm text-body leading-relaxed">
          <p>
            Access to ProcureIQ requires email verification and approval by an organization Admin. Users may only access modules, documents and approval actions granted by their assigned role.
          </p>
          <p>
            AI Assistant outputs cite available policy documents and live records where accessible and are intended to support human review; final procurement and payment decisions remain the responsibility of authorized approvers.
          </p>
        </div>
      </Modal>
    </footer>
  );
}
