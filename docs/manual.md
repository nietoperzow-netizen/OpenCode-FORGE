# Podręcznik użytkownika — OPENCODE FORGE *(v0.9.0)*

## 1. Do czego służy ten wizualny edytor?

**OPENCODE FORGE** (`v0.9.0`) to wizualny konfigurator drużyn agentów i subagentów AI dla narzędzia **OpenCode**, oparty na interaktywnym płótnie (canvas).

Zamiast ręcznie pisać zagnieżdżone pliki konfiguracyjne i pilnować składni YAML lub JSON, możesz:
1. Układać karty **Agentów** i **Subagentów** na poziomo podzielonej przestrzeni roboczej oraz przełączać widok płótna na osobną warstwę **Skille** (przełącznik **Agenci | Skille** na górnym pasku).
2. Konfigurować wszystkie parametry wspierane przez dokumentację OpenCode (`mode`, `model`, `temperature`, `top_p`, `steps`, `hidden`, `disable`, `color`, `permissions`, przypisane `skills` oraz prompt systemowy).
3. Łączyć karty liniami delegowania, które automatycznie zapisują uprawnienia wywoływania subagentów (`allow`, `ask`, `deny`).
4. Eksportować gotową konfigurację bez duplikowania danych:
   - **kompletne środowisko `.opencode/`** (paczka `.zip` lub bezpośredni zapis do folderu na dysku) zawierające bazowy `opencode.json` (bez powielonej sekcji agentów), `package.json`, definicje agentów w `agents/[drużyna]/<nazwa>.md`, definicje skilli w `skills/<nazwa>/SKILL.md` oraz puste foldery `commands/`, `tools/`, `plugins/` i `modes/`,
   - **listę plików `.md`** (agentów albo `SKILL.md` skilli w zależności od aktywnego płótna, z ikoną celownika do szybkiego wycentrowania kamery) wraz z przyciskiem **Zobacz drzewo środowiska**, który wysuwa obok panel z podświetleniem aktywnie edytowanego katalogu,
   - **pojedynczy plik `opencode.json`** (przycisk **`.json`**) — po potwierdzeniu komunikatu pobiera wyłącznie jeden plik JSON z zapisaną w nim konfiguracją agentów (bez plików `.md`).
5. Wczytywać istniejące foldery `.opencode/` albo pojedyncze pliki `opencode.json` / `.jsonc` z konfiguracją agentów przez przycisk **Wczytaj** (otwiera panel *Import .opencode*; prezentowane w nim drzewo pokazuje statyczny obraz zasobu z dysku, a nie modyfikacje z płótna).
6. W każdej chwili otworzyć ten podręcznik bezpośrednio w aplikacji przez przycisk **Pomoc** na górnym pasku (pomiędzy **Dopasuj** a **Wczytaj**).

---

## 2. Budowa przestrzeni roboczej (Płótno i strefy)

Całe płótno jest podzielone **w poziomie na dwie strefy**:
- **Górna część (`Agenci`)** — domyślnie przeznaczona dla jednostek głównych (`mode: primary` oraz `all`), z którymi użytkownik rozmawia bezpośrednio.
- **Dolna część (`Subagenci`)** — przeznaczona dla wyspecjalizowanych jednostek pomocniczych (`mode: subagent`), wywoływanych przez agentów głównych lub przez `@wzmiankę`.

Przeciągnięcie karty przez poziomą linię podziału automatycznie zmienia jej tryb pomiędzy `primary` a `subagent`. Płótno można płynnie przesuwać, powiększać i pomniejszać (scroll / kontrolki zoomu / minimapa).

### Połączenia między kartami (delegowanie `task` / `subagent`)
- Przeciągnij linię z **dolnego portu** karty Agenta do **górnego portu** karty Subagenta.
- Kliknij etykietę na środku linii (`task: allow`), aby wybrać jeden z trzech efektów:
  - **`allow`** — Agent może wywołać Subagenta automatycznie,
  - **`ask`** — przed uruchomieniem Subagenta OpenCode zapyta użytkownika o zgodę,
  - **`deny`** — wywołanie tego Subagenta jest zablokowane.
- **Usuwanie połączenia:** najedź kursorem na linię lub jej etykietę, aby wyświetlić przycisk **`(×)`** obok etykiety i jednym kliknięciem usunąć relację.

---

## 3. Z czego składa się karta agenta?

Każda karta na płótnie odwzorowuje pojedynczego agenta (jeden plik `.md` lub jeden wpis w `opencode.json`):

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

### D. Macierz uprawnień (`permissions`)
- **Natywne narzędzia OpenCode** (`read`, `edit`, `write`, `shell`, `webfetch`, `grep`, `glob`, `list`, `skill`, `todowrite`): każde kliknięcie przełącza regułę pomiędzy `allow` → `ask` → `deny` → `—` (brak nadpisania).
- **Własne reguły (`+ reguła`)**: pozwalają zdefiniować szczegółowe zasady w formacie OpenCode V2 (`action`, `resource`, `effect`), np. `action: shell`, `resource: "git status *"`, `effect: allow`.
- **Skille projektu (tickmarki)**: globalna lista skilli zdefiniowanych na płótnie **Skille** dostępna na każdej karcie agenta w formie klikalnych przycisków z zaznaczeniem (tickmark).

### E. Przestrzeń Skille (`skills/<nazwa>/SKILL.md`)
- **Przełącznik `Agenci | Skille`** w górnym pasku przełącza płótno na osobną warstwę kart skilli oraz dostosowuje listę i podgląd `.md` w panelu **Wynik .opencode** i w drzewie środowiska.
- Każda karta skilla zawiera nagłówek **`SKILL`**, identyfikator (`skills/<nazwa>/SKILL.md`), opis (`description`), listę **triggerów wywołania** oraz treść instrukcji **Markdown** zapisywaną w `SKILL.md`.

### F. Prompt Markdown i własne pola
- **Prompt Markdown** — treść instrukcji systemowej zapisywana poniżej linii `---` w plikach `.md` (oraz jako `prompt` w `opencode.json`). Możesz ją edytować na żywo w trzech zsynchronizowanych miejscach:
  - bezpośrednio w rozwijanym polu na karcie (z możliwością rozciągnięcia w dół),
  - w szerokim oknie modalnym stylizowanym na kartotekę agenta (ikona powiększenia obok etykiety `Prompt Markdown` oraz wewnątrz pola tekstowego),
  - w prawym panelu **Wynik .opencode** po przełączeniu widoku pliku agenta na **Edytuj prompt**.
- **Własne pola** — sekcja pozwalająca dopisać dowolne niestandardowe klucze (`string`, `number`, `boolean`) do nagłówka YAML / obiektu JSON.
