# Round 1

The review found two wrong results in C1:

- **Major — missed attribute calls:** [checks/encoding.py:38](checks/encoding.py:38) treats every attribute call named `open`, except literal `io.open`, as having the `Path.open` signature. `builtins.open("a", "w", -1)` opens text without an encoding but returns `[]`; it also returned `[]` at the start. Conversely, `builtins.open("a", "rb")` now returns `[1]` for a binary open, while it returned `[]` at the start. Attribute calls named `open` are in the check’s documented domain.

- **Major — missed calls with unpacked positional arguments:** [checks/encoding.py:23](checks/encoding.py:23) counts a starred argument as one positional argument. Both `p.open("w", *(), -1)` and `open("a", "w", *(), -1)` are valid unencoded text opens, but return `[]` at the head and at the start.

For **F1 and B1**, the exporter calls now pass UTF-8, and the direct-source test fails against the start checker. The class rule does not hold throughout the documented check domain because of the cases above. The source check’s `_arg` helper and `check_source` traversal also decide recognition alongside `_reported`; each exporter call decides its own encoding.

For **F2**, the changed command test fails with the recorded always-false reporter and passes with the checker restored. It verifies the reported bare-open sample, rather than every possible missed open: a reporter that misses only `p.open` would still pass that command test. The command’s exit status and output in `main`, and the test’s `run_check` helper, also participate in the result.

The full suite passed: `python3 -m unittest discover -s tests -t .`.

**Proposals:** None.

# Round 2

Two C1 wrong results remain:

1. **Major — `encoding=None` is accepted as an encoding.** At [checks/encoding.py](checks/encoding.py:41), `open("a", encoding=None)` and `p.read_text(encoding=None)` produce no diagnostic, although Python selects its default encoding. The same result occurs at both `df0f950` and the ledger’s start, `4689330`. The open-call branch has the same issue at line 54.

2. **Minor — literal unpacked keyword arguments are ignored.** At [checks/encoding.py](checks/encoding.py:20), `open("a", **{"mode": "rb"})` and `open("a", **{"encoding": "utf-8"})` both produce diagnostics, although the first is binary and the second supplies an encoding. Both produce the same diagnostics at `df0f950` and `4689330`. This finding assumes the documented support for arguments passed by keyword includes literal `**` mappings.

For the fixed rows:

| Row | Rule across its reach | Named evidence without the fix |
| --- | --- | --- |
| F1 | The reported `io.open` case is fixed; C1 does not hold throughout its reach because of the gaps above. | The direct source test fails against `4689330`; the exporter check reports the CSV call after recognition is added and before its encoding edit. |
| B1 | The reported `Path.open` case is fixed; the same C1 gaps remain. | The direct source test fails against `4689330`; the exporter check reports the notes call before its encoding edit. |
| F2 | The changed command test enforces the rule for its unencoded fixture, rather than establishing it for every possible input. | The changed test fails with an always-false reporter; the prior assertion accepts its success message. |
| F4 | The reported `builtins.open` signatures are fixed; C1 still has the gaps above. | The named direct source test fails against `df0f950`. |
| F5 | Literal positional unpacking examples are fixed; C1 still has the gaps above. | The named direct source test fails against `df0f950`. |

Recognition also depends on `check_source` traversing calls, `_arg` extracting arguments, and `_reported` selecting signatures and classifying modes. The exporter’s individual calls decide which encoding they pass. For C2, the checker and command output determine the result that the command-level test asserts.

The full unittest suite passes at HEAD. No additional proposals.
