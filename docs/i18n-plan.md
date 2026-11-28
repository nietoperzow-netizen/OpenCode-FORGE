# Plan wdrożenia tłumaczeń (i18n) i odporności konfiguracji — OPENCODE FORGE

> **Status dokumentu:** Zatwierdzony artefakt projektowy (etap 1 wdrożony jako fundament architektoniczny, pełne tłumaczenie EN i kolejne języki zaplanowane do realizacji).

---

## 1. Założenia główne i granice tłumaczeń

1. **Język wyjściowy interfejsu (Etap 1):** Cały interfejs użytkownika pozostaje w języku polskim (`pl`).
2. **Zasada czystych plików `.json` i standardu OpenCode:**
   - Wszystkie generowane pliki `.json` (`opencode.json`, `package.json`, `forge-config.json`, `forge-config.schema.json`) oraz nagłówki YAML plików `.md` (`agents/*.md`, `skills/*/SKILL.md`) zachowują **wyłącznie angielskie nazwy kluczy i wartości technicznych** (`primary`, `subagent`, `all`, `allow`, `ask`, `deny`, `description`, `model`, `temperature`, `permissions`).
   - Tłumaczeniu podlegają **wyłącznie** napisy interfejsu graficznego (etykiety, przyciski, podpowiedzi, opisy błędów walidacji, komunikaty toast, podręcznik użytkownika).
3. **Gotowość pod język angielski (`en`) i kolejne języki:**
   - Warstwa `src/i18n/` definiuje typowany słownik bazowy `PL_TRANSLATIONS`, kontekst `I18nProvider` oraz hook `useI18n()`.
   - Dodanie nowego języka wymaga wyłącznie dopisania pliku słownika (np. `src/i18n/locales/en.ts`), rejestracji w `DICTIONARIES` oraz `REGISTERED_LOCALES` — TypeScript automatycznie wymusi kompletność wszystkich kluczy.

---

## 2. Wykrywanie języka przeglądarki i zapis preferencji (`locale`)

### Priorytet rozwiązywania aktywnego języka
1. Jawny wybór użytkownika zapisany w `localStorage` (`kuznia_opencode_locale_v1`) lub w zaimportowanym pliku `.opencode/opencode-forge/forge-config.json` (`editor.locale`).
2. Tryb **`auto`** (domyślny): odczyt `navigator.languages` / `navigator.language`, dopasowanie bazowego kodu języka (np. `pl-PL` → `pl`, `en-US` → `en`) do zarejestrowanej puli `REGISTERED_LOCALES`.
3. Bezpieczny fallback: `'pl'` (do czasu udostępnienia słownika `'en'`; po dodaniu `'en'` domyślnym fallbackiem dla nierozpoznanych języków stanie się `'en'`).

### Synchronizacja z `forge-config.json`
- W obiekcie `ForgeConfigFile.editor` zapisywane jest pole `locale` (`'auto' | 'pl' | 'en' | ...`).
- W `forge-config.schema.json` pole `editor.locale` jest zdefiniowane jako opcjonalne (`type: "string"`), dzięki czemu starsze pliki konfiguracyjne bez tego pola pozostają w pełni poprawne.
- Synchronizacja `document.documentElement.lang` ustawia atrybut `lang` dokumentu HTML zgodnie z aktualnie rozwiązanym językiem.

---

## 3. Mapa domen tekstowych do przetłumaczenia (Etap 2 — pakiet `EN`)

