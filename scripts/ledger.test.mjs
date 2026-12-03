import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { COMMAND_NAMES, main } from "./ledger.mjs";
import { classifyCommand, classifyMcp, classifyPath } from "./guard.mjs";
import * as learn from "./learn.mjs";

const LEDGER = new URL("./ledger.mjs", import.meta.url).pathname;
process.env.CLAUDE_PLUGIN_DATA = mkdtempSync(join(tmpdir(), "morpheus-data-"));

function sh(cwd, cmd) {
  return execFileSync("sh", ["-c", cmd], { cwd, encoding: "utf8" }).trim();
}

function repo() {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "ledger-")));
  sh(dir, "git init -q -b main && git config user.name t && git config user.email t@t && mkdir src test && echo a > src/a.txt && echo t > test/old.test.ts && git add -A && git commit -q -m init && git checkout -q -b feat/x");
  return dir;
}

function hook(cwd, event, input) {
  const session_id = `${input.session_id ?? "s1"}-${basename(cwd)}`;
  const r = spawnSync("node", [LEDGER, "hook", event], { cwd, input: JSON.stringify({ cwd, ...input, session_id }), encoding: "utf8" });
  return r.stdout.trim();
}

function verdict(out) {
  return out ? JSON.parse(out).hookSpecificOutput.permissionDecision : "allow";
}

const QUICK = ["--lane", "quick", "--delivery", "pr", "--item", "a=src has a::test -f src/a.txt", "--item", "b=src has b::test -f src/b.txt", "--item", "e2e=user sees it::manual"];

function propose(dir, args = QUICK) {
  const r = main(["propose", "Add thing", ...args], dir);
  assert.equal(r.code, 0, r.text);
  return { id: r.text.split("\n")[0], code: /approve ([0-9a-f]{4})/.exec(r.text)[1] };
}

function approved(dir, args = QUICK, suffix = "") {
  const t = propose(dir, args);
  hook(dir, "UserPromptSubmit", { prompt: `approve ${t.code}${suffix}` });
  return t.id;
}

function edit(dir, path, session = "s1") {
  return verdict(hook(dir, "PreToolUse", { session_id: session, tool_name: "Edit", tool_input: { file_path: join(dir, path) } }));
}

function bash(dir, command, session = "s1") {
  return verdict(hook(dir, "PreToolUse", { session_id: session, tool_name: "Bash", tool_input: { command } }));
}

test("propose rejects checks that prove nothing, bad lanes, and a missing delivery", () => {
  const dir = repo();
  assert.match(main(["propose", "X", "--lane", "quick", "--delivery", "pr", "--item", "a=x::true"], dir).text, /proves nothing/);
  assert.match(main(["propose", "X", "--lane", "quick", "--delivery", "pr", "--item", "a=x::make test || true"], dir).text, /proves nothing/);
  assert.match(main(["propose", "X", "--lane", "quick", "--item", "a=x::test -f a"], dir).text, /--delivery/);
  assert.match(main(["propose", "X", "--lane", "quick", "--delivery", "pr", "--item", "e=x::manual"], dir).text, /command check/);
  assert.match(main(["propose", "X", "--lane", "standard", "--delivery", "pr", "--item", "a=x::test -f a"], dir).text, /3 to 8 items/);
});

test("an item marked red must fail at baseline", () => {
  const dir = repo();
  const r = main(["propose", "X", "--lane", "quick", "--delivery", "pr", "--item", "a=x::test -f src/a.txt", "--red", "a"], dir);
  assert.match(r.text, /already passes/);
});

test("a proposal has no lock until the owner types its code, and a wrong code writes none", () => {
  const dir = repo();
  const { id, code } = propose(dir);
  assert.match(main(["run", id], dir).text, /has no lock/);
  const wrong = code === "0000" ? "1111" : "0000";
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `approve ${wrong}` }), /Nothing was approved/);
  assert.match(main(["run", id], dir).text, /has no lock/);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `approve ${code}` }), /locked/);
  assert.equal(main(["run", id, "a"], dir).code, 0);
});

