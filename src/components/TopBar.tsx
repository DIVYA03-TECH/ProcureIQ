import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LogOut,
  Menu,
  Search,
} from 'lucide-react';
import { dropdownVariants } from '../motion.tsx';
import type { NavRoute } from '../types/erp.ts';

export interface SearchMatch {
  id: string;
  label: string;
  sub: string;
  route: NavRoute;
}

export interface NotificationItem {
  id: string;
  title: string;
  route: NavRoute;
}

export interface TopBarProps {
  groupLabel: string;
  pageLabel: string;
  onOpenMobileMenu: () => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  searchMatches: SearchMatch[];
  onSelectSearch: (route: NavRoute) => void;
  dateFormatted: string;
  activeRoute: NavRoute;
  onOpenHelp: () => void;
  notifications: NotificationItem[];
  onSelectNotification: (route: NavRoute) => void;
  displayName?: string;
  email?: string;
  role?: string;
  photoURL?: string | null;
  onLogout: () => void;
}

export function TopBar({
  groupLabel,
  pageLabel,
  onOpenMobileMenu,
  searchQuery,
  onSearchChange,
  searchMatches,
  onSelectSearch,
  dateFormatted,
  activeRoute,
  onOpenHelp,
  notifications,
  onSelectNotification,
  displayName,
  email,
  role,
  photoURL,
  onLogout,
}: TopBarProps) {
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [bellPulseKey, setBellPulseKey] = useState(0);
  const prevNotifCount = useRef(notifications.length);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (notifications.length > prevNotifCount.current) {
      setBellPulseKey((k) => k + 1);
    }
    prevNotifCount.current = notifications.length;
  }, [notifications.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setShowNotif(false);
        setShowProfile(false);
        if (document.activeElement === searchInputRef.current) {
          onSearchChange('');
          searchInputRef.current?.blur();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onSearchChange]);

  useEffect(() => {
    if (!showNotif && !showProfile) return;
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotif(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showNotif, showProfile]);

  const initials = (displayName || role || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <header className="h-16 bg-surface border-b border-border-subtle px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
      {/* Left: mobile trigger + breadcrumb */}
      <div className="flex items-center gap-3 min-w-0 shrink-0 max-w-[45%] md:max-w-[30%]">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-heading hover:bg-primary-soft shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm whitespace-nowrap truncate">
            <li className="text-muted truncate hidden sm:inline">{groupLabel}</li>
            <li className="text-muted/60 hidden sm:inline shrink-0" aria-hidden="true">
              <ChevronRight className="w-3.5 h-3.5" />
            </li>
            <li className="font-semibold text-heading truncate" aria-current="page">
              {pageLabel}
            </li>
          </ol>
        </nav>
      </div>

      {/* Center: rounded global search with Ctrl+K badge */}
      <div className="relative hidden md:flex items-center justify-center flex-1 max-w-md mx-auto">
        <div className="relative w-full">
          <Search
            className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search PR, PO, invoice, or page..."
            aria-label="Global search"
            className="w-full pl-10 pr-16 py-2 text-sm text-heading bg-canvas border border-border-subtle rounded-full placeholder:text-muted focus:outline-none focus:bg-surface focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
          <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium text-muted bg-surface border border-border-subtle rounded absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
            Ctrl+K
          </kbd>

          <AnimatePresence>
            {searchMatches.length > 0 && (
              <motion.div
                role="listbox"
                aria-label="Search results"
                variants={dropdownVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute top-full left-0 right-0 mt-1.5 bg-surface border border-border-subtle rounded-xl shadow-card-hover py-1.5 z-30 max-h-80 overflow-y-auto origin-top"
              >
                {searchMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onSelectSearch(m.route)}
                    className="w-full px-4 py-2 text-left hover:bg-primary-soft flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-medium text-heading truncate">{m.label}</span>
                    <span className="text-muted whitespace-nowrap shrink-0">{m.sub}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: calendar date, help, bell with wiggle, user profile dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <span className="hidden xl:inline-flex items-center gap-1.5 text-xs font-medium text-body tabular-nums whitespace-nowrap pr-2 border-r border-border-subtle">
          <Calendar className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
          <span>{dateFormatted}</span>
        </span>

        <button
          type="button"
          onClick={onOpenHelp}
          className={`p-2 rounded-lg ${
            activeRoute === 'help'
              ? 'text-primary bg-primary-soft'
              : 'text-muted hover:text-heading hover:bg-primary-soft'
          }`}
          aria-label="Open User Manual for this page"
          title="Help / User Manual"
        >
          <HelpCircle className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* Notifications bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotif((v) => !v);
              setShowProfile(false);
            }}
            aria-expanded={showNotif}
            aria-label={
              notifications.length > 0
                ? `Notifications (${notifications.length} action alerts)`
                : 'Notifications'
            }
            className="relative p-2 text-muted hover:text-heading hover:bg-primary-soft rounded-lg"
          >
            <Bell
              key={bellPulseKey}
              className={`w-4 h-4 ${bellPulseKey > 0 ? 'animate-bell-wiggle' : ''}`}
              aria-hidden="true"
            />
            {notifications.length > 0 && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-accent text-heading text-[10px] font-bold flex items-center justify-center tabular-nums">
                {notifications.length}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotif && (
              <motion.div
                variants={dropdownVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-surface border border-border-subtle rounded-xl shadow-card-hover p-3 z-30 origin-top-right"
              >
                <div className="flex items-center justify-between pb-2 px-1 border-b border-border-subtle">
                  <span className="text-xs font-semibold text-heading">Action Alerts</span>
                  <button
                    type="button"
                    onClick={() => setShowNotif(false)}
                    className="text-xs text-muted hover:text-heading"
                  >
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <p className="py-5 text-xs text-muted text-center">No active alerts.</p>
                ) : (
                  <div className="divide-y divide-border-subtle mt-1">
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={() => {
                          setShowNotif(false);
                          onSelectNotification(n.route);
                        }}
                        className="w-full px-1 py-2.5 text-left text-xs font-medium text-heading hover:text-primary"
                      >
                        {n.title}
                      </button>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User profile dropdown */}
        <div ref={profileRef} className="relative pl-2 border-l border-border-subtle">
          <button
            type="button"
            onClick={() => {
              setShowProfile((v) => !v);
              setShowNotif(false);
            }}
            aria-expanded={showProfile}
            aria-label="Account menu"
            className="flex items-center gap-2 py-1 px-1.5 rounded-lg hover:bg-primary-soft"
          >
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName || 'User avatar'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-border-subtle"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-accent text-heading text-xs font-bold flex items-center justify-center shrink-0">
                {initials || 'U'}
              </div>
            )}
            <div className="hidden lg:block text-left leading-tight max-w-[140px]">
              <div className="text-xs font-semibold text-heading truncate">
                {displayName || 'User'}
              </div>
              <div className="text-[11px] text-muted truncate">{role || '—'}</div>
            </div>
            <ChevronDown className="hidden lg:block w-3.5 h-3.5 text-muted" aria-hidden="true" />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                variants={dropdownVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute right-0 mt-2 w-60 bg-surface border border-border-subtle rounded-xl shadow-card-hover p-2 z-30 origin-top-right"
              >
                <div className="px-3 py-2 border-b border-border-subtle mb-1">
                  <div className="text-xs font-semibold text-heading truncate">
                    {displayName || 'User'}
                  </div>
                  {email && <div className="text-[11px] text-muted truncate mt-0.5">{email}</div>}
                  <div className="text-[11px] font-medium text-primary mt-1">{role || '—'}</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfile(false);
                    onOpenHelp();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-body hover:bg-primary-soft rounded-lg"
                >
                  <HelpCircle className="w-4 h-4 text-muted" aria-hidden="true" />
                  <span>Help / User Manual</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfile(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-status-red-text hover:bg-status-red-bg/70 rounded-lg"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
