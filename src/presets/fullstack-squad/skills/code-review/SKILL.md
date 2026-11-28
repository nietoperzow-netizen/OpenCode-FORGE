---
name: code-review
description: "Checklist do przeglądu diffów, obsługi błędów i zgodności typów przed oddaniem zadania."
triggers:
  - review
  - diff
  - audit
---

# Code Review Checklist

1. Zweryfikuj obsługę błędów oraz przypadki brzegowe (puste tablice, brakujące dane).
2. Sprawdź bezpieczeństwo wejść użytkownika i brak sekretów w kodzie klienta.
3. Upewnij się, że typy TypeScript są ścisłe bez użycia `any`.