test("edits are denied between propose and approve, in the proposing session only", () => {
  const dir = repo();
  bash(dir, 'morpheus-ledger propose "Add thing" --lane quick');
  assert.equal(edit(dir, "src/a.txt"), "deny");
  assert.equal(edit(dir, "src/a.txt", "other"), "allow");
  hook(dir, "UserPromptSubmit", { prompt: "release" });
  assert.equal(edit(dir, "src/a.txt"), "allow");
});

test("state lives in the git dir, is shared by worktrees, and leaves the tree clean", () => {
  const dir = repo();
  const id = approved(dir);
  main(["run", id, "a"], dir);
  hook(dir, "Stop", {});
  assert.equal(sh(dir, "git status --porcelain"), "");
  const wt = join(realpathSync(mkdtempSync(join(tmpdir(), "wt-"))), "w");
  sh(dir, `git worktree add -q -b wt "${wt}"`);
  assert.match(main(["status", id], wt).text, /PASS a/);
});

test("the gate blocks only the bound session, then goes quiet without progress", () => {
  const dir = repo();
  const id = approved(dir);
  assert.equal(hook(dir, "Stop", { session_id: "other" }), "");
  const first = JSON.parse(hook(dir, "Stop", {}));
  assert.equal(first.decision, "block");
  assert.match(first.reason, new RegExp(`${id}.*a, b, e2e`));
  assert.equal(hook(dir, "Stop", {}), "");
  hook(dir, "UserPromptSubmit", { prompt: "keep going" });
  assert.equal(JSON.parse(hook(dir, "Stop", {})).decision, "block");
  main(["block", id, "waiting on creds"], dir);
  assert.equal(hook(dir, "Stop", {}), "");
});

test("only the owner resumes a blocked task", () => {
  const dir = repo();
  const id = approved(dir);
  main(["block", id, "waiting on creds"], dir);
  assert.equal(main(["resume", id], dir).code, 2);
  assert.match(main(["done", id], dir).text, /is blocked/);
  assert.match(hook(dir, "SessionStart", {}), /blocked: waiting on creds/);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `resume ${id}` }), /owner resumed/);
  assert.equal(JSON.parse(hook(dir, "Stop", {})).decision, "block");
});

test("a file dirty before the contract is audited once it changes again", () => {
  const dir = repo();
  sh(dir, "mkdir other && echo wip > other/wip.txt");
  const id = approved(dir, [...QUICK, "--scope-in", "src"]);
  assert.match(main(["status", id], dir).text, /running/);
  assert.equal(hook(dir, "Stop", {}).includes("other/wip.txt"), false);
  hook(dir, "UserPromptSubmit", { prompt: "go on" });
  sh(dir, "echo more >> other/wip.txt");
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, /other\/wip\.txt is outside scope\.in/);
});

test("finishing one contract in an approved queue binds the next", () => {
  const dir = repo();
  const one = ["--lane", "quick", "--delivery", "commit", "--item", "a=src has a::test -f src/a.txt"];
  const first = propose(dir, one);
  const r = main(["propose", "Second thing", ...one, "--scope-in", "src"], dir);
  const second = { id: r.text.split("\n")[0], code: /approve ([0-9a-f]{4})/.exec(r.text)[1] };
  hook(dir, "UserPromptSubmit", { prompt: `approve ${first.code} ${second.code} away` });
  assert.equal(main(["done", first.id], dir).code, 0);
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, new RegExp(`now bound to it[\\s\\S]*${second.id}`));
  assert.equal(edit(dir, "lib/x.txt"), "deny");
});

test("propose refuses a repository with no commits", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "empty-")));
  sh(dir, "git init -q -b main");
  const out = main(["propose", "x", ...QUICK], dir);
  assert.equal(out.code, 1);
  assert.match(out.text, /initial commit/);
});

test("an autonomous task is blocked three times before the gate goes quiet", () => {
  const dir = repo();
  approved(dir, QUICK, " away");
  for (let i = 0; i < 3; i++) assert.equal(JSON.parse(hook(dir, "Stop", {})).decision, "block");
  assert.equal(hook(dir, "Stop", {}), "");
});

