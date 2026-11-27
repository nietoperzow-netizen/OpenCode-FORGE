import { createContext, useContext } from 'react';
import type { AvatarStyleFilter } from '../data/avatarLibrary';
import type {
  AgentZone,
  OpenCodeAgentData,
  PermissionEffect,
} from '../types/schema';

export interface CanvasActionsContextValue {
  teamName: string;
  activeAvatarStyle: AvatarStyleFilter;
  updateCardData: (
    cardId: string,
    updater: (prev: OpenCodeAgentData) => OpenCodeAgentData
  ) => void;
  duplicateCard: (cardId: string) => void;
  deleteCard: (cardId: string) => void;
  addCardToZone: (zone: AgentZone) => void;
  updateEdgeEffect: (edgeId: string, effect: PermissionEffect) => void;
  deleteEdge: (edgeId: string) => void;
  openPromptModal: (nodeId: string) => void;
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
