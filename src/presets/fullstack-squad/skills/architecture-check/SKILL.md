---
name: architecture-check
description: "Weryfikuje spójność warstw aplikacji, granic modułów i kontraktów API przed wdrożeniem."
triggers:
  - architecture
  - refactor
  - schema
---

# Architecture Check

1. Sprawdź rozdzielenie warstwy UI od logiki domenowej i walidacji danych.
2. Zweryfikuj kontrakty API i kompatybilność wsteczną schematów JSON.
