import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { motionTokens } from '../motion.tsx';
import type { NavRoute } from '../types/erp.ts';
import { Logo } from './Logo.tsx';

export interface SidebarNavItem {
  id: NavRoute;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface SidebarProps {
  groups: Array<[string, SidebarNavItem[]]>;
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  displayName?: string;
  role?: string;
  photoURL?: string | null;
  onLogout: () => void;
}

export function Sidebar({
  groups,
  activeRoute,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
  displayName,
  role,
  photoURL,
  onLogout,
}: SidebarProps) {
  const [closedGroups, setClosedGroups] = useState<Record<string, boolean>>({});

  const toggleGroup = (group: string) => {
    setClosedGroups((prev) => ({ ...prev, [group]: !prev[group] }));
  };

  const initials = (displayName || role || 'U')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionTokens.duration.fast }}
            className="fixed inset-0 z-30 bg-sidebar/60 backdrop-blur-[1px] lg:hidden"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      <motion.aside
        aria-label="Primary navigation"
        animate={{ width: collapsed ? 76 : 256 }}
        transition={motionTokens.spring.sidebar}
        className={`fixed inset-y-0 left-0 z-40 h-[100dvh] bg-sidebar text-sidebar-text flex flex-col shrink-0 transition-transform duration-200 lg:relative lg:translate-x-0 max-lg:!w-64 ${
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Top brand bar: Logo (PQ Alice Blue square + ProcureIQ) + collapse chevron */}
        <div
          className={`h-16 border-b border-white/15 flex items-center shrink-0 ${
            collapsed ? 'lg:justify-center lg:px-2 px-4 justify-between' : 'px-4 justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="flex items-center text-left rounded-lg min-w-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-text/80"
            title="ProcureIQ — AI-powered Procure-to-Pay"
          >
            <Logo
              variant="full"
              size="sm"
              tone="dark"
              labelClassName={collapsed ? 'lg:hidden' : ''}
            />
          </button>

          {/* Desktop top-right collapse chevron */}
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:inline-flex items-center justify-center p-1.5 rounded-lg text-sidebar-muted hover:text-sidebar-text hover:bg-white/10 shrink-0 ${
              collapsed
                ? 'absolute -right-3 top-5 w-6 h-6 rounded-full bg-sidebar border border-sidebar-text/30 shadow-sm text-sidebar-text z-20'
                : ''
            }`}
          >
            {collapsed ? (
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-sidebar-text hover:text-white hover:bg-white/10"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable navigation groups */}
        <nav className="flex-1 min-h-0 overflow-y-auto sidebar-scroll py-4 px-3 space-y-4">
          {groups.map(([group, items]) => {
            const isOpen = collapsed || !closedGroups[group];
            return (
              <div key={group}>
                {!collapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group)}
                    aria-expanded={isOpen}
                    className="w-full px-3 mb-1.5 flex items-center justify-between text-[11px] font-semibold tracking-wide text-sidebar-muted hover:text-sidebar-text rounded-md py-0.5"
                  >
                    <span className="truncate">{group}</span>
                    <ChevronDown
                      className={`w-3 h-3 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ) : (
                  <div className="sr-only">{group}</div>
                )}

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: motionTokens.duration.base, ease: motionTokens.ease.out }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-0.5">
                        {items.map((item) => {
                          const Icon = item.icon;
                          const active = activeRoute === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onNavigate(item.id)}
                              aria-current={active ? 'page' : undefined}
                              title={collapsed ? item.label : undefined}
                              className={`relative w-full flex items-center gap-2.5 py-2 text-[13px] font-medium whitespace-nowrap rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-text/80 ${
                                collapsed ? 'lg:justify-center lg:px-2 px-3' : 'px-3'
                              } ${
                                active
                                  ? 'text-sidebar-active-text font-semibold'
                                  : 'text-sidebar-text hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              {active && (
                                <motion.span
                                  layoutId="sidebar-active-pill"
                                  transition={motionTokens.spring.pill}
                                  className="absolute inset-0 rounded-lg bg-sidebar-active border-l-4 border-l-sidebar-bar shadow-sm"
                                  aria-hidden="true"
                                />
                              )}
                              <Icon className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />
                              <span className={`relative z-10 truncate ${collapsed ? 'lg:hidden' : ''}`}>
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Pinned bottom controls */}
        <div className="p-3 border-t border-white/15 shrink-0 space-y-1.5 bg-sidebar">
          <button
            type="button"
            onClick={() => onNavigate('help')}
            aria-current={activeRoute === 'help' ? 'page' : undefined}
            title={collapsed ? 'Help / User Manual' : undefined}
            className={`relative w-full flex items-center gap-2.5 py-2 text-[13px] font-medium whitespace-nowrap rounded-lg overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-text/80 ${
              collapsed ? 'lg:justify-center lg:px-2 px-3' : 'px-3'
            } ${
              activeRoute === 'help'
                ? 'text-sidebar-active-text font-semibold'
                : 'text-sidebar-text hover:text-white hover:bg-white/10'
            }`}
          >
            {activeRoute === 'help' && (
              <motion.span
                layoutId="sidebar-active-pill"
                transition={motionTokens.spring.pill}
                className="absolute inset-0 rounded-lg bg-sidebar-active border-l-4 border-l-sidebar-bar shadow-sm"
                aria-hidden="true"
              />
            )}
            <HelpCircle className="relative z-10 w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={`relative z-10 truncate ${collapsed ? 'lg:hidden' : ''}`}>
              Help / User Manual
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={`hidden lg:flex w-full items-center gap-2.5 py-2 rounded-lg text-xs font-medium text-sidebar-text hover:text-white hover:bg-white/10 ${
              collapsed ? 'justify-center px-2' : 'px-3'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>

          {/* Real user card */}
          <div
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 ${
              collapsed ? 'lg:justify-center lg:p-1.5' : ''
            }`}
            title={collapsed ? `${displayName || 'User'} · ${role || ''}` : undefined}
          >
            {photoURL ? (
              <img
                src={photoURL}
                alt={displayName || 'User avatar'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0 border border-sidebar-bar"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-accent text-heading text-xs font-bold flex items-center justify-center shrink-0">
                {initials || 'U'}
              </div>
            )}
            <div className={`min-w-0 flex-1 ${collapsed ? 'lg:hidden' : ''}`}>
              <div className="text-xs font-semibold text-sidebar-text truncate">
                {displayName || 'User'}
              </div>
              <div className="text-[11px] text-sidebar-muted truncate">{role || '—'}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title={collapsed ? 'Sign out' : undefined}
            className={`w-full flex items-center gap-2.5 py-2 rounded-lg text-xs font-medium text-sidebar-text hover:text-white hover:bg-white/10 ${
              collapsed ? 'lg:justify-center lg:px-2 px-3' : 'px-3'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className={collapsed ? 'lg:hidden' : ''}>Sign out</span>
          </button>
        </div>
      </motion.aside>
    </>
  );
}
