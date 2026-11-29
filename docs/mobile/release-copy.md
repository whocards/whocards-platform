# WhoCards mobile: release copy for the version after v1.1.0

Draft. Paste-ready English, 13 machine-drafted translations, OTA templates.
Needs from Avi: pick the version number, approve the promo text and description, get the translations checked.
Supersedes the "What's New, v1 release notes" block in [store-listing.md](store-listing.md) for this release.

Character counts are of the text inside each code block, counted by script.

## 1. What's New, English

### App Store "What's New" (limit 4000)

```
A question a day, the app in your language, and a new way to share.

- Daily question: one question a day, at the time you pick. Turn it on or off in Settings.
- Ask someone: send a question to a friend from the Share sheet, with your name on it if you like.
- The app itself is now in your language, in all 14 the questions come in.
- Settings fit on one screen, with a Gameplay page for View, Second language, Tabletop mode and Card animation.
- Card animation: choose Slide or Flip.
- Smoother card animations, and better text sizing for Chinese and Japanese.

Tell us what you think: Settings, then Send feedback.
```

(617/4000)

### Google Play release notes (limit 500)

```
New in this version:
- Daily question: one question a day, at the time you pick.
- Ask someone: send a question to a friend from Share.
- The app itself is now in your language, in all 14.
- Settings on one screen, with a Gameplay page.
- Card animation: Slide or Flip.
- Smoother animations and better text sizing for Chinese and Japanese.
Feedback? Settings, then Send feedback.
```

(380/500)

### TestFlight "What to Test"

```
Turn on Daily question in Settings and tap the notification when it arrives, send a question with Share, then Ask someone, and switch Language to check the menus follow.
```

(169/4000)

## 2. Store listing changes, English

| Field                   | Store     | Verdict                                                                                                             |
| ----------------------- | --------- | ------------------------------------------------------------------------------------------------------------------- |
| Name / Title (30)       | both      | Stays `WhoCards` (8/30).                                                                                            |
| Subtitle (30)           | App Store | Stays. Candidates A/B/C in store-listing.md are still the open pick; nothing new changes it.                        |
| Promotional text (170)  | App Store | Change for this release, text below. Revert to candidate A when the release is old news.                            |
| Keywords (100)          | App Store | Stays. Candidate C is at 96/100, so there is no room for a new word, and none of the new features is a search term. |
| Description (4000)      | App Store | Change: three paragraphs, text below.                                                                               |
| Short description (80)  | Play      | Stays. Candidates A/B/C still the open pick.                                                                        |
| Full description (4000) | Play      | Change: same text as the App Store description.                                                                     |

### Promotional text (limit 170)

```
New: a daily question at the time you pick, Ask someone to send a question to a friend, and the whole app in your language. One question at a time, together.
```

(157/170)

### Description, both stores (limit 4000)

Three edits; every other paragraph is the current text, untouched (its em dashes included).

1. PLAY ANYWHERE, IN ANY LANGUAGE: adds the app's own Language, Second language and Tabletop mode.
2. New section A QUESTION A DAY, after OFFLINE READY.
3. SHARE A MOMENT: adds Ask someone.

```
WhoCards is a conversation game built for real connection — questions that move a real table past
"What do you do?" and into who you actually are.

Each card is a question designed to open something up: what shaped you, what you care about, what
makes you laugh, what keeps you up at night. Say it out loud, take turns, and let the conversation
run as long as it wants to.

HOW IT WORKS

Draw a card, read the question aloud, answer it — then pass the deck. No rounds to set up, no
rules to learn beyond that.

PLAY ANYWHERE, IN ANY LANGUAGE

WhoCards ships in 14 languages, including right-to-left support for Hebrew, and the app itself
follows the language you choose. Show a second language on the same card, or turn on Tabletop
mode so two people can read it from both sides of the phone. Questions are written by humans and
translated with care — not machine-generated filler.

OFFLINE READY

No signal? No problem. The full deck lives in the app, so the conversation doesn't wait on a
connection.

A QUESTION A DAY

Turn on the daily question and one arrives each day at the time you pick. Tap it and the app opens
on that question.

SHARE A MOMENT

Found a question that stopped you in your tracks? Share it as a link or as a card image. Or use
Ask someone to send it to a friend, with your name on it if you like.

WHAT WE DON'T DO

No account required. No advertising. No tracking across other apps. No data sold. We collect only
what's needed to run and improve WhoCards: an anonymous device id, question activity, and
privacy-conscious product analytics.

WhoCards is made by Alles ist Dialog, a cultural association based in Switzerland.

Questions? hello@whocards.cc
Privacy Policy: https://whocards.cc/legal/pp
```

