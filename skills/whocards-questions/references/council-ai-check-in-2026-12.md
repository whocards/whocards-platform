# Council record: AI Check-In deck, 2026-12-15

The full exchange from a four-model council that rewrote the AI Check-In deck (`ai-at-work`) from 37 cards to 66 to make them punchier. Kept as a worked example: what each model drafted, what the others objected to, and how each objection was settled. The objections show the house taste applied to real drafts better than the rules alone do.

- **Members:** Claude Opus 5.5, Claude Fable 5.2, Gemini 4 Neon and GPT-6 Luna, each working alone from the same brief and this skill. A Claude Opus chair merged the drafts, ruled on objections and wrote each round's ledger.
- **Owner's ask:** the old questions "aren't anywhere near as punchy as I would like them to be before I can start pushing them." Punchiness first, 66 cards if possible.
- **Process:** round 1, each member drafts a full deck; the chair merges them into one. Rounds 2 to 6, each member reviews the current deck and objects only to cards it would not ship, giving replacement wording. The chair changes a card when two or more members object, or when one objection names a real fault, and explains every objection it declines. The council stops when all four approve the same deck.
- **Outcome:** all four approved deck v6 in round 6. It shipped as `packages/decks/src/decks/ai-at-work.questions.json`.

## What the council kept rejecting

Drawn from the objections below. Each is a pattern more than one member caught.

- **A card that asks for a monologue.** "What does your best workday look like, hour by hour?" drew objections from all four: hour by hour makes a speech, not an answer.
- **A loaded premise about pay or effort.** "What part of your job would you do for free?" drew objections from all four: it raises unpaid work in front of a manager, and it gets the same "the part I love" answer as other cards.
- **An accusation dressed as a question.** "Are you pretending to know more about AI than you do?" and then "Which AI buzzword do you nod along to?" were both struck for asking people to admit a pretence. "Which AI buzzword should we retire?" kept the joke and dropped the charge.
- **Presumed AI use.** "What do you use AI for at work today?" and "Where is checking AI harder than doing it yourself?" assume the person uses AI. "Where does AI show up in your week, if anywhere?" lets a non-user answer.
- **A card that names a deficit nobody supplied.** "How do we make 'I'm lost' easy to say here?" implies it is hard to say. "What do we do when someone says 'I'm lost'?" asks for the norm instead.
- **Ambiguity aloud.** "Rebuild your job from scratch. What goes first?" was struck by all four: goes first to the bin, or goes in first?
- **The same answer under two cards, across acts.** Most objections were duplicates: "drains you" against "hand to AI tomorrow", "what stays" against "what would you miss", three cards about saved time, three about what never goes into AI. When two cards collided, the chair usually kept the better-known card and changed the other.
- **Disclosure pressure.** "What's hard to say about AI in this room?" was kept through two objections, then rewritten as "What does nobody here say out loud about AI?": it keeps the nerve but asks about the room, so a person can name the elephant without owning it.
- **What survived.** Forks that make people commit ("smarter or more replaceable", "money, status, or meaning", "AI, or people who use it better"), concrete nouns (a bot in your meeting, an AI intern, a job title, credit, an unedited draft) and blunt norm questions ("AI gets it wrong and it ships. Whose mistake is it?") passed every round.
- **Declined on purpose.** A lone objection that only made a card safer or blander was declined with a reason. "AI gets it wrong and it ships. Whose mistake is it?" was kept against "invites blame": it is a hypothetical about the rule, not a past event or a named person.

## Round 1 brief

Sent to every member, word for word (GPT and Neon got it inline; Opus and Fable read it from a file).

