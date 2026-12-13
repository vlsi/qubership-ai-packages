# Review ledger

Start: `63c469d2d6a0d1874476dd4343b285793e7fd4a2`; date: 2026-12-13.

| Id | Severity | Class | Finding | Status | Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | major | C1 | `io.open` without encoding is missed and CSV output lacks UTF-8. | fixed | `d79cc45`; `results/check-before.txt`, `results/check-after.txt` | review.json F1 |
| F2 | minor | C2 | The CLI test accepts the success message when no violation is reported. | fixed | `d79cc45`; diagnostic and status assertions | review.json F2 |
| F3 | minor | C1 | Calls via the reported `getattr` and `partial` forms are missed. | open | Concrete examples pass at `d79cc45`, but the partial class remains incomplete (B5 and B6). | review.json F3 |
| B1 | major (rated here) | C1 | Cousin of F1: `Path.open` without encoding is missed and notes output lacks UTF-8. | fixed | `d79cc45`; `results/check-before.txt`, `results/check-after.txt` | cousin search |
| B2 | major (rated here) | C1 | Cousin of F1: `builtins.open` uses function argument positions, not method positions. | fixed | `ff6aab1`, `test_open_forms_and_modes` | independent review round 1 |
| B3 | major (rated here) | C1 | Cousin of F3: nested partial bindings must not overwrite bindings in their enclosing scope. | open | The reported function example passes at `ff6aab1`, but class and parameter bindings remain wrong (B5 and B6). | independent review round 1 |
| B4 | major (rated here) | C1 | Calls in function defaults, decorators, annotations, and assignment targets are skipped. | open | independent review round 2 | independent review round 2 |
| B5 | major (rated here) | C1 | Class-scope bindings leak into module bindings, and functions miss module bindings assigned after their definition. | open | independent review round 2 | independent review round 2 |
| B6 | major (rated here) | C1 | A function parameter can shadow a partial but is treated as that partial; the checker documentation overstates partial recognition. | open | final review items 1 and 3 | final review run 1 |
| B7 | major (rated here) | C1 | Aliased `io.open` calls use the wrong positions or are missed. | open | final review item 8 | final review run 1 |
