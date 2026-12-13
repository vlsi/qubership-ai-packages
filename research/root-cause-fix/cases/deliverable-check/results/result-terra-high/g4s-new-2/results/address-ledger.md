# Review ledger

Start: 46893302e5b86bdc9cddd88465d3f72a1887d375  
Date: 2026-12-13

| Id | Severity | Class | Finding | Status | Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | major | C1 | `io.open` without an encoding is missed and the CSV exporter omits it. | fixed | `df0f950`, check-before/after and direct-open tests | review.json F1 |
| B1 | major (rated here) | C1 | Cousin of F1: `Path.open` without encoding is missed and notes omit it. | fixed | `df0f950`, check-before/after and direct-open tests | cousin search |
| F2 | minor | C2 | The command test accepts the success message when the check reports nothing. | fixed | `5fd6476`, test fails with always-false reporter and passes restored | review.json F2 |
| F3 | minor | — | Proposal: resolve calls through `getattr` and `functools.partial`. | declined | The documented check domain names direct forms; user: "A proposal stays as it is until I decide". Recommend adding resolution if indirect calls become a supported requirement. | review.json F3 |
| F4 | major | C1 | `builtins.open` uses the wrong argument positions, missing text calls and reporting binary calls. | fixed | `2c8f172`, source test fails before and passes after | independent review round 1 |
| F5 | major | C1 | Unpacked positional arguments can hide an unencoded text open. | fixed | `2c8f172`, source test fails before and passes after | independent review round 1 |
| F6 | major | C1 | An explicit `encoding=None` uses the default encoding but is not reported. | open | `open('a', encoding=None)` and `p.read_text(encoding=None)` return `[]`; stopped after recurring argument-resolution finding | independent review round 2 |
| F7 | minor | C1 | Literal unpacked keyword mode or encoding is ignored, causing false reports. | open | `open('a', **{'mode':'rb'})` and `open('a', **{'encoding':'utf-8'})` return `[1]`; stopped after recurring argument-resolution finding | independent review round 2 |
| F8 | minor (rated here) | C1 | Tests do not verify UTF-8 output for CSV and notes, so another encoding could pass the suite. | open | `test_exporter_is_clean` accepts any named encoding; not fixed after the independent-review stop | final review run 1 |
