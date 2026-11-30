export interface OpenCodeOptionHint {
  title: string;
  description: string;
  impact: string;
  docsUrl?: string;
  docsLabel?: string;
}

export const PERMISSION_HINTS: Record<string, OpenCodeOptionHint> = {
  read: {
    title: 'read — Odczyt plików',
    description:
      'Pozwala agentowi odczytywać zawartość plików w projekcie.',
    impact:
      'Domyślnie w OpenCode ustawione na allow, ale wrażliwe pliki (.env, .env.*) są blokowane automatycznie.',
  },
  edit: {
    title: 'edit — Edycja i modyfikacja plików',
    description:
      'Główne uprawnienie zapisu w OpenCode. Obejmuje zbiorczo narzędzia edit, write, patch oraz multiedit.',
    impact:
      'Ustawienie deny blokuje wszystkie modyfikacje plików (idealne dla subagentów typu reviewer/auditor).',
  },
  write: {
    title: 'write — Tworzenie i nadpisywanie plików',
    description:
      'Kontroluje tworzenie nowych lub nadpisywanie całych plików. W nowszych wersjach OpenCode jest często pokrywane przez edit.',
    impact:
      'Warto ustawić spójnie z edit (np. deny dla agentów tylko do odczytu), aby starsze i nowsze reguły były jednoznaczne.',
  },
  bash: {
    title: 'bash — Wykonywanie poleceń terminala',
    description:
      'Steruje uruchamianiem komend powłoki (np. npm test, git status). W OpenCode właściwy klucz to bash, a nie shell.',
    impact:
      'Najważniejszy bezpiecznik: zalecane ask dla agentów roboczych, deny dla audytorów oraz szczegółowe wyjątki wzorcami (np. git status * -> allow).',
  },
  webfetch: {
    title: 'webfetch — Pobieranie stron URL',
    description:
      'Pozwala agentowi pobierać treść dokumentacji lub stron z podanych adresów URL.',
    impact:
      'Ustaw ask lub deny w projektach offline albo z poufną bazą kodu, aby ograniczyć wychodzące żądania sieciowe.',
  },
  websearch: {
    title: 'websearch — Wyszukiwanie w sieci',
    description:
      'Daje agentowi wbudowane narzędzie wyszukiwania informacji i dokumentacji w internecie (OpenCode v2).',
    impact:
      'Przydatne dla analityków i architektów; ustaw deny w zamkniętych repozytoriach offline.',
    docsUrl: 'https://opencode.ai/docs/websearch/',
  },
  grep: {
    title: 'grep — Przeszukiwanie treści (regex)',
    description:
      'Umożliwia szybkie wyszukiwanie fragmentów tekstu i wyrażeń regularnych w plikach projektu.',
    impact:
      'Operacja tylko do odczytu — bezpieczna do ustawienia na allow dla niemal każdego agenta.',
  },
  glob: {
    title: 'glob — Wyszukiwanie ścieżek plików',
    description:
      'Pozwala znajdować pliki według wzorców nazw i katalogów (np. src/**/*.ts).',
    impact:
      'Operacja tylko do odczytu — przyspiesza orientację agenta w strukturze repozytorium.',
  },
  list: {
    title: 'list — Listowanie katalogów',
    description:
      'Pozwala wypisać zawartość wskazanego katalogu projektu.',
    impact:
      'Operacja tylko do odczytu, przydatna przy eksploracji nieznanej struktury folderów.',
  },
  lsp: {
    title: 'lsp — Diagnostyka Language Server (LSP)',
    description:
      'Udostępnia agentowi informacje ze serwerów językowych (typy, definicje, błędy kompilacji) w OpenCode v2.',
    impact:
      'Zastępuje starsze narzędzia analizy kodu — pozwala szybko wychwycić błędy typów po edycji.',
    docsUrl: 'https://opencode.ai/docs/permissions/',
  },
  skill: {
    title: 'skill — Ładowanie instrukcji SKILL.md',
    description:
      'Kontroluje prawo agenta do wczytywania procedur z katalogu .opencode/skills/.',
    impact:
      'Przypisane niżej skille generują automatycznie reguły allow dla konkretnych nazw; gwiazdka (*) steruje pozostałymi skillami.',
  },
  todowrite: {
    title: 'todowrite — Lista zadań sesji (Todo)',
    description:
      'Pozwala agentowi prowadzić i aktualizować wewnętrzną checklistę kroków podczas długich zadań.',
    impact:
      'Pomaga agentom głównym planować pracę wieloetapową; można wyłączyć (deny) u prostych subagentów.',
  },
  external_directory: {
    title: 'external_directory — Dostęp poza folder projektu',
    description:
      'Strażnik uruchamiany automatycznie, gdy dowolne narzędzie próbuje odczytać lub zmienić plik poza katalogiem roboczym projektu.',
    impact:
      'Domyślnie ask. Chroni system i inne repozytoria przed przypadkową ingerencją agenta.',
  },
  doom_loop: {
    title: 'doom_loop — Bezpiecznik pętli błędów',
    description:
      'Wbudowany wyłącznik awaryjny uruchamiany, gdy agent wywoła dokładnie to samo narzędzie z tymi samymi argumentami 3 razy z rzędu.',
    impact:
      'Domyślnie ask. Zatrzymuje zapętlonego agenta, zanim zmarnuje limit tokenów i kroków.',
  },
};

