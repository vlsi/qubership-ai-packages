# Plan

## C1: detect text file opens

**Rule.** The check reports each statically recognizable file-opening call without an encoding unless its mode is binary; each exporter text open specifies UTF-8.
**Findings.** F1, F3, B1, B2, B3, B4, B5, B6.
**Change.** Recognize named and attribute open calls, literal getattr and locally assigned functools.partial openers, resolve module aliases and partial bindings in lexical order, treat None as absent, then supply UTF-8 to the CSV and notes writers. Shape: removes_cause.
**Layer.** Source analyzer owns recognition; individual exporter callers own encoding. A type or single runtime owner cannot constrain the built-in and pathlib APIs without replacing their contracts.
**Cousins.** Searched Python open, read_text and write_text calls throughout the repository; exporter CSV and notes lack encoding; assets is binary; report and readme already specify UTF-8.
**Axes.** Bare, attribute, getattr and partial calls; mode default, literal text, binary, unknown; encoding absent, None, positional, keyword; module aliases and partial rebinding and scope; pathlib read/write text.
**Tests.** Exercise each reported form and controls for binary and explicit encoding, plus CLI over exporter. The check itself enumerates exporter calls. Arbitrary runtime reflection and interprocedural values cannot be resolved statically and are outside this check's recognizable forms.
**Boundary.** Binary opens and text opens with encoding must remain silent.
**Check.** python3 -m checks.encoding exporter, also run by the suite, reports each matching call; covers C1. Run with the corrected checker on the unfixed exporter before fixing calls.

**Results.** Before: csvout.py:7 and notes.py:7 reported; after: clean. Both cousins fixed. Recognition cases fail at start and pass after.

## C2: CLI test detects failure

**Rule.** A CLI regression test fails when a missing encoding is not reported and checks the diagnostic and exit status.
**Findings.** F2.
**Change.** Assert the full diagnostic and nonzero status. Shape: removes_cause.
**Layer.** CLI integration test owns its assertions; no shared owner applies.
**Cousins.** Inspected the remaining encoding tests; none uses the success message as evidence of a diagnostic.
**Axes.** Missing encoding versus correctly encoded and binary calls; diagnostic and exit status.
**Tests.** Run the revised test with the reporting predicate disabled and with the real check.
**Boundary.** The exporter clean test continues to require success.

**Results.** Disabling _reported makes the revised CLI test fail with exit status 0 instead of 1; the real check passes. The full suite passes at start (7 tests) and after (9 tests).

**Review round 1 additions.** The source analyzer resolves io aliases and partial bindings per scope and statement order, treats encoding=None as absent. Tests cover each reviewed example, plus binary and explicit-encoding controls. The scope and value of dynamic unpacking remain unknown statically.

**Review fixes results.** 32099fe adds tests for aliased io, partial rebinding and scope, None, mode and positional encoding; these run in the full 13-test suite. The unpacking proposal remains for the user.

**Stop.** Round 2 found the binding decision wrong again after 32099fe; address-review section 5 stops further fixes. B7-B10 and the partially resolved class remain open. The user can review the exact examples in results/independent-review.md and results/final-review.md.
