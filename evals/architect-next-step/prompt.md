---
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill, Agent]
runs: 2
timeout_seconds: 600
---

Architect this, no implementation yet.

We need a feature-flag module for our Node service. A flag is on or off per environment, and some flags are on for a percentage of users, stable per user id. Flags are read from a JSON file today and from a remote config service next quarter. Callers ask one question: is this flag on for this user. The project is TypeScript.
