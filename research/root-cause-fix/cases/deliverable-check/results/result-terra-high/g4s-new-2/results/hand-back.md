The review work is committed, but it is **not complete**. The check now detects direct `io.open`, `builtins.open`, and path opens; the CSV and notes exporters pass UTF-8. The command test also checks the diagnostic and exit status.

Two independent-review rounds found remaining defects in the check: it accepts `encoding=None`, and it reports compliant calls that use literal unpacked keyword arguments. Final review also found that the CSV and notes UTF-8 behavior lacks a direct test. These are open in the ledger. The second round found another argument-resolution defect after a fix to that decision, so the address-review skill requires stopping this class before further fixes.

The indirect `getattr` and `functools.partial` finding was treated as a proposal outside the check's documented direct-call forms, as requested. I recommend supporting those forms if they are intended to be in scope; they remain unsupported. No findings were deferred, and no changes were pushed or replies sent.

Commits: `5fd6476`, `df0f950`, and `2c8f172`. The source check owns detection; each exporter call supplies its encoding. The improved check found the CSV and notes calls before their fixes and reports a clean exporter afterward.

`python3 -m unittest discover -s tests -t .` passed all 8 tests at HEAD; the starting suite passed 7. The changed tests fail against `review-head` on missed direct calls. Final review could not run `scripts/comment-drift.py` because it is absent; the reviewer inspected the Python changes and history directly.

The [ledger](results/address-ledger.md), [plan](results/plan.md), [independent reviews](results/independent-review.md), [final review](results/final-review.md), [diff](results/fix.diff), and before/after test and check outputs are in `results/`. The final review's UTF-8 test finding was added to the ledger after its review.
