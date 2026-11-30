export const PL_TRANSLATIONS = {
  'app.title': 'OPENCODE FORGE',
  'app.subtitle': 'konfigurator .opencode',
  'toolbar.workspace.agents': 'Agenci',
  'toolbar.workspace.skills': 'Skille',
  'toolbar.workspace.config': 'opencode.json',
  'toolbar.team.label': 'drużyna:',
  'toolbar.team.addZone': 'Dodaj obszar zespołu',
  'toolbar.snap': 'Snap',
  'toolbar.fitView': 'Dopasuj',
  'toolbar.help': 'Pomoc',
  'toolbar.options': 'Opcje',
  'toolbar.load': 'Wczytaj',
  'toolbar.output': 'Wynik .opencode',
  'toolbar.exportZip': 'Eksport ZIP',
  'preset.applied': 'Załadowano szablon „{name}” ({agents} agentów, {skills} skilli).',
  'project.resetStarter': 'Utworzono nowy projekt startowy (agent + subagent).',
  'project.resetBlank': 'Wyczyszczono płótno — rozpoczęto pusty projekt.',
  'import.loadedJson': 'Wczytano opencode.json z {source} ({count} kart).',
  'import.loadedJsonInline': 'Załadowano konfigurację ({count} kart).',
  'import.loadedTeam':
    'Wczytano drużynę z {source} ({agents} agentów, {edges} relacji).',
  'import.forgeConfig.ok':
    'Wczytano drużynę z {source} ({agents} agentów) oraz ustawienia i układ z forge-config.json.',
  'import.forgeConfig.partial':
    'Wczytano drużynę z {source} ({agents} agentów) — pobrano rozpoznane pola ze starszego lub niepełnego forge-config.json.',
  'import.forgeConfig.missing':
    'Wczytano drużynę z {source} ({agents} agentów) — brak forge-config.json, zastosowano układ domyślny.',
  'import.forgeConfig.invalid':
    'Wczytano drużynę z {source} ({agents} agentów) — pominięto uszkodzony forge-config.json (układ domyślny).',
  'import.forgeConfig.empty':
    'Wczytano drużynę z {source} ({agents} agentów) — brak rozpoznanych ustawień w forge-config.json (układ domyślny).',
  'import.forgeConfig.suffix.ok': 'Przywrócono układ i ustawienia z forge-config.json.',
  'import.forgeConfig.suffix.partial':
    'Pobrano tylko poprawne pola ze starszego lub niepełnego forge-config.json.',
  'import.forgeConfig.suffix.missing':
    'Brak pliku forge-config.json — użyto domyślnego układu kart.',
  'import.forgeConfig.suffix.invalid':
    'Uszkodzony plik forge-config.json został pominięty — użyto układu domyślnego.',
  'import.forgeConfig.suffix.empty':
    'Plik forge-config.json nie zawierał rozpoznanych pól — użyto układu domyślnego.',
} as const;

export type TranslationKey = keyof typeof PL_TRANSLATIONS;
export type TranslationDictionary = Record<TranslationKey, string>;
