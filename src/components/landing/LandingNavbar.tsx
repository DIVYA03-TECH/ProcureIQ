import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { motionTokens } from '../../motion.tsx';

export interface LandingNavbarProps {
  onLoginClick: () => void;
}

const NAV_LINKS = [
  { id: 'why-procureiq', label: 'Why ProcureIQ', href: '#why-procureiq' },
  { id: 'how-it-works', label: 'How It Works', href: '#how-it-works' },
  { id: 'how-to-use', label: 'How to Use', href: '#how-to-use' },
  { id: 'roles', label: 'Roles', href: '#roles' },
  { id: 'faq', label: 'FAQ', href: '#faq' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export function LandingNavbar({ onLoginClick }: LandingNavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('');

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
      if (window.scrollY < 240) {
        setActiveId('');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const sections = NAV_LINKS.map((l) => document.getElementById(l.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-25% 0px -58% 0px',
        threshold: [0.1, 0.25, 0.5],
      }
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleAnchorClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setMobileOpen(false);
    const id = href.replace(/^#/, '');
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header
      className={`sticky top-0 z-50 w-full h-[68px] bg-landing-surface border-b border-landing-border transition-shadow duration-200 ${
        scrolled ? 'shadow-[0_2px_14px_-6px_rgba(6,78,74,0.14)]' : 'shadow-none'
      }`}
    >
      <div className="w-full max-w-[1440px] mx-auto h-full px-4 sm:px-6 lg:px-8 xl:px-10 flex items-center justify-between gap-4">
        {/* Left: ProcureIQ logo + subtitle */}
        <a
          href="#login-section"
          onClick={(e) => handleAnchorClick(e, '#login-section')}
          className="inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
          aria-label="ProcureIQ Home"
        >
          <span
            aria-hidden="true"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center bg-landing-primary text-white font-display text-[13px] font-bold tracking-tight shrink-0"
          >
            PQ
          </span>
          <span className="flex flex-col leading-tight">
            <span className="font-display text-[15px] font-semibold tracking-tight text-landing-text">
              ProcureIQ
            </span>
            <span className="text-[11px] font-normal text-landing-muted">
              AI-powered Procure-to-Pay
            </span>
          </span>
        </a>

        {/* Right: Horizontal nav links + Login button */}
        <div className="flex items-center gap-5 xl:gap-7 shrink-0">
          <nav aria-label="Landing sections" className="hidden lg:flex items-center gap-5 xl:gap-6">
            {NAV_LINKS.map((link) => {
              const isActive = activeId === link.id;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleAnchorClick(e, link.href)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative py-1.5 text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors duration-200 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary ${
                    isActive
                      ? 'text-landing-primary font-semibold'
                      : 'text-landing-muted hover:text-landing-text'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-active-underline"
                      transition={motionTokens.spring.pill}
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-landing-primary"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onLoginClick();
            }}
            className="hidden sm:inline-flex items-center justify-center h-9 px-4 text-[13.5px] font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-lg whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary focus-visible:ring-offset-2"
          >
            Login
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-landing-text hover:bg-landing-bg transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-landing-primary"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile collapsible navigation drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile landing navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease.out }}
            className="lg:hidden overflow-hidden bg-landing-surface border-b border-landing-border shadow-[0_12px_28px_-12px_rgba(6,78,74,0.18)]"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const isActive = activeId === link.id;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => handleAnchorClick(e, link.href)}
                    className={`px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      isActive
                        ? 'bg-landing-mint-soft text-landing-primary font-semibold'
                        : 'text-landing-text hover:bg-landing-bg'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLoginClick();
                }}
                className="mt-2 sm:hidden w-full h-10 inline-flex items-center justify-center text-sm font-semibold text-white bg-landing-primary hover:bg-landing-primary-hover rounded-lg"
              >
                Login
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