export const AGENT_HINTS = {
  agentKey: {
    title: 'Identyfikator agenta (nazwa pliku .md)',
    description:
      'Techniczny klucz agenta używany jako nazwa pliku w .opencode/agents/ oraz identyfikator wywołania @nazwa.',
    impact:
      'Zmiana nazwy aktualizuje ścieżkę eksportu oraz odwołania w delegacjach task u nadzorców.',
  },
  mode: {
    title: 'Tryb pracy agenta (mode)',
    description:
      'Określa rolę agenta w OpenCode: primary (główny, przełączany klawiszem Tab), subagent (pomocnik wywoływany przez @ lub task) albo all (oba tryby).',
    impact:
      'Przeciągnięcie karty nad lub pod poziomą linię podziału płótna automatycznie przełącza kartę między strefą główną a subagentami.',
  },
  description: {
    title: 'Opis roli (description)',
    description:
      'Krótkie podsumowanie specjalizacji agenta widoczne dla użytkownika oraz dla głównego modelu podczas wyboru delegacji.',
    impact:
      'Bezpośrednio wpływa na to, jak trafnie nadzorcy OpenCode decydują się przekazać zadanie temu agentowi.',
  },
  model: {
    title: 'Model LLM (provider/model)',
    description:
      'Konkretny identyfikator modelu przypisany wyłącznie temu agentowi (opcjonalnie z wariantem, np. #high).',
    impact:
      'Pozostaw puste („dziedzicz”), jeśli agent ma używać modelu wybranego aktualnie przez użytkownika w sesji OpenCode.',
  },
  temperature: {
    title: 'temperature — Kreatywność vs determinizm',
    description:
      'Parametr próbkowania odpowiedzi modelu w skali od 0.0 (maksymalnie przewidywalny) do 1.0 (bardziej kreatywny).',
    impact:
      'Dla kodu i audytów sprawdzają się wartości 0.0–0.2. Wyłączenie („off”) przekazuje wartość domyślną dostawcy.',
  },
  top_p: {
    title: 'top_p — Próbkowanie jądrowe (Nucleus)',
    description:
      'Ogranicza wybór kolejnych tokenów do najbardziej prawdopodobnej puli o łącznej masie prawdopodobieństwa P.',
    impact:
      'Zwykle zostawia się wyłączone („off”), jeśli ustawiasz już temperature — używaj tylko do precyzyjnego dostrajania konkretnych modeli.',
  },
  steps: {
    title: 'steps — Limit kroków w turze',
    description:
      'Maksymalna liczba iteracji narzędziowych (wywołań narzędzi + odpowiedzi), jaką agent może wykonać w jednym zadaniu.',
    impact:
      'Chroni przed nieskończonymi pętlami i nadmiernym zużyciem tokenów; po przekroczeniu limitu agent podsumowuje stan prac.',
  },
  hidden: {
    title: 'hidden — Ukrycie na liście wyboru @',
    description:
      'Ukrywa agenta przed użytkownikiem w menu podpowiedzi @ oraz na liście przełącznika TUI.',
    impact:
      'Agent pozostaje aktywny i nadal może być wywoływany programowo przez innych agentów w ramach delegacji task.',
  },
  disable: {
    title: 'disable — Całkowite wyłączenie agenta',
    description:
      'Wyłącza ładowanie i możliwość uruchomienia tego agenta zarówno ręcznie, jak i przez delegację.',
    impact:
      'Przydatne do tymczasowego zawieszenia roli bez usuwania karty lub do blokowania wbudowanych agentów OpenCode o tej samej nazwie.',
  },
  color: {
    title: 'color — Kolor TUI i obramowania',
    description:
      'Opcjonalny kod koloru #hex zapisywany we frontmatterze agenta.',
    impact:
      'Wyróżnia kartę na płótnie edytora oraz koloruje plakietkę agenta w terminalu OpenCode.',
  },
  permissionsSection: {
    title: 'Uprawnienia agenta (permission)',
    description:
      'Nadpisują globalne uprawnienia z opencode.json wyłącznie dla tego agenta. Klikanie przycisków przełącza tryb: allow → ask → deny → domyślne.',
    impact:
      'Reguły szczegółowe („+ reguła”) ocenia się od góry do dołu — ostatnia pasująca reguła wygrywa (dlatego ogólne * dawaj przed wyjątkami).',
  },
  skillsSection: {
    title: 'Skille projektu przypisane do agenta',
    description:
      'Wybiera procedury z zakładki „Skille”, do których ten agent ma mieć bezpośredni dostęp.',
    impact:
      'Dla zaznaczonych skilli w pliku agenta generowane są reguły allow w sekcji permission.skill.',
  },
  promptSection: {
    title: 'Prompt Markdown (instrukcja systemowa)',
    description:
      'Główna treść instrukcji zapisywana poniżej nagłówka YAML (---) w pliku .opencode/agents/<agent>.md.',
    impact:
      'Definiuje zasady zachowania, format odpowiedzi i workflow agenta w trakcie każdej sesji.',
  },
  customFieldsSection: {
    title: 'Własne pola YAML / JSON',
    description:
      'Pozwala dopisać dowolne niestandardowe klucze (np. variant, options lub pola pluginów) do frontmattera agenta.',
    impact:
      'Przydatne dla nowych opcji OpenCode lub własnych rozszerzeń, które nie mają jeszcze osobnych suwaków na karcie.',
  },
} as const satisfies Record<string, OpenCodeOptionHint>;

