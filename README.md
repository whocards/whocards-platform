# WhoCards

### Humanity needs more authentic connections.

An open-source conversation game that helps people move beyond small talk, roles and labels.

We built an app that we hope you'll stop using after the first question.

If one question turns into an evening-long conversation, we've done our job.

**[Play WhoCards](https://whocards.cc/play) · [Help translate](#help-bring-whocards-to-your-language) · [Contribute](#contribute) · [AI skill](#ai-agent-skill) · [Developer documentation](#developer-documentation)**

---

**66 curated questions · 14 languages · 75 countries · 150,000+ cards drawn**

[View live statistics](https://whocards.cc/stats)

<!-- Add an official product screenshot here after review. -->

## Help bring WhoCards to your language

**14 languages. Human-approved. Help us add yours.**

| | |
|---|---|
| Dansk | Danish |
| Deutsch | German |
| English | English |
| Español | Spanish |
| Français | French |
| עברית | Hebrew |
| Magyar | Hungarian |
| Polski | Polish |
| Português | Portuguese |
| Português (Brasil) | Brazilian Portuguese |
| Română | Romanian |
| Srpski | Serbian |
| 中文 | Mandarin Chinese |
| 日本語 | Japanese |

Meaningful conversations shouldn't depend on speaking English.

We're looking for volunteer translators to help preserve the meaning, nuance and emotional depth of our questions across languages and cultures.

- No coding experience required.
- Review and refine AI-assisted translations.
- Help us make questions sound natural in your language.
- Bring WhoCards to your community.

**[I'd like to help translate](https://whocards.cc/contact)**

## Why WhoCards?

Most conversations start with what we do, where we're from or how busy we've been.

But what if we asked each other different questions?

WhoCards was created to help us discover who we are beyond our professional titles, identities and social labels.

It's a nonprofit project built around curiosity, openness, authentic self-expression and active listening.

## One game. Many ways to play.

- **Friends and family** — discover something new about people you've known for years.
- **Conferences** — network without talking about work.
- **Hackathons** — get to know your teammates before writing code.
- **Remote teams** — meet the humans behind the screens.
- **Facilitators** — create space for meaningful conversations.
- **Strangers** — discover what you have in common.

Pick a card. Ask a question. Listen.

There is no winning, no scoring and no pressure to answer.

**[Draw your first card](https://whocards.cc/play)**

## WhoCards in the wild

Since June 2026, more than 150,000 cards have been drawn across 75 countries.

WhoCards has been used at family gatherings, conferences, workshops and team meetings.

<!-- Add real workshop and community event photography with permission. -->

Want to bring WhoCards to your next gathering?

- [Play online](https://whocards.cc/play)
- [Print your own cards](https://whocards.cc/print)
- [Get in touch](https://whocards.cc/contact)

[Explore our public statistics](https://whocards.cc/stats).

*Cards drawn are measured when served, not as verified spoken answers or completed conversations.*

## Contribute

You don't need to be a developer to help people connect.

### Become a translator

Help bring WhoCards to another language or improve an existing translation.

### Become a playtester

Try the game with friends, family or colleagues. Tell us what works, what feels awkward and what could be better.

### Become a community builder

Introduce WhoCards at your local meetup, conference, hackathon or community gathering. Share your experience with us.

### Become a technical contributor

Help improve the web experience, mobile app, accessibility, translation tools or AI agent skills.

- [Browse open issues](https://github.com/whocards/whocards-platform/issues)
- [Read the project handbook](AGENTS.md)
- [Contact us](https://whocards.cc/contact)

## AI agent skill

### Can AI help us have better conversations with each other, rather than replace them?

The `whocards-questions` skill brings WhoCards' editorial approach to compatible AI agents.

It encodes our approach to thoughtful conversation questions, reflective writing prompts, honest self-expression and active listening.

### Install

```bash
npx skills add whocards/whocards-platform --skill whocards-questions
```

### Try asking your agent

- Give me five questions for a team retreat that aren't about work.
- Give me a question to ask an old friend.
- Help me reflect on the past year.
- Give me a meaningful question for a family dinner.

### Explore the skill

- [Skill documentation](skills/whocards-questions/README.md)
- [Editorial evaluations](evals/whocards-questions/README.md)
- [All agent skills](skills/)

---

## Developer documentation

This is the monorepo for WhoCards — the conversation game.

- [Product glossary](./CONTEXT.md)
- [Architecture decision records](./docs/adr)
- [Project handbook](./AGENTS.md)
- [Local development guide](./docs/agents/local-dev.md)
- [Testing documentation](./docs/agents/testing.md)

### Prerequisites

- Node.js 24+
- pnpm 12+
- Docker for the local PostgreSQL database

### Getting started

```bash
git clone https://github.com/whocards/whocards-platform.git
cd whocards-platform
pnpm install
```

Follow the [local development guide](./docs/agents/local-dev.md) for environment variables and database configuration.

Run all applications:

```bash
pnpm dev
```

Or run an individual application:

```bash
pnpm dev:web
pnpm dev:mobile
pnpm --filter app dev
```

Mobile development requires an Expo development build rather than Expo Go. See the [mobile device testing guide](./docs/mobile/device-testing.md).

### Repository layout

```text
apps/
  website/   Astro marketing + play site
             (the host that mounts the API — ADR-0002)
  app/       WhoCards @ Work — TanStack Start
  mobile/    Expo + NativeWind React Native app
  emails/    React Email templates +
             guarded Resend delivery helpers

packages/
  tokens/    @whocards/tokens — design tokens
             shared by web + mobile
  decks/     @whocards/decks — Pool data +
             headless play engine (ADR-0003)
  api/       @whocards/api — host-agnostic
             tRPC router (ADR-0002)
  game/      Game logic
  env/       Environment configuration

tooling/
  typescript/ @whocards/typescript-config —
              shared tsconfig bases

skills/      Installable AI agent skills
evals/       Agent skill evaluation framework
```

Internal packages are `@whocards/*`, consumed as source via `workspace:*` (no build step needed to consume — `exports` points at `src/index.ts`).

Shared dependency versions live in the pnpm `catalog:` in [pnpm-workspace.yaml](./pnpm-workspace.yaml).

### Toolchain

- **pnpm** workspaces + version catalog
- **Turborepo** for the task graph (`build` / `dev` / `typecheck` / `test`)
- **oxlint** + **oxfmt** for lint + format (not ESLint/Prettier)
- **TypeScript** strict, ESM everywhere
- Type-safe env via per-package `keys.ts` (t3-env + zod)

### Commands

```bash
pnpm install       # Install dependencies
pnpm dev           # Turbo dev across apps
pnpm build         # Turbo build
pnpm email:dev     # React Email preview server
pnpm email:render  # Render HTML + plain-text email artifacts
pnpm typecheck     # tsc --noEmit per package
pnpm test          # Vitest per package
pnpm lint          # oxlint
pnpm format:fix    # oxfmt --write
pnpm check         # Run project quality checks
```

### Environment and database

The project uses a root `.env` for local development and a local PostgreSQL database.

See [.env.example](./.env.example) and the [local development guide](./docs/agents/local-dev.md) for setup.

Environment schemas are maintained in `packages/env`.

Never point local development or testing at the production database.

### Architecture

Architecture decisions are documented in [docs/adr](./docs/adr).

The [product glossary](./CONTEXT.md) defines shared terminology across the website, mobile app and API.

Design tokens are shared across platforms, while web and mobile UI implementations remain separate.

### Agent skills in development

Agent skills that encode WhoCards editorial judgement live in [skills/](./skills).

They are symlinked into `.claude/skills/` and `.agents/skills/`, so Claude Code and Codex pick them up automatically inside this checkout.

To use one outside the repo (any agent supported by the [Skills CLI](https://github.com/vercel-labs/skills)):

```bash
npx skills add whocards/whocards-platform --skill whocards-questions
```

**[whocards-questions](skills/whocards-questions/README.md)** — write or revise questions and writing prompts in the WhoCards voice.

See its README for installation from this checkout and its [evals](evals/whocards-questions/README.md) for the scenarios, the review rubric, and the recorded runs.

### Before contributing code

Read the [project handbook](./AGENTS.md) and relevant architecture decision records before making changes.

Run the project checks:

```bash
pnpm check
```

Review the [testing documentation](./docs/agents/testing.md) and follow the project's contribution and review practices.

### License

[MIT](./LICENSE)

---

**Change your world, one conversation at a time.**

[whocards.cc](https://whocards.cc)
