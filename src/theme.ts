export const theme = {
  colors: {
    // Brand 5-colour Stormy Teal palette
    stormyTeal: '#006d77',
    pearlAqua: '#83c5be',
    aliceBlue: '#edf6f9',
    almondSilk: '#ffddd2',
    tangerineDream: '#e29578',

    // Sidebar (Stormy Teal)
    sidebarBg: '#006d77',
    sidebarText: '#edf6f9',
    sidebarMuted: '#ffddd2',
    sidebarHover: 'rgba(237, 246, 249, 0.12)',
    sidebarBorder: 'rgba(237, 246, 249, 0.16)',
    sidebarActiveBg: '#edf6f9',
    sidebarActiveText: '#006d77',
    sidebarActiveBar: '#e29578',

    // Brand & Actions
    primary: '#006d77',
    primaryHover: '#005861',
    primarySoft: '#e3eef0',
    primarySoftBorder: '#cfe3e6',
    accent: '#e29578',
    accentSoft: '#ffddd2',
    accentSoftBorder: '#e29578',
    aqua: '#83c5be',
    aquaSoft: '#e3eef0',
    accentTeal: '#006d77',
    accentTealSoft: '#e3eef0',

    // Surfaces & Borders
    pageBg: '#edf6f9',
    cardBg: '#FFFFFF',
    subtleBg: '#e3eef0',
    pillBg: '#e3eef0',
    border: '#cfe3e6',
    borderStrong: '#83c5be',
    heroFrom: '#edf6f9',
    heroTo: '#ffddd2',

    // Text (WCAG AA contrast; never white on #e29578 or #83c5be)
    heading: '#0b3c42',
    body: '#334155',
    muted: '#64748B',
    onAccent: '#0b3c42',

    // Hero gradient
    heroGradient: 'linear-gradient(120deg, #edf6f9 0%, #ffddd2 100%)',

    // Status Badges (soft tinted bg + dark text + explicit text label)
    status: {
      grey: { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' },
      amber: { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A' },
      green: { bg: '#DCFCE7', text: '#166534', border: '#BBF7D0' },
      orange: { bg: '#FFEDD5', text: '#C2410C', border: '#FED7AA' },
      red: { bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
      teal: { bg: '#e3eef0', text: '#006d77', border: '#83c5be' },
      warm: { bg: '#ffddd2', text: '#0b3c42', border: '#e29578' },
    },

    // Chart series colours in exact Stormy Teal order
    charts: ['#006d77', '#e29578', '#83c5be', '#0b3c42', '#64748B'] as const,

    // Illustration tokens — strictly the 5 brand colours + white ONLY
    illustration: {
      primary: '#006d77',
      primaryLight: '#edf6f9',
      primaryMid: '#83c5be',
      teal: '#83c5be',
      tealLight: '#edf6f9',
      accent: '#e29578',
      accentLight: '#ffddd2',
      warm: '#ffddd2',
      slate: '#83c5be',
      slateLight: '#edf6f9',
      slateDark: '#006d77',
      surface: '#FFFFFF',
      amber: '#e29578',
      amberLight: '#ffddd2',
      green: '#006d77',
      greenLight: '#83c5be',
    },
  },
  radius: {
    card: '12px',
  },
  font: {
    sans: '"Inter", system-ui, -apple-system, sans-serif',
    mono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
} as const;

export const CHART_PALETTE = theme.colors.charts;