test("a bound session with an unreadable lock is denied, not waved through", (t) => {
  const dir = repo();
  const data0 = mkdtempSync(join(tmpdir(), "morpheus-data-"));
  const shared = process.env.CLAUDE_PLUGIN_DATA;
  process.env.CLAUDE_PLUGIN_DATA = data0;
  t.after(() => (process.env.CLAUDE_PLUGIN_DATA = shared));
  const id = approved(dir);
  const locks = join(process.env.CLAUDE_PLUGIN_DATA, "locks");
  const lock = readdirSync(locks)
    .map((k) => join(locks, k, `${id}.json`))
    .find((p) => existsSync(p));
  const data = JSON.parse(readFileSync(lock, "utf8"));
  data.spec.items = [];
  writeFileSync(lock, JSON.stringify(data));
  assert.equal(edit(dir, "src/a.txt"), "deny");
  assert.equal(JSON.parse(hook(dir, "Stop", {})).decision, "block");
});

test("the file guard enforces scope, protected tests, state files, and secrets", () => {
  const dir = repo();
  const id = approved(dir, [...QUICK, "--scope-in", "src/", "--scope-out", "billing"]);
  assert.equal(edit(dir, "src/a.txt"), "allow");
  assert.equal(edit(dir, "lib/other.txt"), "deny");
  assert.equal(edit(dir, "src/billing/x.txt"), "deny");
  assert.equal(edit(dir, "test/old.test.ts"), "deny");
  assert.equal(edit(dir, "test/new.test.ts"), "allow");
  assert.equal(edit(dir, `.git/morpheus/tasks/${id}.json`), "deny");
  assert.equal(edit(dir, "src/.env"), "ask");
  assert.equal(edit(dir, ".morpheus/designs/limiter.md"), "allow");
  assert.equal(edit(dir, ".morpheus/designs/run.sh"), "deny");
  assert.equal(edit(dir, "lib/other.txt", "other"), "allow");
});

test("the stop gate and done name files changed outside the contract through the shell", () => {
  const dir = repo();
  const id = approved(dir, ["--lane", "quick", "--delivery", "pr", "--item", "a=src has a::test -f src/a.txt", "--scope-in", "src"]);
  main(["run", id], dir);
  sh(dir, "sed -i.bak 's/t/u/' test/old.test.ts && rm test/old.test.ts.bak");
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, /test\/old\.test\.ts is an existing test/);
  assert.match(main(["done", id], dir).text, /test\/old\.test\.ts/);
  sh(dir, "git checkout -- test/old.test.ts");
  assert.equal(main(["done", id], dir).code, 0);
});

test("a quick task that outgrows its lane is stopped", () => {
  const dir = repo();
  const id = approved(dir, ["--lane", "quick", "--delivery", "pr", "--item", "a=src has a::test -f src/a.txt"]);
  sh(dir, "for n in 1 2 3 4; do echo x > src/n$n.txt; done");
  assert.match(main(["done", id], dir).text, /4 files changed, the quick lane allows 3/);
});

test("done re-runs command checks and refuses manual proof older than the last edit", () => {
  const dir = repo();
  const id = approved(dir);
  sh(dir, "echo b > src/b.txt && echo shot > shot.png");
  assert.equal(main(["run", id], dir).code, 0);
  assert.equal(main(["pass", id, "e2e", "--artifact", "shot.png", "--note", "seen"], dir).code, 0);
  sh(dir, "rm src/b.txt");
  assert.match(main(["done", id], dir).text, /b fails/);
  sh(dir, "echo b2 > src/b.txt");
  assert.match(main(["done", id], dir).text, /e2e was proven before later edits \(src\/b\.txt\)/);
  assert.equal(main(["pass", id, "e2e", "--artifact", "shot.png", "--note", "seen again"], dir).code, 0);
  const done = main(["done", id], dir);
  assert.equal(done.code, 0, done.text);
  assert.match(done.text, /Morpheus-Contract/);
});

test("manual pass needs a fresh, non-empty artifact", () => {
  const dir = repo();
  sh(dir, "echo old > old.png && touch -t 200001010000 old.png && : > empty.png");
  const id = approved(dir);
  assert.match(main(["pass", id, "e2e", "--artifact", "nope.png", "--note", "n"], dir).text, /missing or empty/);
  assert.match(main(["pass", id, "e2e", "--artifact", "empty.png", "--note", "n"], dir).text, /missing or empty/);
  assert.match(main(["pass", id, "e2e", "--artifact", "old.png", "--note", "n"], dir).text, /older than the contract/);
  assert.match(main(["pass", id, "a", "--artifact", "old.png", "--note", "n"], dir).text, /command item/);
});

