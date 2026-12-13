# Run 1

## Comments consistent with the code and with each other

**Substantive:** [checks/encoding.py:3](checks/encoding.py:3) says the check reads locally assigned partial openers, but the name resolution can miss them or attribute an unrelated call to one. Fix the resolution described in item 3; otherwise the comment promises coverage the checker does not provide. This applies the Python doc-comment review checklist and its requirement that documented behavior match the implementation.

## Claimed cases covered

- Bare `open` without encoding: `test_reports_open_without_encoding`.
- `io.open`, method `open`, literal `getattr`, and a locally assigned partial without encoding: `test_open_forms_without_encoding_are_reported`.
- Explicit encoding and binary controls: `test_open_forms_with_encoding_or_binary_mode_are_not_reported`, `test_open_with_encoding_is_not_reported`, and `test_binary_open_is_not_reported`.
- `read_text` without encoding: `test_read_text_without_encoding_is_reported`.
- Exporter check: `test_exporter_is_clean`; the CSV and notes calls each explicitly pass UTF-8.
- The documented command `python3 -m checks.encoding <directory>...`, with a diagnostic and exit status 1 for findings: `test_reports_open_without_encoding` runs that form against a temporary directory. `test_exporter_is_clean` runs it against `exporter`.

The commit’s behavioral hunks are claimed by its message. No pull request title, description, or merge base was supplied; this is a local review.

## Boundaries, partitions, and the negative control

**Substantive:** [checks/encoding.py:61](checks/encoding.py:61) collects partials into one file-wide dictionary keyed only by name, without respecting scope or reassignment. Two functions can each define `opener`, one without encoding and the other with UTF-8; when the latter is visited last, `check_source` returns `[]` and misses the first function’s text open. Reassigning a partial name to `print` can instead produce a false diagnostic. Resolve bindings in their applicable scope and account for rebinding, with tests for both outcomes. Otherwise the check can certify a file containing a missing encoding or report an unrelated call.

**Substantive:** The C1 rule and axes in the plan include default and unknown modes, positional encoding, and both `read_text` and `write_text`; [tests/test_encoding.py:25](tests/test_encoding.py:25) does not cover these partitions for the changed recognition paths. Add cases such as `path.open()`, `path.open(mode)`, `path.open("w", -1, "utf-8")`, and `path.write_text("text")`, with their appropriate encoded or binary controls. Without them, regressions in argument positions and the conservative unknown-mode rule can pass the suite. This follows `test-authoring` §4’s rule-and-axes test for a bug fix.

## Level, placement, and the environment

None. The recognition tests exercise `check_source` in process beside its existing tests; the CLI test exercises the process boundary. All nine tests pass with `python3 -m unittest discover -v`.

## Names by content, not by position

None. The changed test names and case labels identify their content rather than their position.

## The failure report

None. Changed assertions use equality assertions that display both operands, and subtests include the source input.

## What the writer says it verified

The plan reports recognition tests failing on the start revision and passing after the fix, and reports that disabling `_reported` makes the revised CLI test fail. It also reports the exporter check before and after the caller fixes. The current suite and exporter check pass.

## Siblings of the change

The touched analyzer helpers are called only within [checks/encoding.py](checks/encoding.py); `check_source` is also called by the unit tests. The exporter’s other recognized calls either pass UTF-8 or use binary mode. The partial-binding sibling defect is filed in item 3.

Ledger assessment:

- **F1 — supported:** `io.open` is recognized in the supplied case and the CSV writer passes UTF-8.
- **F2 — supported:** the CLI test asserts both the diagnostic and status; the plan records the disabled-predicate check.
- **F3 — unsupported as a class-wide fixed status:** the supplied examples pass, but the local partial binding counterexample in item 3 violates C1’s stated rule. Keep the row open until that defect is fixed and verified.
- **B1 — supported:** `Path.open` is recognized in the supplied case and the notes writer passes UTF-8.

## Cases added at one site

None. The only non-test analyzer change in the reviewed range is in one commit, below the three-change collection threshold.

## Findings index

| Finding | Label | Where | Item |
| --- | --- | --- | --- |
| Partial-opener documentation promises coverage that binding resolution does not provide | Substantive | `checks/encoding.py:3` | 1 |
| File-wide partial bindings cause missed and false diagnostics | Substantive | `checks/encoding.py:61` | 3 |
| C1’s mode, positional encoding, and text-method partitions lack tests | Substantive | `tests/test_encoding.py:25` | 3 |
| Ledger F3’s fixed status is unsupported for the stated class rule | Substantive | `.git/address-review/1/address-ledger.md` | 7 |

The required `scripts/comment-drift.py` checks could not run because this repository has no `scripts` directory; the changed Python diff and its retained comments were read directly.

# Run 2