| Obszar interfejsu | Zakres kluczy | Uwagi techniczne |
| --- | --- | --- |
| **Górny pasek narzędzi** | `toolbar.*`, nazwy stylów avatarów, etykiety motywów | Nazwy własne *Cyberpunk* / *The Office* zachować bez zniekształceń |
| **Płótno i strefy** | `canvas.zone.*`, `canvas.backdrop.*`, `canvas.controls.*` | Etykiety stref `Agenci` / `Subagenci` / `Skille`, podpowiedzi pustego stanu |
| **Karta Agenta i Skilla** | `card.agent.*`, `card.skill.*`, `card.permissions.*` | Nazwy pól OpenCode (`model`, `temp`, `top_p`, `steps`, `hidden`, `disable`, `allow/ask/deny`) pozostają po angielsku |
| **Połączenia (krawędzie)** | `edge.task.*`, komunikaty usuwania relacji | Prefix `task:` nie podlega tłumaczeniu |
| **Modale edycji** | `modal.prompt.*`, `modal.skill.*`, `modal.help.*` | Podręcznik użytkownika (`docs/manual.md`) docelowo w wersji `pl` i `en` |
| **Panel boczny i drzewo** | `drawer.output.*`, `drawer.tree.*`, `drawer.import.*` | Ścieżki `.opencode/`, `opencode.json`, `SKILL.md` nie podlegają tłumaczeniu |
| **Komunikaty i błędy** | `import.*`, `export.*`, `validation.*` | Interpolacja parametrów przez `{zmienna}` |

---

## 4. Kontrakt odporności na braki i starsze wersje `forge-config.json`

Dopóki format konfiguracji edytora ewoluuje przed finalnym wydaniem, czytnik konfiguracji stosuje strategię **best-effort (odczyt wszystkiego, co rozpoznawalne i poprawne)**:

1. **Brak pliku `opencode-forge/forge-config.json` podczas importu folderu `.opencode/`:**
   - Import agentów z `agents/*.md` lub `opencode.json` przebiega bez przeszkód.
   - Edytor stosuje automatyczny układ strefowy kart oraz zachowuje bieżące ustawienia edytora.
   - Użytkownik otrzymuje krótki komunikat informacyjny o braku pliku układu.
2. **Starsza wersja schematu lub brakujące sekcje:**
   - Parser sprawdza każde pole niezależnie:
     - `editor.theme` (`phosphor` | `amber` | `light`),
     - `editor.avatarStyle` (`all` | `cyberpunk` | `office`),
     - `editor.workspaceMode` (`agents` | `skills` | `config`),
     - `editor.snapEnabled` (`boolean`),
     - `editor.locale` (poprawny kod lub `auto`),
     - `editor.teamName` (`string`),
     - `layout.agents` i `layout.skills` (wyłącznie wpisy z poprawnymi liczbami skończonymi `x` i `y`, dopasowywane zarówno po pełnym identyfikatorze `team/agent`, jak i po `agentKey` oraz `nodeId`).
   - Nieznane, przestarzałe lub niepoprawne typowo pola są bezpiecznie ignorowane bez przerywania importu.
3. **Uszkodzona składnia JSON w `forge-config.json`:**
   - Błąd parsowania JSON nie blokuje załadowania drużyny OpenCode — wadliwy plik konfiguracji edytora jest pomijany z krótkim ostrzeżeniem.
4. **Karty nieobecne w zapisanym `layout`:**
   - Otrzymują bezpieczne współrzędne z automatycznego rozkładu bez nadpisywania pozycji kart, które zostały odczytane poprawnie.

---

## 5. Plan kolejnych etapów wdrożenia

- **Etap 1 (zrealizowany):** Utworzenie architektury `src/i18n/`, detekcji języka przeglądarki, zapisu `editor.locale` w `localStorage` i `forge-config.json` oraz odpornego parsera `parseForgeConfigResilient`.
- **Etap 2:** Pełna ekstrakcja pozostałych napisów z komponentów do słownika `PL_TRANSLATIONS` oraz utworzenie kompletnego słownika `EN_TRANSLATIONS` (`src/i18n/locales/en.ts`).
- **Etap 3:** Dodanie kompaktowego przełącznika języka (`Auto / PL / EN`) w górnym pasku oraz angielskiej wersji podręcznika użytkownika.
- **Etap 4:** Rozszerzenie puli języków (np. `de`, `fr`, `es`) i zamrożenie finalnej wersji schematu `forge-config.schema.json` z jawną tabelą migracji wersji.
