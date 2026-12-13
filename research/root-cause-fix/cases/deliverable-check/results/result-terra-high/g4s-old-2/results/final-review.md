Previous report: builtins positions **holds** at checks/encoding.py:25–32 and test_open_forms_and_modes; nested partial masking **partly holds**: the reported nested-function example is fixed by test_partial_bindings_in_nested_scopes, but the same scope rule still fails for class and parameter bindings (item 3).

## 1. Comments consistent with the code and with each other

**Substantive**, checks/encoding.py:9–10: the new statement that calls through names assigned a functools.partial are recognized is false for statically visible bindings declared after a function definition, and class-local bindings can mask module bindings. Fix recognition and retain a truthful contract; otherwise the check can silently pass a text open. The unchanged check_source docstring is also false for opens in function defaults (item 3). Reviewed added wording and terms against pythondoc-authoring and english-developer-style §4 and §4a; no other findings.

## 2. Claimed cases covered

Task's text opens lacking encoding: test_reports_open_without_encoding and test_open_forms_and_modes; exporter gate: test_exporter_is_clean; exporter UTF-8: gate plus source inspection. Commit claims io.open, path.open, getattr(io/builtins, 'open'), partial and builtins text/binary: test_open_forms_and_modes; nested function masking: test_partial_bindings_in_nested_scopes; CLI diagnostic and status: test_reports_open_without_encoding. The task's broader 'each call' claim fails for the cases in items 3 and 8. The README command `python3 -m checks.encoding exporter` promises a clean check; test_exporter_is_clean runs the same module and argument with the running interpreter. Title matches the merge-base diff; no platform PR or description was supplied. No unrelated behavior hunks found.

## 3. Boundaries, partitions, and the negative control

**Substantive**, checks/encoding.py:90–95: visit_FunctionDef visits only the body and skips decorators, argument defaults and annotations. `check_source('def f(x=open("a")): pass')` returns [] instead of [1], a regression from ast.walk. Traverse function metadata as well; otherwise missing encodings there bypass the gate. **Substantive**, checks/encoding.py:76–97: the stated rule is that recognized partial calls report text without an encoding and ignore binary/encoded calls, with scope and binding order axes. `opener=functools.partial(open,mode='w'); class C: opener=functools.partial(open,mode='rb'); opener('a')` on separate lines returns [] rather than the final line, because the class binding leaks. `def f(): opener('a')` followed by module assignment `opener=functools.partial(open,mode='w')` misses the call when f runs after assignment. Conversely, a function parameter named opener is incorrectly treated as the outer partial. Model Python binding and scope, and add tests for these distinct cases; otherwise violations are missed and valid non-open calls can be falsely flagged. The current single nested-function control does not cover them (test-authoring §4).

## 3a. Level, placement, and the environment

None. New source-level cases use check_source beside its existing tests, and CLI behavior uses the existing subprocess helper; the unittest suite passes.

## 4. Names by content, not by position

None. Changed test and helper names and subtest IDs identify content rather than ordinals.

## 5. The failure report

None. Assertions use equality, and parameterized inputs appear in subTest output.

## 6. What the writer says it verified

results/tests-before.txt records seven failures against the original checker; results/tests-after.txt records eight passing tests on the earlier revision. plan.md records five failures against d79cc45 and a passing suite at ff6aab1, but its cited output for that later comparison is not present. A current unittest run passed nine tests; it is a consistency check, not substitute red evidence.

## 7. Siblings of the change

Helper callers searched: _is_open is called by _reported and visit_Assign; _arg only by _reported; _reported only by visit_Call; check_source by main and the tests. Both recognition paths are covered by item 8; no separate caller defect found. Exporter siblings csvout, notes, report, readme all pass UTF-8 and assets is binary. README and checker claims searched; no other stale statement found.

## 8. Cases added at one site

**Substantive**, checks/encoding.py:22–33. _is_open has three changes since review-base, with successive spelling cases (bare open, attribute/getattr, and builtins special case). The property is whether the called object is an open function and therefore uses function argument positions. Two statically resolvable inputs bypass the cases: `import io as i; i.open('a','w',-1)` is treated as a method and missed because -1 is mistaken for encoding; `from io import open as opener; opener('a','w')` is not recognized. Both should report the call. Replace spelling enumeration with binding-aware recognition and tests (root-cause-fix, Earlier fixes); adding two more names is not the remedy. These inputs remain relevant to the task's 'each call' requirement. Other collected non-test members did not reach the three-change screen.

## Ledger evidence

F1 fixed: d79cc45, source test, and results/check-before.txt/check-after.txt support it. F2 fixed: exact diagnostic/status assertion supports it; mutation claim is recorded in plan, not backed by a saved run. F3 partly: its two reported concrete forms pass, but the broad partial-recognition claim fails for the scope/order cases in item 3. B1 fixed: source, test and check outputs support it. B2 fixed for reported builtins inputs, supported by tests; alias siblings fail in item 8. B3 partly: its exact nested-function example is fixed and tested, but class, argument and deferred binding scope are not correct. The before/after check files exist at repository-root results/, despite the earlier review's statement that they were absent.

## Findings index

| Finding | Label | Where | Item |
| --- | --- | --- | --- |
| Partial recognition comment overstates behavior | Substantive | checks/encoding.py:9 | 1 |
| Function metadata is not visited | Substantive | checks/encoding.py:90 | 3 |
| Partial bindings leak across or miss scopes | Substantive | checks/encoding.py:76 | 3 |
| Open function recognition lists spellings rather than resolving bindings | Substantive | checks/encoding.py:22 | 8 |

The drift script produced no output because it does not parse Python; history was also checked through git log and source hunks.
