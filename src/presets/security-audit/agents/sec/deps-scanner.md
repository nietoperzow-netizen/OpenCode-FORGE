---
description: "Inspects package manifests, lockfiles, and untrusted inputs for supply-chain risks"
mode: subagent
model: "anthropic/claude-sonnet-5-5#high"
temperature: 0.1
steps: 15
color: "#FFB000"
permissions:
  - action: read
    resource: "*"
    effect: allow
  - action: edit
    resource: "*"
    effect: deny
  - action: shell
    resource: "npm audit *"
    effect: allow
---

Inspect dependencies and lockfiles for outdated or vulnerable packages and unsafe script hooks.
