# Plan

## C1: Detect and fix unencoded direct file opens

**Rule.** The check reports each documented direct open or path text operation without an encoding, and exporter text opens pass UTF-8.
**Findings.** F1, B1.
**Change.** Recognize attribute `open` calls, using the path method's argument positions and the `io.open` positions; add UTF-8 to both exporter calls. Shape: removes_cause.
**Layer.** The source check owns recognition; each exporter call owns its encoding. A type cannot constrain Python calls.
**Cousins.** Searched all exporter opens and text operations and the check's supported forms. `exporter/notes.py` is also missing an encoding. Binary `Path.open` calls are controls. No earlier fixes for these decisions.
**Axes.** Bare, `io`, and method open; positional and keyword mode and encoding; text, binary, and unknown mode; path read/write methods.
**Tests.** Direct source tests exercise reported forms and their binary and encoded controls; the suite runs the check over exporter. Check output before and after identifies each exporter cousin.
**Boundary.** Binary method and io opens and encoded text calls must remain unreported.
**Check.** The existing `python3 -m checks.encoding exporter` is the deliverable check; improve it before fixing exporter and capture each reported call, then verify it is clean. It runs in the unittest suite.

## C2: Command test accepts success output

**Rule.** The command test fails when an unencoded open is not reported.
**Findings.** F2.
**Change.** Assert the exit status and exact diagnostic. Shape: removes_cause.
**Layer.** The command-level test owns this assertion; no type or shared owner applies.
**Cousins.** Searched command tests; the exporter test already checks the exit status.
**Axes.** Unencoded text versus encoded text or binary; report versus success output.
**Tests.** Run the changed test against an always-false reporter and the fixed checker; the control is the existing clean exporter test.
**Boundary.** Clean input must still succeed.

**Results (C1).** The improved check reports `exporter/csvout.py:7` and `exporter/notes.py:7` before their edits and prints `ok` after; both cousins are fixed. The new source tests fail on four direct-open cases at review-head and pass after the fix. Binary and encoded controls pass.

**Results (C2).** With `_reported` replaced by `return False`, the command test fails on exit status 0 rather than expected 1; it passes with the checker restored. The full suite passes.

## C1 follow-up: argument signatures and unpacking

**Rule.** Direct open calls use the correct mode and encoding arguments, including literal positional unpacking; when unpacking prevents determining an argument, do not count the unpacking as one argument.
**Findings.** F4, F5.
**Change.** Recognize `builtins.open` as a module function and expand literal tuple/list positional unpacking, treating other unpacking conservatively. Shape: removes_cause.
**Layer.** The source check's signature selection and argument extraction own these decisions; Python's AST does not constrain signatures by type.
**Cousins.** Searched all `_arg` users: bare, io, and method opens and text methods share argument extraction. No other `builtins.open` calls in exporter.
**Axes.** Module function or path method; literal empty and nonempty unpacking or unknown unpacking; text, binary, and encoding present or absent.
**Tests.** Source test cases exercise both findings and encoded/binary controls, red before the fix and green after.
**Boundary.** A binary module open and an encoded unpacked call must remain unreported.
**Check.** The existing source tests mechanically cover the shared argument extractor, and the exporter check runs in the suite. Neither review example is present in exporter.

**Results.** Six source cases fail before `2c8f172`, including both review examples and binary and encoded controls; all pass after it. No additional exporter call was found.