export const CONFIG_HINTS = {
  cardEnabled: {
    title: 'Aktywność wariantu konfiguracji (ON / OFF)',
    description:
      'Przełącza, czy ustawienia z tej karty są łączone do wynikowego pliku .opencode/opencode.json.',
    impact:
      'Wyłączona karta („OFF”) nie trafia do eksportu opencode.json, ale bezpiecznie przechowuje swoje serwery i ustawienia w opencode-forge.',
  },
  mcpSection: {
    title: 'Serwery MCP (Model Context Protocol)',
    description:
      'Podpina zewnętrzne serwery narzędzi i źródeł danych (np. dokumentacja, bazy danych, Playwright, Jira) do środowiska OpenCode.',
    impact:
      'To najważniejszy element projektowego opencode.json — udostępnia nowe narzędzia wszystkim agentom w projekcie.',
    docsUrl: 'https://opencode.ai/docs/mcp-servers/',
  },
  mcpKey: {
    title: 'Nazwa klucza serwera MCP',
    description:
      'Unikalny identyfikator serwera w sekcji "mcp" pliku opencode.json.',
    impact:
      'Służy do rozróżniania narzędzi pochodzących z tego serwera i sterowania nimi z poziomu uprawnień.',
  },
  mcpType: {
    title: 'Typ połączenia MCP (remote / local)',
    description:
      'remote łączy się ze zdalnym adresem HTTP/SSE; local uruchamia proces CLI bezpośrednio na Twoim komputerze (np. przez npx).',
    impact:
      'Lokalne serwery MCP wykonują komendę w środowisku projektu — używaj wyłącznie zaufanych paczek.',
  },
  mcpEndpoint: {
    title: 'Adres URL lub komenda uruchomienia MCP',
    description:
      'Dla typu remote: pełny adres endpointu MCP. Dla typu local: polecenie startowe z argumentami (rozdzielane spacjami na tablicę).',
    impact:
      'OpenCode uruchamia wskazany proces lub nawiązuje połączenie przy starcie sesji.',
  },
  mcpTimeout: {
    title: 'Limit czasu odpowiedzi MCP (ms)',
    description:
      'Maksymalny czas oczekiwania (w milisekundach) na uruchomienie lub odpowiedź serwera MCP.',
    impact:
      'Zwiększ (np. 15000–30000 ms), gdy lokalny serwer MCP pobiera paczki przy starcie i domyślny timeout nie wystarcza.',
  },
  providerSection: {
    title: 'Dostawcy inferencji (provider)',
    description:
      'Konfiguruje niestandardowe bramy LLM, lokalne serwery modeli (Ollama, LM Studio, vLLM) lub firmowe proxy API.',
    impact:
      'Niezbędne, gdy korzystasz z własnego adresu baseURL, niestandardowej zmiennej klucza API lub modeli spoza domyślnego katalogu.',
    docsUrl: 'https://opencode.ai/docs/providers/',
  },
  providerKey: {
    title: 'Identyfikator dostawcy (provider ID)',
    description:
      'Klucz używany później przed ukośnikiem w nazwach modeli (np. ollama/qwen3-coder lub custom/my-model).',
    impact:
      'Pozwala kartom agentów odwoływać się bezpośrednio do modeli tego dostawcy.',
  },
  providerName: {
    title: 'Nazwa wyświetlana dostawcy (name)',
    description:
      'Czytelna dla człowieka etykieta dostawcy pokazywana w menu wyboru modeli OpenCode.',
    impact:
      'Ułatwia rozpoznanie dostawcy w TUI; opcjonalna — w razie braku OpenCode używa klucza provider ID.',
  },
  providerNpm: {
    title: 'Pakiet SDK dostawcy (opcjonalne pole npm)',
    description:
      'Określa adapter AI SDK używany do komunikacji z endpointem (np. @ai-sdk/openai-compatible).',
    impact:
      'Zostaw puste przy standardowych dostawcach; wpisz przy własnych bramkach zgodnych z OpenAI/Anthropic.',
  },
  providerBaseUrl: {
    title: 'Adres bazowy API (baseURL)',
    description:
      'Nadpisuje domyślny punkt końcowy API dostawcy (np. http://localhost:11434/v1 dla Ollama).',
    impact:
      'Kieruje cały ruch modeli zdefiniowanych pod tym dostawcą na wskazany serwer.',
  },
  providerEnv: {
    title: 'Zmienna środowiskowa klucza API',
    description:
      'Nazwa zmiennej systemowej (np. OPENROUTER_API_KEY), z której OpenCode odczyta token dostępu.',
    impact:
      'Pozwala bezpiecznie przechowywać sekret poza repozytorium — sam klucz nigdy nie trafia do opencode.json.',
  },
  providerModels: {
    title: 'Lista udostępnianych modeli',
    description:
      'Rozdzielone przecinkami identyfikatory modeli dostępnych pod tym dostawcą.',
    impact:
      'Rejestruje modele w słowniku dostawcy, aby były widoczne i wybieralne na liście modeli w OpenCode.',
  },
  permissionsSection: {
    title: 'Uprawnienia globalne (permission)',
    description:
      'Ustawia domyślną politykę bezpieczeństwa narzędzi dla całego projektu, zanim poszczególne karty agentów wprowadzą własne wyjątki.',
    impact:
      'Dobre miejsce na globalną ochronę poleceń bash lub dostępów poza projekt (external_directory) niezależnie od wybranego agenta.',
    docsUrl: 'https://opencode.ai/docs/permissions/',
  },
  policiesSection: {
    title: 'Polityki dostawców LLM (experimental.policies)',
    description:
      'Natywny mechanizm OpenCode v2 blokujący lub dopuszczający wybranych dostawców inferencji (provider.use) dla całego projektu.',
    impact:
      'Zablokowany dostawca jest całkowicie niedostępny dla agentów i wyboru modeli — idealne do wymuszenia konkretnego LLM w zespole spec-to-code.',
    docsUrl: 'https://opencode.ai/docs/policies/',
  },
  policyPreset: {
    title: 'Szybkie presety blokad LLM',
    description:
      'Jednym kliknięciem wstawia gotowe reguły polityk (np. zablokuj wszystkich dostawców poza Anthropic albo tylko lokalna Ollama).',
    impact:
      'Ułatwia szybkie zamknięcie listy modeli pod wymagania architekta lub audytu bezpieczeństwa.',
    docsUrl: 'https://opencode.ai/docs/policies/',
  },
  policyRule: {
    title: 'Reguła polityki (effect · action · resource)',
    description:
      'Określa efekt (allow lub deny), akcję (domyślnie provider.use) oraz identyfikator dostawcy albo wzorzec (*, ?).',
    impact:
      'Pozwala np. zablokować chmurę (*) i dopuścić tylko konkretny provider ID zdefiniowany na karcie.',
  },
  referencesSection: {
    title: 'Referencje wiedzy (references)',
    description:
      'Podpina zewnętrzne katalogi lokalne lub zdalne repozytoria Git jako nazwane warstwy dokumentacji i kodu referencyjnego.',
    impact:
      'Daje analitykom i agentom dostęp do specyfikacji, bibliotek czy innych projektów bez kopiowania plików do bieżącego repozytorium.',
    docsUrl: 'https://opencode.ai/docs/references/',
  },
  referenceAlias: {
    title: 'Alias referencji',
    description:
      'Krótka nazwa referencji w obiekcie "references" (np. docs, design-system, shared-spec).',
    impact:
      'Identyfikuje źródło wiedzy w konfiguracji oraz w pamięci podręcznej OpenCode.',
  },
  referenceTarget: {
    title: 'Ścieżka lokalna (path) lub repozytorium (repository)',
    description:
      'Dla typu lokalnego: ścieżka względna/bezwzględna (np. ../product-docs). Dla Git: owner/repo lub pełny adres URL.',
    impact:
      'OpenCode udostępnia katalog bezpośrednio lub klonuje zdalne repozytorium do lokalnego cache.',
  },
  referenceBranch: {
    title: 'Gałąź Git (branch — opcjonalna)',
    description:
      'Konkretna gałąź lub tag repozytorium Git (np. main, release/v2).',
    impact:
      'Pozostaw puste, aby OpenCode użył domyślnej gałęzi repozytorium.',
  },
  referenceDescription: {
    title: 'Opis przeznaczenia referencji (description)',
    description:
      'Wyjaśnia agentom, do jakich zadań lub decyzji architektonicznych mają wykorzystywać to źródło.',
    impact:
      'Pomaga modelowi trafnie sięgać po właściwą dokumentację podczas pracy spec-to-code.',
  },
  sessionSection: {
    title: 'Kompakcja v2, formatery, websearch i snapshot',
    description:
      'Grupuje ustawienia wykonawcze sesji OpenCode v2: rozmiar pamięci po kompakcji, automatyczne formatowanie kodu, wyszukiwarkę sieciową oraz migawki cofania zmian.',
    impact:
      'Pozwala precyzyjnie dopasować zachowanie sesji bez ręcznego przeglądania schematu JSON.',
    docsUrl: 'https://opencode.ai/docs/config/',
  },
  compactionAuto: {
    title: 'compaction.auto — Automatyczne streszczanie kontekstu',
    description:
      'Określa, czy OpenCode ma automatycznie streszczać starszą historię rozmowy po zbliżeniu się do limitu okna kontekstowego.',
    impact:
      'Wartość true zapobiega błędom przepełnienia limitu tokenów w długich sesjach.',
    docsUrl: 'https://opencode.ai/docs/compaction/',
  },
  compactionKeepTokens: {
    title: 'compaction.keep.tokens — Zachowane ostatnie tokeny',
    description:
      'Określa przybliżoną liczbę najnowszych tokenów rozmowy, które po kompakcji pozostają w oryginalnej, nieskompresowanej postaci obok podsumowania.',
    impact:
      'Zwiększ (np. 20000–30000), gdy chcesz, aby po kompakcji agent pamiętał więcej dokładnych detali bieżącego kodu (domyślnie ~15000).',
    docsUrl: 'https://opencode.ai/docs/compaction/',
  },
  compactionBuffer: {
    title: 'compaction.buffer — Bufor bezpieczeństwa okna',
    description:
      'Liczba tokenów zapasu poniżej limitu modelu, przy której uruchamia się kompakcja.',
    impact:
      'Większy bufor (np. 20000) zmniejsza ryzyko nagłego błędu przepełnienia przy dużym wywołaniu narzędzia.',
    docsUrl: 'https://opencode.ai/docs/compaction/',
  },
  formatterMode: {
    title: 'formatter — Automatyczne formatery kodu',
    description:
      'Steruje wbudowanymi lub własnymi formaterami uruchamianymi automatycznie po każdej edycji pliku przez agenta.',
    impact:
      'Możesz zostawić domyślne OpenCode, wyłączyć całkowicie (false) albo nadpisać własnymi komendami.',
    docsUrl: 'https://opencode.ai/docs/formatters/',
  },
  formatterEntry: {
    title: 'Wpis formatera (command, extensions, disabled)',
    description:
      'Definiuje nazwę formatera, komendę z symbolem $FILE (np. prettier --write $FILE) oraz obsługiwane rozszerzenia (np. .ts, .tsx).',
    impact:
      'Utrzymuje jednolity styl kodu generowanego przez cały zespół agentów.',
    docsUrl: 'https://opencode.ai/docs/formatters/',
  },
  websearchProvider: {
    title: 'websearch.provider — Wybór i własne wyszukiwarki',
    description:
      'Wybiera jednego z wbudowanych dostawców OpenCode v2 (exa, tavily, firecrawl, parallel, tinyfish, claude-agent), tryb random (automatyczny failover przy limitach), wyłącza narzędzie (false) albo pozwala dodać własnych dostawców.',
    impact:
      'Pomija pytanie o wyszukiwarkę przy pierwszym użyciu narzędzia websearch w sesji i utrwala wybraną wyszukiwarkę w opencode.json.',
    docsUrl: 'https://opencode.ai/docs/websearch/',
  },
  snapshotEnabled: {
    title: 'snapshot — Migawki stanu do cofania zmian',
    description:
      'Włącza lub wyłącza automatyczne migawki robocze umożliwiające cofanie zmian poleceniem /undo.',
    impact:
      'Zostaw domyślne lub true dla bezpiecznej pracy; wyłącz tylko w bardzo dużych repozytoriach, gdzie migawki spowalniają zapis.',
    docsUrl: 'https://opencode.ai/docs/snapshots/',
  },
  contextSection: {
    title: 'Kontekst i obserwacja projektu',
    description:
      'Grupuje pliki reguł dołączane do promptów, pluginy rozszerzające zachowanie OpenCode oraz wykluczenia obserwatora plików.',
    impact:
      'Wpływa bezpośrednio na jakość kontekstu projektu (instructions) oraz wydajność na dużych repozytoriach (watcher.ignore).',
    docsUrl: 'https://opencode.ai/docs/instructions/',
  },
  instructions: {
    title: 'instructions[] — Dodatkowe pliki instrukcji',
    description:
      'Ścieżki, wzorce glob lub adresy URL plików z wytycznymi projektu (np. AGENTS.md, CONTRIBUTING.md, docs/rules/*.md).',
    impact:
      'OpenCode automatycznie dołącza te dokumenty do kontekstu sesji, dzięki czemu nie musisz ich powtarzać w promptach agentów.',
  },
  plugins: {
    title: 'plugin[] — Wtyczki projektu',
    description:
      'Nazwy paczek npm lub ścieżki lokalnych pluginów OpenCode rozszerzających hooki i narzędzia.',
    impact:
      'Ładowane automatycznie po otwarciu projektu w OpenCode.',
  },
  watcherIgnore: {
    title: 'watcher.ignore[] — Wykluczenia obserwatora plików',
    description:
      'Wzorce katalogów i plików pomijanych przez obserwator zmian (np. node_modules/**, dist/**, .git/**).',
    impact:
      'Zmniejsza obciążenie CPU i pamięci w dużych projektach oraz zapobiega zbędnemu indeksowaniu artefaktów budowania.',
  },
  overridesSection: {
    title: 'Opcjonalne nadpisania globalne',
    description:
      'Ustawienia domyślne całego projektu, które OpenCode na co dzień potrafi zapisywać lokalnie na stacji roboczej użytkownika.',
    impact:
      'Zostaw puste, aby nie narzucać kolegom z zespołu konkretnego modelu ani globalnego zachowania aplikacji; wypełnij tylko wtedy, gdy repozytorium ma sztywno wymuszać te opcje.',
    docsUrl: 'https://opencode.ai/docs/config/',
  },
  model: {
    title: 'model — Sztywny model domyślny projektu',
    description:
      'Wymusza konkretny model główny (provider/model) dla sesji w tym projekcie.',
    impact:
      'Nadpisuje ostatnio wybrany model z lokalnego stanu OpenCode TUI — wypełniaj tylko wtedy, gdy projekt wymaga konkretnego modelu.',
  },
  smallModel: {
    title: 'small_model — Model pomocniczy do lekkich zadań',
    description:
      'Szybszy i tańszy model używany przez OpenCode do zadań pomocniczych (np. nadawanie tytułów sesji czy proste podsumowania).',
    impact:
      'Pozostaw puste, aby OpenCode sam dobrał lekki model z aktywnego dostawcy.',
  },
  defaultAgent: {
    title: 'default_agent — Domyślny agent startowy',
    description:
      'Nazwa agenta głównego (primary), który uruchamia się automatycznie po otwarciu sesji w tym projekcie.',
    impact:
      'Przydatne w projektach z własnym głównym koordynatorem zespołu (np. coder lub team/architect).',
  },
  share: {
    title: 'share — Polityka udostępniania sesji',
    description:
      'Określa, czy sesje można udostępniać ręcznie (manual), automatycznie (auto) czy udostępnianie jest zablokowane (disabled).',
    impact:
      'Ustawienie disabled w opencode.json bywa przydatne jako twarda blokada w repozytoriach z poufnym kodem.',
  },
  autoupdate: {
    title: 'autoupdate — Aktualizacje aplikacji OpenCode',
    description:
      'Steruje sprawdzaniem i instalacją aktualizacji samego CLI OpenCode (true, false lub notify — tylko powiadomienie).',
    impact:
      'Zwykle ustawiane globalnie na komputerze użytkownika; w projekcie zostaw „(brak)”, aby nie wymuszać polityki aktualizacji u innych.',
  },
  schemaUrl: {
    title: '$schema — Adres schematu walidacji JSON',
    description:
      'Wskazuje oficjalny schemat https://opencode.ai/config.json używany przez edytory kodu do podpowiedzi i sprawdzania błędów.',
    impact:
      'Nie wpływa na pracę agentów — domyślna wartość zapewnia poprawną walidację w IDE.',
  },
} as const satisfies Record<string, OpenCodeOptionHint>;

