---
max_turns: 10
allowed_tools: [Read, Glob, Grep, Skill, Agent]
runs: 2
timeout_seconds: 600
---

Design the types and modules first, no implementation yet.

We need rate limiting for our HTTP API. Each API key gets 100 requests per minute, some keys have a custom limit, and a blocked request must tell the caller how many seconds to wait. Counters live in a key-value store that supports atomic increment with expiry. The limiter is called from one middleware today and from a background job runner next quarter. The project is TypeScript.
