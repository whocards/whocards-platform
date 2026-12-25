# Translate WhoCards

Help people have better conversations in their own language. You don't need to be a developer or know GitHub to contribute. We care about questions that sound natural when spoken aloud, not just literal translations.

## Start here

1. Visit [WhoCards](https://whocards.cc). If you see the invitation to translate your language, sign up there. The invitation currently appears for eligible returning visitors whose browser language has no deck yet.
2. If you don't see the invitation, or want to improve an existing translation, [contact the team](https://whocards.cc/contact) with the language and regional variety you speak, your fluency, and whether you want to translate or review. Please don't post your email address in a public GitHub issue.
3. For a new language, the team can approve your signup and send a personal invitation to the translation workspace. An AI draft may be provided to save time. It is a starting point, not an approved translation.
4. Open your invitation and edit, save and approve questions in the workspace. You can start with a small batch (we suggest ten questions) before working through the rest of the 66-question collection.

## What makes a good translation?

Translate the intention of the question, not just the words. Imagine asking it to a friend over dinner.

For each question, check:

- **Meaning:** Does it invite the same kind of reflection as the source, without adding assumptions or changing how personal it is?
- **Natural speech:** Would a fluent speaker actually say this? Read it out loud. Prefer plain, conversational language over literal or formal phrasing.
- **Openness:** Keep the question open-ended and non-judgmental. Don't suggest a preferred answer or pressure someone to disclose sensitive experiences.
- **Inclusion:** Avoid unnecessary assumptions about gender, family, relationships, religion, or culture. Adapt idioms where needed without losing the original intention.
- **Consistency:** Agree on the regional variety, tone, form of address, and terminology. Check punctuation, accents, script and right-to-left rendering where relevant.

A useful review question: Would someone who has never seen the English version understand this question and want to answer it?

## Review before release

Suggested lightweight quality process for each new language:

1. A fluent translator edits every question, including any AI-generated draft.
2. Ideally, a second fluent speaker independently reads the translation against the source. Flag uncertain wording and resolve differences together. If no second reviewer is available, tell the maintainer rather than claiming independent review.
3. Try a short real conversation with at least two fluent speakers. Note any awkward or misunderstood questions, revise them, and read the revised text aloud again. Don't collect or publish participants' private answers.
4. Approve only the wording you are comfortable standing behind. Leave unresolved questions for further review.
5. The team reviews the resulting changes before merging them into the project. Credit contributors who wish to be credited.

Human approval is essential; AI output alone is not a finished translation.

## Improve a language that already exists

The new-language workspace intentionally does not overwrite shipped translations. [Contact the team](https://whocards.cc/contact) with the language, question ID if known (or the current question text), suggested wording and a short explanation. A maintainer can coordinate the correction through a normal reviewed pull request. Never replace an entire existing deck just to fix a few questions.

## Maintainer handoff

The current technical workflow is described in [PR #410](https://github.com/whocards/whocards-platform/pull/410). This guide proposes a human quality-review process on top of it; it does not introduce a new approval mechanism or software workflow.

- Confirm the target locale and whether a language already exists. Approve the pending new-language signup in WhoCards @ Work only when it is ready to proceed; coordinate workspace access using the existing invitation flow.
- Confirm human review and record the reviewer(s), regional variety, outstanding questions, and playtest feedback. Keep personal contact information out of public commits and issues.
- Export the approved Git diff from the translation workspace. Git remains the source of truth.
- In a clean checkout on a dedicated branch, inspect the patch, run `git apply --check <patch-file>` and apply it only if the check succeeds. Review the resulting changes in [packages/decks](packages/decks), keeping stable IDs and unrelated content intact.
- Verify all 66 Pool questions for a new language before advertising it as available. Check the Pool language registry and ensure any language declared by an inline deck is complete and known to the Pool. Do not list partial work as a completed language.
- Run the repository's checks (see [README](README.md), including `pnpm check`), and verify the language picker, card rendering, and script direction as applicable.
- Open a pull request describing the locale, scope, human review status, playtest, and checks. Request maintainer review; do not merge or publish automatically.

Thank you for helping WhoCards sound like people, everywhere.
