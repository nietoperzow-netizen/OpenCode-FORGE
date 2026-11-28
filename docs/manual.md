# Podręcznik użytkownika — OPENCODE FORGE *(v0.9.0)*

## Spis treści

1. [Do czego służy ten wizualny edytor?](#1-do-czego-służy-ten-wizualny-edytor)
2. [Budowa przestrzeni roboczej (Płótna, strefy i Snap)](#2-budowa-przestrzeni-roboczej-płótna-strefy-i-snap)
3. [Z czego składa się karta agenta?](#3-z-czego-składa-się-karta-agenta)
4. [Przestrzeń Skille (skills/<nazwa>/SKILL.md)](#4-przestrzeń-skille-skillsnazwa-skillmd)
5. [Drzewo środowiska i katalog opencode-forge/](#5-drzewo-środowiska-i-katalog-opencode-forge)
6. [Panel „Opcje”: Nowy projekt i szablony .opencode](#6-panel-opcje-nowy-projekt-i-szablony-opencode)
7. [Opcjonalna konfiguracja opencode.json na płótnie](#7-opcjonalna-konfiguracja-opencodejson-na-płótnie)
8. [Import i eksport środowiska .opencode](#8-import-i-eksport-środowiska-opencode)
9. [Plan rozwoju (Roadmap)](#9-plan-rozwoju-roadmap)

---

## 1. Do czego służy ten wizualny edytor?

**OPENCODE FORGE** (`v0.9.0`) to wizualny konfigurator drużyn agentów i subagentów AI dla narzędzia **OpenCode**, oparty na interaktywnym płótnie (canvas).

Zamiast ręcznie pisać zagnieżdżone pliki konfiguracyjne i pilnować składni YAML lub JSON, możesz:
1. Przełączać się między trzema przestrzeniami płótna na górnym pasku (**`Agenci`** | **`Skille`** | **`opencode.json`**), oznaczonymi spójnym kolorem w zakładce i w panelu **Drzewo środowiska**.
2. Układać karty **Agentów** i **Subagentów** na poziomo podzielonej przestrzeni roboczej oraz zarządzać globalną pulą **Skilli** na osobnej warstwie płótna.
3. Korzystać z funkcji **`Snap`** (magnes obok **Dopasuj**), która przyciąga karty do siatki i wyrównuje je względem siebie z zachowaniem stałego odstępu `24px`.
4. Łączyć karty kanciastymi liniami delegowania z zaokrąglonymi zagięciami, które automatycznie zapisują uprawnienia wywoływania subagentów (`allow`, `ask`, `deny`).
5. Korzystać z lewego panelu **Opcje**, aby rozpocząć nowy projekt od zera lub wczytać predefiniowane środowiska `.opencode` (wbudowane lokalnie albo pobrane z publicznego repozytorium GitHub).
6. Wczytywać istniejące foldery `.opencode/` lub pliki `opencode.json` / `.jsonc` przez przycisk **Wczytaj** (panel *Import .opencode*), a gotowe środowisko eksportować w panelu **Wynik .opencode**.
7. W każdej chwili otworzyć ten podręcznik bezpośrednio w aplikacji przez przycisk **Pomoc** na górnym pasku.

---

## 2. Budowa przestrzeni roboczej (Płótna, strefy i Snap)

### Przełącznik przestrzeni (`Agenci` | `Skille` | `opencode.json`)
- **`Agenci`** — dwustrefowe płótno agentów i subagentów. Tylko w tym trybie w lewej części górnego paska widoczne jest pole **`drużyna:`** (prefiks podfolderu w `.opencode/agents/`).
- **`Skille`** — osobna warstwa płótna do tworzenia kart skilli (`SKILL.md`).
- **`opencode.json`** — opcjonalna przestrzeń wizualnej konfiguracji globalnych ustawień środowiska OpenCode (patrz sekcja 7).

### Strefy na płótnie Agentów
Całe płótno agentów jest podzielone **w poziomie na dwie strefy**:
- **Górna część (`Agenci`)** — domyślnie przeznaczona dla jednostek głównych (`mode: primary` oraz `all`), z którymi użytkownik rozmawia bezpośrednio.
- **Dolna część (`Subagenci`)** — przeznaczona dla wyspecjalizowanych jednostek pomocniczych (`mode: subagent`), wywoływanych przez agentów głównych lub przez `@wzmiankę`.

Przeciągnięcie karty przez poziomą linię podziału automatycznie zmienia jej tryb pomiędzy `primary` a `subagent`.

### Przyciąganie `Snap` i prowadnice wyrównania
Przycisk **`Snap`** (ikona magnesu na górnym pasku) włącza lub wyłącza wspomaganie precyzyjnego układu:
- **Siatka `24px`** — karty płynnie doskakują do regularnej siatki płótna.
- **Wyrównanie osi** — przy zbliżeniu krawędzi lub środków kart pojawiają się przerywane linie pomocnicze ułatwiające równe ustawienie w pionie i poziomie.
- **Zachowanie stałego odstępu (`24px`)** — karty przyciągają się do krawędzi sąsiednich kart tak, aby pomiędzy nimi zawsze pozostawał równy, czytelny odstęp `24px` bez nakładania się.

### Połączenia między kartami (delegowanie `task` / `subagent`)
Połączenia rysowane są jako **kanciaste linie ortogonalne (kąt prosty 90° z zaokrąglonym zagięciem)**:
- Przeciągnij linię z **dolnego portu** karty Agenta do **górnego portu** karty Subagenta.
- Kliknij etykietę na środku linii (`task: allow`), aby wybrać jeden z trzech efektów:
  - **`allow`** — Agent może wywołać Subagenta automatycznie,
  - **`ask`** — przed uruchomieniem Subagenta OpenCode zapyta użytkownika o zgodę,
  - **`deny`** — wywołanie tego Subagenta jest zablokowane.
- **Usuwanie połączenia:** najedź kursorem na linię lub jej etykietę, aby wyświetlić przycisk **`(×)`** obok etykiety i jednym kliknięciem usunąć relację.

---

## 3. Z czego składa się karta agenta?

Każda karta na płótnie odwzoruje pojedynczego agenta (jeden plik `.md` lub jeden wpis w `opencode.json`):

### A. Nagłówek i tożsamość karty
- **Ścieżka i rola** (np. `SUBAGENT · team/reviewer.md`) — pokazuje tryb oraz docelową ścieżkę pliku w `.opencode/agents/`, uwzględniając prefiks przestrzeni nazw (`drużyna`) wpisany w górnym pasku.
- **Nazwa / identyfikator agenta** (np. `coder`, `reviewer`) — służy jednocześnie jako nazwa pliku `.md` oraz klucz obiektu w `opencode.json`.
- **Kompaktowy przełącznik trybu (`primary / all / subagent`)** — umieszczony bezpośrednio pod nazwą agenta, określa sposób uruchamiania agenta w OpenCode.
- **Powiększony kwadratowy avatar pixel art** — nowa karta startuje z kanciastym znakiem zapytania **`?`**, który po wpisaniu nazwy i opisu roli automatycznie zamienia się w dopasowany kontekstowo portret z serii wybranej w menu **Styl** (*Wszystkie*, *Cyberpunk*, *The Office*). Późniejsza zmiana trybu lub strefy nie nadpisuje avataru; w dowolnej chwili możesz go też zmienić ręcznie kliknięciem w obrazek.
- **Akcje karty i licznik skilli** — przyciski duplikowania i usuwania karty w prawym górnym narożniku (na prawo od avatara), a bezpośrednio pod nimi cyfra wskazująca liczbę przypisanych do agenta skilli.
- **Pole `description`** — pełnej szerokości opis roli agenta pod blokiem nagłówka; OpenCode wykorzystuje go m.in. do automatycznego dobierania właściwego subagenta.

### B. Model i parametry generowania
- **`model` (`provider/model`)** — wybór modelu z szybkich skrótów lub ręczne wpisanie identyfikatora (np. `anthropic/claude-sonnet-5-5#high`). Pozostawienie pustego pola oznacza dziedziczenie modelu sesji.
- **`temp` (`temperature`)** — kontrola kreatywności vs precyzji odpowiedzi (np. `0.1–0.2` do pisania i przeglądu kodu, `0.7+` do eksploracji).
- **`top_p`** — opcjonalny próg próbkowania nuklearnego (`0.1–1.0`).
- **`steps`** — limit kroków / wywołań narzędzi w jednej turze, chroniący przed zapętleniem.

### C. Flagi widoczności i kolor akcentu
- **`hidden`** *(domyślnie `false`)* — po włączeniu (`true`) ukrywa agenta z menu wyboru `@` i listy interfejsu TUI. Agent pozostaje aktywny i nadal może być wywoływany wewnętrznie lub przez delegację.
- **`disable`** *(domyślnie `false`)* — po włączeniu (`true`) całkowicie wyłącza agenta (nie zostanie załadowany ani uruchomiony; przydatne np. do wyłączania wbudowanych agentów OpenCode).
- **`color` (`#hex`)** — opcjonalny kod koloru (np. `#FF2A85`). Wpisanie poprawnego kodu `#hex` wyróżnia górną krawędź oraz narożniki karty na płótnie i zapisuje kolor dla interfejsu TUI OpenCode.

### D. Macierz uprawnień (`permissions`) i Skille projektu
- **Natywne narzędzia OpenCode** (`read`, `edit`, `write`, `shell`, `webfetch`, `grep`, `glob`, `list`, `skill`, `todowrite`): każde kliknięcie przełącza regułę pomiędzy `allow` → `ask` → `deny` → `—` (brak nadpisania).
- **Własne reguły (`+ reguła`)**: pozwalają zdefiniować szczegółowe zasady w formacie OpenCode V2 (`action`, `resource`, `effect`), np. `action: shell`, `resource: "git status *"`, `effect: allow`.
- **Skille projektu (tickmarki)**: globalna lista skilli zdefiniowanych na płótnie **Skille** dostępna na każdej karcie agenta w formie klikalnych przycisków z zaznaczeniem (tickmark).

### E. Prompt Markdown i własne pola
- **Prompt Markdown** — treść instrukcji systemowej zapisywana poniżej linii `---` w plikach `.md` (oraz jako `prompt` w `opencode.json`). Możesz ją edytować na żywo w trzech zsynchronizowanych miejscach:
  - bezpośrednio w rozwijanym polu na karcie (z możliwością rozciągnięcia w dół),
  - w szerokim oknie modalnym stylizowanym na kartotekę agenta (ikona powiększenia obok etykiety `Prompt Markdown` oraz wewnątrz pola tekstowego),
  - w prawym panelu **Wynik .opencode** po przełączeniu widoku pliku agenta na **Edytuj prompt**.
- **Własne pola** — sekcja pozwalająca dopisać dowolne niestandardowe klucze (`string`, `number`, `boolean`) do nagłówka YAML / obiektu JSON.

---

## 4. Przestrzeń Skille (`skills/<nazwa>/SKILL.md`)

- Przełącznik **`Skille`** w górnym pasku przełącza płótno na osobną warstwę kart skilli oraz dostosowuje listę i podgląd `.md` w panelu **Wynik .opencode**.
- Każda karta skilla zawiera nagłówek **`SKILL`**, identyfikator (`skills/<nazwa>/SKILL.md`), opis (`description`), listę **triggerów wywołania** oraz treść instrukcji **Markdown** zapisywaną w `SKILL.md`.
- Instrukcję skilla można wygodnie edytować także w dużym oknie modalnym (ikona powiększenia na karcie skilla lub w nagłówku podglądu `SKILL.md` w prawym panelu).
- Dodanie, zmiana nazwy lub usunięcie skilla na tej warstwie aktualizuje na żywo listę tickmarków na wszystkich kartach agentów.

---

## 5. Drzewo środowiska i katalog `opencode-forge/`

Przycisk **Zobacz drzewo środowiska** w prawym panelu **Wynik .opencode** wysuwa panel ze stałą strukturą katalogu `.opencode/`:
- `opencode.json` i `package.json`,
- `agents/` — wygenerowane pliki `.md` agentów i subagentów,
- `skills/` — katalogi z plikami `SKILL.md`,
- `opencode-forge/` — dedykowany katalog metadanych edytora **OPENCODE FORGE** (oznaczony kłódką jako tylko do odczytu),
- puste katalogi konwencji OpenCode (`commands/`, `tools/`, `plugins/`, `modes/`).

Kolejność folderów w drzewie jest zawsze stała — przy przełączaniu zakładek **`Agenci` | `Skille` | `opencode.json`** przemieszcza się wyłącznie ramka i kolorowe podświetlenie aktywnie edytowanego obszaru, dopasowane do koloru wybranej zakładki. Kliknięcie pliku z innej przestrzeni na drzewie (`agents/*.md`, `skills/*/SKILL.md`, `opencode.json`) automatycznie przełącza aktywne płótno i podgląd w prawym panelu; zablokowane kłódką pliki pomocnicze (`opencode-forge/*`, `package.json`) otwierają się wyłącznie w trybie podglądu bez zmiany przestrzeni.

### Bezpieczna izolacja w `.opencode/opencode-forge/`
Silnik **OpenCode** wczytuje wyłącznie plik `opencode.json` (`.jsonc`) oraz znane katalogi konwencji (`agents/`, `skills/`, `commands/`, `tools/`, `plugins/`, `modes/`, `themes/`). Dodatkowy katalog `opencode-forge/` jest przez niego bezpiecznie pomijany (plików w tym folderze nie wolno edytować ręcznie) i zawiera:
- `forge-config.json` — zapis bieżących ustawień edytora (motyw, styl avatarów, aktywna przestrzeń, ustawienie `Snap`, język interfejsu, współrzędne kart oraz wszystkie włączone i wyłączone karty konfiguracji `opencode.json`),
- `forge-config.schema.json` — formalny schemat **JSON Schema** walidujący strukturę `forge-config.json`,
- `forge-readme.md` — dokumentacja przeznaczenia katalogu i zakaz ręcznej edycji.

---

## 6. Panel „Opcje”: Nowy projekt i szablony `.opencode`

Przycisk **`Opcje`** w górnym pasku otwiera lewy panel boczny (analogiczny do panelu *Import .opencode*) podzielony na dwie sekcje:

1. **Nowy projekt** — pozwala zresetować środowisko robocze po potwierdzeniu i wybrać:
   - **Startowy** — 1 agent główny (`coder`) oraz 2 przykładowe skille,
   - **Puste płótno** — czysta przestrzeń robocza bez żadnych kart.
2. **Szablony `.opencode`** — wbudowana biblioteka gotowych środowisk z ustawionymi agentami, relacjami, skillami i opcjonalnym `opencode.json`:
   - **Lokalne szablony** przechowywane są na stałe w projekcie w katalogu `src/presets/<nazwa-szablonu>/` jako realna struktura `.opencode` (`preset.json`, `opencode.json`, `agents/`, `skills/`), dzięki czemu działają natychmiast i w trybie offline.
   - **Opcjonalny loader z GitHub** pozwala podać publiczne repozytorium (`owner/repo`), gałąź oraz opcjonalny podkatalog — serwer aplikacji pobiera z niego drzewo plików `.opencode` z cache po stronie serwera. W razie braku sieci lub limitów GitHub zawsze pozostają gotowe szablony lokalne.

---

## 7. Opcjonalna konfiguracja `opencode.json` na płótnie

Główną rolą **OPENCODE FORGE** jest zarządzanie agentami i subagentami (`agents/*.md`). Edycja pliku `opencode.json` na trzeciej zakładce płótna jest **opcjonalnym uzupełnieniem** konfigurującym środowisko OpenCode zgodnie ze schematem `https://opencode.ai/config.json`:

- **Świadome utworzenie pierwszej karty** — po przełączeniu na zakładkę **`opencode.json`** na pustym płótnie widoczny jest komunikat informacyjny z przyciskiem **`Utwórz kartę konfiguracji opencode.json`**. Karta nigdy nie pojawia się sama — użytkownik, który konfiguruje wyłącznie agentów albo wgrywa własny plik, może pominąć ten krok.
- **Wiele wariantów konfiguracji (`ON` / `OFF`)** — na płótnie można utworzyć i duplikować wiele kart `opencode.json`, testując różne ustawienia środowiska (np. profil lokalny vs produkcyjny).
  - Wszystkie **włączone (`ON`)** karty są deterministycznie składane w wynikowy plik `.opencode/opencode.json` (eksportowany w paczce ZIP oraz w „Zapisz do folderu”).
  - Karty **wyłączone (`OFF`)** nie trafiają do `opencode.json`, ale nie tracą swoich pól — zarówno włączone, jak i wyłączone karty są bezpiecznie zapisywane w `.opencode/opencode-forge/forge-config.json` oraz w pamięci sesji przeglądarki.
- **Zakres pól karty**: ustawienia globalne (`$schema`, `model`, `small_model`, `default_agent`, `theme`, `share`, `autoupdate`, `compaction.auto`), listy (`instructions`, `plugin`, `watcher.ignore`), macierz globalnych uprawnień `permission`, serwery `mcp` (`local` / `remote`) oraz dostawcy `provider`.
- **Eksport jednoplikowy vs paczka środowiskowa**: w panelu **Wynik .opencode → zakładka `opencode.json`** zachowany jest opcjonalny wariant *Z agentami (tylko `.json`)*, który łączy aktywne ustawienia globalne z definicjami wszystkich agentów w jednym pliku.

---

## 8. Import i eksport środowiska `.opencode`

- **Import (`Wczytaj` na górnym pasku)** — otwiera panel *Import .opencode*, umożliwiający wskazanie całego folderu `.opencode/` z dysku lub wczytanie pojedynczego pliku `opencode.json` / `.jsonc` (prezentowane w nim drzewo pokazuje statyczny obraz zasobu z dysku). Edytor jest odporny na braki lub starszą wersję `forge-config.json` — wczytuje rozpoznaną część konfiguracji i wyświetla krótki komunikat.
- **Eksport (stopka panelu `Wynik .opencode`)** — zawiera wyłącznie akcje zapisu bez powielania przycisków importu:
  - **`Pobierz środowisko .opencode (.zip)`** — paczka zawierająca wynikowy `opencode.json`, `package.json`, `agents/`, `skills/`, `opencode-forge/` oraz puste katalogi konwencji,
  - **`.json`** — po potwierdzeniu pobiera pojedynczy plik `opencode.json` zawierający ustawienia środowiska oraz wszystkie definicje agentów w środku (bez plików `.md`),
  - **`Zapisz do folderu`** — bezpośredni zapis pełnej struktury `.opencode/` do wskazanego katalogu na dysku (w przeglądarkach obsługujących File System Access API).

---

## 9. Plan rozwoju (Roadmap)

Poniższe funkcje są zaplanowane na kolejne etapy rozwoju **OPENCODE FORGE**:

1. **Rozbudowa tłumaczeń i18n (EN i kolejne języki interfejsu)**
   - Dodanie kolejnych słowników tłumaczeń obok języka polskiego z automatycznym wykrywaniem języka przeglądarki (`navigator.language`).
2. **Notatki na płótnie (`annotations.notes`)**
   - Dodawanie karteczek z opisami architektury, komentarzami i legendą bezpośrednio na płótnie oraz zapisywanie ich treści i pozycji w `forge-config.json` bez zaśmiecania plików OpenCode.
3. **Nazwane grupy i ramki zaznaczeń (`annotations.groups`)**
   - Tworzenie wizualnych kontenerów logicznych grupujących powiązane karty agentów lub skilli pod wspólną etykietą i kolorem.


