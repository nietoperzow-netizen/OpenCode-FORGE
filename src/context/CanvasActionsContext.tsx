import { createContext, useContext } from 'react';
import type { AvatarStyleFilter } from '../data/avatarLibrary';
import type { ThemeId } from '../theme/palettes';
import type {
  AgentZone,
  OpenCodeAgentData,
  OpenCodeConfigCardData,
  OpenCodeSkillData,
  OpenCodeTeamZoneData,
  PermissionEffect,
} from '../types/schema';
import type { EdgeRouteHint } from '../utils/edgeRouting';

export interface ProjectSkillOption {
  nodeId: string;
  skillKey: string;
  description: string;
  color: string;
}

export interface CanvasActionsContextValue {
  activeTheme: ThemeId;
  activeAvatarStyle: AvatarStyleFilter;
  easterEggAvatarsUnlocked: boolean;
  availableSkills: ProjectSkillOption[];
  availableAgentRefs: string[];
  teamSlugByNodeId: Record<string, string>;
  memberCountByZoneId: Record<string, number>;
  edgeRoutes: Record<string, EdgeRouteHint>;
  updateCardData: (
    cardId: string,
    updater: (prev: OpenCodeAgentData) => OpenCodeAgentData
  ) => void;
  duplicateCard: (cardId: string) => void;
  deleteCard: (cardId: string) => void;
  addCardToZone: (zone: AgentZone) => void;
  toggleAgentSkill: (cardId: string, skillKey: string) => void;
  updateTeamZoneData: (
    zoneId: string,
    updater: (prev: OpenCodeTeamZoneData) => OpenCodeTeamZoneData
  ) => void;
  commitTeamZoneSlug: (zoneId: string, rawSlug: string) => void;
  resizeTeamZone: (
    zoneId: string,
    rect: { x: number; y: number; width: number; height: number }
  ) => void;
  deleteTeamZone: (zoneId: string) => void;
  updateSkillData: (
    skillId: string,
    updater: (prev: OpenCodeSkillData) => OpenCodeSkillData
  ) => void;
  duplicateSkill: (skillId: string) => void;
  deleteSkill: (skillId: string) => void;
  addSkillCard: () => void;
  createConfigCard: () => void;
  updateConfigCardData: (
    cardId: string,
    updater: (prev: OpenCodeConfigCardData) => OpenCodeConfigCardData
  ) => void;
  toggleConfigCardEnabled: (cardId: string) => void;
  duplicateConfigCard: (cardId: string) => void;
  deleteConfigCard: (cardId: string) => void;
  updateEdgeEffect: (edgeId: string, effect: PermissionEffect) => void;
  deleteEdge: (edgeId: string) => void;
  openPromptModal: (nodeId: string) => void;
  openSkillModal: (skillId: string) => void;
}

const CanvasActionsContext = createContext<CanvasActionsContextValue | null>(null);

export const CanvasActionsProvider = CanvasActionsContext.Provider;

export function useCanvasActions(): CanvasActionsContextValue {
  const ctx = useContext(CanvasActionsContext);
  if (!ctx) {
    throw new Error('useCanvasActions must be used within CanvasActionsProvider');
  }
  return ctx;
}