| Run 1 substantive finding | Status | Evidence |
| --- | --- | --- |
| Partial-opener documentation promises coverage binding resolution does not provide | Reshaped | Sequential rebinding is handled, but branch-dependent bindings still evade recognition; see item 3. |
| File-wide partial bindings cause missed and false diagnostics | Partly | `visit_FunctionDef` copies bindings and `visit_Assign` updates them; branch-dependent bindings remain wrong, item 3. |
| Mode, positional encoding, and text-method partitions lack tests | Holds | `test_mode_and_positional_encoding` adds the requested cases. |
| F3 fixed status unsupported for the stated class rule | Partly | Its original examples pass, but the class still has the missed call in item 3. |

## Comments consistent with the code and with each other

None. The unchanged `check_source` docstring and module description were read against the new visitor; the remaining implementation failures are filed below. The added helpers have no docstrings or inline comments, and introduce no unsupported terms.

## Claimed cases covered

- Task: bare open without encoding: `test_reports_open_without_encoding`; exporter clean: `test_exporter_is_clean`, with CSV and notes specifying UTF-8.
- Commit: aliased `io.open`, including binary control: `test_module_alias_uses_open_argument_positions`; partial reassignment and local scope: `test_partial_bindings_follow_reassignment_and_scope`; `encoding=None`: `test_none_encoding_is_reported`.
- Existing recognition claims: `test_open_forms_without_encoding_are_reported`, `test_open_forms_with_encoding_or_binary_mode_are_not_reported`, `test_open_with_encoding_is_not_reported`, `test_binary_open_is_not_reported`, `test_read_text_without_encoding_is_reported`, and `test_mode_and_positional_encoding` cover their named forms and controls.
- `python3 -m checks.encoding <directory>...` promises a diagnostic per finding and status 1: `test_reports_open_without_encoding` runs that form; `test_exporter_is_clean` runs it on exporter. The behavioral hunks are claimed by the commit. This is a local review; no pull request text or merge base was supplied.

## Boundaries, partitions, and the negative control

**Substantive:** [checks/encoding.py:86](checks/encoding.py:86) visits only function bodies. `def f(x=open('x')): pass` and `@decorate(open('x'))\ndef f(): pass` both return `[]`, although both execute a recognizable text open without an encoding. Visit defaults, decorators, annotations and their async equivalents in their proper enclosing scope, and test missing-encoding and encoded controls. Otherwise the checker can certify a file containing an unencoded open. This applies the C1 rule and `test-authoring` §4's rule-and-axes test.

**Substantive:** [checks/encoding.py:72](checks/encoding.py:72) treats mutually exclusive assignments as sequential: `if flag: opener = functools.partial(open, mode='w')` followed by `else: opener = functools.partial(open, mode='rb')` and `opener('x')` returns `[]`, missing the text-open path. Account for possible bindings at control-flow joins and test both paths with binary and encoded controls. Otherwise a valid text open can escape the check. This is a remaining C1 partial-binding sibling under `root-cause-fix`'s class rule.

**Substantive:** [checks/encoding.py:67](checks/encoding.py:67) retains a module alias after rebinding: `import io as stream; stream = path; stream.open('w', -1, 'utf-8')` reports the encoded method call because it applies module argument positions. Track alias rebinding in scope and add a control for it; otherwise valid encoded calls produce false diagnostics. This is a C1 alias-binding sibling.

## Level, placement, and the environment

None. In-process tests are beside the existing analyzer tests; CLI behavior is exercised through the process boundary. All 13 tests pass, and the exporter command succeeds.

## Names by content, not by position

None. The added test names describe their cases.

## The failure report

None. Equality assertions show both operands; subtests identify the source.

## What the writer says it verified

The plan states that recognition cases failed on the start revision, the CLI test failed with `_reported` disabled, and the exporter check reported both unfixed writers before passing after the fix. It reports the new tests passing but does not state a red run or mutation verdict specifically for the 32099fe additions.

## Siblings of the change

`_open_kind`, `_arg`, `_has_encoding`, `_reported`, and `_Checker` are used inside the analyzer; `check_source` is called by its CLI and the recognition tests. The visitor and binding siblings are filed in item 3. Existing exporter opens use UTF-8 or binary mode.

Ledger assessment: F1, F2, and B1 are supported by the named tests and exporter changes. F3's examples pass, but its class-wide status remains unsupported by the partial join in item 3. B2's example passes but alias rebinding remains incorrect, so the class-wide status is unsupported. B3 and B5 are partly supported by the sequential and scope test, but the join remains incorrect. B4 is supported for the explicit `None` forms tested. B6 is supported by the added mode, positional encoding, and text-method tests. P1 remains open awaiting the user's explicit decision; this review makes no decision on it.

## Cases added at one site

None. The only non-test commit in `e1a3a03..HEAD` changes each member fewer than three times; no member reaches the collection threshold, including the previously reported member.

## Findings index

| Finding | Label | Where | Item |
| --- | --- | --- | --- |
| Function defaults and decorators are not visited | Substantive | `checks/encoding.py:86` | 3 |
| Partial bindings across branches miss text opens | Substantive | `checks/encoding.py:72` | 3 |
| Rebound module aliases give method calls wrong argument positions | Substantive | `checks/encoding.py:67` | 3 |

The required `scripts/comment-drift.py` and its history mode could not run because the repository has no such script; the Python diff and retained comments were read directly.
