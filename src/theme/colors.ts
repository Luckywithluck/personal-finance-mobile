// src/theme/colors.ts
// Centralized color palette — supports dark & light mode with glass layers.

export const palette = {
  // Mint / teal (primary accent — matches reference hero card)
  mint300: '#6EECD4',
  mint400: '#4CD9AC',
  mint500: '#2BC48A',
  mint600: '#1EA874',
  teal400: '#38BFA1',
  teal500: '#1EA896',

  // Coral (expense / negative)
  coral300: '#FFBAB2',
  coral400: '#FF8A80',
  coral500: '#F05C52',

  // Lavender (income / pastel card)
  lavender300: '#C9C3F5',
  lavender400: '#A99EEF',
  lavender500: '#7C6EE3',

  // Peach (savings / goal card)
  peach300: '#FFD8B2',
  peach400: '#FFBE84',
  peach500: '#F59E0B',

  // Neutrals — light side
  gray50:  '#F9FAFB',
  gray100: '#F3F4F6',
  gray150: '#EEEFF2',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',
  gray950: '#030712',

  // Neutrals — dark side (keep for dark mode)
  gray850: '#161b27',
  gray750: '#243044',

  white: '#ffffff',
  black: '#000000',
  transparent: 'transparent',
} as const;

export type ThemeColors = {
  background: string;
  backgroundSecondary: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentLight: string;
  income: string;
  expense: string;
  warning: string;
  glassBackground: string;
  glassBorder: string;
  cardBackground: string;
  inputBackground: string;
  shadow: string;
  tabBar: string;
  tabBarBorder: string;
  // Pastel card tints for transaction list
  cardTintA: string;
  cardTintB: string;
  cardTintC: string;
};

// ── Light theme — matches reference design ──────────────────────────────────
export const lightColors: ThemeColors = {
  background:          '#F7F7F9',   // near-white page bg
  backgroundSecondary: '#EFEFF3',
  surface:             '#FFFFFF',
  surfaceElevated:     '#FFFFFF',
  border:              'rgba(0,0,0,0.07)',
  borderSubtle:        'rgba(0,0,0,0.04)',
  text:                '#1A1A2E',
  textSecondary:       '#5A5A78',
  textMuted:           '#9898B0',
  accent:              palette.mint400,   // #4CD9AC — hero card and CTA
  accentLight:         palette.mint300,
  income:              '#059669',   // Crisp financial emerald (high contrast in light mode)
  expense:             '#DC2626',   // Crisp financial red (balanced high contrast in light mode)
  warning:             palette.peach500,
  glassBackground:     'rgba(255,255,255,0.80)',
  glassBorder:         'rgba(76,217,172,0.18)',
  cardBackground:      '#FFFFFF',
  inputBackground:     'rgba(0,0,0,0.04)',
  shadow:              'rgba(0,0,0,0.08)',
  tabBar:              '#FFFFFF',
  tabBarBorder:        'rgba(0,0,0,0.06)',
  // Pastel card row tints (alternating)
  cardTintA:           '#FDDFD9',   // soft coral / salmon
  cardTintB:           '#DDD8F9',   // soft lavender
  cardTintC:           '#D9F3EC',   // soft mint
};

// ── Dark theme — Pure Noir Pitch Black (OLED deliberate craft) ──────────────
export const darkColors: ThemeColors = {
  background:          '#000000',   // True pitch black OLED
  backgroundSecondary: '#08080A',   // Deepest sublevel
  surface:             '#0E0E10',   // Primary card & container surface
  surfaceElevated:     '#16161A',   // Secondary elevated elements, inputs, keys
  border:              'rgba(255,255,255,0.08)', // Crisp hairline border
  borderSubtle:        'rgba(255,255,255,0.04)', // Hairline divider between rows
  text:                '#EDEDED',   // High-contrast legible off-white (unslop token)
  textSecondary:       '#A1A1A6',   // Clearly readable secondary text
  textMuted:           '#70707B',   // Captions, limits, timestamps (>4.5:1 on black)
  accent:              palette.mint400, // #4CD9AC
  accentLight:         palette.mint300,
  income:              '#4CC38A',   // Restrained financial positive green (unslop token)
  expense:             '#E5484D',   // Restrained financial negative coral (unslop token)
  warning:             '#F59E0B',   // Warm amber
  glassBackground:     'rgba(14,14,16,0.92)', // Obsidian glass (no purple/blue tint)
  glassBorder:         'rgba(255,255,255,0.08)',
  cardBackground:      '#0E0E10',   // Flat card surface (no muddy opacity tints)
  inputBackground:     'rgba(255,255,255,0.05)',
  shadow:              '#000000',
  tabBar:              'rgba(8,8,10,0.94)',
  tabBarBorder:        'rgba(255,255,255,0.07)',
  // No muddy tinted cards in dark mode — consistent quiet obsidian surfaces
  cardTintA:           '#0E0E10',
  cardTintB:           '#0E0E10',
  cardTintC:           '#0E0E10',
};
