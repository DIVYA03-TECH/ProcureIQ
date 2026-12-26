import { theme } from '../theme.ts';
import type { NavRoute } from '../types/erp.ts';

const c = theme.colors.illustration;

export type IllustrationKey =
  | NavRoute
  | 'departments-team';

function SvgFrame({
  children,
  className = '',
  viewBox = '0 0 180 120',
}: {
  children: React.ReactNode;
  className?: string;
  viewBox?: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

/**
 * Unified flat-style inline SVG illustrations recoloured strictly by theme tokens.
 * No external images, no animation, always aria-hidden.
 */
export function PageIllustration({
  name,
  className = 'w-44 h-[116px]',
}: {
  name: IllustrationKey;
  className?: string;
}) {
  switch (name) {
    case 'dashboard':
      // Charts on a screen
      return (
        <SvgFrame className={className}>
          <rect x="26" y="18" width="128" height="78" rx="10" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="26" y="18" width="128" height="16" rx="10" fill={c.primaryLight} />
          <rect x="26" y="28" width="128" height="6" fill={c.primaryLight} />
          <circle cx="38" cy="26" r="2.5" fill={c.primary} />
          <circle cx="47" cy="26" r="2.5" fill={c.teal} />
          <circle cx="56" cy="26" r="2.5" fill={c.slate} />
          <rect x="42" y="64" width="12" height="22" rx="3" fill={c.primaryMid} />
          <rect x="60" y="52" width="12" height="34" rx="3" fill={c.primary} />
          <rect x="78" y="58" width="12" height="28" rx="3" fill={c.teal} />
          <path d="M104 72L116 58L128 63L140 46" stroke={c.primary} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="140" cy="46" r="4" fill={c.teal} />
          <rect x="78" y="96" width="24" height="8" rx="2" fill={c.slateLight} />
          <rect x="64" y="104" width="52" height="5" rx="2.5" fill={c.slate} opacity="0.3" />
        </SvgFrame>
      );

    case 'purchase-requests':
      // Clipboard checklist, cart and box
      return (
        <SvgFrame className={className}>
          <rect x="34" y="18" width="58" height="82" rx="8" fill={c.surface} stroke={c.primaryMid} strokeWidth="2" />
          <rect x="50" y="12" width="26" height="12" rx="4" fill={c.primary} />
          <circle cx="47" cy="40" r="4.5" fill={c.tealLight} />
          <path d="M44.5 40L46.3 41.8L49.5 38.4" stroke={c.teal} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="56" y="38" width="24" height="4" rx="2" fill={c.slateLight} />
          <circle cx="47" cy="57" r="4.5" fill={c.primaryLight} />
          <path d="M44.5 57L46.3 58.8L49.5 55.4" stroke={c.primary} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="56" y="55" width="24" height="4" rx="2" fill={c.slateLight} />
          <circle cx="47" cy="74" r="4.5" fill={c.slateLight} />
          <rect x="56" y="72" width="20" height="4" rx="2" fill={c.slateLight} />
          {/* Box */}
          <rect x="116" y="36" width="32" height="24" rx="4" fill={c.amberLight} stroke={c.amber} strokeWidth="1.8" />
          <path d="M116 44H148" stroke={c.amber} strokeWidth="1.5" />
          <rect x="128" y="36" width="8" height="12" fill={c.amber} opacity="0.25" />
          {/* Cart */}
          <path d="M84 54H94L102 88H142L150 62H96" stroke={c.primary} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill={c.primaryLight} fillOpacity="0.45" />
          <circle cx="108" cy="99" r="6" fill={c.primary} />
          <circle cx="136" cy="99" r="6" fill={c.teal} />
        </SvgFrame>
      );

    case 'approvals':
      // Document with a tick and stamp
      return (
        <SvgFrame className={className}>
          <rect x="42" y="16" width="66" height="86" rx="8" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="54" y="30" width="38" height="5" rx="2.5" fill={c.primaryLight} />
          <rect x="54" y="42" width="42" height="4" rx="2" fill={c.slateLight} />
          <rect x="54" y="52" width="34" height="4" rx="2" fill={c.slateLight} />
          <circle cx="64" cy="76" r="12" fill={c.greenLight} />
          <path d="M58 76L62.5 80.5L70.5 71.5" stroke={c.green} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          {/* Stamp */}
          <rect x="114" y="58" width="34" height="10" rx="3" fill={c.primary} />
          <rect x="125" y="38" width="12" height="22" rx="4" fill={c.primaryMid} />
          <circle cx="131" cy="34" r="9" fill={c.teal} />
          <rect x="110" y="74" width="42" height="6" rx="3" fill={c.tealLight} stroke={c.teal} strokeWidth="1.5" />
        </SvgFrame>
      );

    case 'purchase-orders':
      // Shopping bag with receipt and price tag
      return (
        <SvgFrame className={className}>
          <path d="M62 42V32C62 24.268 68.268 18 76 18C83.732 18 90 24.268 90 32V42" stroke={c.primary} strokeWidth="4" strokeLinecap="round" />
          <rect x="44" y="38" width="64" height="62" rx="10" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <rect x="58" y="56" width="36" height="5" rx="2.5" fill={c.primary} opacity="0.5" />
          <rect x="64" y="68" width="24" height="4" rx="2" fill={c.primary} opacity="0.35" />
          {/* Receipt */}
          <path d="M116 26H150V92L144 88L138 92L133 88L127 92L121 88L116 92V26Z" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="124" y="38" width="18" height="4" rx="2" fill={c.teal} />
          <rect x="124" y="48" width="14" height="3.5" rx="1.75" fill={c.slateLight} />
          <rect x="124" y="57" width="18" height="3.5" rx="1.75" fill={c.slateLight} />
          {/* Price tag */}
          <path d="M22 68L38 56H52V72L36 84L22 68Z" fill={c.tealLight} stroke={c.teal} strokeWidth="1.8" />
          <circle cx="44" cy="64" r="2.5" fill={c.teal} />
        </SvgFrame>
      );

    case 'vendors':
      // Storefront and handshake
      return (
        <SvgFrame className={className}>
          <rect x="30" y="42" width="76" height="56" rx="6" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <path d="M24 44L34 24H102L112 44H24Z" fill={c.primary} />
          <rect x="44" y="64" width="22" height="34" rx="3" fill={c.primaryLight} />
          <rect x="74" y="60" width="20" height="18" rx="3" fill={c.tealLight} />
          <rect x="36" y="44" width="14" height="8" rx="4" fill={c.surface} opacity="0.85" />
          <rect x="62" y="44" width="14" height="8" rx="4" fill={c.surface} opacity="0.85" />
          <rect x="88" y="44" width="14" height="8" rx="4" fill={c.surface} opacity="0.85" />
          {/* Handshake badge */}
          <circle cx="132" cy="72" r="24" fill={c.tealLight} stroke={c.teal} strokeWidth="2" />
          <path d="M118 72L126 64L134 72L146 64" stroke={c.teal} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M122 78L130 84L142 74" stroke={c.primary} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </SvgFrame>
      );

    case 'goods-receipts':
      // Open box and scanner
      return (
        <SvgFrame className={className}>
          <path d="M36 52L76 34L116 52L76 70L36 52Z" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" strokeLinejoin="round" />
          <path d="M36 52V86L76 104V70L36 52Z" fill={c.surface} stroke={c.primary} strokeWidth="2" strokeLinejoin="round" />
          <path d="M116 52V86L76 104V70L116 52Z" fill={c.primaryMid} fillOpacity="0.45" stroke={c.primary} strokeWidth="2" strokeLinejoin="round" />
          <path d="M36 52L22 38L62 22L76 34" fill={c.amberLight} stroke={c.amber} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M116 52L130 38L90 22L76 34" fill={c.amberLight} stroke={c.amber} strokeWidth="1.8" strokeLinejoin="round" />
          {/* Scanner */}
          <rect x="128" y="34" width="28" height="44" rx="7" fill={c.surface} stroke={c.teal} strokeWidth="2" />
          <line x1="134" y1="52" x2="150" y2="52" stroke={c.teal} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="134" y1="60" x2="150" y2="60" stroke={c.primaryMid} strokeWidth="2" strokeLinecap="round" />
          <circle cx="142" cy="42" r="3" fill={c.teal} />
        </SvgFrame>
      );

    case 'invoices':
      // Invoice paper with rupee symbol and magnifier
      return (
        <SvgFrame className={className}>
          <rect x="44" y="16" width="68" height="88" rx="8" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="56" y="28" width="26" height="6" rx="3" fill={c.primary} />
          <rect x="56" y="42" width="44" height="4" rx="2" fill={c.slateLight} />
          <rect x="56" y="52" width="38" height="4" rx="2" fill={c.slateLight} />
          {/* Rupee mark */}
          <path d="M58 68H76M58 75H76M66 68C71 68 73 71 73 74C73 77 70 80 64 80H58L71 92" stroke={c.teal} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Magnifier */}
          <circle cx="122" cy="64" r="22" fill={c.primaryLight} fillOpacity="0.65" stroke={c.primary} strokeWidth="3" />
          <path d="M138 80L152 94" stroke={c.primary} strokeWidth="5" strokeLinecap="round" />
          <path d="M114 64H130M122 56V72" stroke={c.teal} strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
        </SvgFrame>
      );

    case 'payments':
      // Wallet, card and coins
      return (
        <SvgFrame className={className}>
          <rect x="48" y="22" width="66" height="36" rx="7" fill={c.teal} />
          <rect x="48" y="31" width="66" height="8" fill={c.slateDark} opacity="0.25" />
          <rect x="34" y="42" width="90" height="58" rx="12" fill={c.primary} />
          <rect x="34" y="42" width="90" height="58" rx="12" stroke={c.primaryMid} strokeWidth="1.5" />
          <rect x="94" y="61" width="34" height="20" rx="6" fill={c.primaryLight} />
          <circle cx="106" cy="71" r="4" fill={c.primary} />
          {/* Coins */}
          <circle cx="140" cy="84" r="14" fill={c.amberLight} stroke={c.amber} strokeWidth="2" />
          <circle cx="140" cy="84" r="8" stroke={c.amber} strokeWidth="1.5" opacity="0.6" />
          <circle cx="148" cy="64" r="10" fill={c.amberLight} stroke={c.amber} strokeWidth="2" />
        </SvgFrame>
      );

    case 'workflow-tracker':
      // Connected steps ending in a flag
      return (
        <SvgFrame className={className}>
          <path d="M30 78C56 78 52 44 80 44C108 44 104 72 132 72" stroke={c.primaryMid} strokeWidth="3" strokeDasharray="5 5" />
          <circle cx="30" cy="78" r="10" fill={c.greenLight} stroke={c.green} strokeWidth="2.5" />
          <circle cx="80" cy="44" r="10" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" />
          <circle cx="132" cy="72" r="10" fill={c.tealLight} stroke={c.teal} strokeWidth="2.5" />
          {/* Flag */}
          <line x1="132" y1="72" x2="132" y2="26" stroke={c.primary} strokeWidth="3" strokeLinecap="round" />
          <path d="M132 26H158L151 36L158 46H132V26Z" fill={c.primary} />
        </SvgFrame>
      );

    case 'approval-monitoring':
      // Clock, document and tick
      return (
        <SvgFrame className={className}>
          <rect x="34" y="20" width="66" height="80" rx="8" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="46" y="34" width="38" height="4" rx="2" fill={c.slateLight} />
          <rect x="46" y="46" width="42" height="4" rx="2" fill={c.slateLight} />
          <circle cx="56" cy="72" r="9" fill={c.greenLight} />
          <path d="M52 72L55 75L61 68.5" stroke={c.green} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          {/* Clock */}
          <circle cx="118" cy="64" r="28" fill={c.primaryLight} stroke={c.primary} strokeWidth="3" />
          <path d="M118 48V64L129 70" stroke={c.primary} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="118" cy="64" r="3" fill={c.teal} />
        </SvgFrame>
      );

    case 'bottlenecks':
      // Funnel with warning marker
      return (
        <SvgFrame className={className}>
          <path d="M36 22H116L88 62V94L64 84V62L36 22Z" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="52" y="32" width="48" height="6" rx="3" fill={c.primary} opacity="0.4" />
          <rect x="62" y="45" width="28" height="6" rx="3" fill={c.teal} opacity="0.65" />
          {/* Warning triangle */}
          <path d="M134 48L158 90H110L134 48Z" fill={c.amberLight} stroke={c.amber} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="134" y1="63" x2="134" y2="75" stroke={c.amber} strokeWidth="3" strokeLinecap="round" />
          <circle cx="134" cy="82" r="2.2" fill={c.amber} />
        </SvgFrame>
      );

    case 'sla-monitoring':
      // Shield with clock
      return (
        <SvgFrame className={className}>
          <path d="M90 14L134 30V60C134 83 114 98 90 106C66 98 46 83 46 60V30L90 14Z" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="90" cy="58" r="20" fill={c.surface} stroke={c.teal} strokeWidth="2.5" />
          <path d="M90 46V58L99 63" stroke={c.teal} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </SvgFrame>
      );

    case 'copilot':
      // Robot with chat bubble
      return (
        <SvgFrame className={className}>
          <line x1="68" y1="32" x2="68" y2="20" stroke={c.primary} strokeWidth="3" strokeLinecap="round" />
          <circle cx="68" cy="18" r="5" fill={c.teal} />
          <rect x="38" y="34" width="60" height="50" rx="14" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" />
          <rect x="28" y="50" width="10" height="18" rx="4" fill={c.primary} />
          <rect x="98" y="50" width="10" height="18" rx="4" fill={c.primary} />
          <circle cx="56" cy="56" r="5.5" fill={c.primary} />
          <circle cx="80" cy="56" r="5.5" fill={c.primary} />
          <rect x="56" y="70" width="24" height="5" rx="2.5" fill={c.teal} />
          {/* Chat bubble */}
          <path d="M112 24H156C161 24 164 27 164 32V52C164 57 161 60 156 60H126L114 70V60H112C107 60 104 57 104 52V32C104 27 107 24 112 24Z" fill={c.surface} stroke={c.teal} strokeWidth="2" strokeLinejoin="round" />
          <rect x="116" y="37" width="36" height="4" rx="2" fill={c.primaryMid} />
          <rect x="116" y="47" width="24" height="4" rx="2" fill={c.slateLight} />
        </SvgFrame>
      );

    case 'kb-documents':
      // Folders and files
      return (
        <SvgFrame className={className}>
          <path d="M32 38C32 33 36 29 41 29H64L74 39H122C127 39 131 43 131 48V94C131 99 127 103 122 103H41C36 103 32 99 32 94V38Z" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <rect x="52" y="20" width="54" height="52" rx="6" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="64" y="32" width="30" height="4" rx="2" fill={c.teal} />
          <rect x="64" y="42" width="26" height="4" rx="2" fill={c.slateLight} />
          <path d="M38 56H140C145 56 148 60 146 65L136 96C134 100 130 103 126 103H41C36 103 32 99 32 94V62C32 58 35 56 38 56Z" fill={c.primary} fillOpacity="0.16" stroke={c.primary} strokeWidth="2" />
        </SvgFrame>
      );

    case 'kb-upload':
      // Cloud with upward arrow
      return (
        <SvgFrame className={className}>
          <path d="M52 84H128C142 84 152 74 152 60C152 48 143 38 131 37C126 23 113 14 97 14C78 14 62 28 60 47C45 48 34 59 34 72C34 79 42 84 52 84Z" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M90 104V52M90 52L74 68M90 52L106 68" stroke={c.primary} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </SvgFrame>
      );

    case 'kb-status':
      // Gears and progress ring
      return (
        <SvgFrame className={className}>
          <circle cx="90" cy="60" r="38" stroke={c.slateLight} strokeWidth="8" />
          <path d="M90 22A38 38 0 0 1 128 60A38 38 0 0 1 90 98" stroke={c.teal} strokeWidth="8" strokeLinecap="round" />
          <circle cx="90" cy="60" r="16" fill={c.primaryLight} stroke={c.primary} strokeWidth="3" />
          <circle cx="90" cy="60" r="6" fill={c.primary} />
          <path d="M90 36V44M90 76V84M66 60H74M106 60H114M73 43L79 49M101 71L107 77M107 43L101 49M79 71L73 77" stroke={c.primary} strokeWidth="3.5" strokeLinecap="round" />
        </SvgFrame>
      );

    case 'analytics-procurement':
      // Magnifier over bar chart
      return (
        <SvgFrame className={className}>
          <rect x="34" y="66" width="16" height="32" rx="4" fill={c.primaryMid} />
          <rect x="58" y="48" width="16" height="50" rx="4" fill={c.primary} />
          <rect x="82" y="34" width="16" height="64" rx="4" fill={c.teal} />
          <line x1="26" y1="98" x2="112" y2="98" stroke={c.slateLight} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="118" cy="56" r="24" fill={c.primaryLight} fillOpacity="0.65" stroke={c.primary} strokeWidth="3" />
          <path d="M135 73L152 90" stroke={c.primary} strokeWidth="5" strokeLinecap="round" />
        </SvgFrame>
      );

    case 'analytics-performance':
      // Speedometer
      return (
        <SvgFrame className={className}>
          <path d="M36 90A54 54 0 0 1 144 90" stroke={c.slateLight} strokeWidth="14" strokeLinecap="round" />
          <path d="M36 90A54 54 0 0 1 118 44" stroke={c.primary} strokeWidth="14" strokeLinecap="round" />
          <path d="M118 44A54 54 0 0 1 144 90" stroke={c.teal} strokeWidth="14" strokeLinecap="round" />
          <line x1="90" y1="90" x2="118" y2="56" stroke={c.slateDark} strokeWidth="4" strokeLinecap="round" />
          <circle cx="90" cy="90" r="9" fill={c.primary} />
          <circle cx="90" cy="90" r="4" fill={c.surface} />
        </SvgFrame>
      );

    case 'analytics-departments':
    case 'settings-departments':
    case 'departments-team':
      // Team with org chart
      return (
        <SvgFrame className={className}>
          <path d="M90 42V58M50 58H130M50 58V74M90 58V74M130 58V74" stroke={c.primaryMid} strokeWidth="2.5" strokeLinecap="round" />
          <rect x="68" y="16" width="44" height="26" rx="8" fill={c.primary} />
          <circle cx="90" cy="29" r="6" fill={c.surface} />
          <rect x="30" y="74" width="40" height="28" rx="8" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <circle cx="50" cy="88" r="5" fill={c.primary} />
          <rect x="70" y="74" width="40" height="28" rx="8" fill={c.tealLight} stroke={c.teal} strokeWidth="2" />
          <circle cx="90" cy="88" r="5" fill={c.teal} />
          <rect x="110" y="74" width="40" height="28" rx="8" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <circle cx="130" cy="88" r="5" fill={c.primary} />
        </SvgFrame>
      );

    case 'ai-insights':
      // Light bulb with sparkles
      return (
        <SvgFrame className={className}>
          <path d="M90 20C72 20 58 34 58 51C58 63 65 72 73 78V86H107V78C115 72 122 63 122 51C122 34 108 20 90 20Z" fill={c.amberLight} stroke={c.amber} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="75" y="88" width="30" height="7" rx="3.5" fill={c.primary} />
          <rect x="80" y="98" width="20" height="6" rx="3" fill={c.slate} opacity="0.5" />
          <path d="M90 60V46M83 52L90 46L97 52" stroke={c.amber} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Sparkles */}
          <path d="M40 30L42 36L48 38L42 40L40 46L38 40L32 38L38 36L40 30Z" fill={c.primary} />
          <path d="M140 26L142 31L147 33L142 35L140 40L138 35L133 33L138 31L140 26Z" fill={c.teal} />
          <circle cx="144" cy="64" r="3.5" fill={c.accent} />
        </SvgFrame>
      );

    case 'settings-users':
      // Two people with badge
      return (
        <SvgFrame className={className}>
          <circle cx="62" cy="40" r="14" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" />
          <path d="M36 94C36 77 48 66 62 66C76 66 88 77 88 94" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="106" cy="44" r="12" fill={c.tealLight} stroke={c.teal} strokeWidth="2.5" />
          <path d="M84 94C84 80 94 70 106 70C118 70 128 80 128 94" fill={c.tealLight} stroke={c.teal} strokeWidth="2.5" strokeLinecap="round" />
          {/* Badge */}
          <circle cx="140" cy="46" r="16" fill={c.primary} />
          <path d="M133 46L138 51L148 41" stroke={c.surface} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </SvgFrame>
      );

    case 'settings-employees':
      // ID card
      return (
        <SvgFrame className={className}>
          <rect x="78" y="12" width="24" height="16" rx="4" fill={c.primary} />
          <rect x="36" y="24" width="108" height="76" rx="12" fill={c.surface} stroke={c.primaryMid} strokeWidth="2.5" />
          <circle cx="68" cy="56" r="13" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <path d="M50 86C50 77 58 72 68 72C78 72 86 77 86 86" fill={c.tealLight} stroke={c.teal} strokeWidth="2" />
          <rect x="96" y="48" width="34" height="5" rx="2.5" fill={c.primary} />
          <rect x="96" y="60" width="26" height="4" rx="2" fill={c.slateLight} />
          <rect x="96" y="70" width="32" height="4" rx="2" fill={c.slateLight} />
        </SvgFrame>
      );

    case 'settings-products':
      // Stacked boxes with price tag
      return (
        <SvgFrame className={className}>
          <rect x="34" y="62" width="44" height="36" rx="6" fill={c.primaryLight} stroke={c.primary} strokeWidth="2" />
          <rect x="82" y="62" width="44" height="36" rx="6" fill={c.tealLight} stroke={c.teal} strokeWidth="2" />
          <rect x="58" y="26" width="44" height="36" rx="6" fill={c.surface} stroke={c.primary} strokeWidth="2" />
          <path d="M58 38H102" stroke={c.primaryMid} strokeWidth="2" />
          <path d="M128 32L144 22H158V38L142 48L128 32Z" fill={c.amberLight} stroke={c.amber} strokeWidth="2" />
          <circle cx="150" cy="30" r="2.5" fill={c.amber} />
        </SvgFrame>
      );

    case 'settings-rules':
      // Gear with sliders
      return (
        <SvgFrame className={className}>
          <circle cx="60" cy="60" r="20" fill={c.primaryLight} stroke={c.primary} strokeWidth="3" />
          <circle cx="60" cy="60" r="8" fill={c.surface} stroke={c.primary} strokeWidth="2.5" />
          <path d="M60 32V40M60 80V88M32 60H40M80 60H88M40 40L46 46M74 74L80 80M80 40L74 46M46 74L40 80" stroke={c.primary} strokeWidth="4" strokeLinecap="round" />
          {/* Sliders */}
          <line x1="104" y1="38" x2="154" y2="38" stroke={c.slateLight} strokeWidth="4" strokeLinecap="round" />
          <circle cx="122" cy="38" r="6" fill={c.primary} />
          <line x1="104" y1="60" x2="154" y2="60" stroke={c.slateLight} strokeWidth="4" strokeLinecap="round" />
          <circle cx="140" cy="60" r="6" fill={c.teal} />
          <line x1="104" y1="82" x2="154" y2="82" stroke={c.slateLight} strokeWidth="4" strokeLinecap="round" />
          <circle cx="116" cy="82" r="6" fill={c.accent} />
        </SvgFrame>
      );

    case 'settings-imports':
      // Spreadsheet with arrow into database
      return (
        <SvgFrame className={className}>
          <rect x="26" y="24" width="54" height="72" rx="8" fill={c.surface} stroke={c.primary} strokeWidth="2" />
          <rect x="26" y="24" width="54" height="16" rx="8" fill={c.primaryLight} />
          <line x1="44" y1="40" x2="44" y2="96" stroke={c.slateLight} strokeWidth="1.5" />
          <line x1="26" y1="58" x2="80" y2="58" stroke={c.slateLight} strokeWidth="1.5" />
          <line x1="26" y1="76" x2="80" y2="76" stroke={c.slateLight} strokeWidth="1.5" />
          {/* Arrow */}
          <path d="M86 60H108M100 52L108 60L100 68" stroke={c.teal} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Database */}
          <ellipse cx="136" cy="36" rx="22" ry="9" fill={c.tealLight} stroke={c.teal} strokeWidth="2" />
          <path d="M114 36V84C114 89 124 93 136 93C148 93 158 89 158 84V36" fill={c.tealLight} fillOpacity="0.45" stroke={c.teal} strokeWidth="2" />
          <path d="M114 60C114 65 124 69 136 69C148 69 158 65 158 60" stroke={c.teal} strokeWidth="2" />
        </SvgFrame>
      );

    case 'settings-audit':
      // Document with clock and magnifier
      return (
        <SvgFrame className={className}>
          <rect x="38" y="18" width="66" height="84" rx="8" fill={c.surface} stroke={c.slateLight} strokeWidth="2" />
          <rect x="50" y="32" width="38" height="4" rx="2" fill={c.primary} />
          <rect x="50" y="44" width="42" height="4" rx="2" fill={c.slateLight} />
          <rect x="50" y="56" width="34" height="4" rx="2" fill={c.slateLight} />
          <circle cx="118" cy="64" r="24" fill={c.primaryLight} stroke={c.primary} strokeWidth="2.8" />
          <path d="M118 52V64L127 69" stroke={c.teal} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M135 81L150 96" stroke={c.primary} strokeWidth="5" strokeLinecap="round" />
        </SvgFrame>
      );

    case 'help':
    default:
      // Open book with question mark
      return (
        <SvgFrame className={className}>
          <path d="M90 32C78 24 54 24 34 32V92C54 84 78 84 90 94C102 84 126 84 146 92V32C126 24 102 24 90 32Z" fill={c.surface} stroke={c.primary} strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="90" y1="32" x2="90" y2="94" stroke={c.primaryMid} strokeWidth="2.5" />
          <rect x="48" y="48" width="28" height="4" rx="2" fill={c.slateLight} />
          <rect x="48" y="58" width="22" height="4" rx="2" fill={c.slateLight} />
          <circle cx="118" cy="58" r="14" fill={c.primaryLight} />
          <path d="M113 54C113 51 115.2 49 118 49C120.8 49 123 51 123 53.5C123 56 118 57 118 60" stroke={c.primary} strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="118" cy="65.5" r="1.8" fill={c.primary} />
        </SvgFrame>
      );
  }
}
