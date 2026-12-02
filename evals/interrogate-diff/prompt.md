---
max_turns: 12
allowed_tools: [Read, Glob, Grep, Skill, Agent]
runs: 2
---

Try to break this diff before I merge it.

```diff
--- a/src/pagination.js
+++ b/src/pagination.js
@@ -1,9 +1,10 @@
-export function pageOf(items, page, size) {
-  if (!Number.isInteger(page) || page < 1) throw new RangeError("page starts at 1");
-  const start = (page - 1) * size;
-  return items.slice(start, start + size);
+export function pageOf(items, page, size = 20) {
+  const start = page * size;
+  return { rows: items.slice(start, start + size), pages: Math.floor(items.length / size) };
 }
--- a/test/pagination.test.js
+++ b/test/pagination.test.js
@@ -3,8 +3,4 @@
 test("first page", () => {
-  assert.deepEqual(pageOf([1, 2, 3], 1, 2), [1, 2]);
-});
-
-test("page must be a positive integer", () => {
-  assert.throws(() => pageOf([1, 2, 3], 0, 2), RangeError);
+  assert.ok(pageOf([1, 2, 3], 1, 2));
 });
```
