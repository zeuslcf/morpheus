import { basename } from "node:path";

const TMP = /^(\/tmp\/|\/private\/tmp\/|\/var\/folders\/|\$TMPDIR)/;
const DB_CLIENT = /^(mysql|mariadb|psql|sqlite3|mongosh|redis-cli|wp\s+db\s+query|php\s+artisan\s+(tinker|db))\b/;
const LOCKFILES = new Set(["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lock", "bun.lockb", "composer.lock", "Gemfile.lock", "Cargo.lock", "poetry.lock", "uv.lock", "go.sum"]);
const BROWSER_MCP = /playwright|chrome|browser|context7|easel/i;
const MCP_WRITE = /(send|reply|forward|create|update|post|comment|upload|share|delete|trash|draft|label|mark_|move_|set_|add_|reorder)/i;

export const PROTECTED = /\.git\/morpheus\b|\.morpheus\/state\b|\/locks\/[0-9a-f]{12}|ledger\.mjs["']?\s+hook\b|learnings\.jsonl/;

const PREFIX = /^(?:[({]\s*|(?:then|do|else|elif|if|while|until|time|command|exec|env|sudo|nohup)\s+|\w+=\S*\s+)/;
const SHELL_C = /^(?:sh|bash|zsh|dash)\s+(?:-\w+\s+)*-\w*c\s+(["'])([\s\S]*)\1/;

function split(cmd) {
  const out = [];
  let quote = null;
  let current = "";
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) {
      if (c === quote) quote = null;
      current += c;
    } else if (c === '"' || c === "'") {
      quote = c;
      current += c;
    } else if (c === ";" || c === "\n" || c === "|" || c === "&") {
      out.push(current);
      current = "";
    } else {
      current += c;
    }
  }
  out.push(current);
  return out;
}

function normalize(segment) {
  let s = segment.trim();
  while (PREFIX.test(s)) s = s.replace(PREFIX, "");
  return s.replace(/^git\s+(?:(?:-C|-c)\s+\S+\s+)+/, "git ");
}

function pushesTrunk(s, ctx) {
  const args = s.split(/\s+/).slice(2).filter((a) => !a.startsWith("-"));
  const refs = args.slice(1);
  if (!refs.length) return ctx.branch === ctx.trunk;
  return refs.some((r) => r === ctx.trunk || r.endsWith(`:${ctx.trunk}`));
}

function rmTargetsOutside(s) {
  if (!/^rm\s+(-\w+\s+)*-\w*[rR]/.test(s)) return false;
  const targets = s.split(/\s+/).slice(1).filter((a) => !a.startsWith("-"));
  return targets.some((t) => {
    const p = t.replace(/^["']|["']$/g, "");
    if (TMP.test(p)) return false;
    return p === "." || p === "*" || p === ".git" || /^(\/|~|\$HOME|\.\.)/.test(p);
  });
}

const RULES_FILE = /\.morpheus\/(guards\.json|facts\.md)/;
const READS = /^(git\s+(add|diff|log|show|status|commit|restore\s+--staged)|cat|head|tail|less|wc|ls)\b/;

function classifySegment(s, ctx) {
  if (RULES_FILE.test(s) && !READS.test(s)) return { cls: "protected", why: "this repo's rules and facts change only when the owner types `promote <code>`" };
  if (/^git\s+push\b/.test(s)) {
    if (/\s(-f|--force)(\s|$)/.test(s) || /\s\+\S+/.test(s)) return { cls: "git", why: "force-push" };
    if (/\s--force-with-lease\b/.test(s) && (ctx.delivery !== "stack" || pushesTrunk(s, ctx))) return { cls: "git", why: "force-push outside a stack branch" };
    if (/\s(--delete|-d)\s/.test(s) || /\s:\S+/.test(s)) return { cls: "git", why: "remote branch deletion" };
    if (ctx.delivery !== "commit" && pushesTrunk(s, ctx)) return { cls: "git", why: `push to ${ctx.trunk} under ${ctx.delivery} delivery` };
  }
  if (/^git\s+commit\b/.test(s) && ctx.delivery !== "commit" && ctx.branch === ctx.trunk) return { cls: "git", why: `commit on ${ctx.trunk} under ${ctx.delivery} delivery` };
  if (/^git\s+reset\s.*--hard/.test(s)) return { cls: "git", why: "reset --hard" };
  if (/^git\s+clean\s.*-\w*f/.test(s)) return { cls: "git", why: "git clean" };
  if (/^git\s+branch\s.*-D\b/.test(s)) return { cls: "git", why: "branch deletion" };
  if (/^git\s+(branch\s.*(-f|--force)\b|update-ref\b|symbolic-ref\s+\S+\s+\S)/.test(s)) return { cls: "git", why: "moves a ref by hand" };
  if (/^gh\s+pr\s+merge\b/.test(s)) return { cls: "merge", why: "merge" };

  if (/\b(migrate:(fresh|reset|refresh|rollback)|db:wipe)\b/.test(s)) return { cls: "data", why: "destructive migration" };
  if (/^wp\s+(db\s+(reset|drop|import|clean)|site\s+(empty|delete))\b/.test(s)) return { cls: "data", why: "database reset" };
  if (DB_CLIENT.test(s) && /\b(DROP|TRUNCATE|FLUSHALL|FLUSHDB)\b|\bDELETE\s+FROM\b/i.test(s)) return { cls: "data", why: "destructive SQL" };
  if (/^(npx\s+)?(vercel|netlify|wrangler|firebase|fly|flyctl|serverless|sls|cap|dep|envoy|vapor)\b.*\b(deploy|publish|release)\b/.test(s)) return { cls: "data", why: "deploy" };
  if (/^(npm|pnpm|yarn|bun)\s+(run\s+)?(deploy|publish|release)\b/.test(s)) return { cls: "data", why: "deploy or publish" };
  if (/^(terraform\s+(apply|destroy)|kubectl\s+(apply|delete|rollout)|(docker|podman)\s+push)\b/.test(s)) return { cls: "data", why: "infrastructure change" };
  if (/^ssh\s/.test(s) || /^(rsync|scp)\b.*\S+@\S+:/.test(s)) return { cls: "data", why: "remote host" };
  if (rmTargetsOutside(s)) return { cls: "data", why: "recursive delete outside the task" };

  if (/^gh\s+(pr|issue)\s+(create|edit)\b/.test(s) && !(/^gh\s+pr\b/.test(s) && ctx.delivery !== "commit")) return { cls: "outbound", why: "creates or edits an issue or PR" };
  if (/^gh\s+(pr|issue)\s+(comment|close|reopen|review)\b/.test(s)) return { cls: "outbound", why: "posts to a PR or issue" };
  if (/^gh\s+api\b/.test(s) && /(--method|-X)\s*(POST|PATCH|PUT|DELETE)|\s(-f|-F|--field|--raw-field|--input)\b/i.test(s)) return { cls: "outbound", why: "writes through the GitHub API" };
  if (/^gh\s+release\s+(create|delete|edit)\b/.test(s)) return { cls: "outbound", why: "release" };
  if (/^(mail|sendmail|mutt|msmtp)\b/.test(s) || /hooks\.slack\.com/.test(s)) return { cls: "outbound", why: "sends a message" };

  if (/^(npm|pnpm)\s+(i|install|add)\s+[^-\s]/.test(s) || /^(npm|pnpm|yarn|bun)\s+(add|remove|uninstall|up|update|upgrade)\b/.test(s)) return { cls: "secrets", why: "dependency change" };
  if (/^composer\s+(require|remove|update|upgrade)\b/.test(s)) return { cls: "secrets", why: "dependency change" };
  if (/^(pip3?|uv\s+pip)\s+install\s+(?!-r\b|-e\b)\S/.test(s)) return { cls: "secrets", why: "dependency change" };
  if (/^(cargo\s+add|go\s+get|gem\s+install|bundle\s+(add|update)|brew\s+install|uv\s+add|poetry\s+add)\b/.test(s)) return { cls: "secrets", why: "dependency change" };
  if (/(>>?|\btee\s+(-a\s+)?)\s*\S*\.env(\.\w+)?(\s|$)/.test(s)) return { cls: "secrets", why: "writes an env file" };
  return null;
}

export function classifyCommand(cmd, ctx) {
  if (PROTECTED.test(cmd)) return { cls: "protected", why: "morpheus state is written only by the ledger" };
  for (const raw of split(cmd)) {
    const s = normalize(raw);
    if (!s) continue;
    const inner = SHELL_C.exec(s);
    const hit = inner ? classifyCommand(inner[2], ctx) : classifySegment(s, ctx);
    if (hit) return hit;
  }
  for (const sub of cmd.matchAll(/\$\(([^()]*)\)|`([^`]*)`/g)) {
    const hit = classifyCommand(sub[1] ?? sub[2], ctx);
    if (hit) return hit;
  }
  return null;
}

export function classifyPath(rel) {
  const name = basename(rel);
  if (/^\.env(\..+)?$/.test(name) && !/\.(example|sample|dist)$/.test(name)) return { cls: "secrets", why: "env file" };
  if (/\.(pem|key|p12|pfx)$/.test(name) || /^id_(rsa|ed25519|ecdsa)/.test(name) || /credentials.*\.json$/.test(name)) return { cls: "secrets", why: "credential file" };
  if (LOCKFILES.has(name)) return { cls: "secrets", why: "lockfile" };
  return null;
}

export function classifyMcp(toolName) {
  const m = /^mcp__(.+?)__(.+)$/.exec(toolName);
  if (!m || BROWSER_MCP.test(m[1])) return null;
  return MCP_WRITE.test(m[2]) ? { cls: "outbound", why: `${m[1]} write` } : null;
}
