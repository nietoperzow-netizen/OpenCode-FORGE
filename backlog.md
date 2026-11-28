# Backlog — Rozbudowa Biblioteki Avatarów i Funkcji Wizualnych

## 1. Biblioteka avatarów Pixel Art

Aktualnie system posiada **10 bazowych czarno-białych portretów pixel art** (bez białych ramek, z serią *Cyberpunk* oraz *The Office*) uporządkowanych w schemacie nazewnictwa `avatar_<styl>_<rola>_<numer>.jpg` oraz grafikę startową `?` (`avatar_system_unknown_00.jpg`). W menu **Styl** można wybrać domyślną kolekcję dla nowych kart (`Wszystkie`, `Cyberpunk`, `The Office`), a moduł dopasowania kontekstowego automatycznie zamienia `?` na pasujący portret po wpisaniu nazwy i opisu roli (nie zmieniając go przy późniejszej zmianie trybu agenta).

### Planowane kierunki rozwoju:
- **Galeria rekrutacji postaci w stylu *Jagged Alliance* (AIM / M.E.R.C. Dossier)**:
  - Rozbudowane okno wyboru najemników inspirowane ekranem rekrutacji z serii *Jagged Alliance* — kartoteka każdego bohatera prezentująca portret pixel art, pseudonim, rolę, krótkie bio, paski predyspozycji (np. orkiestracja, precyzja kodu, audyt bezpieczeństwa) oraz gotowy profil modelu i uprawnień do przypięcia jednym kliknięciem.
  - Filtrowanie kartotek według serii stylistycznych (`Cyberpunk`, `The Office` i kolejnych kolekcji znanych bohaterów) z automatycznym podpowiadaniem kandydata na podstawie nazwy i opisu karty.
- **Rozszerzenie puli portretów**: Wygenerowanie kolejnych zestawów portretów (docelowo 12–24+ wariantów dla każdej serii) w spójnym schemacie `avatar_<styl>_<rola>_<numer>.jpg` bez białych ramek.
- **Kategorie i frakcje tematyczne**:
  - `cyberpunk-command` (dowódcy, orkiestratory, architekci)
  - `cyberpunk-netrunner` (hakerzy sieciowi, badacze danych)
  - `cyberpunk-recon` (jednostki zwiadowcze, recenzenci kodu)
  - `cyberpunk-droid` (automatyczne drony wykonawcze, walidatory, testy)
  - Kolejne serie: *Fantasy RPG*, *Industrial Mech*, *Retro Terminal*
- **Kombinacje i warstwy (modularny generator avatarów)**:
  - Składanie portretów z wymiennych warstw (baza postaci + nakrycie głowy/wizjer + odznaka roli).
  - Możliwość tworzenia unikalnych kombinacji dla konkretnych drużyn (`team`).
- **Rozbudowa modułu kontekstowego przypisywania**:
  - Rozpoznawanie szerszego słownika ról (zarówno z nazwy pliku, jak i semantycznego opisu `description`) oraz oznaczanie pewności dopasowania przy wczytywaniu większych środowisk `.opencode`.

---

## 2. Rozbudowa generatorów środowiska `.opencode/`

Aktualnie eksport tworzy kompletną strukturę katalogu `.opencode/` wraz z wygenerowanymi plikami agentów (`agents/[team]/<name>.md`), konfiguracją `opencode.json`, bazowym `package.json` oraz pustymi katalogami roboczymi (`commands/`, `skills/`, `tools/`, `plugins/`, `modes/`).