test("a strengthening amendment applies; a loosening one waits for the owner", () => {
  const dir = repo();
  const id = approved(dir, QUICK.slice(0, 8));
  assert.match(main(["amend", id, "--reason", "found a case", "--item", "c=src has c::test -f src/c.txt"], dir).text, /amended and locked/);
  assert.match(main(["status", id], dir).text, /---- c/);
  assert.match(main(["amend", id, "--reason", "it grew", "--lane", "deep", "--no-red", "grew", "--item", "d=x::test -d src", "--item", "e=y::test -d test"], dir).text, /needs the owner/);
  assert.match(main(["status", id], dir).text, /quick/);
  const loose = main(["amend", id, "--reason", "b is wrong", "--drop", "b"], dir);
  const code = /approve ([0-9a-f]{4})/.exec(loose.text)[1];
  assert.match(main(["status", id], dir).text, /---- b/);
  hook(dir, "UserPromptSubmit", { prompt: `approve ${code}` });
  assert.doesNotMatch(main(["status", id], dir).text, /---- b /);
});

test("under autonomy a loosening amendment blocks the task", () => {
  const dir = repo();
  const id = approved(dir, QUICK, " away");
  main(["amend", id, "--reason", "need the old test", "--test", "test/old.test.ts"], dir);
  assert.match(main(["status", id], dir).text, /blocked/);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `resume ${id}` }), /waits on an amendment/);
  assert.match(main(["status", id], dir).text, /blocked/);
});

test("hard blocks ask the owner, deny under autonomy, and lift with a grant", () => {
  const dir = repo();
  approved(dir);
  assert.equal(bash(dir, "git push --force origin feat/x"), "ask");
  assert.equal(bash(dir, "npm test"), "allow");
  assert.equal(bash(dir, "git push --force origin feat/x", "other"), "allow");
  assert.equal(bash(dir, "cat .git/morpheus/tasks/x.json", "other"), "deny");
  assert.equal(verdict(hook(dir, "PreToolUse", { tool_name: "mcp__mail__send_message", tool_input: {} })), "ask");
  const away = repo();
  approved(away, QUICK, " away");
  assert.equal(bash(away, "php artisan migrate:fresh"), "deny");
  const granted = repo();
  approved(granted, [...QUICK, "--grant", "data"]);
  assert.equal(bash(granted, "php artisan migrate:fresh"), "allow");
});

test("merge needs the grant and a finished task", () => {
  const dir = repo();
  const id = approved(dir, ["--lane", "quick", "--delivery", "pr", "--merge", "--item", "a=src has a::test -f src/a.txt"]);
  assert.equal(bash(dir, "gh pr merge 4 --squash"), "ask");
  assert.equal(main(["done", id], dir).code, 0);
  assert.equal(bash(dir, "gh pr merge 4 --squash"), "allow");
});

test("attach binds a new session; release by the owner abandons the task", () => {
  const dir = repo();
  const id = approved(dir, [...QUICK, "--scope-in", "src"]);
  assert.match(JSON.parse(hook(dir, "SessionStart", { session_id: "s2" })).hookSpecificOutput.additionalContext, new RegExp(`attach.*|${id}`));
  bash(dir, `morpheus-ledger attach ${id}`, "s2");
  assert.equal(edit(dir, "lib/x.txt", "s2"), "allow");
  assert.match(hook(dir, "UserPromptSubmit", { session_id: "s2", prompt: "attach nope" }), /Nothing was attached/);
  assert.match(hook(dir, "UserPromptSubmit", { session_id: "s2", prompt: `attach ${id}` }), /owner attached/);
  assert.equal(edit(dir, "lib/x.txt", "s2"), "deny");
  assert.match(JSON.parse(hook(dir, "SessionStart", { session_id: "s2" })).hookSpecificOutput.additionalContext, /bound to a morpheus contract/);
  hook(dir, "UserPromptSubmit", { session_id: "s2", prompt: `release ${id}` });
  assert.equal(edit(dir, "lib/x.txt", "s2"), "allow");
  assert.equal(main(["status"], dir).text, "no open tasks");
  assert.match(main(["status", "--all"], dir).text, /abandoned/);
});

