A construct is complected when it joins two things so neither can be read, tested or changed alone — split it into two plain parts joined by an explicit relationship. Parts that change for different reasons are how to find one; ask of every coupling: should these pieces change together? Linked but answering no → complected, split it here; answering yes but unlinked → one concept duplicated, which duplication-taxonomy-triage extracts.
_Avoid_: one type, one file, or one function whose edits are attributed in git blame to two unrelated feature teams or tickets.
Detect: grep the last N commits touching a file/type — if the diffs cluster into two causally unrelated stories (pricing changes vs. shipping changes) touching the *same* declared shape, that shape is complected.
Not-when: the fields co-occur because they are the SAME axis at different times (a state-modeling union).
Unbraids: two reasons to change from the one construct that holds both.
Cross-ref: duplication-taxonomy-triage — the inverse move: that rule extracts one concept spread across copies.