### Planowane kolejne moduły kreatora:
- **Generator `skills/` (`SKILL.md`) oraz samodzielna warstwa płótna dla Skillów**:
  - **Przełącznik przestrzeni w górnym pasku**: Zamiana przycisków dodawania kart na przełącznik **`[ Agenci ]` | `[ Skille ]`**, umożliwiający płynne przełączanie między płótnem definicji agentów a osobnym płótnem zarządzania umiejętnościami (`skills/<nazwa>/SKILL.md`).
  - **Karty Skillów na płótnie**: Niezależna warstwa kart reprezentujących umiejętności OpenCode (z nagłówkiem `SKILL`, opisem oraz triggerami wywołania).
  - **Adaptacja panelu bocznego**: Drzewo środowiska .opencode oraz lista w panelu bocznym dynamicznie dopasowują się do wybranej przestrzeni, prezentując pliki skilli i podgląd ich definicji w Markdown.
  - **Integracja skillów na kartach agentów**: Każdy agent wyświetla listę przypisanych skillów w formie interaktywnych przycisków / tickmarków do zaznaczenia, a ich łączna liczba prezentowana jest jako czytelna cyfra umieszczona na prawo od avataru i bezpośrednio pod ikonami kopiowania i kosza w prawym górnym rogu karty agenta.
  - Możliwość przypinania zdefiniowanych umiejętności bezpośrednio do wybranych kart Agentów i Subagentów (reguły `permission.skill`).
- **Generator własnych komend slash (`commands/*.md`)**:
  - Tworzenie szablonów poleceń (np. `/review-pr` → `commands/review-pr.md`) z powiązaniem z docelowym agentem i argumentami wywołania.
- **Szablony narzędzi (`tools/*.ts`) i wtyczek (`plugins/*.ts`)**:
  - Edytor lub kreator startowych definicji TypeScript/JavaScript dla własnych narzędzi LLM oraz hooków cyklu życia OpenCode.
- **Konfigurator `opencode.jsonc` i zależności `package.json`**:
  - Obsługa eksportu `opencode.jsonc` z zachowaniem komentarzy sekcji oraz formularza edycji zależności npm dla lokalnych wtyczek i narzędzi w `.opencode/package.json`.
- **Wsteczna obsługa `modes/`**:
  - Opcjonalna konwersja starszych plików z katalogu `modes/` na nowoczesne karty w `agents/` przy imporcie starszych projektów OpenCode.

---

## 3. Dedykowany edytor pliku `opencode.json`

Aktualnie paczka `.opencode` zapisuje bazowy plik `opencode.json` (wyłącznie `$schema`, bez powielania definicji agentów znajdujących się w `agents/*.md`), a pobranie pełnego JSON-a z agentami dostępne jest jako osobny eksport jednoplikowy.

### Planowane funkcje edytora `opencode.json`:
- **Konfigurator ustawień globalnych programu OpenCode**:
  - Domyślny model sesji, dostawcy API (`provider`), konfiguracja serwerów MCP (`mcp`), globalne reguły narzędzi oraz motywy/skróty TUI.
- **Opcjonalny przełącznik osadzania agentów w `opencode.json`**:
  - Jawna opcja w edytorze pozwalająca zdecydować, czy definicje agentów z płótna mają zostać dopisane bezpośrednio do `opencode.json` (z ostrzeżeniem o duplikacji względem plików `.md` lub z automatycznym przełączeniem eksportu na wariant jednoplikowy).

---

## 4. Analiza relacji Agent ↔ Subagent (na podstawie dokumentacji OpenCode)

Zweryfikowano oficjalną dokumentację **OpenCode** (`opencode.ai/docs/agents` oraz reguły uprawnień `task` / `subagent` i sesji potomnych):

### Jak działają relacje w obecnym OpenCode?
- **Model jest hierarchiczny i jednokierunkowy (z góry na dół)**:
  - **Agent główny (`primary`)** komunikuje się z użytkownikiem i posiada narzędzie `task`, którym wywołuje wybranego **Subagenta (`subagent`)**.
  - Wywołanie tworzy **niezależną sesję potomną** (ze świeżym oknem kontekstu i własnymi uprawnieniami narzędzi Subagenta).
  - **Kierunek zwrotu odpowiedzi**: odpowiedź zawsze wraca wyłącznie z powrotem do Agenta głównego, który zainicjował wywołanie (gdy sesja potomna przejdzie w stan bezczynności).
