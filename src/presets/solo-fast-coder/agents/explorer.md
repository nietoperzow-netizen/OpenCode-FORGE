---
description: "Fast read-only repository explorer locating symbols, definitions, and call sites"
mode: subagent
model: "anthropic/claude-haiku-4-5"
temperature: 0.0
steps: 12
color: "#38BDF8"
permissions:
  - action: read
    resource: "*"
    effect: allow
  - action: grep
    resource: "*"
    effect: allow
  - action: glob
    resource: "*"
    effect: allow
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
---

Quickly map relevant files, exports, and types using read-only search tools and return concise file paths with line numbers.
