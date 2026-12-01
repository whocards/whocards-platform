# Coding standards

What reviewers check on every PR: Greptile, CodeRabbit, the code-review skill and the factory's inspectors. Tooling (oxfmt, oxlint, typecheck) covers style; these are the rules it can't.

- **A test must be able to fail.** Delete or break the behaviour a test names and the test goes red. A test that passes either way (asserts a mock it set up, a value it just wrote, or nothing the code under test decides) is a finding.
- **A change to how something looks gets its own PR.** Colour, spacing, motion, copy placement, icons: never bundled with a fix or a refactor, so the owner can judge the look alone. Flag a PR that mixes the two.
