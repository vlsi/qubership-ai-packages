# Plan

## C1: Recognition of file-opening calls

**Rule.** The check reports each recognized text-mode file-opening call without an encoding, and ignores binary calls and calls with an encoding.
**Findings.** F1, F3, B1.
**Change.** Recognize direct open methods and the reported getattr and partial forms, respecting their argument positions; add UTF-8 at the exporter calls. `removes_cause`.
**Layer.** The source checker owns recognition; the calls own their encodings. A type cannot constrain arbitrary Python source.
**Cousins.** Searched `open`, `getattr`, and `partial` in exporter, checks, and tests. `exporter/notes.py` and `exporter/csvout.py` lack encoding; binary `exporter/assets.py` is a control. No other exporter calls found.
**Axes.** Bare, io, method, getattr and partial call; text, binary and unknown mode; positional or keyword encoding and mode; partial arguments and overrides.
**Tests.** Source-level examples cover call forms, argument positions, binary and encoded controls. The CLI check over exporter identifies each actual missing call; tests exercise its exit and diagnostics. Dynamic runtime bindings beyond statically recognizable forms cannot be resolved generally.
**Boundary.** Binary calls and text calls with an encoding must remain unreported.
**Check.** `python3 -m checks.encoding exporter` covers exporter calls and runs in the suite. It recognizes the documented direct forms and the reported static indirect forms.
**Results.** Before: `exporter/csvout.py:7` and `exporter/notes.py:7`; both fixed. After: clean. Binary assets calls remain clean.

**Review follow-up.** B2 and B3: distinguish builtins functions from bound methods and track partial bindings in their lexical scope and source order (`removes_cause`). The check owns this property. Tests cover builtins and getattr with text and binary modes and nested bindings with opposite modes; the binary cases are controls. No earlier fix of this class precedes this run.
**Follow-up results.** The new cases failed on `d79cc45` (five failures) and pass on `ff6aab1`; the suite passes.
**Second review stop.** B4 and B5 remain open: the next review found the scope decision wrong again after `ff6aab1`, so address-review section 5 stops further fixes. The checker owns traversal and bindings.

## C2: CLI test assertion

**Rule.** The CLI test fails when a missing encoding is not reported and verifies the diagnostic and failure status.
**Findings.** F2.
**Change.** Assert the diagnostic path and line and exit status. `removes_cause`.
**Layer.** The CLI test owns its assertions; a type or shared owner does not apply.
**Cousins.** Searched the test file's assertions; no other diagnostic assertion matches the success message.
**Axes.** Missing encoding and clean source, diagnostic and exit status.
**Tests.** Run the changed CLI test against a mutant that reports no calls, then against the fix. The existing clean exporter test covers success.
**Boundary.** Clean input still exits zero.
**Results.** The assertion checks both exit status and the exact diagnostic; a no-report mutant fails with exit status 0 instead of 1.
