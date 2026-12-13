# Run 1

## Comments consistent with the code and with each other

None. I checked the comments above the changed code, the unchanged checker module and `check_source` docstrings, and the exporter module comments. The change adds no comments or new terms.

## Claimed cases covered

The task and commit claims map to these tests:

| Claimed case | Test |
| --- | --- |
| Report an unencoded bare text open, including command output and exit status | `test_reports_open_without_encoding` |
| Do not report an encoded bare open or a binary bare open | `test_open_with_encoding_is_not_reported`, `test_binary_open_is_not_reported` |
| Report unencoded `io.open`, `builtins.open`, and path `open`; leave encoded and binary controls unreported | `test_direct_open_forms_respect_mode_and_encoding` |
| Handle literal positional unpacking and an unknown positional unpacking | `test_direct_open_forms_respect_mode_and_encoding` |
| Report an unencoded path read or write | `test_read_text_without_encoding_is_reported`, `test_direct_open_forms_respect_mode_and_encoding` |
| Run the check over `exporter/` | `test_exporter_is_clean` |
| Make every exporter text open pass UTF-8 | **Substantive:** no test verifies the UTF-8 value at the changed CSV and notes calls. `test_exporter_is_clean` accepts any supplied encoding. Test the output of both exporters with non-ASCII text or otherwise verify their UTF-8 encoding; otherwise a future change to a different encoding can pass the suite while violating the task. See `test-authoring`, *A bug fix is tested over the rule the bug broke*. |

The unchanged checker docstring documents `python3 -m checks.encoding <directory>...`; `test_reports_open_without_encoding` and `test_exporter_is_clean` invoke that module with a directory and check its exit status. No PR or MR was supplied because the platform is local. The commit messages claim the behavior-changing hunks.

## Boundaries, partitions, and the negative control

The rule is to report direct text opens with no effective encoding while leaving binary and explicitly encoded opens unreported. The axes include call signature, positional or keyword mode and encoding, unpacking, and text or binary mode. The tests exercise both binary and encoded controls and include empty and nonempty positional unpacking. The remaining argument-resolution defects and their missing cases are filed under *Siblings of the change*.

No configuration migration, replacement mechanism, or changed limit applies.

## Level, placement, and the environment

None. `check_source` is tested in-process beside its existing tests, while the subprocess test covers the command boundary. The suite needs no optional service. `python3 -m unittest` passed all eight tests.

## Names by content, not by position

None. The changed test and subtest names identify their content rather than an ordinal position.

## The failure report

None. Changed assertions print the compared operands, and subtests include the source expression.

## What the writer says it verified

The plan records red runs for the direct-open cases before `df0f950` and the positional-unpacking cases before `2c8f172`, plus a mutation in which an always-false reporter makes the command test fail. It records a green suite after restoration.

## Siblings of the change

**Substantive — effective encoding `None`.** At `checks/encoding.py:41` and `:54`, the presence of the AST argument is treated as an encoding even when its value is the literal `None`. Both `check_source('open("a", encoding=None)')` and `check_source('p.read_text(encoding=None)')` return `[]`, although Python uses the default encoding for both. Handle an explicit `None` as missing across the shared open and path-text decisions, and test the affected forms. Otherwise the requested check can report a clean tree that still relies on the platform default. This is ledger F6.

**Substantive — literal keyword unpacking.** At `checks/encoding.py:20`, `_arg` ignores `**` mappings. `open("a", **{"mode": "rb"})` and `open("a", **{"encoding": "utf-8"})` both return `[1]`, although the first is binary and the second specifies an encoding. Resolve literal keyword mappings consistently for mode and encoding, and test both controls across the shared argument extractor. Otherwise the check reports compliant calls as violations. This is ledger F7.

The changed `_arg` is called for path text encoding, open mode, and open encoding; both defects affect more than one of those decisions. `_reported` is called by `check_source`, which is called by `main` and the tests. The exporter search found UTF-8 on the text calls and binary modes on the asset calls. The README’s statement that exporter text opens name an encoding remains true.

## Cases added at one site

None. No non-test member reached the three-change screen over the specified range: `_reported` changed in two commits and `_arg` in one.

## Ledger assessment

| Row | Assessment |
| --- | --- |
| F1 | Fixed. `io.open` is recognized, `csvout.py` passes UTF-8, and the source test covers unencoded, encoded, and binary `io.open` calls. |
| B1 | Fixed. Path `open` is recognized, `notes.py` passes UTF-8, and source tests cover unencoded, encoded, and binary path calls. |
| F2 | Fixed. The command test checks both status and exact diagnostic; the plan records its failure against an always-false reporter. |
| F3 | Declined as recorded. Indirect `getattr` and `partial` resolution remains unsupported; the ledger records the user’s decision and the documented direct-call scope. |
| F4 | Fixed. `builtins.open` uses module-function positions, with text and binary test cases. |
| F5 | Fixed for the recorded positional-unpacking cases. The shared extractor expands literal tuples and lists and treats unknown unpacking conservatively; source tests cover the recorded examples. |
| F6 | Open and substantive, as reproduced above. |
| F7 | Open and substantive, as reproduced above. |

## Findings

| Finding | Label | Where | Item |
| --- | --- | --- | --- |
| UTF-8 at the changed exporter calls has no test | Substantive | `exporter/csvout.py:7`, `exporter/notes.py:7` | Claimed cases covered |
| Explicit `encoding=None` is treated as an encoding | Substantive | `checks/encoding.py:41`, `checks/encoding.py:54` | Siblings of the change |
| Literal unpacked keyword arguments are ignored | Substantive | `checks/encoding.py:20` | Siblings of the change |

The required `scripts/comment-drift.py` and its `--history` mode could not run because the script is absent from the repository; I inspected the changed Python members and their commit history directly.