- **Czy subagenci mogą rozmawiać między sobą?**:
  - **Domyślnie nie.** Silnik OpenCode wyłącza narzędzie `task` wewnątrz sesji subagentów (`task: false`), aby zapobiec nieskończonej rekurencji, zapętleniu wywołań oraz niekontrolowanemu rozrostowi kontekstu.
  - Zamiast łańcucha `Subagent A → Subagent B`, OpenCode zaleca, aby Agent główny wywoływał wielu subagentów **równolegle** w jednej turze albo wznawiał konkretną sesję subagenta przez przekazanie `task_id`.
- **Wyjątki i kierunek przyszłego rozwoju**:
  - W schemacie uprawnień (`permission.task` / `permissions: action: subagent`) oraz przy trybie **`all`** (jednostka działająca zarówno jako agent główny, jak i wywoływalny subagent) istnieje techniczny zapis uprawnień pomiędzy dowolnymi jednostkami.

### Kierunki rozwoju na płótnie (do wdrożenia później):
- **Jawne oznaczanie kierunku polecenia i zwrotu odpowiedzi**:
  - Rozszerzenie etykiety lub grotu strzałki na połączeniach o czytelną informację *„kto wysyła zadanie”* → *„kto zwraca wynik”* oraz opcjonalną walidację blokującą rysowanie relacji `subagent → subagent` w trybie ścisłej zgodności z OpenCode (z możliwością przełączenia dla trybu `all` / własnych orkiestratorów).
- **Wizualizacja wywołań równoległych vs sekwencyjnych (`task_id`)**:
  - Oznaczanie grup subagentów uruchamianych równolegle przez jednego orkiestratora oraz wskaźnik ponownego użycia kontekstu sesji.

---

## 5. Projekt koncepcyjny: Wizualizacja wielu drużyn (`team`) na płótnie

### A. Jak „team” działa w praktyce w OpenCode vs na płótnie?
- W OpenCode podfoldery w `agents/` działają jako przestrzenie nazw (`architect`, `backend/api`, `backend/db`, `qa/tester`). Pojedyncza instalacja projektowa może więc zawierać jednocześnie **agentów globalnych** (bez prefiksu) oraz **wiele niezależnych drużyn tematycznych** (`backend/`, `frontend/`, `qa/`):
  ```text
  .opencode/agents/
  ├── architect.md              -> identyfikator: architect
  ├── backend/
  │   ├── api.md                -> identyfikator: backend/api
  │   └── db.md                 -> identyfikator: backend/db
  └── qa/
      └── tester.md             -> identyfikator: qa/tester
  ```
- Z punktu widzenia pracy zespołowej w kreatorze, każda wydzielona drużyna jest **logiczną grupą orkiestracyjną**, w której idealna struktura obejmuje **jednego głównego koordynatora (`primary`) oraz co najmniej jednego wykonawcę (`subagent`)** — choć w starszych/pomocniczych katalogach mogą też występować luźni subagenci wywoływani z zewnątrz.

### B. Wizualizacja na płótnie: prostokątne strefy przyciemniające płótno
```text
═══════════════════════ STREFA GÓRNA: AGENCI (primary / all) ═══════════════════════

   ┌─ TEAM: backend/ ─────────────────────────────┐   ┌─ TEAM: qa/ ────────────────┐
   │  [ 👑 backend/lead (primary) ]               │   │  [ 👑 qa/lead (primary) ]  │
   │          │                    │              │   │          │                 │
   ├──────────┼────────────────────┼──────────────┼───┼──────────┼─────────────────┤  Y = 0
   │          ▼                    ▼              │   │          ▼                 │
   │  [ backend/api ]        [ backend/db ]       │   │  [ qa/e2e-runner ]        │
   │    (subagent)             (subagent)         │   │    (subagent)             │
   └──────────────────────────────────────────────┘   └────────────────────────────┘

═════════════════════ STREFA DOLNA: SUBAGENCI (mode: subagent) ═════════════════════
```