(1724/4000)

## 3. What's New in every language

**Every translation below is machine-drafted and awaits a native-speaker check. Do not submit one unchecked.**

One text per language, written to fit Play's 500 characters, so it serves both stores. Feature names
(Daily question, Ask someone, Card animation, Slide, Flip, Settings, Gameplay, Send feedback) are
copied from the app's own catalogs in `apps/mobile/src/i18n`, so the note names what the player sees.

Store locale notes:

- `jp` is the stores' `ja`.
- `zh` in the app is Traditional Chinese, so this text goes to the Traditional locale (`zh-Hant` / `zh-TW`). store-listing.md's plan says `zh-Hans`; that needs a decision, see section 5.
- Serbian (`sr`) is Play only; App Store Connect has no Serbian locale.
- `pt` is Portugal (`pt-PT`), `pt-br` is Brazil (`pt-BR`).

### da (machine-drafted, awaiting native check)

```
Nyt i denne version:
- Dagens spørgsmål: ét spørgsmål om dagen, på det tidspunkt du vælger.
- Spørg en anden: send et spørgsmål til en ven, når du deler.
- Selve appen er nu på dit sprog, på alle 14.
- Indstillinger på én skærm, med en side til Spil.
- Kortanimation: Glid eller Vend.
- Blødere animationer og bedre tekststørrelse på kinesisk og japansk.
Feedback? Indstillinger, derefter Send feedback.
```

(403/500)

### de (machine-drafted, awaiting native check)

```
Neu in dieser Version:
- Tägliche Frage: eine Frage pro Tag, zu der Uhrzeit, die du wählst.
- Jemanden fragen: Schick beim Teilen eine Frage an eine Freundin oder einen Freund.
- Die App selbst gibt es jetzt in deiner Sprache, in allen 14.
- Einstellungen auf einem Bildschirm, mit einer Seite für die Spielweise.
- Kartenanimation: Schieben oder Drehen.
- Flüssigere Animationen und bessere Textgrößen für Chinesisch und Japanisch.
Feedback? Einstellungen, dann „Feedback senden“.
```

(481/500)

### es (machine-drafted, awaiting native check)

```
Novedades de esta versión:
- Pregunta diaria: una pregunta al día, a la hora que elijas.
- Pregúntale a alguien: envía una pregunta a un amigo al compartir.
- La app ahora está en tu idioma, en los 14.
- Ajustes en una sola pantalla, con una página de Juego.
- Animación de cartas: Deslizar o Girar.
- Animaciones más fluidas y mejor tamaño de texto en chino y japonés.
¿Comentarios? Ajustes y luego Enviar comentarios.
```

(419/500)

### fr (machine-drafted, awaiting native check)

```
Nouveautés de cette version :
- Question du jour : une question par jour, à l'heure que tu choisis.
- Demander à quelqu'un : envoie une question à un proche depuis le partage.
- L'app elle-même est maintenant dans ta langue, dans les 14.
- Les réglages tiennent sur un seul écran, avec une page Jeu.
- Animation des cartes : Glisser ou Retourner.
- Des animations plus fluides et un texte mieux dimensionné en chinois et en japonais.
Un avis ? Réglages, puis Envoyer un avis.
```

(475/500)

### he (machine-drafted, awaiting native check)

```
מה חדש בגרסה הזו:
- שאלה יומית: שאלה אחת ביום, בשעה שתבחרו.
- לשאול מישהו: שולחים שאלה לחבר או לחברה ישר מהשיתוף.
- האפליקציה עצמה עכשיו בשפה שלכם, בכל 14 השפות.
- כל ההגדרות במסך אחד, עם עמוד משחק.
- אנימציית קלפים: החלקה או היפוך.
- אנימציות חלקות יותר וגודל טקסט טוב יותר בסינית וביפנית.
יש לכם משוב? הגדרות ואז שליחת משוב.
```

(326/500)

### hu (machine-drafted, awaiting native check)

