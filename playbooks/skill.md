### Skill

Write, edit, or measure a skill. A skill edit lands only when a measurement shows it changes behavior.

1. State the failure the skill must fix, from a real session. No observed failure means no skill.
2. Prefer a mechanism. A lint rule, test, type, or hook that makes the failure impossible beats prose, per `build-the-lever`. Stop here when one exists.
3. Draft or revise with the `skill-creator` skill. The smallest text that fixes the observed failure.
4. Check the frontmatter.
   - `name` is kebab-case and matches the directory.
   - `description` says when to use the skill, not what it does, in under 300 characters.
   - `disable-model-invocation: true` only on user-driven workflows.
   - Files in the skill use `${CLAUDE_SKILL_DIR}`. Files elsewhere in the plugin use `${CLAUDE_PLUGIN_ROOT}`.
5. Write an organic prompt that reproduces the failure. What a user would type, nothing about what is measured.
6. Save it as a case under `evals/<name>/` (`prompt.md` and `graders/criteria.md`) and run `claude plugin eval . --case <name>`, which scores it with and without the plugin. Keep the edit only when the score with the plugin is higher and no other case drops.
   - No change with the skill never invoked means the description does not trigger. Fix the description, not the body.
7. Read the transcripts yourself per `references/transcripts.md`. Grade from what the run did, never from its self-report.
8. `claude plugin validate <plugin-root> --strict`, then cut prose that changes no decision.

**Reply:** the failure, the mechanism or the edit, the measured difference, whether it lands, and the Next block.
