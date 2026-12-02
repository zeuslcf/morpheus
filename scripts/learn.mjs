import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const CORRECTION = /^(no\b|nope\b|don'?t\b|stop\b|revert\b|undo\b|wrong\b|i (said|told)\b|still (broken|wrong|failing)\b|that'?s not\b)/i;
const DAY = 86400000;
const RAW_TTL_DAYS = 30;

function file(dataDir) {
  return join(dataDir, "learnings.jsonl");
}

export function load(dataDir) {
  if (!existsSync(file(dataDir))) return [];
  return readFileSync(file(dataDir), "utf8")
    .split("\n")
    .filter(Boolean)
    .flatMap((line) => {
      try {
        return [JSON.parse(line)];
      } catch {
        return [];
      }
    });
}

function save(dataDir, records) {
  mkdirSync(dataDir, { recursive: true });
  const tmp = `${file(dataDir)}.${process.pid}.tmp`;
  writeFileSync(tmp, records.map((r) => JSON.stringify(r)).join("\n") + (records.length ? "\n" : ""));
  renameSync(tmp, file(dataDir));
}

export function record(dataDir, { key, kind, repo, insight, session, sample }) {
  const records = load(dataDir);
  const ts = new Date().toISOString();
  const found = key && records.find((r) => r.key === key && r.repo === repo && r.status !== "dismissed");
  if (found) {
    found.count += 1;
    found.last = ts;
    if (sample) found.sample = String(sample).slice(0, 300);
    if (session && !found.sessions.includes(session)) found.sessions = [...found.sessions, session].slice(-10);
    if (found.status === "raw" && found.sessions.length >= 2) found.status = "suggested";
  } else {
    records.push({ key: key ?? null, kind, repo, insight: String(insight).slice(0, 200), sessions: session ? [session] : [], count: 1, first: ts, last: ts, status: "raw", ...(sample ? { sample: String(sample).slice(0, 300) } : {}) });
  }
  save(dataDir, records);
}

export function resolve(dataDir, repo, n, status) {
  const records = load(dataDir);
  const target = records.filter((r) => r.status === "suggested" && r.repo === repo)[n - 1];
  if (!target) return null;
  target.status = status;
  save(dataDir, records);
  return target;
}

export function correctionOf(prompt) {
  return CORRECTION.test(prompt.trim()) ? prompt.trim().split("\n")[0] : null;
}

function commandHead(toolName, toolInput) {
  if (toolName !== "Bash") return toolName;
  const words = String(toolInput?.command ?? "").trim().split(/\s+/);
  return /^[a-z][\w:-]*$/.test(words[1] ?? "") ? `${words[0]} ${words[1]}` : words[0];
}

export function failureKey(toolName, toolInput, error) {
  const line = String(error ?? "").trim().split("\n")[0].replace(/\S*\/\S+/g, "").replace(/\d+/g, "N").replace(/\s+/g, " ").trim().slice(0, 60);
  return `${commandHead(toolName, toolInput)}: ${line}`;
}

export function deniedKey(toolName, toolInput) {
  return `denied: ${commandHead(toolName, toolInput)}`;
}

export function suggestions(dataDir, repo) {
  return load(dataDir).filter((r) => r.status === "suggested" && r.repo === repo);
}

export function digest(dataDir, repo, stampPath) {
  const pending = suggestions(dataDir, repo);
  if (!pending.length) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (existsSync(stampPath) && readFileSync(stampPath, "utf8") === today) return null;
  mkdirSync(dirname(stampPath), { recursive: true });
  writeFileSync(stampPath, today);
  return `Morpheus has ${pending.length} recurring pattern${pending.length === 1 ? "" : "s"} from past sessions here (top: "${pending[0].key}", seen ${pending[0].count} times). Mention it to the user once, and offer \`/morpheus:reflect\`.`;
}

export function prune(dataDir) {
  const cutoff = Date.now() - RAW_TTL_DAYS * DAY;
  const records = load(dataDir);
  const kept = records.filter((r) => !(r.status === "raw" && r.count === 1 && Date.parse(r.last) < cutoff));
  if (kept.length !== records.length) save(dataDir, kept);
}
