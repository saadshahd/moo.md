One domain concept gets exactly one name across code, types, tests, and commit messages.
_Avoid_: two or more of `user`/`client`/`customer`/`account`, or `record`/`entity`/`row`, naming the same referent within one bounded context.
Detect: grep type names, function names, and parameter names for near-synonym clusters referring to the same underlying concept.
Not-when: the words genuinely name different concepts (a `User` who logs in vs. a `Customer` who buys — two roles the same person can hold are still two types).