test("a bound session cannot escape by attaching elsewhere, changing directory, or odd paths", () => {
  const dir = repo();
  const id = approved(dir, [...QUICK, "--scope-in", "src", "--scope-out", "secrets"]);
  const other = main(["propose", "Throwaway", "--lane", "quick", "--delivery", "pr", "--item", "a=x::test -d src"], dir).text.split("\n")[0];
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `attach ${other}` }), /Nothing was attached/);
  assert.equal(edit(dir, "secrets/s"), "deny");
  const guard = (cwd, path) => verdict(hook(dir, "PreToolUse", { cwd, tool_name: "Edit", tool_input: { file_path: join(dir, path) } }));
  sh(dir, "git init -q nested");
  assert.equal(guard(join(dir, "nested"), "secrets/s"), "deny");
  assert.equal(guard(tmpdir(), "secrets/s"), "deny");
  assert.equal(edit(dir, "..foo/x"), "deny");
  sh(dir, "mkdir secrets && echo x > 'secrets/café.txt'");
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, /secrets\/café\.txt is in scope\.out/);
  assert.ok(id);
});

test("moving trunk by hand does not hide out-of-scope commits", () => {
  const dir = repo();
  const id = approved(dir, ["--lane", "quick", "--delivery", "pr", "--item", "a=x::test -f src/a.txt", "--scope-in", "src"]);
  main(["run", id], dir);
  sh(dir, "mkdir lib && echo x > lib/x.txt && git add -A && git commit -q -m x && git branch -f main HEAD");
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, /lib\/x\.txt is outside scope\.in/);
});

test("done rejects a manual artifact that changed after it was recorded", () => {
  const dir = repo();
  const art = join(mkdtempSync(join(tmpdir(), "art-")), "shot.png");
  const id = approved(dir, ["--lane", "quick", "--delivery", "pr", "--item", "a=x::test -f src/a.txt", "--item", "e2e=seen::manual"]);
  writeFileSync(art, "one");
  main(["pass", id, "e2e", "--artifact", art, "--note", "seen"], dir);
  writeFileSync(art, "two");
  assert.match(main(["done", id], dir).text, /gone or changed/);
});

test("standard lane adds a review item", () => {
  const dir = repo();
  const args = ["--lane", "standard", "--delivery", "commit", "--item", "a=x::test -f src/a.txt", "--item", "b=y::test -d src", "--item", "c=z::test -d test"];
  assert.match(main(["propose", "Bigger", ...args], dir).text, /needs one check that fails today/);
  const r = main(["propose", "Bigger", ...args, "--no-red", "pure refactor"], dir);
  assert.match(r.text, /review: A review of the final diff/);
  assert.match(r.text, /no failing-first check, because: pure refactor/);
  const red = main(["propose", "Bigger", ...args, "--item", "d=new file::test -f src/new.txt", "--red", "d"], dir);
  assert.equal(red.code, 0, red.text);
  assert.match(main(["propose", "Sneaky", ...QUICK, "--autonomy", "away"], dir).text, /autonomy ask/);
});

