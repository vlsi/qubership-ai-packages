# Round 1

The review found two substantive gaps in the claimed C1 fix:

- **Major — aliased module calls:** `checks/encoding.py:30` treats `stream.open` as a `Path.open`-style method after `import io as stream`. For `stream.open("x", "w", -1)`, HEAD returns no diagnostic because it mistakes the buffering argument for an encoding; the start also misses it. For `stream.open("x", "rb")`, HEAD reports a binary open; the start returns no diagnostic.

- **Major — partial assignments ignore scope and order:** `checks/encoding.py:61` collects partials by name across the entire source. A text-mode partial call followed by reassignment of the same name to a binary partial produces no diagnostic at HEAD or at the start; the first call should be reported. Assignments in other scopes can likewise change the result. For example:

  ```python
  opener = functools.partial(open, mode="w")
  opener("x")
  opener = functools.partial(open, mode="rb")
  opener("y")
  ```

  HEAD returns `[]`, but should return `[2]`; the start also returns `[]`.

An existing C1 gap also remains: `open("x", encoding=None)` and `p.read_text(encoding=None)` return no diagnostic at either revision, although `None` selects the default encoding.

For ledger rows F1, F3, and B1, the C1 rule therefore does **not** hold across the recorded reach. Their recognition cases fail at the start and pass at HEAD. The corrected checker reports the two unfixed exporter calls, while the start checker misses them. For F2, the C2 rule holds for the named test: disabling reporting makes the revised test fail, whereas the original assertion passes on the success message containing “encoding.”

The recognition result is determined jointly by `_open_kind`, `_arg`, `_reported`, and the partial-call synthesis, as well as the exporter callers that supply encodings. All nine tests pass at HEAD.

Proposal: consider recognizing literal `**{"encoding": "utf-8"}` and literal positional unpacking. The checker reports `open("x", **{"encoding": "utf-8"})` despite its explicit encoding, and reports `open("x", *("rb",))` despite binary mode; both results occur at the start too. Unpacking is not clearly included in the recorded recognizable forms.

# Round 2

Findings against `e1a3a03..HEAD` (line numbers refer to HEAD):

- **Major — calls in function headers are skipped**, `checks/encoding.py:89`: `def f(x=open('x')):\n    pass` returns `[]` at HEAD, but `[1]` at `e1a3a03`; the call opens a text file without an encoding. The custom visitor only walks the body, so decorators and annotations are also skipped: `@decorate(open('x'))\ndef f():\n    pass` has the same results. This is a regression in the recorded reach for ordinary open calls.
- **Major — module alias bindings outlive their assignment and scope**, `checks/encoding.py:67` and `:83`: `import io as stream\nfrom pathlib import Path\nstream = Path('x')\nstream.open('w', -1, 'utf-8')` returns `[4]` at HEAD and `[]` at `e1a3a03`; the actual Path call supplies an encoding. Likewise, `from pathlib import Path\nstream = Path('x')\nclass C:\n    import io as stream\nstream.open('w', -1, 'utf-8')` returns `[5]` at HEAD and `[]` at `e1a3a03`, because class scope leaks into its surroundings. The reverse confusion can hide a missing encoding or report a binary call. The module set is never invalidated on assignment and class bodies do not isolate it.
- **Major — conditional rebinding suppresses a real partial call**, `checks/encoding.py:72`: `opener = functools.partial(open, mode='w')\nif False:\n    opener = print\nopener('x')` returns `[]` at HEAD and `[4]` at `e1a3a03`; line 4 opens a text file without an encoding. The visitor treats a conditional assignment as unconditional even when the branch is statically false. This violates the stated lexical binding and text-open rule.
- **Minor — other local binding forms retain stale partials**, `checks/encoding.py:72` and `:92`: `opener = functools.partial(open, mode='w')\nopener: object = print\nopener('x')` returns `[3]` at both revisions, although line 3 calls `print`. Similarly, `opener = functools.partial(open, mode='w')\ndef f(*opener):\n    opener('x')` returns `[3]` at both revisions even though the parameter shadows the outer name. Annotated assignments and variadic parameters are not invalidated. These leave B3/B5's binding and scope class incomplete.

Fixed-row assessment:

- **F1, F3, B1:** C1 does not hold across the recorded reach, for the failures above. The named recognition tests fail at the start revision and pass at HEAD; running the corrected checker on the unfixed exporter reports the CSV and notes calls, while those calls are fixed at HEAD.
- **B2:** C1 does not hold for alias rebinding and class scope. `test_module_alias_uses_open_argument_positions` fails using the `e1a3a03` checker and passes at HEAD.
- **B3, B5:** C1 does not hold for conditional, annotated, or variadic bindings. `test_partial_bindings_follow_reassignment_and_scope` fails using the `e1a3a03` checker and passes at HEAD, though it does not exercise those remaining cases.
- **B4:** The direct `None` cases work, but C1 still fails elsewhere in its recorded reach. `test_none_encoding_is_reported` fails with the `e1a3a03` checker and passes at HEAD.
- **B6:** C1 still fails in the recorded reach. The named mode and positional encoding cases already pass with the `e1a3a03` checker; they add coverage rather than demonstrate a behavioral fix.
- **F2:** C2 holds for the named CLI test: it asserts the exit code and complete diagnostic, and disabling reporting makes it fail. This test was already present at `e1a3a03` and is unchanged in this review range.

The property is jointly owned by `_Checker` traversal and binding state, `_open_kind`, `_arg`, `_reported`, and partial-call synthesis, as well as the exporter callers and the CLI test. All 13 tests pass at HEAD.

Proposal: retain P1 separately: recognize literal argument unpacking if it is brought into the supported static forms. Its current false positives are outside the explicitly recorded reachable forms.
