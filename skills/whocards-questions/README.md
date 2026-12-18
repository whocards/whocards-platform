# WhoCards questions

An installable skill for conversation questions and reflective writing prompts that serve WhoCards' mission: honest self-expression, active listening, and connection.

## Install

From a checkout containing this directory:

```sh
npx skills add . --skill whocards-questions
```

Once this version is merged into the repository's default branch, others can install it with:

```sh
npx skills add whocards/whocards-platform --skill whocards-questions
```

The [Skills CLI](https://github.com/vercel-labs/skills) lets you choose an agent and installation scope. Installing from a private repository requires repository access. Review any existing installation before replacing it.

For a manual install, copy this entire directory into your agent's skill directory under the name `whocards-questions`. Keep `SKILL.md`, `references/`, and `assets/` together. The repo's `.agents/skills/` and `.claude/skills/` entries are development symlinks, not standalone copies to share.

## Use

Ask naturally, or explicitly invoke `whocards-questions` in an agent that supports skill selection:

- Give me a question about being a parent this past year.
- Three questions to help me process a difficult day.
- Write journal prompts about feeling at home in a new city.

A **frame** is the combination of topic, time, situation, intention, audience, format, and setting. Supply whichever dimensions matter. New frames need no new files or registration. The examples illustrate dimensions; they do not limit the skill to those subjects.

The default is one question, or ten for a plural ask or a deck, pack, or list with no stated count. A table is a setting, not a count: "questions for a team lunch" is still a plural ask, but "a question for the table" is one. An explicit count and requested format take precedence.

A host app or agent can pass the optional `recent_questions` input with the questions a user has already received. The skill keeps no history itself; [SKILL.md](SKILL.md#recent-questions) defines the input and what the host stores.

## What's included

- `SKILL.md`: generation and editing instructions.
- `references/`: mission, selected editorial comparisons including direct maintainer feedback, and the full record of a four-model council that rewrote the AI Check-In deck.
- `assets/pool-en.json`: the English deck snapshot used to avoid duplicates outside this repository.
- `agents/openai.yaml`: Codex display metadata.
- `LICENSE`: MIT license, included so a copied folder retains its terms.

The full historical deck is not needed. The selected comparisons provide calibration. In the WhoCards repository the current multilingual pool is authoritative; elsewhere the bundled English snapshot works without repository access. Other languages or named decks require their own supplied source if duplicate checking matters.

## Maintain

From the repository root, using Node 24 or newer:

```sh
node evals/whocards-questions/scripts/build-pool-snapshot.mjs
node evals/whocards-questions/scripts/build-pool-snapshot.mjs --check
node --test evals/whocards-questions/scripts/prepare-run.test.mjs
```

The build command refreshes the English snapshot after a deck edit. CI checks that it stays current. Maintainer scenarios, tooling, and retained baselines live separately in `evals/whocards-questions/` in the repository. Follow its README after changing the skill; automated checks cannot decide whether a question is worth asking. Exploratory runs belong in the ignored `experiments/whocards-questions/` directory. These development files are not part of the installed skill.