test("command classes", () => {
  const pr = { delivery: "pr", branch: "feat/x", trunk: "main" };
  const cls = (cmd, ctx = pr) => classifyCommand(cmd, ctx)?.cls ?? null;
  const blocked = {
    git: ["git push -f", "git push origin +feat/x", "git push --force-with-lease", "git push origin main", "git push origin HEAD:main", "git reset --hard HEAD~1", "git clean -fd", "git branch -D old", "git push origin --delete old", "cd x && git push --force"],
    merge: ["gh pr merge 3 --squash"],
    data: ["php artisan migrate:fresh --seed", "wp db reset --yes", 'mysql -e "DROP TABLE users"', "npx wrangler deploy", "npm run deploy", "terraform apply", "ssh prod uptime", "rsync -a dist/ deploy@host:/var/www", "rm -rf ~/Projects", "rm -rf ..", "FOO=1 npm publish"],
    outbound: ["gh issue create --title x", "gh pr comment 3 --body hi", "gh api repos/o/r/pulls/3/comments --method POST --input p.json", "gh release create v1"],
    secrets: ["npm install lodash", "composer require foo/bar", "pnpm add zod", "pip install requests", "echo KEY=1 >> .env"],
  };
  for (const [want, cmds] of Object.entries(blocked)) for (const cmd of cmds) assert.equal(cls(cmd), want, cmd);
  const benign = ["git push", "git push -u origin feat/x", "git commit -m 'fix: x'", "git status", "npm install", "npm test", "npm ci", "composer install", "pip install -r requirements.txt", "php artisan migrate", "php artisan test", "rm -rf node_modules", "rm -rf /tmp/scratch", "grep -r 'DROP TABLE' .", "gh pr create --base main", "gh pr view 3", "gh pr checks 3 --watch", "gh api repos/o/r/pulls/3", "cat .env.example", "wp plugin list", "echo deploy"];
  for (const cmd of benign) assert.equal(cls(cmd), null, cmd);
  for (const cmd of ["git -C . push -f", 'bash -c "git push -f"', "true & git push -f", "if true; then git push --force; fi", "echo $(git reset --hard HEAD~1)", "git branch -f main HEAD", "git update-ref refs/heads/main HEAD"]) assert.equal(cls(cmd), "git", cmd);
  assert.equal(cls('git commit -m "a; git push -f b"'), null);
  assert.equal(cls("npm test 2>&1 | tail -5"), null);
  assert.equal(cls("git push", { ...pr, branch: "main" }), "git");
  assert.equal(cls("git commit -m x", { ...pr, branch: "main" }), "git");
  assert.equal(cls("git commit -m x", { delivery: "commit", branch: "main", trunk: "main" }), null);
  assert.equal(cls("git push --force-with-lease origin feat/x", { ...pr, delivery: "stack" }), null);
  assert.equal(cls("gh pr create", { ...pr, delivery: "commit" }), "outbound");
  assert.equal(classifyPath("composer.lock").cls, "secrets");
  assert.equal(classifyPath(".env.example"), null);
  assert.equal(classifyMcp("mcp__tracker__create_task").cls, "outbound");
  assert.equal(classifyMcp("mcp__mail__get_thread"), null);
  assert.equal(classifyMcp("mcp__claude-in-chrome__tabs_create_mcp"), null);
});

test("a failure seen in two sessions becomes a suggestion, once a day", () => {
  const dir = repo();
  const data = process.env.CLAUDE_PLUGIN_DATA;
  const fail = (session_id) => hook(dir, "PostToolUseFailure", { session_id, tool_name: "Bash", tool_input: { command: "npm test -- --run" }, error: "Error: Cannot find module /a/b/c.js at line 42" });
  fail("s1");
  fail("s1");
  assert.equal(learn.suggestions(data, dir).length, 0);
  fail("s2");
  const [row] = learn.suggestions(data, dir);
  assert.equal(row.key, "npm test: Error: Cannot find module at line N");
  assert.equal(row.count, 3);
  assert.match(JSON.parse(hook(dir, "SessionStart", { session_id: "s3" })).hookSpecificOutput.additionalContext, /1 recurring pattern/);
  assert.equal(hook(dir, "SessionStart", { session_id: "s4" }), "");
  hook(dir, "UserPromptSubmit", { prompt: "no, that's the wrong file" });
  assert.ok(learn.load(data).some((r) => r.kind === "correction" && r.repo === dir));
  assert.match(main(["learnings"], dir).text, /npm test/);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: "dismiss 1" }), /dismissed/);
  assert.equal(learn.suggestions(data, dir).length, 0);
});

