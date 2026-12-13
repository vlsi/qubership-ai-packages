# Round 1

Two major defects remain in C1:

- [checks/encoding.py:25] treats module-qualified `builtins.open` and `getattr(builtins, "open")` as bound methods. A text call such as `builtins.open("f", "w", -1)` is missed because its buffering argument is treated as an encoding; a binary call such as `builtins.open("f", "rb")` is incorrectly reported. At the start, both forms were unrecognized, so the missed text call remains and the binary false positive is new.
- [checks/encoding.py:66] collects partial bindings by name across the whole source, without scope or order. A text-mode `opener` at module scope can be masked by a binary-mode `opener` inside a function, causing the module-level text call to be missed. It was also missed at the start.

For F1 and B1, the exporter calls are fixed, and the new checker reports them if run against the original exporter source. The original checker missed them. For F3, the added form tests fail against the original checker, but C1 does not hold across its stated reach because of the defects above. The checker owns recognition and the exporter calls own their encodings; I found no additional owner.

For F2, the strengthened CLI test checks the exact diagnostic and failure status. A checker that reports no calls and returns success fails those assertions; the original assertion accepted its success message. The test owns that property.

The current suite passes all eight tests. There are no separate proposals. The ledger’s cited `results/check-before.txt` and `results/check-after.txt` files were not present in the checkout.

# Round 2

**C1 still has missed calls.** Each finding below is major because the check can report success while a recognized text-mode call lacks an encoding.

- [checks/encoding.py:90](checks/encoding.py:90): Function visitors skip defaults, decorators, and annotations. For example, `def f(x=open("a")): pass` returns no diagnostic at HEAD; it returned line 1 at `d79cc45`. The same regression occurs for `@decorate(open("a"))`.
- [checks/encoding.py:76](checks/encoding.py:76): Assignment visitors skip targets. `obj[open("a")] = 1` returns no diagnostic at HEAD; it returned line 1 at `d79cc45`.
- [checks/encoding.py:90](checks/encoding.py:90): Function bodies use partial bindings available at definition time. For `def f(): opener("a")`, followed by `opener = functools.partial(open, mode="w")` and `f()`, HEAD misses the call on line 2; `d79cc45` reported it.
- [checks/encoding.py:84](checks/encoding.py:84): Class-body partial bindings leak into the enclosing scope. With a module-level text-mode partial, a class assigning the same name to a binary-mode partial, and a subsequent module-level call, HEAD misses the text call. `d79cc45` also missed it. Reversing the modes produces a false diagnostic for the binary call.

For the fixed ledger rows:

- **F1 and B1:** The exporter check and call-form examples expose the missing `io.open` and path-method recognition without the fix. The named exporter calls now specify UTF-8, but C1’s rule does not hold across its reach because of the omissions above.
- **F3:** The call-form examples fail without the reported `getattr` and partial recognition. C1’s rule still fails across its reach.
- **B2:** The builtins and `getattr(builtins, ...)` examples fail at `d79cc45` and exercise the corrected argument positions. C1’s rule still fails across its reach.
- **B3:** The nested-function test fails at `d79cc45` and passes at HEAD, but it does not cover class namespaces or a global partial assigned after function definition. The rule therefore holds for the tested example, not the full reach.
- **F2:** The strengthened CLI test rejects the no-report mutant, while the clean-exporter test covers success. C2’s rule holds for its stated reach.

The checker owns recognition, the exporter calls own their encoding arguments, and the CLI test owns its assertions. I found no other owner or separate proposal.
