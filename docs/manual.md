# Podręcznik użytkownika — OPENCODE FORGE *(v0.12.1)*

**OPENCODE FORGE** to wizualny edytor środowisk **OpenCode**, w którym zamiast ręcznie składać zagnieżdżone pliki YAML i JSON, projektujesz drużyny agentów, globalne skille oraz konfigurację `opencode.json` na interaktywnym płótnie z podglądem wynikowych plików na żywo.

## Spis treści

1. [Metoda pracy w OPENCODE FORGE](#1-metoda-pracy-w-opencode-forge)
2. [Ogólny opis interfejsu — elementy stałe i specyficzne](#2-ogólny-opis-interfejsu-elementy-stałe-i-specyficzne)
3. [Obszar edycji: Agenci i Subagenci](#3-obszar-edycji-agenci-i-subagenci)
4. [Obszar edycji: Skille](#4-obszar-edycji-skille)
5. [Obszar edycji: opencode.json](#5-obszar-edycji-opencodejson)
6. [Panel Opcje, style i zarządzanie avatarami](#6-panel-opcje-style-i-zarządzanie-avatarami)
7. [Drzewo środowiska, opencode-forge oraz import i eksport](#7-drzewo-środowiska-opencode-forge-oraz-import-i-eksport)
8. [Rozbudowa i miejsce na większe obszary edycji](#8-rozbudowa-i-miejsce-na-większe-obszary-edycji)

---

## 1. Metoda pracy w OPENCODE FORGE

> Edytor traktuje folder `.opencode/` jako jedno spójne środowisko podzielone na wyspecjalizowane przestrzenie robocze. Przełączasz się między nimi na górnym pasku, a wszystkie zmiany od razu przeliczają się w panelu **Wynik .opencode** oraz w **Drzewie środowiska**.

Typowy cykl pracy wygląda w czterech krokach:

1. **Ustal punkt wyjścia** — zacznij z domyślnym agentem startowym, wyczyść projekt w panelu **Opcje**, wybierz gotowy szablon środowiska (lokalny lub z publicznego repozytorium GitHub) albo wczytaj istniejący folder `.opencode/` przyciskiem **Wczytaj**.
2. **Modeluj w odpowiedniej przestrzeni roboczej** — buduj relacje między agentami i subagentami w zakładce **Agenci**, definiuj wielokrotnego użytku instrukcje w zakładce **Skille** oraz (opcjonalnie) konfiguruj globalne ustawienia w **opencode.json**.
3. **Weryfikuj strukturę plików na żywo** — otwórz prawy panel **Wynik .opencode** oraz **Drzewo środowiska**, aby sprawdzić wygenerowane pliki `.md`, `SKILL.md`, `opencode.json` i metadane edytora.
4. **Wyeksportuj środowisko** — pobierz kompletne archiwum `.zip`, zapisz strukturę bezpośrednio na dysk (**Zapisz do folderu**) lub wyeksportuj pojedynczy wariant `opencode.json`.

---

## 2. Ogólny opis interfejsu — elementy stałe i specyficzne

Układ okna dzieli się na **stałą ramę edytora** (zawsze dostępną niezależnie od tego, nad czym aktualnie pracujesz) oraz **elementy kontekstowe**, które dopasowują się automatycznie do aktywnego obszaru edycji.

### A. Elementy stałe interfejsu (obecne w każdym obszarze)

- **Górny pasek narzędzi** — główna belka nawigacyjna u góry ekranu:
  - po lewej: nazwa aplikacji, numer wersji (`OPENCODE FORGE v0.12.1`) oraz kontekstowy przycisk **`Dodaj obszar zespołu`** (widoczny na płótnie **Agenci**);
  - w centrum: trójdzielny przełącznik przestrzeni (**`Agenci`** | **`Skille`** | **`opencode.json`**) z licznikami kart, przycisk **`Snap`** (magnes przyciągający karty do siatki `24px`, osi sąsiednich kart i stałego odstępu `24px`), **`Dopasuj`** (wyśrodkowanie widoku na wszystkie karty bieżącego obszaru) oraz **`Pomoc`** (otwiera ten podręcznik);
  - po prawej: **`Opcje`** (nowy projekt i szablony), **`Wczytaj`** (import z dysku), **`ZIP`** (szybki eksport paczki `.opencode`), **`Styl`** (wybór jednego z 3 schematów kolorystycznych interfejsu oraz domyślnego stylu avatarów dla nowych kart) i główny przycisk **`Wynik .opencode`**.
- **Interaktywne płótno i nawigacja przestrzenna**:
  - **dolny pasek wskazówek obsługi kart i płótna** — w lewym dolnym rogu obok przycisków zoomu wyświetla cztery zwięzłe podpowiedzi z ikonami: **Przeciągnij kartę** (`Klik + przeciągnięcie`), **Zaznacz kilka** (`Ctrl + Klik` / `Cmd + Klik` na macOS lub `Shift + ramka`, aby przenosić wiele kart naraz), **Przesuń tło** (`Przeciągnij tło`) oraz **Powiększ** (`Kółko myszy`); pasek można w każdej chwili zwinąć i rozwinąć;
  - przesuwanie widoku i zoomowanie rolką myszy lub przyciskami w **lewym dolnym rogu**;
  - **`MiniMap`** w **prawym dolnym rogu** ułatwiająca orientację przy rozbudowanych projektach (kolory węzłów odpowiadają typowi karty);
  - wskaźnik **`Zoom: %`** w **prawym górnym rogu** płótna oraz pływające powiadomienia o wykonanych operacjach (np. zapisie, imporcie lub błędzie) na górze obszaru roboczego.
- **Stałe panele boczne (drawery)**:
  - **Opcje projektu** (wysuwany z lewej) — reset płótna do projektu startowego lub pustego oraz biblioteka szablonów;
  - **Import .opencode** (wysuwany z lewej) — odczyt folderu `.opencode/` lub pliku `opencode.json` / `.jsonc` z dysku;
  - **Wynik .opencode** (wysuwany z prawej) — podgląd i edycja wynikowych plików wraz ze **stałą stopką eksportu** (`.zip`, pojedynczy `.json`, **Zapisz do folderu**);
  - **Drzewo środowiska** (wysuwany pomiędzy płótnem a panelem wynikowym) — prezentuje stałą kolejność katalogów `.opencode/` niezależnie od wybranej zakładki; pliki oznaczone **kłódką** (`package.json` oraz zawartość `opencode-forge/`) pozostają wyłącznie do odczytu.

### B. Elementy specyficzne dla wybranego obszaru edycji

Przełączenie zakładki na górnym pasku zmienia warstwę płótna, dostępne akcje kontekstowe oraz podświetlenie w drzewie:

| Obszar edycji | Górny pasek (lewa strona) | Warstwa płótna i pasek HUD | Karty i powiązania | Panel `Wynik .opencode` i `Drzewo środowiska` |
| --- | --- | --- | --- | --- |
| **Agenci** | Przycisk **`Dodaj obszar zespołu`** + ikona podpowiedzi `?` (podfoldery w `agents/`) | Podział poziomy na **Agenci** (`primary / all`) i **Subagenci** (`subagent`), dwa przyciski **`+ Dodaj`**, prostokątne ramki obszarów zespołów w tle | Karty agentów z avatarami, parametrami modelu, uprawnieniami, skillami, linie delegowania `task` do pojedynczych kart lub całych obszarów zespołów | Lista plików `agents/*.md` pogrupowana w foldery zespołów (także puste), tryb **Edytuj prompt**, podświetlony folder `agents/` |
| **Skille** | Ukryty przycisk obszaru zespołu (skille są wspólne dla projektu) | Jednolite tło **Skille · `skills/<nazwa>/SKILL.md`** + przycisk **`Dodaj skill`** | Karty **SKILL** z opisem, listą triggerów wywołania i treścią `SKILL.md` (bez połączeń) | Lista plików `skills/*/SKILL.md`, tryb edycji treści skilla, podświetlony folder `skills/` |
| **opencode.json** | Ukryty przycisk obszaru zespołu | Tło **`opencode.json` · globalna konfiguracja środowiska** + przycisk utworzenia / **`Nowa karta opencode.json`** | Wariantowe karty konfiguracji z przełącznikiem **`ON` / `OFF`**, MCP, providerami i uprawnieniami | Podgląd wynikowego `opencode.json`, podświetlony plik `opencode.json` w drzewie |
| **Większe obszary (rezerwa)** | Miejsce na kontekstowe kontrolki danego typu zasobu | Dedykowany pasek HUD z licznikiem zasobów i akcją dodawania | Karty i relacje właściwe dla przyszłych modułów (`commands/`, `tools/`, `plugins/`, `modes/`) | Sekcja wynikowa odpowiedniego katalogu i podświetlenie kolejnej pozycji na stałym drzewie |

---

## 3. Obszar edycji: Agenci i Subagenci

Zakładka **Agenci** jest głównym miejscem projektowania zespołów AI zapisywanych w `.opencode/agents/`.

### Obszary zespołów (`Dodaj obszar zespołu`) i wiele grup na płótnie

Tylko w zakładce **Agenci** w lewej części górnego paska znajduje się przycisk **`Dodaj obszar zespołu`**. Każde kliknięcie dodaje na płótno osobny, przesuwalny i skalowalny obszar zespołu reprezentujący podfolder `.opencode/agents/<nazwa_zespołu>/`:
- **Przesuwanie obszaru (wyłącznie za nagłówek)** — aby przesunąć obszar zespołu wraz ze wszystkimi przypisanymi do niego kartami agentów, chwyć za jego górny **nagłówek** (kursor zmienia się na wskaźnik przesuwania wyłącznie nad nagłówkiem; puste wnętrze obszaru zachowuje zwykły kursor, aby nie mylić przy zaznaczaniu kart i pracy na płótnie).
- **Zmiana rozmiaru** — najedź kursorem na dowolną z **4 krawędzi** lub **4 narożników** obszaru (kursor zmieni się w strzałki zmiany rozmiaru), a następnie przeciągnij ramkę. Po kliknięciu i zaznaczeniu obszaru w narożnikach pojawiają się dodatkowe uchwyty, a przy włączonym trybie **`Snap`** wymiary dopasowują się do siatki `24px`.
- **Warstwowanie i zaznaczenie** — obszar zespołu zawsze pozostaje warstwą **poniżej kart agentów** (również wtedy, gdy jest zaznaczony), dzięki czemu nigdy nie zakrywa kart. Zaznaczenie obszaru wyraźniej unosi jego ramę grubszym obramowaniem, mocniejszym cieniem oraz pełnym tłem i dolną krawędzią nagłówka (w stanie niezaznaczonym tło nagłówka jest wyciszone, pozostają widoczne same napisy i kontrolki).
- **Kolor i wzór tła (`Paleta i wzór tła`)** — kliknij **kwadracik koloru** w prawym górnym rogu nagłówka, aby otworzyć okno wyboru jednego z **6 kolorów** dopasowanych do motywu interfejsu oraz jednego z **3 stonowanych wzorów rastra tła**: **`Kropki`** (domyślny), **`Paski`** lub **`Siatka`** (wzory zachowują czytelność również przy oddaleniu płótna do `50%`). Okno palety otwiera się w warstwie ponad kartami agentów (nad nagłówkiem lub pod nim przy górnej krawędzi ekranu), więc karty w pobliżu narożnika go nie zasłaniają.
- **Nazwa, opis, licznik i usuwanie** — nagłówek mieści edytowalną nazwę folderu (`teamSlug`), opcjonalny **opis obszaru zespołu**, licznik przypisanych kart oraz przycisk kosza (usunięcie obszaru odłącza znajdujące się w nim karty z powrotem do katalogu głównego `.opencode/agents/` bez ich kasowania). Ustawienia koloru, wzoru, rozmiaru, pozycji i opisu zapisują się w `forge-config.json`.
- **Przypisanie karty do zespołu (`1 do 1`)** — przeniesienie karty agenta do wnętrza obszaru zespołu przypisuje ją do tego podfolderu (`agents/<zespół>/<agent>.md`). Wyciągnięcie karty poza obszar przenosi ją z powrotem do katalogu głównego (`agents/<agent>.md`).
- **Puste obszary zespołów** — nowo utworzony obszar bez kart rezerwuje swój katalog w **Drzewie środowiska**, w paczce `.zip` oraz przy bezpośrednim zapisie do folderu na dysku.

### Dwustrefowe płótno i zmiana trybu przez przeciągnięcie

Płótno agentów jest podzielone poziomą linią na dwie nieskończone strefy:
- **Górna strefa (`Agenci`)** — jednostki główne (`mode: primary` oraz `all`), z którymi użytkownik prowadzi sesję bezpośrednio.
- **Dolna strefa (`Subagenci`)** — jednostki pomocnicze (`mode: subagent`), wywoływane przez agentów głównych albo przez `@wzmiankę`.

Przeciągnięcie karty przez poziomą linię podziału automatycznie zmienia jej tryb pomiędzy `primary` a `subagent` — także wewnątrz obszaru zespołu. Pływające etykiety HUD po lewej stronie każdej strefy pokazują liczbę kart i udostępniają szybki przycisk **`+ Dodaj`**.

### Połączenia delegowania (`task`) i delegacja grupowa

1. Przeciągnij linię z **dolnego portu** karty Agenta do **górnego portu** karty Subagenta (delegacja indywidualna) **albo do jednego z 4 punktów na krawędziach obszaru zespołu** (delegacja grupowa).
2. Podpięcie nadzorcy do krawędzi obszaru zespołu dodaje w `permission.task` regułę grupową `<zespół>/*` oraz wszystkich aktualnych członków tego obszaru (bez duplikowania samego nadzorcy; ewentualna osobna linia do konkretnego członka ma wyższy priorytet).
3. Kliknij etykietę na środku połączenia (`task: allow`), aby zmienić regułę:
   - **`allow`** — agent może uruchomić subagenta lub grupę automatycznie;
   - **`ask`** — przed delegowaniem OpenCode poprosi użytkownika o potwierdzenie;
   - **`deny`** — wywołanie tego subagenta lub grupy jest zablokowane.
4. Aby usunąć relację, najedź na linię lub jej etykietę i kliknij przycisk **`(×)`** obok etykiety (albo zaznacz linię i użyj `Delete` / `Backspace`).

### Budowa karty agenta

- **Nagłówek i tożsamość**:
  - **Ścieżka i rola** (np. `SUBAGENT · team/reviewer.md`) wynikająca z obszaru zespołu, w którym znajduje się karta;
  - **Nazwa / klucz agenta** (np. `coder`, `reviewer`) używany jako nazwa pliku `.md` oraz klucz w JSON;
  - **Przełącznik trybu** (`primary` / `all` / `subagent`) bezpośrednio pod nazwą;
  - **Kwadratowy avatar** — nowa karta startuje ze znakiem `?`, a po uzupełnieniu nazwy i opisu dopasowuje portret z wybranego stylu. Kliknięcie avataru otwiera **Okno terminala** karty;
  - **Przyciski duplikowania i usuwania** w prawym górnym rogu oraz licznik przypisanych skilli pod nimi;
  - **Pole `description`** — opis roli wykorzystywany przez OpenCode przy automatycznym wyborze subagenta.
- **Model i parametry generowania**:
  - **`model`** (`provider/model`) — szybkie presety albo ręczny wpis identyfikatora (puste pole dziedziczy model sesji);
  - **`temp`** (`temperature`), **`top_p`** (włącz/wyłącz + regulacja krokiem `0.05`) oraz **`steps`** (limit wywołań narzędzi w turze).
- **Flagi widoczności i kolor**:
  - **`hidden`** (`false` / `true`) — ukrywa agenta z menu `@` i listy TUI, ale pozostawia możliwość delegowania do niego;
  - **`disable`** (`false` / `true`) — całkowicie wyłącza agenta (przydatne także do wyłączania wbudowanych agentów OpenCode);
  - **`color` (`#hex`)** — paleta szybkich kolorów lub dowolny kod `#hex`, który wyróżnia obramowanie karty na płótnie i kolor w TUI.
- **Macierz uprawnień (`permissions`) i Skille projektu**:
  - klikanie przycisków narzędzi (`read`, `edit`, `write`, `bash`, `webfetch`, `websearch`, `grep`, `glob`, `list`, `lsp`, `skill`, `todowrite`) oraz **Strażników bezpieczeństwa** (`external_directory` — dostęp poza folder projektu, `doom_loop` — bezpiecznik 3 identycznych wywołań z rzędu) przełącza stan między `allow` → `ask` → `deny` → `—`;
  - sekcja **`+ reguła`** pozwala dopisywać własne reguły wzorcowe (`action`, `resource`, `effect`), np. `bash` + `git status *` → `allow`;
  - **Skille projektu** wyświetlają listę z zakładki **Skille** w formie klikalnych tickmarków;
  - przy każdym polu i przycisku uprawnień na kartach (Agentów, Skilli i `opencode.json`) znajduje się ikona **`?`**, która po najechaniu lub kliknięciu wyświetla dymek wyjaśniający znaczenie opcji oraz jej wpływ na działanie OpenCode.
- **Prompt Markdown i własne pola**:
  - sekcja rozwijana **Prompt Markdown** służy do pisania instrukcji zapisywanej poniżej `---` w pliku `.md`;
  - **Własne pola** pozwalają dodać dowolne dodatkowe klucze (`string`, `number`, `boolean`) do frontmattera agenta.

### Okno terminala (szeroki edytor promptu i galeria avatarów)

Kliknięcie avataru na karcie agenta lub ikony powiększenia przy **Prompt Markdown** otwiera duże **Okno terminala** dla wybranego pliku `.opencode/agents/<ścieżka>.md`:
- **Górna część (przypięta)** prezentuje duży portret `300×300 px` po lewej oraz dane agenta i edycję opisu `description` po prawej.
- **Zmiana avataru w galerii**: najedź kursorem na duży portret, aby w jego **lewym górnym rogu** pojawił się przycisk z ikoną **ołówka**. Kliknięcie przełącza dolną sekcję okna na **galerię avatarów** pogrupowaną w **osobne poziome linie** dla każdej kategorii (z przewijaniem w bok). Przycisk **Odśwież** pobiera aktualną listę kategorii i plików z serwera bez przeładowania aplikacji.
- **Trójstronna synchronizacja promptu**: treść **Prompt Markdown** edytowana w oknie terminala, bezpośrednio na karcie agenta lub w panelu **Wynik .opencode → Edytuj prompt** jest zawsze zsynchronizowana w czasie rzeczywistym. W oknie terminala widoczny jest też status zmian oraz przycisk cofnięcia do stanu sprzed otwarcia okna.

---

## 4. Obszar edycji: Skille

Zakładka **Skille** zarządza globalną pulą wielokrotnego użytku instrukcji procedur zapisywanych w `.opencode/skills/<nazwa>/SKILL.md`.

### Układ płótna Skilli

- Pasek HUD u góry płótna wyświetla nazwę obszaru, wzorzec ścieżki `skills/<nazwa>/SKILL.md`, liczbę zdefiniowanych skilli oraz przycisk **`Dodaj skill`**.
- Skille są zasobem niezależnym od stref `primary / subagent` — na tej warstwie nie rysuje się linii podziału ani połączeń między kartami.

### Budowa karty skilla (`SKILL`)

1. **Nagłówek i kolor** — zawiera identyfikator (`slug`, który automatycznie kształtuje ścieżkę `skills/<nazwa>/SKILL.md`), przyciski palety kolorów `#hex`, duplikowania i usuwania karty.
2. **Opis (`description`)** — zwięzłe wyjaśnienie przeznaczenia skilla trafiające do frontmattera `SKILL.md`.
3. **Triggery wywołania** — lista słów kluczowych lub fraz pomocniczych ułatwiających aktywację umiejętności.
4. **Instrukcje `SKILL.md`** — treść procedury Markdown z licznikiem znaków, możliwością zwinięcia na karcie oraz przyciskiem powiększenia otwierającym **szeroki edytor modalny skilla**.

### Synchronizacja z agentami i wynikiem

Każde dodanie, zmiana nazwy lub usunięcie skilla na warstwie **Skille** natychmiast aktualizuje listę tickmarków na wszystkich kartach agentów w zakładce **Agenci**, a także listę plików `skills/*/SKILL.md` w panelu **Wynik .opencode** i w **Drzewie środowiska**.

---

## 5. Obszar edycji: `opencode.json`

Trzecia zakładka służy do wizualnego przygotowania **globalnej konfiguracji środowiska OpenCode v2** zgodnej ze schematem `https://opencode.ai/config.json`. Jest to warstwa opcjonalna — jeśli konfigurujesz wyłącznie pliki agentów w `agents/*.md` lub wklejasz własny plik `opencode.json`, możesz z niej w ogóle nie korzystać.

Na górnym pasku HUD obszaru **opencode.json** oraz na ekranie pustego stanu znajdują się bezpośrednie linki do oficjalnej dokumentacji OpenCode (**`Dokumentacja`** → `opencode.ai/docs/config/`, **`Referencje`** → `opencode.ai/docs/references/`, **`Schema JSON`** → `opencode.ai/config.json`), a dodatkowe odnośniki do odpowiednich rozdziałów znajdziesz także wewnątrz dymków **`?`** przy sekcjach karty.

### Świadome utworzenie pierwszej karty i wiele wariantów (`ON` / `OFF`)

- Gdy w projekcie nie ma jeszcze kart konfiguracji, po przejściu na zakładkę **opencode.json** pojawia się komunikat powitalny z przyciskiem **`Utwórz kartę konfiguracji opencode.json`** oraz odnośnikami do dokumentacji OpenCode v2.
- Po utworzeniu pierwszej karty możesz dodawać i duplikować kolejne karty (przycisk **`Nowa karta opencode.json`** na pasku HUD), porównując różne profile ustawień (np. lokalny vs produkcyjny).
- Każda karta ma przełącznik **`ON` / `OFF`** w nagłówku:
  - wszystkie karty **`ON`** są deterministycznie składane w wynikowy plik `.opencode/opencode.json`;
  - karty **`OFF`** nie trafiają do wynikowego `opencode.json`, ale nie tracą żadnych ustawień — są bezpiecznie przechowywane w `.opencode/opencode-forge/forge-config.json` oraz w pamięci sesji.

### Sekcje karty konfiguracji `opencode.json` (OpenCode v2)

Karta konfiguracji stawia na pierwszym planie opcje projektowe o realnym wpływie na pracę zespołu i środowiska, oddzielając je od ustawień lokalnych TUI (zarządzanych wewnątrz samej aplikacji OpenCode lub w `tui.json` — importowane z zewnątrz pole `theme` pozostaje zachowane pasywnie w eksporcie bez zaśmiecania karty). Dodatkowe sekcje są pogrupowane jako **zwijane panele tematyczne z licznikiem elementów**:

- **Serwery MCP (`mcp`)** — definicje serwerów lokalnych (`local`: komenda, argumenty, zmienne środowiskowe) oraz zdalnych (`remote`: adres URL, nagłówki), z indywidualnym przełącznikiem aktywności i limitem czasu;
- **Dostawcy modeli (`provider`)** — konfiguracja własnych lub niestandardowych dostawców inferencji (klucz dostawcy, nazwa, opcjonalny adapter `npm`, `baseURL`, zmienne środowiskowe klucza API oraz lista modeli wraz z limitami kontekstu i wyjścia);
- **Uprawnienia globalne (`permission`)** — macierz domyślnych reguł narzędzi OpenCode v2 (`read`, `edit`, `write`, `bash`, `webfetch`, `websearch`, `grep`, `glob`, `list`, `lsp`, `skill`, `todowrite`), **Strażników bezpieczeństwa** (`external_directory`, `doom_loop`) oraz własnych reguł szczegółowych;
- **Polityki dostawców LLM (`experimental.policies`)** *(zwijana, z licznikiem reguł)* — szybkie presety Spec-to-Code (**`Tylko Anthropic`**, **`Tylko OpenAI`**, **`Tylko Google`**, **`Tylko Ollama`**, **`Blokuj OpenAI`**) oraz edytor reguł `allow` / `deny` dla akcji `provider.use` i zasobów (np. `anthropic`, `openai`, `*`), pozwalający sztywno zablokować dozwolone modele LLM w zespole;
- **Referencje wiedzy (`references`)** *(zwijana, z licznikiem referencji)* — zewnętrzne źródła wiedzy zespołu definiowane pod aliasem jako lokalny katalog (`path`) lub repozytorium Git (`repository` z opcjonalnym `branch` i `description`);
- **Kompakcja · formatery · sieć** *(zwijana, z licznikiem aktywnych ustawień)* — ustawienia sesji OpenCode v2:
  - **Kompakcja (`compaction`)**: `auto` (automatyczne streszczanie historii), `keep.tokens` (budżet tokenów zachowywany po kompakcji) oraz `buffer` (rezerwa tokenów wyzwalająca kompresję);
  - **Sieć i migawki**: `websearch.provider` (wbudowane `exa`, `tavily`, `firecrawl`, `parallel`, `tinyfish`, `claude-agent`, tryb `random`, wyłączenie `false` oraz możliwość dodawania własnych wyszukiwarek) i `snapshot` (włączenie/wyłączenie migawek zmian w sesji);
  - **Formatery kodu (`formatter`)**: tryb dziedziczenia domyślnego, całkowite wyłączenie (`false`) lub lista własnych formaterów (`command` z placeholderem `$FILE`, `extensions`, opcjonalne `disabled`);
- **Kontekst · `plugin` · `watcher`** *(zwijana, z licznikiem)* — `instructions` (dodatkowe pliki reguł projektu), `plugin` (pakiety rozszerzeń) oraz `watcher.ignore` (wzorce ignorowane przez obserwator plików);
- **Opcjonalne nadpisania globalne** *(domyślnie zwinięta)* — opcjonalne pola `model`, `small_model`, `default_agent`, `share`, `autoupdate` oraz `$schema`, których OpenCode często używa w oparciu o lokalny stan użytkownika (wypełniaj tylko wtedy, gdy projekt ma je sztywno wymuszać).
- Przy każdej opcji na karcie znajduje się ikona **`?`** z dymkiem wyjaśniającym jej przeznaczenie, wpływ na działanie OpenCode oraz bezpośrednim linkiem do odpowiedniego rozdziału dokumentacji (tam, gdzie jest dostępny).

---

## 6. Panel Opcje, style i zarządzanie avatarami

### Panel „Opcje” (Nowy projekt i Szablony `.opencode`)

Przycisk **`Opcje`** na górnym pasku wysuwa z lewej strony panel podzielony na dwie części:
1. **Nowy projekt** — po potwierdzeniu resetuje płótno do wariantu **Startowy** (1 agent `coder` + 1 subagent `reviewer` połączeni delegacją + 2 skille) albo **Puste płótno** (od zera).
2. **Szablony `.opencode`** — domyślnie wyświetla bazowe szablony **Lokalne**, z możliwością przełączenia na widok **GitHub**:
   - **Szablony lokalne** wczytują kompletne, gotowe zespoły agentów, połączenia, skille i opcjonalne konfiguracje `opencode.json` natychmiast i bez dostępu do sieci.
   - **Pobieranie z GitHub** umożliwia wpisanie publicznego repozytorium (`owner/repo`), nazwy gałęzi/tagu oraz opcjonalnego podkatalogu w celu załadowania szablonu `.opencode` z zewnętrznego repozytorium.

### Menu „Styl” (motyw interfejsu i styl avatarów)

Menu **Styl** w prawej części górnego paska pozwala zmienić:
- **Schemat kolorystyczny** — jeden z 3 wbudowanych motywów (ciemny terminalowy, kontrastowy neonowy oraz jasny tryb edytorski);
- **Styl avatarów (nowe karty)** — filtr automatycznego doboru portretu dla nowo tworzonych kart (*Wszystkie*, *Cyberpunk*, *The Office*). Wybór ten nie nadpisuje wcześniej ustawionych avatarów na istniejących kartach.

### Zarządzanie własnymi avatarami z folderów serwera

Galeria avatarów w **Oknie terminala** odczytuje zawartość publicznego katalogu avatarów po stronie serwera bez konieczności edycji kodu źródłowego ani restartowania aplikacji:
1. Utwórz podfolder kategorii lub użyj istniejącego w ścieżce `src/assets/images/avatar/<nazwa_kategorii>/` (np. `cyberpunk/`, `office/` lub własna kategoria).
2. Umieść pliki graficzne spełniające konwencję nazewnictwa `avatar_<nazwa_postaci>.jpg` (obsługiwane formaty: `.jpg`, `.jpeg`, `.png`, `.webp`).
3. Otwórz galerię avatarów w **Oknie terminala** i kliknij **Odśwież** — nowa kategoria pojawi się jako osobna pozioma linia z zachowaniem oryginalnych kolorów dodanych grafik.

---

## 7. Drzewo środowiska, `opencode-forge` oraz import i eksport

### Drzewo środowiska

Przycisk **Zobacz drzewo środowiska** w prawym panelu **Wynik .opencode** otwiera podgląd struktury katalogu `.opencode/` aktualizowany na żywo. Kolejność pozycji na drzewie jest **zawsze stała**:
1. `opencode.json` (baza środowiska),
2. `package.json` (pomocniczy plik npm — tylko do odczytu),
3. `agents/` (pliki `.md` agentów i subagentów z ewentualnym podfolderem drużyny),
4. `skills/` (podkatalogi z plikami `SKILL.md`),
5. `opencode-forge/` (metadane edytora — tylko do odczytu),
6. przytłumione przyszłe foldery konwencji (`commands/`, `tools/`, `plugins/`, `modes/`).

Podczas przełączania zakładek **`Agenci` | `Skille` | `opencode.json`** zmienia się jedynie kolorowe obramowanie aktywnie edytowanego obszaru. Kliknięcie pliku z innej przestrzeni na drzewie automatycznie przenosi użytkownika na odpowiadające mu płótno, a kliknięcie pliku zablokowanego kłódką otwiera wyłącznie jego bezpieczny podgląd.

### Bezpieczna izolacja w `.opencode/opencode-forge/`

Silnik **OpenCode** odczytuje `opencode.json` (`.jsonc`) oraz znane katalogi konwencji, bezpiecznie ignorując katalog `opencode-forge/`. Edytor zapisuje w nim wyłącznie własne dane pomocnicze (nie należy ich edytować ręcznie):
- `forge-config.json` — motyw, styl avatarów, aktywna przestrzeń, ustawienie `Snap`, język interfejsu, współrzędne kart, definicje obszarów zespołów (`annotations.groups`), powiązania grupowe (`annotations.groupEdges`) oraz wszystkie włączone i wyłączone karty `opencode.json`;
- `forge-config.schema.json` — formalny schemat JSON Schema walidujący plik konfiguracyjny edytora;
- `forge-readme.md` — krótka informacja o przeznaczeniu folderu.

### Import i warianty eksportu

- **Import (`Wczytaj` na górnym pasku)**: otwiera panel *Import .opencode*, w którym możesz wskazać cały folder `.opencode/` (przez dialog systemowy lub przeciągając pliki) albo wczytać pojedynczy plik `opencode.json` / `.jsonc`. W zakładce **JSON** panelu **Wynik .opencode** dostępny jest też wariant **Wklej JSON** pozwalający załadować wklejoną konfigurację na płótno.
- **Eksport (stopka panelu `Wynik .opencode`)**:

| Akcja eksportu | Zawartość wyniku | Kiedy używać |
| --- | --- | --- |
| **`Pobierz środowisko .opencode (.zip)`** | Kompletne archiwum z bazowym `opencode.json`, `package.json`, `agents/`, `skills/`, `opencode-forge/` i pustymi katalogami konwencji | Standardowe przeniesienie lub pobranie całego projektu OpenCode |
| **`.json`** *(po potwierdzeniu)* | Pojedynczy plik `opencode.json` zawierający ustawienia globalne oraz definicje wszystkich agentów w środku (bez plików `.md`) | Gdy chcesz używać wyłącznie jednego pliku konfiguracyjnego bez katalogu `agents/` |
| **`Zapisz do folderu`** | Bezpośredni zapis pełnej struktury `.opencode/` do wskazanego katalogu na dysku (w przeglądarkach z File System Access API) | Szybka iteracja bezpośrednio na lokalnym folderze projektu |

---

## 8. Rozbudowa i miejsce na większe obszary edycji

Architektura **OPENCODE FORGE** oraz struktura tego podręcznika są przygotowane na kolejne, pełnoprawne obszary edycji wykraczające poza **Agentów**, **Skille** i **`opencode.json`**.

### Zarezerwowane obszary środowiska widoczne w Drzewie środowiska

Przytłumione katalogi na dole **Drzewa środowiska** reprezentują standardowe rozszerzenia OpenCode, które mają zarezerwowane miejsce w strukturze paczki `.opencode/` oraz w planie kolejnych zakładek płótna:

| Katalog OpenCode | Przeznaczenie przyszłego obszaru edycji | Planowane elementy na płótnie |
| --- | --- | --- |
| **`commands/`** | Własne polecenia slash wywoływane w sesji OpenCode (np. gotowe procedury przeglądu lub generowania) | Karty komend z szablonem wywołania, parametrami i powiązaniem z agentem docelowym |
| **`tools/`** | Niestandardowe narzędzia projektowe udostępniane agentom obok wbudowanych uprawnień | Karty definicji narzędzi, schematów argumentów oraz podpięcia pod macierz `permissions` |
| **`plugins/`** | Rozszerzenia i hooki cyklu życia sesji rejestrowane w projekcie | Zarządzanie modułami wtyczek z automatyczną synchronizacją listy `plugin` w `opencode.json` |
| **`modes/`** | Złożone tryby pracy i profile zachowania wykraczające poza podstawowy podział `primary` / `subagent` | Definicje profili trybów i powiązań z zestawami narzędzi |
| **`themes/`** | Własne motywy kolorystyczne interfejsu TUI OpenCode | Wizualny edytor palet i eksport plików motywów z podglądem na żywo |

### Planowane funkcje przekrojowe (dla wszystkich obszarów)

1. **Samodzielne notatki architektoniczne na płótnie (`annotations.notes`)** — dodawanie wolnostojących karteczek z komentarzami i legendą na każdym z obszarów płótna (obok dostępnego już opisu w nagłówku obszaru zespołu), zapisywanych w `forge-config.json` bez ingerencji w pliki OpenCode.
2. **Rozszerzone grupy zaznaczeń (`annotations.groups`)** — przeniesienie mechanizmu nazwanych obszarów i ramek także na płótna **Skille** i **`opencode.json`**.
3. **Rozszerzone tłumaczenia interfejsu (i18n)** — kolejne wersje językowe interfejsu oraz dokumentacji z automatycznym dopasowaniem do języka przeglądarki.

### Konwencja opisu kolejnych dużych modułów

> Każdy nowy, duży obszar dodany do przełącznika na górnym pasku otrzyma w tym podręczniku osobny rozdział według stałego układu:
> 1. **Rola w strukturze `.opencode/`** — jakich plików i katalogów dotyczy dany obszar.
> 2. **Elementy specyficzne na płótnie i górnym pasku** — jakie kontrolki kontekstowe dochodzą obok stałej ramy interfejsu.
> 3. **Budowa karty i powiązań** — szczegółowy opis sekcji, pól, edytorów modalnych oraz relacji z innymi kartami.
> 4. **Synchronizacja i eksport** — w jaki sposób zmiany łączą się z **Agentami**, **`opencode.json`**, **Drzewem środowiska** oraz wynikową paczką `.opencode`.