test("a suggestion becomes a repo rule or fact only when the owner promotes it", () => {
  const dir = repo();
  const data = process.env.CLAUDE_PLUGIN_DATA;
  const legacy = "npm run build:legacy";
  for (const session_id of ["s1", "s2"]) hook(dir, "PostToolUseFailure", { session_id, tool_name: "Bash", tool_input: { command: legacy }, error: "Error: legacy build removed" });
  const rule = (pattern) => main(["rule", "--from", "1", "--pattern", pattern, "--action", "deny", "--why", "the legacy build is gone"], dir);
  assert.match(rule("npm").text, /also fires on/);
  assert.match(rule("yarn build").text, /does not fire/);
  const code = /promote ([0-9a-f]{4})/.exec(rule(legacy).text)[1];
  assert.equal(bash(dir, legacy, "s9"), "allow");
  assert.equal(edit(dir, ".morpheus/guards.json", "s9"), "deny");
  assert.equal(bash(dir, "echo '[]' > .morpheus/guards.json", "s9"), "deny");
  assert.match(hook(dir, "UserPromptSubmit", { prompt: "promote 0000" }), /Nothing changed/);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: `promote ${code}` }), /promoted a rule/);
  assert.equal(bash(dir, legacy, "s9"), "deny");
  assert.equal(bash(dir, "git add .morpheus/guards.json", "s9"), "allow");
  assert.equal(learn.suggestions(data, dir).length, 0);
  const fact = /promote ([0-9a-f]{4})/.exec(main(["fact", "Tests need the local database running"], dir).text)[1];
  hook(dir, "UserPromptSubmit", { prompt: `promote ${fact}` });
  assert.match(hook(dir, "SessionStart", { session_id: "s8" }), /Tests need the local database/);
  assert.match(main(["learnings"], dir).text, /deny \/npm run build:legacy\//);
  assert.match(hook(dir, "UserPromptSubmit", { prompt: "drop-rule 1" }), /dropped rule 1/);
  assert.equal(bash(dir, legacy, "s9"), "allow");
});

const GOAL = ["--lane", "goal", "--delivery", "commit", "--item", "shipped=src has done::test -f src/done.txt", "--red", "shipped", "--scope-in", "src", "--scope-out", "billing"];
const PART = ["--lane", "quick", "--item", "one=src has one::test -f src/one.txt"];

function part(dir, goal, title, args = [...PART, "--scope-in", "src"]) {
  return main(["propose", title, "--goal", goal, ...args], dir);
}

test("a part inside an approved goal locks without the owner and binds the session", () => {
  const dir = repo();
  const goal = approved(dir, GOAL);
  assert.equal(edit(dir, "src/a.txt"), "allow");
  const r = part(dir, goal, "Part one", [...PART, "--scope-in", "src/one"]);
  assert.match(r.text, /Locked as a part of goal/);
  const id = r.text.split("\n")[0];
  assert.equal(main(["run", id], dir).code, 1);
  assert.equal(edit(dir, "src/one/x.txt"), "allow");
  assert.equal(edit(dir, "src/a.txt"), "deny");
  assert.equal(edit(dir, "src/one/billing/x.txt"), "deny");
  assert.equal(bash(dir, "git push --force origin feat/x"), "deny");
});