export const SKILL_HINTS = {
  skillKey: {
    title: 'Identyfikator skilla (folder SKILL.md)',
    description:
      'Nazwa techniczna podfolderu w .opencode/skills/<nazwa>/SKILL.md oraz klucz używany w uprawnieniu permission.skill.',
    impact:
      'Zmiana identyfikatora aktualizuje odwołania na wszystkich kartach agentów przypisanych do tego skilla.',
  },
  description: {
    title: 'Opis aktywacji skilla (description)',
    description:
      'Wyjaśnia agentom, w jakich zadaniach i sytuacjach powinni wczytać ten skill do kontekstu.',
    impact:
      'OpenCode prezentuje tę treść na liście dostępnych umiejętności — precyzyjny opis zwiększa trafność użycia procedury.',
  },
  triggers: {
    title: 'Triggery wywołania (triggers)',
    description:
      'Pomocnicze słowa kluczowe i frazy skojarzone z tą procedurą.',
    impact:
      'Ułatwiają kategoryzację skilla w zespole i szybkie dopasowanie kontekstowe.',
  },
  content: {
    title: 'Instrukcje procedury (treść SKILL.md)',
    description:
      'Szczegółowa checklista, kroki lub standardy zapisywane jako ciało Markdown pliku SKILL.md.',
    impact:
      'Wczytywana do kontekstu agenta dopiero w momencie wywołania narzędzia skill, co oszczędza tokeny na starcie sesji.',
  },
} as const satisfies Record<string, OpenCodeOptionHint>;
