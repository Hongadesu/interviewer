# AGENTS.md

## Code Comments

- Write comments only when necessary. Prefer clear naming and structure over explanation.
- Keep comments concise; avoid verbosity and do not restate what the code already says.
- Write all comments in professional English.

## Markdown Writing

- Avoid Markdown tables for long text. Use a clear two-level list instead.
- Tables are fine when cells are short (about 10 tokens or fewer) and there are no more than 3 columns.

## Frontend Workflow

- Before building any frontend page, first create the presentational components it needs and document each one in Storybook.
- Stop there and wait for the user to review and confirm the components. Do not assemble the page in the same task.
- Compose the confirmed components into the page only in a follow-up task.

## Test Cases

- Write all test case content in English, including suite names and test descriptions.
- Phrase test descriptions using one of these two patterns:
  - `given ..., when ..., then ...`
  - `should (should not) ... when ...`