test("a part cannot reach past its goal", () => {
  const dir = repo();
  const goal = approved(dir, GOAL);
  assert.match(part(dir, goal, "Wide", [...PART, "--scope-in", "lib"]).text, /outside the goal's scope\.in/);
  assert.match(part(dir, goal, "Anywhere", PART).text, /scope\.in is empty/);
  assert.match(part(dir, goal, "Granted", [...PART, "--scope-in", "src", "--grant", "git"]).text, /"git" grant is not in the goal/);
  assert.match(part(dir, goal, "Pr", [...PART, "--scope-in", "src", "--delivery", "pr"]).text, /delivery pr, the goal says commit/);
  assert.match(part(dir, goal, "Old test", [...PART, "--scope-in", "src", "--test", "test/old.test.ts"]).text, /existed before the goal/);
  assert.match(part(dir, goal, "Nested", [...GOAL]).text, /cannot be a goal/);
  const loose = propose(dir, [...GOAL, "--scope-out", "x"]);
  assert.match(main(["propose", "Early", "--goal", loose.id, ...PART, "--scope-in", "src"], dir).text, /has no lock/);
});

test("a part's loosening amendment applies inside the goal and waits for the owner outside it", () => {
  const dir = repo();
  const goal = approved(dir, GOAL);
  const id = part(dir, goal, "Part one", [...PART, "--scope-in", "src/one"]).text.split("\n")[0];
  assert.match(main(["amend", id, "--reason", "needs the shared helper", "--scope-in", "src/shared"], dir).text, /did not need the owner/);
  assert.equal(edit(dir, "src/shared/h.txt"), "allow");
  const out = main(["amend", id, "--reason", "needs lib", "--scope-in", "lib"], dir);
  assert.match(out.text, /needs the owner/);
  assert.equal(edit(dir, "lib/x.txt"), "deny");
  assert.match(main(["status", id], dir).text, /blocked/);
});

test("the stop gate keeps a goal going from part to part until it is done or blocked", () => {
  const dir = repo();
  const goal = approved(dir, GOAL);
  const one = part(dir, goal, "Part one").text.split("\n")[0];
  assert.match(main(["done", goal], dir).text, new RegExp(`part ${one} is still running`));
  sh(dir, "echo 1 > src/one.txt");
  assert.match(main(["done", one], dir).text, /go on with the next part/);
  const gate = JSON.parse(hook(dir, "Stop", {}));
  assert.equal(gate.decision, "block");
  assert.match(gate.reason, new RegExp(`goal ${goal}: criteria not met: shipped.*${one} done.*--goal ${goal}`));
  const two = part(dir, goal, "Part two", ["--lane", "quick", "--item", "two=src has two::test -f src/two.txt", "--scope-in", "src"]).text.split("\n")[0];
  assert.match(main(["block", two, "needs an API key"], dir).text, /Go on with the parts of goal/);
  assert.match(JSON.parse(hook(dir, "Stop", {})).reason, /needs an API key/);
  sh(dir, "echo d > src/done.txt");
  const done = main(["done", goal], dir);
  assert.match(done.text, new RegExp(`every criterion passes[^]*part ${one}: done[^]*part ${two}: blocked \\(needs an API key\\)`));
  assert.equal(hook(dir, "Stop", {}), "");
  const board = readFileSync(join(dir, ".morpheus", "goals", `${goal}.md`), "utf8");
  assert.match(board, /Status: done\./);
  assert.match(board, /- \[x\] src has done \(`test -f src\/done\.txt`\)/);
  assert.match(board, new RegExp(`- \\[x\\] Part one \\(done, 1/1 proven\\) \`${one}\``));
  assert.match(board, /- \[!\] Part two \(blocked: needs an API key, 0\/1 proven\)/);
  assert.equal(edit(dir, `.morpheus/goals/${goal}.md`), "deny");});

test("every ledger command named in the docs exists", () => {
  const root = new URL("..", import.meta.url).pathname;
  const docs = readdirSync(root, { recursive: true }).filter((f) => f.endsWith(".md") && !/^(node_modules|evals\/results)\//.test(f));
  assert.ok(docs.length > 10);
  for (const doc of docs) {
    for (const [, name] of readFileSync(join(root, doc), "utf8").matchAll(/morpheus-ledger\s+([a-z][a-z-]*)/g)) assert.ok(COMMAND_NAMES.includes(name), `${doc} names \`morpheus-ledger ${name}\`, which does not exist`);
  }
});

test("a repeated title gets a new id, an approved amendment binds its session, and old tasks are swept", () => {
  const dir = repo();
  const first = approved(dir, [...QUICK, "--scope-in", "src"]);
  const loose = main(["amend", first, "--reason", "b is wrong", "--drop", "b"], dir);
  hook(dir, "UserPromptSubmit", { session_id: "s2", prompt: `approve ${/approve ([0-9a-f]{4})/.exec(loose.text)[1]}` });
  assert.equal(edit(dir, "lib/x.txt", "s2"), "deny");
  assert.equal(propose(dir).id, `${first}-2`);
  hook(dir, "UserPromptSubmit", { prompt: `release ${first}` });
  const file = join(sh(dir, "git rev-parse --absolute-git-dir"), "morpheus", "tasks", `${first}.json`);
  writeFileSync(file, JSON.stringify({ ...JSON.parse(readFileSync(file, "utf8")), updated: "2020-01-01T00:00:00Z" }));
  hook(dir, "SessionEnd", {});
  assert.equal(existsSync(file), false);
});
