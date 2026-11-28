---
description: "Scans codebases for exposed tokens, private keys, and insecure credential handling"
mode: subagent
model: "anthropic/claude-sonnet-5-5#high"
temperature: 0.0
steps: 15
color: "#8B5CF6"
permissions:
  - action: read
    resource: "*"
    effect: allow
  - action: grep
    resource: "*"
    effect: allow
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "*"
    effect: deny
---

Search for hardcoded API keys, credential leaks, SSRF sinks, and unsafe DOM injection patterns.
