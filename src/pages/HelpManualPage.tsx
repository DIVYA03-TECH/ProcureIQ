import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { MarkdownViewer } from '../components/MarkdownViewer.tsx';
import { PageLayout } from '../components/PageLayout.tsx';
import { StatTile } from '../components/StatTile.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  getOrderedTopicsForRole,
  type ManualTopic,
} from '../data/manualTopics.ts';

function stripMarkdown(md: string): string {
  return md
    .replace(/^#{1,3}\s+/gm, '')
    .replace(/[*`>|]/g, ' ')
    .replace(/---+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getSnippet(content: string, query: string): string {
  const plain = stripMarkdown(content);
  const idx = plain.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return plain.slice(0, 130);
  const start = Math.max(0, idx - 45);
  const end = Math.min(plain.length, idx + query.length + 85);
  return `${start > 0 ? '…' : ''}${plain.slice(start, end)}${end < plain.length ? '…' : ''}`;
}

interface HelpManualPageProps {
  initialTopicId?: string;
  onTopicChange?: (topicId: string) => void;
}

export function HelpManualPage({
  initialTopicId,
  onTopicChange,
}: HelpManualPageProps) {
  const { profile } = useAuth();
  const role = profile?.role ?? 'Employee';

  const { recommended, more, all } = useMemo(
    () => getOrderedTopicsForRole(role),
    [role]
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialTopicId && all.some((t) => t.id === initialTopicId)
      ? initialTopicId
      : all[0].id
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileListOpen, setMobileListOpen] = useState(false);

  useEffect(() => {
    if (initialTopicId && all.some((t) => t.id === initialTopicId)) {
      setSelectedId(initialTopicId);
      setSearchQuery('');
    }
  }, [initialTopicId, all]);

  const selectTopic = (id: string) => {
    setSelectedId(id);
    setMobileListOpen(false);
    setSearchQuery('');
    onTopicChange?.(id);
  };

  const trimmedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!trimmedQuery) return [];
    return all
      .filter((topic) => {
        const haystack = `${topic.title} ${topic.summary} ${stripMarkdown(topic.content)}`.toLowerCase();
        return haystack.includes(trimmedQuery);
      })
      .map((topic) => ({
        topic,
        snippet: getSnippet(topic.content, trimmedQuery),
      }));
  }, [all, trimmedQuery]);

  const activeIndex = Math.max(
    0,
    all.findIndex((t) => t.id === selectedId)
  );
  const activeTopic: ManualTopic = all[activeIndex] ?? all[0];
  const prevTopic = activeIndex > 0 ? all[activeIndex - 1] : null;
  const nextTopic = activeIndex < all.length - 1 ? all[activeIndex + 1] : null;
  const isRecommended = recommended.some((t) => t.id === activeTopic.id);

  const renderTopicButton = (topic: ManualTopic) => {
    const active = topic.id === activeTopic.id && !trimmedQuery;
    return (
      <button
        key={topic.id}
        type="button"
        onClick={() => selectTopic(topic.id)}
        className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors ${
          active
            ? 'bg-primary text-white font-semibold'
            : 'text-body hover:bg-canvas'
        }`}
      >
        <div className="truncate">{topic.title}</div>
      </button>
    );
  };

  return (
    <PageLayout
      hero={{
        title: 'Help / User Manual',
        description: `Step-by-step guides tailored to how ProcureIQ works, ordered first for your role (${role}).`,
        illustration: 'help',
        rightSlot: (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search manual topics or errors..."
                aria-label="Search User Manual"
                className="w-full pl-9 pr-8 py-2 text-sm bg-white border border-border-strong rounded-lg focus:outline-none focus:border-primary"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-heading"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileListOpen((v) => !v)}
              className="lg:hidden inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-heading bg-white border border-border-strong rounded-lg hover:bg-primary-soft whitespace-nowrap"
            >
              Topics
              {mobileListOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        ),
      }}
      tiles={
        <>
          <StatTile label="Total Topics" value={all.length} hint="Complete guide" tone="teal" icon={BookOpen} />
          <StatTile label="Recommended" value={recommended.length} hint={`For ${role}`} tone="teal" icon={Sparkles} />
          <StatTile label="Current Topic" value={`${activeIndex + 1} / ${all.length}`} hint="Reading progress" tone="warm" icon={BookOpen} />
          <StatTile label="Your Role" value={role} hint="Filtered guidance" tone="green" icon={ShieldCheck} />
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <aside
          className={`lg:col-span-3 card-surface p-3 space-y-4 lg:sticky lg:top-4 ${
            mobileListOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-accent-teal">
              Recommended for {role}
            </div>
            <nav aria-label="Recommended manual topics" className="space-y-0.5">
              {recommended.map(renderTopicButton)}
            </nav>
          </div>

          {more.length > 0 && (
            <div className="pt-3 border-t border-border-subtle">
              <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                More topics
              </div>
              <nav aria-label="More manual topics" className="space-y-0.5">
                {more.map(renderTopicButton)}
              </nav>
            </div>
          )}
        </aside>

        <section className="lg:col-span-9 card-surface p-5 sm:p-6 min-w-0">
          {trimmedQuery ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-border-subtle">
                <h3 className="text-sm font-semibold text-heading">
                  Search results for &ldquo;{searchQuery.trim()}&rdquo; ({searchResults.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Clear search
                </button>
              </div>

              {searchResults.length === 0 ? (
                <div className="py-10 text-center space-y-1">
                  <p className="text-sm font-semibold text-heading">No matching topics found</p>
                  <p className="text-xs text-muted">
                    Try a shorter keyword like &ldquo;invoice&rdquo;, &ldquo;SLA&rdquo;, &ldquo;approval&rdquo;, or &ldquo;PDF&rdquo;.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-border-subtle">
                  {searchResults.map(({ topic, snippet }) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => selectTopic(topic.id)}
                      className="w-full py-3.5 text-left hover:bg-canvas px-3 rounded-lg transition-colors"
                    >
                      <div className="text-sm font-semibold text-primary">{topic.title}</div>
                      <div className="text-xs text-muted mt-1 leading-relaxed">{snippet}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-border-subtle text-xs text-muted">
                <span>
                  Topic {activeIndex + 1} of {all.length}
                </span>
                {isRecommended && (
                  <StatusBadge status="Approved" tone="teal" label={`Recommended for ${role}`} />
                )}
              </div>

              <MarkdownViewer content={activeTopic.content} />

              <div className="mt-8 pt-4 border-t border-border-subtle flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                {prevTopic ? (
                  <button
                    type="button"
                    onClick={() => selectTopic(prevTopic.id)}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 text-left text-xs border border-border-subtle rounded-xl hover:border-primary hover:bg-primary-soft transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted">Previous</div>
                      <div className="font-semibold text-heading truncate">{prevTopic.title}</div>
                    </div>
                  </button>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextTopic ? (
                  <button
                    type="button"
                    onClick={() => selectTopic(nextTopic.id)}
                    className="inline-flex items-center justify-end gap-2 px-3.5 py-2.5 text-right text-xs border border-border-subtle rounded-xl hover:border-primary hover:bg-primary-soft transition-colors sm:ml-auto"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-muted">Next</div>
                      <div className="font-semibold text-heading truncate">{nextTopic.title}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
    </PageLayout>
  );
}