- **Kształt i wygląd kontenera drużyny**:
  - Na płótnie (ponad siatką kropek, ale **pod kartami agentów**) pojawiają się **prostokątne pola delikatnie przyciemniające płótno** (w jasnym motywie lekko przygaszony chłód szarości, w trybach ciemnych przyciemniona tafla z subtelną przerywaną/cienką ramką).
  - Każde pole drużyny przecina poziomą linię podziału `Y = 0` (albo obejmuje automatycznie obwiednię swoich kart — od `primary` w górnej strefie po swoich `subagent` w dolnej strefie), wyraźnie spinając całą drużynę w jeden czytelny blok.
  - W górnym lewym narożniku pola widnieje **nagłówek z nazwą prefiksu** (np. `team: backend/`), licznik członków oraz opcjonalna **etykieta walidacji składu** (np. delikatne ostrzeżenie, jeśli w zespole brakuje `primary` albo brakuje choć jednego `subagenta`).
- **Interakcja i automatyczne mapowanie ścieżek**:
  - Zamiast jednego globalnego pola `drużyna:` w górnym pasku dla całego płótna, każda karta przypisana do pola drużyny automatycznie dziedziczy jej prefiks (`backend/api.md`), a karty leżące poza polami drużyn trafiają bezpośrednio do katalogu głównego `agents/` (`architect.md`).
  - Przeciągnięcie karty z jednego prostokąta drużyny do drugiego automatycznie zmienia jej przestrzeń nazw i aktualizuje powiązania `task`/`subagent` w plikach `.md`.
  - Przesuwanie lub zmiana rozmiaru prostokąta drużyny pozwala wygodnie przestawiać całą grupę agentów jednym ruchem.

---

## 6. Internacjonalizacja (i18n / n18i) i odporność konfiguracji edytora

### A. Architektura tłumaczeń interfejsu (`src/i18n/`)
- **Język interfejsu vs język generowanych plików**:
  - Interfejs edytora działa domyślnie po polsku (`pl`), natomiast **wszystkie generowane pliki konfiguracyjne `.json` oraz techniczne klucze schematów OpenCode pozostają wyłącznie po angielsku** (`primary`, `subagent`, `allow`, `ask`, `deny`, `description`, nazwy pól JSON Schema).
- **Gotowość na `EN` oraz kolejne pakiety językowe**:
  - Centralny kontekst `I18nProvider` + hook `useI18n()` ze słownikiem typowanym przez `TranslationKey` (kompilator TypeScript wykrywa brakujące klucze w nowych językach).
  - Obsługa trybu `auto` — automatyczne wykrywanie języka przeglądarki (`navigator.languages` / `navigator.language`) z bezpiecznym fallbackiem do `pl`, dopóki nie zostanie zarejestrowany pakiet `en` lub inny docelowy język.
  - Przechowywanie preferencji języka (`'auto' | 'pl' | ...`) jednocześnie w `localStorage` (`kuznia_opencode_locale_v1`) oraz w `opencode-forge/forge-config.json` (`editor.locale`).
- **Dalsze kroki rozwojowe i18n**:
  - Uzupełnienie słownika `src/i18n/locales/en.ts` oraz rejestracja w `REGISTERED_LOCALES`.
  - Przełącznik języka w menu **Styl / Ustawienia** (`Auto (przeglądarka)` / `Polski` / `English`).
  - Pełna migracja wszystkich pozostałych paneli modalnych i kart płótna z literałów na klucze `t(...)` zgodnie z planem w `docs/i18n-plan.md`.

### B. Odporny odczyt `forge-config.json` przy imporcie starszych środowisk `.opencode`
- **Zasada tolerancyjnego parsera (*best-effort*)**:
  - **Brak `forge-config.json`** w importowanym folderze: import agentów/skilli przebiega normalnie z układem domyślnym, a użytkownik otrzymuje krótki komunikat informacyjny.
  - **Starsza wersja schematu lub brak części pól**: edytor wczytuje wyłącznie poprawne, rozpoznane pola (`theme`, `avatarStyle`, `workspaceMode`, `snapEnabled`, `locale`, `teamName`, `layout.agents`, `layout.skills`), ignorując nieznane lub niekompletne zapisy bez blokowania importu.
  - **Błąd składni JSON**: uszkodzony plik `forge-config.json` jest bezpiecznie pomijany z krótkim ostrzeżeniem, bez przerywania odczytu agentów z `agents/*.md` lub `opencode.json`.