```
Újdonságok ebben a verzióban:
- Napi kérdés: naponta egy kérdés, abban az időpontban, amit te választasz.
- Kérdezz meg valakit: megosztáskor elküldhetsz egy kérdést egy barátodnak.
- Maga az alkalmazás is a te nyelveden szól, mind a 14 nyelven.
- A beállítások egy képernyőn, külön Játékmód oldallal.
- Kártyaanimáció: Csúsztatás vagy Megfordítás.
- Simább animációk, jobb szövegméret kínaiul és japánul.
Visszajelzésed van? Beállítások, majd Visszajelzés küldése.
```

(465/500)

### jp (machine-drafted, awaiting native check)

```
このバージョンの新機能
- 今日の質問:好きな時刻に、1日1つの質問が届きます。
- 誰かに聞く:共有から、友だちに質問を送れます。
- アプリ本体が14言語すべてに対応し、あなたの言語で使えます。
- 設定が1画面にまとまり、「ゲーム」ページができました。
- カードのアニメーション:スライドまたはフリップ。
- アニメーションがなめらかになり、中国語と日本語の文字サイズを改善しました。
ご意見は「設定」から「フィードバックを送る」へ。
```

(221/500)

### pl (machine-drafted, awaiting native check)

```
Co nowego w tej wersji:
- Pytanie dnia: jedno pytanie dziennie, o wybranej przez ciebie godzinie.
- Zapytaj kogoś: wyślij pytanie znajomej osobie prosto z udostępniania.
- Sama aplikacja jest teraz w twoim języku, we wszystkich 14.
- Ustawienia na jednym ekranie, ze stroną Rozgrywka.
- Animacja kart: Przesuwanie lub Obracanie.
- Płynniejsze animacje i lepszy rozmiar tekstu po chińsku i japońsku.
Masz uwagi? Ustawienia, potem Wyślij opinię.
```

(443/500)

### pt (machine-drafted, awaiting native check)

```
Novidades desta versão:
- Pergunta diária: uma pergunta por dia, à hora que escolheres.
- Perguntar a alguém: envia uma pergunta a um amigo a partir da partilha.
- A própria app está agora no teu idioma, nos 14.
- Definições num só ecrã, com uma página de Jogo.
- Animação das cartas: Deslizar ou Virar.
- Animações mais fluidas e melhor tamanho de texto em chinês e japonês.
Tens comentários? Definições e depois Enviar comentários.
```

(433/500)

### pt-br (machine-drafted, awaiting native check)

```
Novidades desta versão:
- Pergunta diária: uma pergunta por dia, no horário que você escolher.
- Perguntar a alguém: envie uma pergunta para um amigo ao compartilhar.
- O próprio app agora está no seu idioma, em todos os 14.
- Ajustes em uma tela só, com uma página de Jogo.
- Animação das cartas: Deslizar ou Virar.
- Animações mais suaves e tamanho de texto melhor em chinês e japonês.
Tem algum feedback? Ajustes e depois Enviar feedback.
```

(441/500)

### ro (machine-drafted, awaiting native check)

```
Noutăți în această versiune:
- Întrebarea zilei: o întrebare pe zi, la ora pe care o alegi.
- Întreabă pe cineva: trimite o întrebare unui prieten direct din partajare.
- Aplicația este acum în limba ta, în toate cele 14.
- Setările încap pe un singur ecran, cu o pagină Joc.
- Animația cărților: Glisare sau Întoarcere.
- Animații mai fluide și text mai bine dimensionat în chineză și japoneză.
Ai un feedback? Setări, apoi Trimite feedback.
```

(442/500)

### sr (machine-drafted, awaiting native check; Play only)

```
Шта је ново у овој верзији:
- Питање дана: једно питање дневно, у време које изабереш.
- Питај некога: пошаљи питање пријатељу право из дељења.
- Сама апликација је сада на твом језику, на свих 14.
- Подешавања на једном екрану, са страницом Игра.
- Анимација карте: Клизање или Окретање.
- Глаткије анимације и боља величина текста на кинеском и јапанском.
Имаш утисак? Подешавања, па Пошаљи утисак.
```

(400/500)

### zh, Traditional (machine-drafted, awaiting native check)

```
此版本的新功能:
- 每日一問:每天一個問題,在你選的時間送達。
- 問問別人:分享時,把問題傳給朋友。
- App 本身現在支援你的語言,14 種語言都有。
- 設定集中在一個畫面,並新增「玩法」頁面。
- 卡片動畫:滑動或翻轉。
- 動畫更流暢,中文和日文的文字大小也更合適。
有意見想說?到「設定」點「傳送意見回饋」。
```