> You are one of four members of a council (Claude Opus, Claude Fable, Gemini Neon, GPT) rewriting the WhoCards "AI Check-In" deck. Work alone; do NOT edit any repo file. Your whole answer goes in your final message.
>
> ## Read first
>
> - .claude/skills/whocards-questions/SKILL.md — the house skill for writing WhoCards questions. Follow it.
> - .claude/skills/whocards-questions/references/mission.md and references/editorial-calibration.md
> - packages/decks/src/decks/ai-at-work.questions.json — the current 37 questions (ai-1..ai-37).
> - CONTEXT.md only if you need a word defined.
>
> ## The deck
>
> "AI Check-In": a ~20-minute, manager-runnable team check-in for talking honestly about AI arriving in their work. Colleagues around a table (often with their manager there), one person reads a card ALOUD, people answer. English only. Four acts:
>
> - Act 1 — Name the fear (currently ai-1..9)
> - Act 2 — Map the work (ai-10..18)
> - Act 3 — Redesign the role (ai-19..27)
> - Act 4 — Team norms (ai-28..37)
>
> ## The problem
>
> The owner says the current questions "aren't anywhere near as punchy as I would like them to be before I can start pushing them." Punchiness is the priority; the count is secondary, but 66 total (about 16-17 per act) would be great.
>
> What punchy means here (owner's bar, as we read it):
>
> - Hits on first hearing, read aloud. Short: most under ~12 words. One focus.
> - Concrete and direct. No hedges or softeners ("quietly", "secretly", "one small", "really", "actually"), no stacked clauses, no corporate or therapy-speak ("bring more of yourself", "feel safe, not threatened", "growing again").
> - A bit of nerve: it should make someone pause, laugh, or wince — and still be answerable honestly in front of a manager without inventing an event.
> - Varied shapes across the set: not every card "What's a…" / "What would…". Every card is a question.
> - Distinct: no two cards that would get the same answer.
>
> ## Your task (round 1)
>
> Produce the full deck you'd ship: ~66 questions in the four acts. Keep a current question only if it already meets the bar; otherwise rewrite it (keep its subject when the subject is good) or replace it. Add new ones to fill the acts.
>
> Output: the four acts as numbered lists, each card tagged [ai-N | ai-N rewrite | new], then CUTS (dropped ids, one reason each) and PRINCIPLES (at most 3 lines).

### The 37 cards it started from

| id    | Before the council                                                                       |
| ----- | ---------------------------------------------------------------------------------------- |
| ai-1  | What are you quietly worried AI might mean for your role?                                |
| ai-2  | When you imagine your job five years from now, what feeling comes up first?              |
| ai-3  | What part of your work do you most hope a machine never touches?                         |
| ai-4  | Is there something about AI at work you've been afraid to say out loud here?             |
| ai-5  | What were you proud to be good at that you wonder might matter less now?                 |
| ai-6  | Where does the talk about AI leave you feeling excited rather than anxious?              |
| ai-7  | What would it take for you to feel safe, not threatened, by these changes?               |
| ai-8  | When you feel behind on all of this, who or what do you turn to?                         |
| ai-9  | What's a rumour or assumption about AI and our jobs that you'd like to check out loud?   |
| ai-10 | One task you would happily hand to AI tomorrow?                                          |
| ai-11 | One task you would never want to hand over, no matter how good the tools get?            |
| ai-12 | Which part of your work tires you out but doesn't really need you?                       |
| ai-13 | Where in your week do you feel most irreplaceable?                                       |
| ai-14 | What does a good day at work actually look like for you, minute to minute?               |
| ai-15 | Which of your skills are about judgement, and which are about effort?                    |
| ai-16 | What do people come to you for that a tool couldn't give them?                           |
| ai-17 | Where do you secretly suspect we're doing work that doesn't need doing at all?           |
| ai-18 | What part of your job carries meaning for you beyond getting it done?                    |
| ai-19 | If the boring 30% of your job disappeared, what would you do with that time?             |
| ai-20 | What have you always wanted to do here but never had the hours for?                      |
| ai-21 | If you could redesign your role from scratch, what would you keep?                       |
| ai-22 | What would make you feel like you were growing again, not just keeping up?               |
| ai-23 | What's a skill you'd want to build if the work shifted under you?                        |
| ai-24 | Where could you bring more of yourself to the work if the busywork were gone?            |
| ai-25 | What would 'the best version of this job' look like a year from now?                     |
| ai-26 | What's one thing you want to learn from someone else on this team?                       |
| ai-27 | If we got an extra hour back each week, what would be the best way to spend it together? |
| ai-28 | When is it not okay to let AI do the work for us?                                        |
| ai-29 | What do we owe each other to be honest about when we use these tools?                    |
| ai-30 | Where should a human always be the one to decide?                                        |
| ai-31 | What would make you trust a teammate's work even if a machine helped make it?            |
| ai-32 | When something goes wrong with AI-assisted work, how do we want to handle it as a team?  |
| ai-33 | What's a fear about AI you'd want this team to never dismiss?                            |
| ai-34 | How do we make sure no one feels they have to hide that they're struggling to keep up?   |
| ai-35 | What should we promise each other before any of this changes how we work?                |
| ai-36 | Six months from now, how will we know we handled this change well?                       |
| ai-37 | What's one small agreement we could make today that would help right now?                |

## Round 1 drafts

### Claude Opus

ACT 1 — Name the fear

1. What scares you most about AI and your job? [ai-1 rewrite]
2. Picture your job in five years. What do you feel first? [ai-2 rewrite]
3. What haven't you said about AI in this room? [ai-4 rewrite]
4. Which of your strengths might stop mattering? [ai-5 rewrite]
5. What excites you about AI at work? [ai-6 rewrite]
6. What would make AI feel less like a threat? [ai-7 rewrite]
7. When you feel behind on AI, what do you do? [ai-8 rewrite]
8. Which AI rumour about our jobs should we check right now? [ai-9 rewrite]
9. Whose job changes first: yours or your manager's? [new]
10. Does AI make you feel smarter or more replaceable? [new]
11. Is your AI worry about money, status, or meaning? [new]
12. What do you tell yourself when the AI news gets loud? [new]
13. What do you pretend to understand about AI? [new]
14. What worries you more: AI, or people who use it better? [new]
15. What would you miss if AI did your job well? [new]
16. What has AI done that you thought it never could? [new]
17. Which AI headline has stuck with you? [new]

ACT 2 — Map the work

1. What task would you hand to AI tomorrow? [ai-10 rewrite]
2. What task would you never hand over? [ai-11 rewrite]
3. What tires you out but doesn't need you? [ai-12 rewrite]
4. What does your best workday look like, hour by hour? [ai-14 rewrite]
5. Which part of your job is judgement, and which is just effort? [ai-15 rewrite]
6. What do people come to you for that no tool can give? [ai-16 rewrite]
7. What work do we do that nobody needs? [ai-17 rewrite]
8. What part of your job would you do for free? [ai-18 rewrite]
9. What have you already handed to AI? [new]
10. Which of your tasks would AI do better than you? [new]
11. What part of your job looks easy but isn't? [new]
12. Which meeting could a bot sit in for you? [new]
13. What do you know that's written down nowhere? [new]
14. Where would an AI mistake hurt most in your work? [new]
15. Whose answer do you trust more than AI's? [new]
16. What busywork do you like? [new]

ACT 3 — Redesign the role

1. If the boring third of your job vanished, what fills it? [ai-19 rewrite]
2. If you rebuilt your role from scratch, what stays? [ai-21 rewrite]
3. Are you learning at work, or just keeping up? [ai-22 rewrite]
4. What skill would you bet your career on now? [ai-23 rewrite]
5. What would make this job better than before AI? [ai-25 rewrite]
6. Who here would you learn from, and what? [ai-26 rewrite]
7. If AI saved us an hour a week, what should we do together? [ai-27 rewrite]
8. What will your job title be in three years? [new]
9. What should you stop doing, starting Monday? [new]
10. What can you do with AI that you couldn't before? [new]
11. What part of your work gets more valuable with AI around? [new]
12. What do you want to be known for here? [new]
13. What would you teach an AI about doing your job well? [new]
14. What new work would you grab first? [new]
15. Would you rather be faster, or better? [new]
16. What would you try at work if failing were free? [new]

ACT 4 — Team norms

1. When is using AI cheating here? [ai-28 rewrite]
2. Do you owe the team a heads-up when AI wrote something? [ai-29 rewrite]
3. Which decisions should always stay human here? [ai-30 rewrite]
4. What makes you trust work that AI helped with? [ai-31 rewrite]
5. When AI-assisted work goes wrong, whose fault is it? [ai-32 rewrite]
6. Which AI fear should this team never brush off? [ai-33 rewrite]
7. How do we make "I'm lost" easy to say here? [ai-34 rewrite]
8. What should we promise each other before AI changes our work? [ai-35 rewrite]
9. In six months, how will we know we got this right? [ai-36 rewrite]
10. What can we agree on before we leave this room? [ai-37 rewrite]
11. How will new people learn if AI does the easy work? [new]
12. Who gets the credit when AI did half of it? [new]
13. Should anyone be able to say no to AI? [new]
14. What should never go into an AI tool? [new]
15. What should never leave the team without a human reading it? [new]
16. If AI makes us faster, who gets the time back? [new]
17. What do you need to hear from your manager about AI? [new]

CUTS: ai-3 (gets the same answer as ai-11, "never hand over"); ai-13 (gets the same answer as ai-16, "what people come to you for"); ai-20 (gets the same answer as ai-19, the freed-up time); ai-24 (same answer as ai-19, plus the therapy-speak "bring more of yourself")

PRINCIPLES: Cut every softener and setup so the noun hits within the first five words; most cards are 7-10 words. Swap abstract nouns for concrete ones (a bot in your meeting, a job title, credit, cheating, a headline, work you'd do for free) and use either/or forks to make people commit. Aim the nerve at the system (the manager's job, the time we get back, who gets the blame) and never at a confession, so every card can be answered honestly in front of the boss.

### Claude Fable

ACT 1 — Name the fear

1. What scares you about AI and your job? [ai-1 rewrite]
2. Your job in five years: what's the first feeling? [ai-2 rewrite]
3. What's hard to say about AI in this room? [ai-4 rewrite]
4. Which skill are you proud of that AI is getting good at? [ai-5 rewrite]
5. What about AI are you looking forward to? [ai-6 rewrite]
6. What do you need to hear from leadership about AI? [ai-7 rewrite]
7. When you feel behind on AI, who do you ask? [ai-8 rewrite]
8. Which rumour about AI and our jobs do you want answered today? [ai-9 rewrite]
9. Worried, curious, or tired of hearing about it: where are you on AI? [new]
10. How long before AI can do half your job? [new]
11. Does AI make you feel more valuable or less? [new]
12. What do you say at home about AI and your job? [new]
13. Who at this table seems the least worried about AI? [new]
14. Does using AI ever feel like cheating? [new]
15. If AI took your job, what would you miss most? [new]
16. Which job in this company will AI change first? [new]
17. Are you pretending to know more about AI than you do? [new]

ACT 2 — Map the work

1. What task would you hand to AI tomorrow? [ai-10 rewrite]
2. What task would you never hand over? [ai-11 rewrite]
3. Which part of your work drains you but doesn't need you? [ai-12 rewrite]
4. Where in your week are you hardest to replace? [ai-13 rewrite]
5. What does a good day at work look like for you? [ai-14 rewrite]
6. What do you know about your job that isn't written anywhere? [ai-15 rewrite]
7. What do people come to you for that a tool can't give? [ai-16 rewrite]
8. Which of our tasks would nobody miss if we stopped? [ai-17 rewrite]
9. What part of your job would you do for free? [ai-18 rewrite]
10. What do you use AI for at work today? [new]
11. Where is AI worse than the hype? [new]
12. What takes you an hour that should take five minutes? [new]
13. What percent of your week is copying, pasting and reformatting? [new]
14. Which meeting could an AI attend for you? [new]
15. What would a new hire with AI do faster than you? [new]
16. What mistake in your work would only a human catch? [new]
17. What do you still do by hand because you don't trust the tool? [new]

ACT 3 — Redesign the role

1. If the boring third of your job vanished, what would you do instead? [ai-19 rewrite]
2. What have you never had the hours for here? [ai-20 rewrite]
3. You redesign your job from scratch. What stays? [ai-21 rewrite]
4. When did you last learn something new at work? [ai-22 rewrite]
5. What skill do you want before your job shifts? [ai-23 rewrite]
6. What do you want to learn from someone at this table? [ai-26 rewrite]
7. We get one hour back each week. How do we spend it together? [ai-27 rewrite]
8. What could you teach this team in an hour? [new]
9. What should your job title be in two years? [new]
10. If you had an AI intern, what would you teach it first? [new]
11. What would you try at work if failing was allowed? [new]
12. What part of someone else's job would you like to try? [new]
13. Does more AI make your job more interesting or more boring? [new]
14. If AI made you twice as fast, should you do twice as much? [new]
15. What would you ask for if you knew the answer was yes? [new]
16. What's worth doing slowly, even when AI is fast? [new]

ACT 4 — Team norms

1. When is it not okay to let AI do the work? [ai-28 rewrite]
2. Should we tell each other when AI wrote it? [ai-29 rewrite]
3. What decision should always belong to a person? [ai-30 rewrite]
4. Do you trust work less when you know AI made it? [ai-31 rewrite]
5. AI gets it wrong and it ships. Whose mistake is it? [ai-32 rewrite]
6. Which fear about AI should this team never laugh off? [ai-33 rewrite]
7. What makes it okay to say "I'm behind" on this team? [ai-34 rewrite]
8. In six months, how will we know we got this right? [ai-36 rewrite]
9. What can we agree on before we leave this room? [ai-37 rewrite]
10. Is it okay to use AI to write feedback about a colleague? [new]
11. Who gets the credit when AI does most of the work? [new]
12. What should never go into an AI tool? [new]
13. Should everyone here have to use AI? [new]
14. What AI trick do you owe this team? [new]
15. Should our customers know when AI did the work? [new]
16. What should we check by hand, every time? [new]

CUTS: ai-3 (same answer as ai-11, "never hand over"); ai-24 (therapy-speak, same answer as ai-19); ai-25 (vague, same answer as ai-21); ai-35 (abstract, same answer as ai-37).

PRINCIPLES: Cut every softener and second clause, so each card is one breath with one subject, most under 12 words. Swapped abstractions for things you can point at: a number, a meeting, an intern, a job title, this room. Mixed the shapes (either/or, yes/no with a sting, how long, who, two-beat setups) so the nerve comes from the choice and no card needs an invented event.

### Gemini Neon

ACT 1 — Name the fear

1. How tired are you of hearing about AI? [new]
2. What do you worry AI will take from your job? [ai-1 rewrite]
3. When you picture your job in five years, what hits first? [ai-2 rewrite]
4. What about AI feels hardest to say out loud here? [ai-4 rewrite]
5. Which hard-won skill of yours feels most at risk? [ai-5 rewrite]
6. What about AI excites you? [ai-6 rewrite]
7. How could AI feel like backup instead of competition? [ai-7 rewrite]
8. Do you feel behind on AI, or ahead of it? [ai-8 rewrite]
9. Which assumption about AI here should we clear up? [ai-9 rewrite]
10. How much of the AI hype do you buy? [new]
11. Does using AI ever feel like cheating to you? [new]
12. Will AI ease our workload, or raise the bar? [new]
13. Does AI here feel like a tool or a mandate? [new]
14. Where could AI make us lazy? [new]
15. Who has the most to lose as AI takes hold? [new]
16. Could AI make this team feel less connected? [new]

ACT 2 — Map the work 17. How much of your week touches AI right now? [new] 18. Which task would you hand to AI tomorrow? [ai-10 rewrite] 19. What work should we delete instead of automating? [ai-17 rewrite] 20. Which task stays yours even if AI beats you at it? [ai-11 rewrite] 21. Where in your week do you feel most irreplaceable? [ai-13] 22. What do people come to you for that AI can't fake? [ai-16 rewrite] 23. Where does your job come down to pure judgment? [ai-15 rewrite] 24. What about your work is hardest to explain to AI? [new] 25. Would you rather have AI start your work or finish it? [new] 26. Which repetitive task gives your brain a break? [new] 27. When does moving faster make our work worse? [new] 28. Where is checking AI harder than doing it yourself? [new] 29. How can you tell real craft from AI slop? [new] 30. Whose trust matters most in your work? [new] 31. What invisible work holds this team together? [new] 32. When do you trust your gut over AI? [new] 33. Who feels it most when our work is rushed? [new]

ACT 3 — Redesign the role 34. If AI cleared your busywork, what would you do instead? [ai-19 rewrite] 35. Would you rather AI help you work faster or think deeper? [new] 36. If you could redesign your role from scratch, what would you keep? [ai-21] 37. Which skill gets more valuable for you as AI improves? [ai-23 rewrite] 38. Do you want to edit AI's work, or make your own? [new] 39. How could AI make your job better by next year? [ai-25 rewrite] 40. Who on this team could teach you something AI can't? [ai-26 rewrite] 41. Without the routine work, what would your job title be? [new] 42. What do you need from your manager as your role shifts? [new] 43. How should your work be measured once AI is involved? [new] 44. Which other role here would you try with AI's help? [new] 45. What old work habit are you ready to retire? [new] 46. How do newcomers learn if AI does the starter work? [new] 47. What AI experiment do you want to try next? [new] 48. Where would you rather bounce ideas off a person than AI? [new] 49. What should we do together with the time AI saves us? [ai-27 rewrite]

ACT 4 — Team norms 50. Where should AI be off-limits for this team? [ai-28 rewrite] 51. When should we tell each other AI helped? [ai-29 rewrite] 52. Should AI ever write feedback for a teammate? [new] 53. Which decisions should always stay human? [ai-30 rewrite] 54. Is it rude to send a teammate an unedited AI draft? [new] 55. What makes you trust work a teammate made with AI? [ai-31 rewrite] 56. When AI gets it wrong, who owns the mistake? [ai-32 rewrite] 57. How do you feel about AI bots in our meetings? [new] 58. Can someone on this team opt out of AI? [new] 59. How should we treat the AI skeptic in the room? [new] 60. Should people outside our team know when AI helped? [new] 61. Who gets credit when AI does half the work? [new] 62. How do we keep anyone from falling behind alone? [ai-34 rewrite] 63. What should never get pasted into an AI tool? [new] 64. Which team ritual should stay AI-free? [new] 65. How will we know if AI is helping or hurting us? [ai-36 rewrite] 66. What AI rule should this team adopt today? [ai-37 rewrite]

CUTS: ai-3 (duplicates ai-11), ai-12 (overlaps ai-10 and ai-17), ai-14 (generic and wordy without an AI lens), ai-18 (corporate phrasing duplicating ai-11/ai-13), ai-20 (duplicates ai-19), ai-22 (therapy-speak and assumes stagnation), ai-24 (therapy-speak duplicating ai-19), ai-33 (belongs in Act 1; replaced by a clearer norm on skeptics), ai-35 (vague and duplicates ai-37).

PRINCIPLES: Stripped every softener, nested clause, and HR/therapy phrase so almost every card lands in 6–11 spoken words with one clear target. Swapped abstract reflection for concrete workplace friction (meeting bots, unedited AI drafts, AI-written feedback, opt-out rules, credit, starter work) that earns a laugh or wince while staying safe in front of a manager. Named sharp tensions directly (backup vs. competition, tool vs. mandate, start vs. finish, edit vs. make, delete vs. automate) and cut overlapping prompts so no two cards pull the same answer.

### GPT

ACT 1 — Name the fear

1. What about AI threatens your place here? [ai-1 rewrite]
2. Five years from now, what part of your job might be gone? [ai-2 rewrite]
3. Which part of your work would you fight to keep human? [ai-3 rewrite]
4. What about AI is hardest to say in this room? [ai-4 rewrite]
5. Which skill are you proud of that AI could copy? [ai-5 rewrite]
6. What about AI excites you enough to risk sounding naive? [ai-6 rewrite]
7. What would make AI feel like a threat here? [ai-7 rewrite]
8. When AI moves faster than you, what do you do? [ai-8 rewrite]
9. Which claim about AI at work do you want proved? [ai-9 rewrite]
10. What would you miss if your job changed overnight? [new]
11. What would make you leave this team over AI? [new]
12. Which AI mistake would scare you most? [new]
13. What do you wish leadership would say plainly about AI? [new]
14. Which part of your job feels easiest to take away? [new]
15. What do you think your manager misunderstands about AI? [new]
16. What change to your job would feel like a demotion? [new]

ACT 2 — Map the work

1. Which task would you hand to AI tomorrow? [ai-10 rewrite]
2. Which task must stay yours? [ai-11 rewrite]
3. What drains time without needing your judgment? [ai-12 rewrite]
4. When does this team need your judgment most? [ai-13 rewrite]
5. What does your workday spend too much time on? [ai-14 rewrite]
6. Which task takes effort but little judgment? [ai-15 rewrite]
7. What do coworkers ask you that AI can't answer? [ai-16 rewrite]
8. Which task would you delete before automating it? [ai-17 rewrite]
9. Which task matters even when nobody sees it? [ai-18 rewrite]
10. Where does work wait on you? [new]
11. What do you redo most often? [new]
12. Which handoff wastes the most time? [new]
13. What is harder than it looks in your role? [new]
14. Where can a tiny error cause a big mess? [new]
15. Which task depends on knowing the person, not just the process? [new]
16. Where does your work get stuck? [new]

ACT 3 — Redesign the role

1. If AI gave you an hour back each day, what would you do? [ai-19 rewrite]
2. What work would you start if your calendar cleared? [ai-20 rewrite]
3. Redesign your role: what would you stop doing first? [ai-21 rewrite]
4. What would you learn if keeping up took less time? [ai-22 rewrite]
5. Which skill would you build before AI makes it urgent? [ai-23 rewrite]
6. Which strength gets buried under your current workload? [ai-24 rewrite]
7. A year from now, what should this job let you do? [ai-25 rewrite]
8. What do you want to learn from someone on this team? [ai-26]
9. If AI saved the team an hour, how should you spend it together? [ai-27 rewrite]
10. If one part of your role could expand, which would it be? [new]
11. What decision do you want to own that you don't own now? [new]
12. What should this role teach you next? [new]
13. What work do you want to be known for? [new]
14. What would you try if mistakes cost less? [new]
15. What should a new hire never have to do in this role? [new]
16. What would you build if your role had room for it? [new]
17. What would make your work feel like yours? [new]

ACT 4 — Team norms

1. When does AI use cross a line? [ai-28 rewrite]
2. What must we disclose when AI shapes our work? [ai-29 rewrite]
3. Which decisions must stay human? [ai-30 rewrite]
4. What proof do you need before trusting AI-assisted work? [ai-31 rewrite]
5. When AI gets it wrong, who owns the mistake? [ai-32 rewrite]
6. Which AI concern must this team never dismiss? [ai-33 rewrite]
7. How should we handle someone who falls behind on AI? [ai-34 rewrite]
8. What promise should we make before AI changes our work? [ai-35 rewrite]
9. Six months from now, what would prove our AI rules failed? [ai-36 rewrite]
10. What team agreement would help this week? [ai-37 rewrite]
11. Who can approve an AI tool for this team? [new]
12. Where can no team work be entered into AI? [new]
13. How much review does AI work need before it leaves us? [new]
14. When should we tell customers AI was involved? [new]
15. How should we share the time AI saves? [new]
16. What would make you stop using an AI tool? [new]
17. What happens if a teammate rejects an AI tool? [new]

CUTS: None.

PRINCIPLES: Shortened setups and removed softeners; put the real stake up front. Varied direct questions with concrete choices, work moments, and team decisions. Kept room for honest answers without requiring a past event or a promised lesson.

## The chair's merge: deck v2

The chair took, for each subject, the shortest wording that kept the nerve, and filled each act from the new cards two or more members had reached on their own (a bot in your meeting, an AI intern, credit, cheating, what never goes into AI, customers knowing) and from the single drafts with the most bite. Act counts: 17, 17, 15, 17.

ACT 1 — Name the fear

1. Worried, curious, or sick of hearing about it: where are you on AI?
2. What scares you about AI and your job?
3. Picture your job in five years. What do you feel first?
4. What's hard to say about AI in this room?
5. Which skill are you proud of that AI could copy?
6. What about AI excites you?
7. What do you need to hear from leadership about AI?
8. Do you feel behind on AI, or ahead of it?
9. Which AI rumour about our jobs do you want answered today?
10. Does AI make you feel smarter or more replaceable?
11. Is your AI worry about money, status, or meaning?
12. Does using AI ever feel like cheating?
13. Are you pretending to know more about AI than you do?
14. What worries you more: AI, or people who use it better?
15. If AI did your job, what would you miss most?
16. Whose job changes first: yours or your manager's?
17. Will AI ease our workload, or raise the bar?

ACT 2 — Map the work 18. What task would you hand to AI tomorrow? 19. What task would you never hand over? 20. What drains you but doesn't need you? 21. What do people come to you for that AI can't fake? 22. What does your best workday look like, hour by hour? 23. Which part of your job is judgement, and which is just effort? 24. What work should we delete instead of automating? 25. What part of your job would you do for free? 26. What do you use AI for at work today? 27. What do you know that's written down nowhere? 28. What part of your job looks easy but isn't? 29. Which meeting could a bot sit in for you? 30. What takes you an hour that should take five minutes? 31. Where is checking AI harder than doing it yourself? 32. What mistake in your work would only a human catch? 33. What busywork do you like? 34. Where is AI worse than the hype?

ACT 3 — Redesign the role 35. If the boring third of your job vanished, what fills it? 36. If you rebuilt your job from scratch, what stays? 37. Are you learning at work, or just keeping up? 38. What skill would you bet your career on now? 39. Who here would you learn from, and what? 40. If AI saved us an hour a week, what should we do together? 41. What will your job title be in three years? 42. What should you stop doing, starting Monday? 43. What do you want to be known for here? 44. If you had an AI intern, what would you teach it first? 45. Would you rather be faster, or better? 46. What would you try at work if failing were free? 47. What part of someone else's job would you like to try? 48. What's worth doing slowly, even when AI is fast? 49. Do you want to edit AI's work, or make your own?

ACT 4 — Team norms 50. Where should AI be off-limits for this team? 51. Should we tell each other when AI wrote it? 52. Which decisions should always stay human? 53. Do you trust work less when you know AI made it? 54. AI gets it wrong and it ships. Whose mistake is it? 55. Which fear about AI should this team never laugh off? 56. How do we make "I'm lost" easy to say here? 57. Should AI ever write feedback for a teammate? 58. Who gets the credit when AI did half the work? 59. What should never go into an AI tool? 60. Is it rude to send a teammate an unedited AI draft? 61. Should everyone here have to use AI? 62. Should customers know when AI did the work? 63. How will new people learn if AI does the easy work? 64. If AI makes us faster, who gets the time back? 65. In six months, how will we know we got this right? 66. What can we agree on before we leave this room?

## Review brief, rounds 2 to 6

Every review round sent the current deck with this brief. From round 3 it also carried the previous round's ledger and the line "Re-raise a declined objection only with a new argument the chair has not answered."

> You sit on a four-model council (Claude Opus, Claude Fable, Gemini Neon, GPT) that must AGREE on the wording of the WhoCards "AI Check-In" deck. [Context: the skill and its references; the deck and its four acts; British spellings; the owner's ask; the punchy bar as in round 1.]
>
> Review every card. Object ONLY to a card you would not ship: it misses the punchy bar, breaks the skill (presumes an event, implies a deficit nobody supplied, two subjects, unclear aloud, unsafe in front of a manager), duplicates another card, or sits in the wrong act. A taste preference between two shippable wordings is NOT grounds to object. For every objection give the exact replacement wording you would accept (a rewrite, or a new card on a different subject if you cut a duplicate).
>
> Output: `VERDICT: APPROVE ALL | OBJECTIONS`, then one line per objection: `N. OBJECT → "<replacement wording>" — <reason, under 15 words>`

## Round 2: review of v2

**Claude Opus**

- 2 → "Which AI habit drives you mad?" — draws the same answer as 11 and 14; generic fear card.
- 7 → "Which AI headline stuck with you?" — gets the same "are our jobs safe" answer as 9.
- 13 → "Which AI buzzword do you nod along to?" — asks people to admit pretence in front of the manager; overlaps 8.
- 18 → "Which of your tasks would AI do better than you?" — draws the same drudgery answer as 20 and 30.
- 22 → "Which hour of your week matters most?" — "Hour by hour" invites a monologue; not punchy read aloud.
- 25 → "What would break first if you took a month off?" — draws the same "part I love" answer as 15 and 19.
- 36 → "What would make your job more human?" — draws the same answer as 15, 19 and 25.
- 42 → "Which of your habits will look old-fashioned in five years?" — duplicates 24 and asks for a self-improvement plan.
- 50 → "Should AI skills count in performance reviews?" — draws the same answer as 52.
- 56 → "What should happen when someone here falls behind with AI?" — assumes speaking up is hard here, which nobody said.

**Claude Fable**

- 20 → "What part of your job is mostly waiting?" — Draws the same answer as 18: the admin I'd hand over.
- 22 → "When in your week do you do your best work?" — "Hour by hour" demands a monologue; not punchy aloud.
- 25 → "What do you do that nobody would notice until it stopped?" — Duplicates 15: both draw "the part I love".
- 50 → "Should we share our prompts, or keep them?" — Overlaps 52 and 59; all three draw "hiring, feedback, client data".
- 56 → "What do we do when someone says 'I'm lost'?" — Implies it's hard to say here; a deficit nobody supplied.

**Gemini Neon**

- 6 → "Does anything about AI feel like relief?" — Generic corporate cliché; misses the punchy bar and presumes excitement in Act 1.
- 9 → "Which AI prediction about our jobs do you take seriously?" — Presumes workplace rumours exist, forcing teams without them to invent an event.
- 13 → "How often do you nod along to AI talk you don't follow?" — Accuses people of faking competence; unsafe to answer honestly in front of a manager.
- 22 → "Which hour of your week feels most like real work?" — "Hour by hour" invites rambling; ideal workday fits Act 3 better than Act 2.
- 25 → "Where does your best thinking at work happen?" — Duplicates 15 and 19; asking what you'd do for free is awkward with managers.
- 26 → "Have you found an AI habit that stuck, or not yet?" — Presumes current AI use, putting non-users on the spot in front of a manager.
- 42 → "What part of your role feels ready to retire?" — Duplicates 24, implies a deficit, and assumes unilateral authority in front of a manager.

**GPT**

- 4 → "What AI question are you tired of being asked?" — "Hard to say" pressures disclosure in front of a manager.
- 8 → "What would make an AI tool worth learning?" — Repeats card 1's sense of being ahead or behind.
- 13 → "What do you most want to understand about AI?" — "Pretending" accuses people of hiding a knowledge gap.
- 22 → "What makes a workday feel worthwhile?" — "Hour by hour" makes this broad prompt long and effortful.
- 25 → "Which part of your job deserves more time?" — "Do for free" invites an uncomfortable answer about unpaid work.
- 31 → "Which task would be hardest to check if AI did it?" — Assumes current AI use and is hard to answer aloud.
- 37 → "What would make an AI tool worth learning?" — "Just keeping up" implies a deficit the group hasn't supplied.
- 39 → "Whose approach to work would you like to learn from?" — Asks two questions and can pressure people to name a colleague.
- 41 → "What part of your role would you most like to change?" — Duplicates card 3's prompt to imagine a changed future job.
- 42 → "What team habit is ready to change?" — "Stop doing" presumes a failing habit and adds Monday pressure.

**Ledger after round 2 (v2 → v3)**

Changed:

- 6 "What about AI excites you?" → "Does anything about AI excite you?" (Neon: presumed excitement)
- 9 rumour card → "Which AI prediction about our jobs do you take seriously?" (Neon: presumed rumours exist; also clears Opus's 7/9 overlap)
- 13 "Are you pretending…" → "Which AI buzzword do you nod along to?" (Opus, GPT, Neon: accusatory)
- 20 "What drains you but doesn't need you?" → "What part of your job is mostly waiting?" (Fable, Opus: same answer as 18)
- 22 "best workday, hour by hour" → "Which hour of your week matters most?" (all four)
- 25 "do for free" → "What would break first if you took a month off?" (all four)
- 26 "What do you use AI for at work today?" → "How much of your week touches AI right now?" (Neon: presumed use)
- 31 "checking AI harder than doing it" → "Which task would be hardest to check if AI did it?" (GPT: presumed use)
- 36 "rebuilt… what stays?" → "Rebuild your job from scratch. What goes first?" (Opus: same answer as 15/19)
- 39 "Who here would you learn from, and what?" → "What could someone here teach you?" (GPT: two questions)
- 42 "stop doing, starting Monday" → "How should your work be measured once AI helps?" (GPT, Neon, Opus: duplicate of 24 / deficit)
- 50 "Where should AI be off-limits?" → "Should we share our prompts, or keep them to ourselves?" (Fable, Opus: overlapped 52 and 59)
- 56 "make 'I'm lost' easy to say" → "What do we do when someone says "I'm lost"?" (Fable, Opus: implied a deficit)

Declined:

- 2 (Opus): kept. It is the act's anchor; 11 and 14 are forks that sharpen it, not repeats.
- 4 (GPT): kept. It invites without demanding — "nothing" is a fine answer — and it is the reason the deck exists.
- 7 (Opus): kept; the overlap is cleared by changing 9 instead.
- 8 (GPT): kept. 1 is attitude (worried/curious/sick of it); 8 is where your skill stands. Different answers.
- 18 (Opus): kept (one of the deck's best-known cards); the overlap is cleared by changing 20 instead.
- 37 (GPT): kept. It is a fork; "learning" is an equally valid answer, so no deficit is imposed.
- 41 (GPT): kept. 3 asks for a feeling; 41 is a playful forecast. Different answers.

## Round 3: review of v3

**Claude Opus**

- 17 → "Will AI bring this team closer, or push us apart?" — Same answer as 64: "the bar rises" means "the company gets the time".
- 31 → "Whose work does yours depend on most?" — Same answer as 32: the hard-to-check task is where only humans catch mistakes.
- 36 → "What would you get worse at if AI did it for you?" — "What goes first" is ambiguous aloud (cut or build?); either reading duplicates 24 or 19.
- 40 → "What part of your job should someone else own?" — Third saved-time card after 35 and 64; team activity, not role redesign.

**Claude Fable**

- 26 → "Where does AI show up in your week, if anywhere?" — "Touches AI" is unclear aloud; "how much" draws a percentage, not a conversation.
- 36 → "Rebuild your job from scratch. What do you put in first?" — "Goes first" is ambiguous aloud: cut first (duplicates 18/24) or built first?

**Gemini Neon**

- 36 → "Where do you want AI to push back on you?" — Ambiguous aloud ("cut first" vs "built first") and duplicates 18/24 or 15/19.

**GPT**

- 13 → "Which AI buzzword should we retire?" — "Nod along" assumes a behaviour the person may not have.
- 36 → "What would you change first if you redesigned your job?" — "Goes first" is unclear and could repeat the deletion answer to 24.
- 48 → "What work gives you energy?" — It can draw the same answer as 19: work worth keeping from AI.
- 54 → "When AI ships a mistake, what should happen next?" — "Whose mistake" invites blame in a room with the manager.

**Ledger after round 3 (v3 → v4)**

Changed:

- 13 "Which AI buzzword do you nod along to?" → "Which AI buzzword should we retire?" (GPT: presumed a behaviour)
- 17 "Will AI ease our workload, or raise the bar?" → "Will AI bring this team closer, or push us apart?" (Opus: same answer as 64)
- 26 "How much of your week touches AI right now?" → "Where does AI show up in your week, if anywhere?" (Fable: unclear aloud)
- 31 "Which task would be hardest to check if AI did it?" → "Whose work does yours depend on most?" (Opus: same answer as 32)
- 36 "Rebuild your job from scratch. What goes first?" → "What would you get worse at if AI did it for you?" (all four: ambiguous aloud)
- 40 "If AI saved us an hour a week, what should we do together?" → "What part of your job should someone else own?" (Opus: third saved-time card after 35 and 64)

Declined:

- 48 (GPT): kept. 19 asks what you'd refuse to hand over (ownership); 48 asks what deserves slowness even when speed is free (craft and pace). And "What work gives you energy?" has no AI and no nerve.
- 54 (GPT): kept. It is a hypothetical about the rule, not a past event or a named person, so nobody has to blame anyone; agreeing who owns AI mistakes is exactly the norm Act 4 exists to set. The other three members have approved it twice.

## Round 4: review of v4

- **Claude Fable:** approve all.
- **GPT:** 4 → "What question about AI do you wish someone would answer?" — Asking what is hard to say in the room pressures people to disclose what feels unsafe.
- **Claude Opus:** 48 → "What job on this team doesn't exist yet, but should?" — Next to new 36, it draws the same answer: the work you'd keep slow.
- **Gemini Neon:** 40 → "What role does this team need that nobody owns yet?" — Unsafe with manager and peers; invites offloading chores and presumes misallocated scope.

**Ledger after round 4 (v4 → v5)**

- 4 "What's hard to say about AI in this room?" → "What does nobody here say out loud about AI?" (GPT, re-raised: asking for your own hard thing pressures disclosure. The new wording keeps the nerve but asks about the room, not about you: you can name the elephant without owning it.)
- 40 "What part of your job should someone else own?" → "What would you ask AI to teach you?" (Neon: invites offloading chores onto peers in front of the manager. Neon's own replacement was not used because it collided with Opus's new 48.)
- 48 "What's worth doing slowly, even when AI is fast?" → "What job on this team doesn't exist yet, but should?" (Opus now, GPT in round 3: same answer as 36 / 19)

## Round 5: review of v5

- **Claude Fable, GPT, Gemini Neon:** approve all.
- **Claude Opus:** 40 → "Which work habit are you ready to drop?" — Draws 39's answer (what I want to learn); third "teach" card in act.

**Ledger after round 5 (v5 → v6):** 40 → "Which work habit are you ready to drop?" (Opus). The chair noted that Neon ("What part of your role feels ready to retire?") and GPT ("What team habit is ready to change?") had proposed close wordings in round 2, and asked all four to check it against 24, 36 and 42.

## Round 6: one-card check of v6

All four approved. The council agreed on v6.

## Final deck (v6)

ACT 1 — Name the fear

1. Worried, curious, or sick of hearing about it: where are you on AI?
2. What scares you about AI and your job?
3. Picture your job in five years. What do you feel first?
4. What does nobody here say out loud about AI?
5. Which skill are you proud of that AI could copy?
6. Does anything about AI excite you?
7. What do you need to hear from leadership about AI?
8. Do you feel behind on AI, or ahead of it?
9. Which AI prediction about our jobs do you take seriously?
10. Does AI make you feel smarter or more replaceable?
11. Is your AI worry about money, status, or meaning?
12. Does using AI ever feel like cheating?
13. Which AI buzzword should we retire?
14. What worries you more: AI, or people who use it better?
15. If AI did your job, what would you miss most?
16. Whose job changes first: yours or your manager's?
17. Will AI bring this team closer, or push us apart?

ACT 2 — Map the work 18. What task would you hand to AI tomorrow? 19. What task would you never hand over? 20. What part of your job is mostly waiting? 21. What do people come to you for that AI can't fake? 22. Which hour of your week matters most? 23. Which part of your job is judgement, and which is just effort? 24. What work should we delete instead of automating? 25. What would break first if you took a month off? 26. Where does AI show up in your week, if anywhere? 27. What do you know that's written down nowhere? 28. What part of your job looks easy but isn't? 29. Which meeting could a bot sit in for you? 30. What takes you an hour that should take five minutes? 31. Whose work does yours depend on most? 32. What mistake in your work would only a human catch? 33. What busywork do you like? 34. Where is AI worse than the hype?

ACT 3 — Redesign the role 35. If the boring third of your job vanished, what fills it? 36. What would you get worse at if AI did it for you? 37. Are you learning at work, or just keeping up? 38. What skill would you bet your career on now? 39. What could someone here teach you? 40. Which work habit are you ready to drop? 41. What will your job title be in three years? 42. How should your work be measured once AI helps? 43. What do you want to be known for here? 44. If you had an AI intern, what would you teach it first? 45. Would you rather be faster, or better? 46. What would you try at work if failing were free? 47. What part of someone else's job would you like to try? 48. What job on this team doesn't exist yet, but should? 49. Do you want to edit AI's work, or make your own?

ACT 4 — Team norms 50. Should we share our prompts, or keep them to ourselves? 51. Should we tell each other when AI wrote it? 52. Which decisions should always stay human? 53. Do you trust work less when you know AI made it? 54. AI gets it wrong and it ships. Whose mistake is it? 55. Which fear about AI should this team never laugh off? 56. What do we do when someone says "I'm lost"? 57. Should AI ever write feedback for a teammate? 58. Who gets the credit when AI did half the work? 59. What should never go into an AI tool? 60. Is it rude to send a teammate an unedited AI draft? 61. Should everyone here have to use AI? 62. Should customers know when AI did the work? 63. How will new people learn if AI does the easy work? 64. If AI makes us faster, who gets the time back? 65. In six months, how will we know we got this right? 66. What can we agree on before we leave this room?
