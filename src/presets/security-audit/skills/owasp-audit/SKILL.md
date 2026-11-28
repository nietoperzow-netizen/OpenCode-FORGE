---
name: owasp-audit
description: "Lista kontrolna audytu bezpieczeństwa (OWASP Top 10, sekrety, uprawnienia, SSRF/XSS)."
triggers:
  - security
  - owasp
  - secrets
---

# OWASP Security Checklist

1. Zweryfikuj granice zaufania oraz walidację wszystkich wejść sieciowych i plikowych.
2. Sprawdź brak zakodowanych na stałe tokenów i kluczy API w plikach klienckich.
3. Oceń bezpieczeństwo tras HTTP pod kątem SSRF i path traversal.