(162/500)

## 4. OTA update note

Players never see this; it labels the update in the EAS dashboard. `mobile-release.yml` already labels
the update that rides a tag with the tag name, so this template is for hand-run patches
(`pnpm -F mobile eas:update --message "..."`).

Message template:

```
v<store version> patch <n>: <what changed, in a few words> (<short sha>)
```

"What changed" line for a first patch, template:

```
Patch 1 for v<store version>: fixes <the bug, as a player would describe it>. No new features, nothing to set up.
```

## 5. Claims left out or softened

- **Version number.** app.json still says 1.1.0, the branch is `chore/mobile-release-1-1-0`, and one commit calls this v1.2.0. The copy names no version.
- **Light mode, Tabletop mode, Pick a Card, Share Card images.** Already in v1.1.0 per CHANGELOG.md, so not listed as new. Tabletop and Second language go into the description only, where they were missing.
- **Tabletop shows one language per side.** Merged after v1.1.0, but the later animation rework rebuilt that layout and I did not confirm on a device what it shows now. Left out.
- **iPhone Duo layout.** The fix is in the code; I left a named device out of public notes. Add a line if you want it.
- **iOS share sheet freeze fix and the status bar following the Theme.** Real fixes, but I could not tell whether v1.1.0 players ever saw those bugs. Left out.
- **"Card animation: Slide or Flip".** The setting is on the Gameplay page in both Views; it was built for Full view and I did not confirm on a device what it changes in Card view. Worded as a setting, with no promise about either View.
- **Daily question arrives "at the time you pick".** Default is 18:00 and the app asks once, on the second open. The notes do not say it is on by default, because it is not.
- **"With your name on it".** The name is optional and shows on the web page the friend opens. Worded as "if you like".
- **Update screen for builds below the minimum version.** Reachable, but not something to announce.
- **Chinese locale.** The app's `zh` catalog is Traditional; the listing plan says `zh-Hans`. The draft follows the app. A Simplified text is not written.
- **Landscape.** app.json went from `default` orientation at v1.1.0 to `portrait`. Not mentioned anywhere; check whether the current description or screenshots imply landscape.
- **Description paragraphs I did not touch** still carry em dashes and the line "Switch language mid-game and your preference is remembered" is gone from my version of the languages paragraph, folded into "follows the language you choose".

<details><summary>For AI</summary>

Evidence on HEAD (`c6d73cb`), all under `apps/mobile/src`:

- Daily question: `lib/notification-store.ts` (`ASK_ON_OPEN = 2`, `DAILY_HOUR = 18`, `listenForPromptTaps`), wired in `app/_layout.tsx`; switch and time in `components/settings-modal.tsx`. PRs [#381 🔀](https://github.com/whocards/whocards-platform/pull/381), [#399 🔀](https://github.com/whocards/whocards-platform/pull/399), [#401 🔀](https://github.com/whocards/whocards-platform/pull/401), [#411 🔀](https://github.com/whocards/whocards-platform/pull/411).
- Ask someone: `components/share-modal.tsx` (`share.ask`, `share.namePlaceholder`, `sendAsk`). PR [#457 🔀](https://github.com/whocards/whocards-platform/pull/457).
- App in the player's Language: `lib/i18n.ts` loads 14 catalogs from `i18n/*.json`; none of them exist at `v1.1.0`. PR [#467 🔀](https://github.com/whocards/whocards-platform/pull/467).
- Settings on one screen plus Gameplay page (View, Second language, Tabletop mode, Card animation), Send feedback: `components/settings-modal.tsx`. PRs [#462 🔀](https://github.com/whocards/whocards-platform/pull/462), [#458 🔀](https://github.com/whocards/whocards-platform/pull/458), [#459 🔀](https://github.com/whocards/whocards-platform/pull/459).
- CJK: bundled Noto Sans SC/JP subset and full-width sizing. PRs [#452 🔀](https://github.com/whocards/whocards-platform/pull/452), [#469 🔀](https://github.com/whocards/whocards-platform/pull/469).
- Not verified on a device: nothing here was run; all checks are code reading.
- Wording: store copy uses lowercase question, card, deck, as store-listing.md does; UI labels keep the app's capitals. No glossary-banned word is used ("Tabletop mode" and "Gameplay" are the app's own labels).

</details>
