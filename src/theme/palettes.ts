import type { TeamZoneColorId } from '../types/schema';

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

export interface TeamZoneColorTokens {
  id: TeamZoneColorId;
  label: string;
  accent: string;
  borderColor: string;
  surfaceBg: string;
  headerBg: string;
  badgeBg: string;
}

export const TEAM_ZONE_COLOR_IDS: TeamZoneColorId[] = [
  'phosphor',
  'emerald',
  'cyan',
  'amber',
  'rose',
  'slate',
];

const TEAM_ZONE_THEME_PALETTES: Record<
  ThemeId,
  Record<TeamZoneColorId, Omit<TeamZoneColorTokens, 'id'>>
> = {
  phosphor: {
    phosphor: {
      label: 'Fosfor',
      accent: '#00FF41',
      borderColor: 'rgba(0, 255, 65, 0.45)',
      surfaceBg: 'rgba(0, 255, 65, 0.045)',
      headerBg: 'rgba(9, 24, 14, 0.92)',
      badgeBg: 'rgba(0, 255, 65, 0.14)',
    },
    emerald: {
      label: 'Szmaragd',
      accent: '#2CEAA3',
      borderColor: 'rgba(44, 234, 163, 0.45)',
      surfaceBg: 'rgba(44, 234, 163, 0.045)',
      headerBg: 'rgba(8, 23, 19, 0.92)',
      badgeBg: 'rgba(44, 234, 163, 0.14)',
    },
    cyan: {
      label: 'Cyjan',
      accent: '#00E5FF',
      borderColor: 'rgba(0, 229, 255, 0.45)',
      surfaceBg: 'rgba(0, 229, 255, 0.045)',
      headerBg: 'rgba(7, 21, 26, 0.92)',
      badgeBg: 'rgba(0, 229, 255, 0.14)',
    },
    amber: {
      label: 'Bursztyn',
      accent: '#F3E600',
      borderColor: 'rgba(243, 230, 0, 0.44)',
      surfaceBg: 'rgba(243, 230, 0, 0.04)',
      headerBg: 'rgba(22, 21, 7, 0.92)',
      badgeBg: 'rgba(243, 230, 0, 0.14)',
    },
    rose: {
      label: 'Karmazyn',
      accent: '#FF3355',
      borderColor: 'rgba(255, 51, 85, 0.46)',
      surfaceBg: 'rgba(255, 51, 85, 0.045)',
      headerBg: 'rgba(26, 9, 14, 0.92)',
      badgeBg: 'rgba(255, 51, 85, 0.15)',
    },
    slate: {
      label: 'Stal',
      accent: '#94A3B8',
      borderColor: 'rgba(148, 163, 184, 0.42)',
      surfaceBg: 'rgba(148, 163, 184, 0.05)',
      headerBg: 'rgba(15, 22, 20, 0.92)',
      badgeBg: 'rgba(148, 163, 184, 0.15)',
    },
  },
  amber: {
    phosphor: {
      label: 'Zieleń',
      accent: '#34D399',
      borderColor: 'rgba(52, 211, 153, 0.45)',
      surfaceBg: 'rgba(52, 211, 153, 0.045)',
      headerBg: 'rgba(12, 22, 17, 0.92)',
      badgeBg: 'rgba(52, 211, 153, 0.14)',
    },
    emerald: {
      label: 'Szmaragd',
      accent: '#2DD4BF',
      borderColor: 'rgba(45, 212, 191, 0.45)',
      surfaceBg: 'rgba(45, 212, 191, 0.045)',
      headerBg: 'rgba(11, 21, 20, 0.92)',
      badgeBg: 'rgba(45, 212, 191, 0.14)',
    },
    cyan: {
      label: 'Błękit',
      accent: '#38BDF8',
      borderColor: 'rgba(56, 189, 248, 0.46)',
      surfaceBg: 'rgba(56, 189, 248, 0.045)',
      headerBg: 'rgba(11, 19, 26, 0.92)',
      badgeBg: 'rgba(56, 189, 248, 0.14)',
    },
    amber: {
      label: 'Bursztyn',
      accent: '#FFB000',
      borderColor: 'rgba(255, 176, 0, 0.48)',
      surfaceBg: 'rgba(255, 176, 0, 0.048)',
      headerBg: 'rgba(26, 20, 10, 0.92)',
      badgeBg: 'rgba(255, 176, 0, 0.15)',
    },
    rose: {
      label: 'Karmazyn',
      accent: '#FB7185',
      borderColor: 'rgba(251, 113, 133, 0.46)',
      surfaceBg: 'rgba(251, 113, 133, 0.045)',
      headerBg: 'rgba(26, 13, 14, 0.92)',
      badgeBg: 'rgba(251, 113, 133, 0.15)',
    },
    slate: {
      label: 'Piaskowy',
      accent: '#D4BA8A',
      borderColor: 'rgba(212, 186, 138, 0.4)',
      surfaceBg: 'rgba(212, 186, 138, 0.045)',
      headerBg: 'rgba(24, 20, 14, 0.92)',
      badgeBg: 'rgba(212, 186, 138, 0.14)',
    },
  },
  light: {
    phosphor: {
      label: 'Zieleń',
      accent: '#15803D',
      borderColor: 'rgba(21, 128, 61, 0.42)',
      surfaceBg: 'rgba(21, 128, 61, 0.06)',
      headerBg: 'rgba(240, 249, 243, 0.96)',
      badgeBg: 'rgba(21, 128, 61, 0.12)',
    },
    emerald: {
      label: 'Mięta',
      accent: '#0D9488',
      borderColor: 'rgba(13, 148, 136, 0.42)',
      surfaceBg: 'rgba(13, 148, 136, 0.06)',
      headerBg: 'rgba(238, 248, 247, 0.96)',
      badgeBg: 'rgba(13, 148, 136, 0.12)',
    },
    cyan: {
      label: 'Kobalt',
      accent: '#2563EB',
      borderColor: 'rgba(37, 99, 235, 0.42)',
      surfaceBg: 'rgba(37, 99, 235, 0.055)',
      headerBg: 'rgba(239, 245, 255, 0.96)',
      badgeBg: 'rgba(37, 99, 235, 0.12)',
    },
    amber: {
      label: 'Bursztyn',
      accent: '#B45309',
      borderColor: 'rgba(180, 83, 9, 0.42)',
      surfaceBg: 'rgba(180, 83, 9, 0.06)',
      headerBg: 'rgba(254, 247, 237, 0.96)',
      badgeBg: 'rgba(180, 83, 9, 0.12)',
    },
    rose: {
      label: 'Karmazyn',
      accent: '#DC2626',
      borderColor: 'rgba(220, 38, 38, 0.4)',
      surfaceBg: 'rgba(220, 38, 38, 0.055)',
      headerBg: 'rgba(254, 242, 242, 0.96)',
      badgeBg: 'rgba(220, 38, 38, 0.12)',
    },
    slate: {
      label: 'Łupek',
      accent: '#475569',
      borderColor: 'rgba(71, 85, 105, 0.38)',
      surfaceBg: 'rgba(71, 85, 105, 0.055)',
      headerBg: 'rgba(241, 245, 249, 0.96)',
      badgeBg: 'rgba(71, 85, 105, 0.12)',
    },
  },
};

export function normalizeTeamZoneColorId(raw: string | undefined): TeamZoneColorId {
  if (
    raw === 'phosphor' ||
    raw === 'emerald' ||
    raw === 'cyan' ||
    raw === 'amber' ||
    raw === 'rose' ||
    raw === 'slate'
  ) {
    return raw;
  }
  return 'phosphor';
}

export function getTeamZoneColorTokens(
  colorId: string | undefined,
  theme: ThemeId
): TeamZoneColorTokens {
  const normalized = normalizeTeamZoneColorId(colorId);
  const palette = TEAM_ZONE_THEME_PALETTES[theme] ?? TEAM_ZONE_THEME_PALETTES.phosphor;
  return {
    id: normalized,
    ...palette[normalized],
  };
}

