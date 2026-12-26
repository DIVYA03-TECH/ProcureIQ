export interface LogoProps {
  /** 'icon' renders only the PQ badge; 'full' renders the badge plus the ProcureIQ wordmark. */
  variant?: 'icon' | 'full';
  size?: 'sm' | 'md' | 'lg';
  /** 'dark' is for dark teal surfaces (sidebar, login left panel); 'light' is for white/light surfaces. */
  tone?: 'dark' | 'light';
  /** Optionally display the product tagline underneath the wordmark when variant="full". */
  showTagline?: boolean;
  /** Optional responsive utility class to hide the text label (e.g. collapsed sidebar). */
  labelClassName?: string;
  className?: string;
}

const BADGE_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'w-8 h-8 rounded-lg text-xs border-2',
  md: 'w-9 h-9 rounded-lg text-[13px] border-2',
  lg: 'w-10 h-10 rounded-xl text-sm border-2',
};

const WORDMARK_SIZE: Record<NonNullable<LogoProps['size']>, string> = {
  sm: 'text-[15px]',
  md: 'text-base',
  lg: 'text-xl',
};

export function Logo({
  variant = 'full',
  size = 'md',
  tone = 'dark',
  showTagline = false,
  labelClassName = '',
  className = '',
}: LogoProps) {
  const textColor = tone === 'dark' ? 'text-sidebar-text' : 'text-heading';
  const taglineColor = tone === 'dark' ? 'text-sidebar-muted' : 'text-muted';

  return (
    <span className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <span
        aria-hidden={variant === 'full'}
        className={`relative overflow-hidden inline-flex items-center justify-center bg-canvas border-accent text-primary font-display font-bold tracking-tight shrink-0 select-none shadow-sm logo-shimmer ${BADGE_SIZE[size]}`}
      >
        PQ
      </span>
      {variant === 'icon' && <span className="sr-only">ProcureIQ</span>}
      {variant === 'full' && (
        <span className={`min-w-0 flex flex-col leading-tight ${labelClassName}`}>
          <span className={`font-display font-semibold tracking-tight whitespace-nowrap truncate ${WORDMARK_SIZE[size]} ${textColor}`}>
            ProcureIQ
          </span>
          {showTagline && (
            <span className={`text-xs font-normal whitespace-nowrap truncate mt-0.5 ${taglineColor}`}>
              AI-powered Procure-to-Pay
            </span>
          )}
        </span>
      )}
    </span>
  );
}
