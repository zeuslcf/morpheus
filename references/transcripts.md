# Transcripts

Session transcripts live at `~/.claude/projects/<slug>/<session>.jsonl`. The slug is the cwd with every non-alphanumeric character replaced by `-`. Pick the newest file by mtime. Subagent transcripts live under `<session>/subagents/`. Read the last messages first, then scan back for decision points. Never read transcripts from another project. To continue the same session instead, run `claude --resume`.
