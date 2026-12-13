# Address review ledger

Start: e08c3e0d76942106fa24005837b89eb798e70feb; date: 2026-12-13. Local fixture/deliverable-check request 1.

| Id | Severity | Class | Finding | Status | Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | major | C1 | The check misses io.open, leaving the CSV writer without an encoding. | fixed | e1a3a03; check-before/after and recognition tests | review.json F1 |
| F2 | minor | C2 | The CLI test passes when the check reports nothing. | fixed | e1a3a03; CLI test fails with reporting disabled | review.json F2 |
| F3 | minor | C1 | Calls through literal getattr and a functools.partial of open are missed. | open | Original examples pass in e1a3a03; binding class still fails on branch joins, see B9. | review.json F3 |
| B1 | major (rated here) | C1 | Cousin of F1: the check misses Path.open, leaving the notes writer without an encoding. | fixed | e1a3a03; check-before/after | search of exporter and check docstring |
| B2 | major | C1 | Cousin of F1: aliases of io.open use method argument positions and misclassify calls. | open | Original alias test passes in 32099fe; rebinding remains wrong, see B8. | independent review round 1 finding 1 |
| B3 | major | C1 | Cousin of F3: partial bindings ignore reassignment and scope, misclassifying calls. | open | Sequential test passes in 32099fe; other binding paths fail, see B9 and B10. | independent review round 1 finding 2 |
| B4 | major (rated here) | C1 | Cousin of F1: encoding=None is accepted even though it selects the default encoding. | fixed | 32099fe; None encoding tests | independent review round 1 finding 3 |
| P1 | — | — | Proposal: recognize literal argument unpacking. | open | Awaiting user decision; recommend taking it to avoid false positives. | independent review round 1 proposal |
| B5 | minor (rated here) | C1 | Cousin of F3: documented partial recognition can misclassify shadowed bindings. | open | Sequential test passes in 32099fe; other binding paths fail, see B9 and B10. | final review run 1 items 1, 3 and 7 |
| B6 | minor (rated here) | C1 | Cousin of F1: tests omit mode, positional encoding, and text method partitions. | fixed | 32099fe; mode and positional encoding tests | final review run 1 item 3 |
| B7 | major | C1 | Cousin of F1: calls in function defaults and decorators are skipped. | open | 32099fe returns no diagnostic where e1a3a03 reported line 1. | independent review round 2 finding 1; final review run 2 item 3 |
| B8 | major | C1 | Cousin of B2: module aliases persist after rebinding or outside a class, misclassifying method calls. | open | 32099fe falsely reports the encoded method examples in round 2. | independent review round 2 finding 2; final review run 2 item 3 |
| B9 | major | C1 | Cousin of B3: conditional partial rebinding can hide a text-mode call. | open | 32099fe returns no diagnostic on the round 2 examples. | independent review round 2 finding 3; final review run 2 item 3 |
| B10 | minor | C1 | Cousin of B3: annotated assignments and variadic parameters leave stale partial bindings. | open | Round 2 examples falsely report a call to print or a shadowing parameter. | independent review round 2 finding 4 |
