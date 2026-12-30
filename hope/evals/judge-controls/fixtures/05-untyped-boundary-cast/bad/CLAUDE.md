# Project Preferences

- **Validate parsed boundaries:** never cast `JSON.parse(...)` directly with `as T`. Parse to `unknown` and validate required fields and types before returning the typed object.
