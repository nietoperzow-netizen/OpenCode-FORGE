export type ThemeId = 'phosphor' | 'amber' | 'light';

export interface ThemePaletteMeta {
  id: ThemeId;
  name: string;
  description: string;
  isDark: boolean;
  swatches: {
    canvas: string;
    surface: string;
    agent: string;
    subagent: string;
  };
}

/**
 * 3 predefiniowane schematy kolorystyczne.
 * Wszystkie zmienne CSS są zdefiniowane w src/index.css pod [data-theme="..."].
 */
export const THEME_PALETTES: ThemePaletteMeta[] = [
  {
    id: 'phosphor',
    name: 'Cyberpunk Zielony Fosfor',
    description: 'Czerń CRT, fosforyzująca zieleń #00FF41 i miętowy HUD',
    isDark: true,
    swatches: {
      canvas: '#040705',
      surface: '#09110C',
      agent: '#00FF41',
      subagent: '#2CEAA3',
    },
  },
  {
    id: 'amber',
    name: 'Cyberpunk Bursztyn',
    description: 'Czerń taktyczna, bursztyn HUD #FFB000 i błękit sygnałowy',
    isDark: true,
    swatches: {
      canvas: '#080604',
      surface: '#120F0A',
      agent: '#FFB000',
      subagent: '#38BDF8',
    },
  },
  {
    id: 'light',
    name: 'Jasny Studio',
    description: 'Biel, chłodne szarości oraz kontrastowe akcenty robocze',
    isDark: false,
    swatches: {
      canvas: '#F4F5F7',
      surface: '#FFFFFF',
      agent: '#2563EB',
      subagent: '#0D9488',
    },
  },
];
