# First impression: from "progress tracker" to "my own cards"

Status: **research done 2026-12-24, plan and design settled 2026-12-30.** What is already implemented is marked in §6. Direction chosen by the user: **memory progress** (§5). All decisions are listed in §8.

A real new user took RemindMe for a learning progress tracker. This document says why, what to change on each screen, and how progress fits in once the idea of the app is clear. The new screens are drawn on the canvas "RemindMe Home", on the boards listed in §2. If a board and this document differ, this document is right.

**How it was checked.** The guest Home and the Home of an empty account were opened in the browser with the current code; the other screens were read from the code and the canvas. It is one user's reaction, so §7 repeats the test after the changes.

---

## 1. Why it happened

The user read the screen correctly: for a new account it is a tracker.

| # | Cause | Where |
|---|-------|-------|
| 1 | The first Home is almost only counters: `00:00 / 30 min`, the tree, "0 drops", "0 / 3 today", an activity chart, a time chart with a 30-minute goal. Only the "Getting started" panel says that you make cards. | `HomePage.tsx`, `AppHeader.tsx` |
| 2 | No finished card is shown anywhere. The guest screenshots draw grey bars instead of card text, next to a timer and a progress bar. They are in English for everyone and still say "Add entity". | `assets/onboarding/step-1…4.png` |
| 3 | The words come from trackers and courses: "Done", "Player", "Play", "Category › Topic", a bare `40%` on category rows. | `i18n/locales` |
| 4 | Structure comes before the point: step 1 is "Organize what you know", and a card needs a category and a topic first. | `HowItWorks.tsx`, `GettingStarted.tsx` |
| 5 | Drops are paid for minutes, not for remembering. | `contracts/src/score.ts` |
| 6 | The Player never asks to recall. Text is visible at once, and hiding code or a list is off by default. "Read it, tick it off" is what a tracker does. | `PlayerPreview.tsx`, `block-factory.ts` |
| 7 | The samples are English verbs with the answer already in the title: `take · took · taken`. There is nothing left to recall, and the app can pass for a language course. | Boards, screenshots, placeholders |

**The idea every screen has to carry:** *I write down a term and its definition or a fact → I try to recall it → it sticks.*

**The user decides** on the subject and on what is worth saving. RemindMe has no ready-made cards, so every example must read as an example, not as the app's content.

---

## 2. The design on the canvas

Since 2026-12-30 the new design is on the main boards, under their old names. Build from these. Boards titled "Backup · …" and the files in `_backup/` are old copies: ignore them.

| Board | What is new on it | Section |
|-------|-------------------|---------|
| "First-run tips · Journey stepper (chosen)" | The example card instead of the tree and charts; new three-step stepper on all frames | §3.1, §3.5 |
| "Guest home · variant A · split hero" | Example card on the right, three steps, new footer | §3.2 |
| "Player · recall mode (proposal)" | The main Player state, with "answer shown", "already answered today" and "pack finished". No longer a proposal, despite the name | §3.4, §5.4 |
| "Player · List", "Player · Text + Code + Code (hidden)", "Player · Text + Text + Link" | New buttons and sample cards (below); these are now the "answer shown" state | §3.3, §3.4 |
| "Constructor · colourful" | Title = term, blocks = definition or fact; "Term first" switch on by default | §3.5 |
| "Styleguide" → *Card states*, *Memory meter*, *List rows · after* | State chip on card rows, meter on topic and category rows | §5.1, §5.2 |
| "main page, logged in" | State bar instead of the three library counters; new drop texts; new footer | §5.3 |

**What a board does not show stays as it is in the app.** This covers the hover hints in the Constructor ("A text block will be added here"), hovered, hidden and marked list rows, and the header timer and language switcher of a signed-in user. The empty Categories, Category and Topic pages with the stepper have no board either: take their texts from §3.5.

The boards are in English; the Ukrainian texts are in this document. On every board, "entity / entities" is "card / cards" (already so in the app).

**What a card is.** The title is a **term**. The blocks are its **definition or a fact** about it. The title never contains the answer. In this document "the answer" means everything under the title.

**Sample data.** The main example goes on every board, except where the second table names another card. The two small ones appear next to it where a new user first meets a card (§3.1, §3.2), so the app does not look like a history reference.

| | Category › Topic | Term (title) | Definition or fact (blocks) |
|---|------------------|--------------|-----------------------------|
| **Main** | Історія України › Незалежність / History of Ukraine › Independence | Акт проголошення незалежності України / Act of Declaration of Independence of Ukraine | "Ухвалила Верховна Рада 24 серпня 1991 року. 1 грудня 1991 року його підтвердив всеукраїнський референдум." / "Adopted by the Verkhovna Rada on 24 August 1991. Confirmed by a nationwide referendum on 1 December 1991." |
| Small | Біологія › Рослини / Biology › Plants | Фотосинтез / Photosynthesis | "Процес, у якому рослини на світлі утворюють органічні речовини з вуглекислого газу та води й виділяють кисень." / "The process in which plants use light to make sugars from carbon dioxide and water, and release oxygen." |
| Small | JavaScript › Масиви / JavaScript › Arrays | `Array.map()` | "Повертає новий масив із результатами виклику функції для кожного елемента." / "Returns a new array with the result of calling a function on every element." |

On the boards for separate block types:

| Board | Card |
|-------|------|
| "Player · List" | The main term; list rows "Коли – 24 серпня 1991 року", "Ким – Верховна Рада", "Підтверджено – референдум 1 грудня 1991 року" / "When – 24 August 1991", "By whom – the Verkhovna Rada", "Confirmed – referendum of 1 December 1991" |
| "Player · Text + Text + Link" | The main term; its two sentences as two text blocks and a link to the text of the Act |
| "Player · Text + Code + Code (hidden)" | `Array.map()`; its definition and two short code examples |

If a list of cards needs more rows in the same topic, use the titles "Декларація про державний суверенітет України" / "Declaration of State Sovereignty of Ukraine" and "Конституція України" / "Constitution of Ukraine".

---

## 3. Make the idea clear

In order of priority. Copy is given as Ukrainian / English.

### 3.1 Home before the first card

What Home shows depends on two flags that already exist in `GET /stats/library`:

| State | Condition | Home shows |
|-------|-----------|------------|
| **A. No card yet** | `!firstEntityCreated` | Stepper with step 1 current (Tip 1) and the example card panel. No tree, charts, library counters or header timer |
| **B. Card made, not revised** | `firstEntityCreated && !playerOpened` | Stepper with step 2 current (Tip 2) and the tree panel (sprout) with two buttons. No charts, no header timer |
| **C. Revising** | `playerOpened` | The full page (§5.3) |

The header timer is hidden in states A and B on every page, not only on Home. "Зрозуміло" / "Got it" hides only the stepper; the panel under it stays.

**State A panel** (replaces the tree and both charts in frame 1). Surface `#FFFDF8`, border `#E9E1D4`, radius 24px, padding 32px; two columns, text on the left and a 420px example card on the right, gap 32px.

- Title (Fraunces 30): "Створіть картку, а потім згадайте її" / "Make a card, then recall it"
- Text (17px, muted): "Запишіть термін і його визначення або факт. Тематику й те, що зберегти для повторення, обираєте ви. RemindMe покаже термін, а ви згадаєте решту." / "Write down a term and its definition or a fact. You choose the subject and what to save for revision. RemindMe shows the term, and you recall the rest."
- Button (accent, 56px): "Створити першу картку" / "Create my first card" → §3.5
- Text link under it: "Спершу створити категорію" / "Start with a category" → `/categories`

**Example card** (one component for this panel and the guest hero). It behaves like the Player in §3.4, so trying it teaches the real thing.

| State | Content |
|-------|---------|
| Term only | Label "Приклад" / "Example", breadcrumb, title "Акт проголошення незалежності України", the Player's panel "Спершу згадайте" / "Try to recall it first" with the shorter line "Що ви про це пам’ятаєте?" / "What do you remember about it?" and the blue button "Показати відповідь" / "Show answer" |
| Answer shown | The same card with the fact open, then "Ще ні" / "Not yet" and "Пам’ятаю" / "I remember" |
| After either button | "Так само працюватимуть ваші картки." / "Your own cards work the same way." and a link "Ще раз" / "Try again" |

**Example switch** above the card: the line "Тематику обираєте ви" / "You choose the subject" and three chips, "Історія" / "History" (selected), "Біологія" / "Biology", "Код" / "Code". A chip swaps the card for that example and returns it to "Term only". Chips are 36px high and fully rounded: selected `#2F5F8F` on `#EEF5FB`, the others muted with a `#E9E1D4` border. In code this is a radio group, so arrow keys work.

Nothing is saved. The height is the same for all examples and states, set by the tallest one, so the page does not jump; the main title takes two lines. With reduced motion the answer appears without a transition.

**State B panel** is the tree panel of today with another text and one more button:

- Title: "Ваше дерево · Паросток" / "Your tree · Sprout", then "0 крапель" / "0 drops"
- Text: "Згадайте першу картку, і паросток почне рости. Кожна згадана картка дає 1 краплю." / "Recall your first card and the sprout starts to grow. Each card you recall gives 1 drop."
- Button (accent, 56px): "Повторити мої картки" / "Revise my cards" → the Player with **all** cards of the user, a new scope (§5.5)
- Under it the button that is there today, now green (`variant='positive'`), same size: "Відкрити мої категорії" / "Open my categories" → `/categories`

If there is no card to revise (all deleted or hidden), "Повторити мої картки" is not shown. In state C the panel keeps its single button "Відкрити мої категорії" in the accent colour, as today.

### 3.2 Guest Home

Board: "Guest home · variant A · split hero". The example card with its switch is in the right column, visible at 1280×800 without scrolling.

| Element | Now | New |
|---------|-----|-----|
| Eyebrow | Кілька хвилин на день | Картки для повторення / Revision cards |
| H1 | Пам’ятайте те, чого навчилися. | Створюйте картки. Згадуйте. Пам’ятайте. / Make cards. Recall them. Remember. |
| Subtitle | …спостерігайте, як росте ваше дерево… | Запишіть на картку термін і його визначення або факт. Що саме вчити, вирішуєте ви. Далі кілька хвилин на день згадуйте записане. / Put a term and its definition or a fact on a card. What to learn is up to you. Then spend a few minutes a day recalling it. |
| Button and hint | Створити обліковий запис · Займе близько 30 секунд. | No change |
| Second button | – | "Як це працює" / "See how it works", outline; scrolls to the three steps |
| Caption under the example card | – | "Спробуйте: натисніть «Показати відповідь»." / "Try it: press “Show answer”." |

"How it works" goes from four steps to three. The step about categories goes away, because they are not the point; they stay visible in the picture of step 3. The tree moves into step 3.

| Step | Title | Text | Picture |
|------|-------|------|---------|
| 1 | Створіть картку / Make a card | У назві термін, під ним визначення або факт: текст, код, список чи посилання. Про що картка, вирішуєте ви. / The title is a term, below it goes a definition or a fact: text, code, a list or a link. What the card is about is up to you. | Constructor with the main example filled in |
| 2 | Згадайте відповідь / Recall the answer | Спершу бачите лише термін. Згадали решту – відкрийте відповідь і перевірте себе. / You see only the term first. Recall the rest, then open the answer and check yourself. | Player with the main example, term only |
| 3 | Закріпіть / Make it stick | Картка, яку ви згадуєте й через тиждень, закріплена. Кожна згадана картка поливає ваше дерево. / A card you still recall a week later is memorized. Every card you recall waters your tree. | Categories page with "Історія України", "Біологія" and "JavaScript" and their meters (§5.2), small tree |

Heading: "Три кроки, щоб запам’ятати" / "Three steps to remember".

**Picture rules:** real card text and no grey bars; no timer; no "entity"; the address bar shows only `remindme.app`; one set per language (`step-1.uk.png`, `step-1.en.png`), chosen by the current language. The pictures show the finished screens, so they are made after the rows and meters of §5.2 (§6).

**Below the steps:**

| Part | Text |
|------|------|
| Dark block, title | "Створіть першу картку сьогодні." / "Make your first card today." |
| Dark block, text | "Запишіть термін і його визначення або факт, а завтра згадайте. Ваше дерево починається з паростка." / "Write down a term and its definition or a fact, then recall it tomorrow. Your tree starts as a sprout." |
| Dark block, button | "Створити обліковий запис" / "Create an account" |
| Footer, under the logo | "Ваші власні картки, кілька хвилин повторення на день." / "Your own cards, revised a few minutes a day." |
| Footer, "Продукт" / "Product" | "Як це працює" / "How it works" → `/how-it-works` for guests and signed-in users, from any page (since task 111); "Що нового" / "What's new" → nowhere yet |
| Footer, "Допомога" / "Help" | "Надіслати відгук" / "Send feedback" → `/feedback`, as today; "Про застосунок" / "About" → `/about` (since task 109) |
| Footer, bottom line | "© 2026 RemindMe", "версія …" / "version …" and the button "Знайшли помилку?" / "Found a bug?", which works as today |

The page "Що нового" does not exist yet; the user will add it later ("Про застосунок" is at `/about` since task 109, "Як це працює" at `/how-it-works` since task 111). Until then this link has no `href` and carries `aria-disabled="true"`, so a click does not reload the page or change the address.

Decided on 2026-12-30: this footer goes on **every page except the Player**, which has no footer. It replaces the one-line `AppFooter` in step 8b (§6). On the boards it is drawn on every page that had a footer, and on Account settings and Administration, which had none.

### 3.3 Words

Only visible text changes. Names in code (`player`, `entity`, `skip`, routes, API) stay.

| Now | New (uk) | New (en) | Main keys |
|-----|----------|----------|-----------|
| Готово / Done | Пам’ятаю | I remember | `player.actions.done` |
| Пропустити / Skip | Ще ні | Not yet | `player.actions.skip` |
| Плеєр / Player | Повторення | Revision | `player.title`, `onboarding.playerTip`, `activity.playerTime` |
| Відтворити … (▶) / Play … | Повторити … | Revise … | `*.playLabel`, `entities.cardRow.play`, `onboarding.playName` |
| Показується в Плеєрі / Shown in the Player | Бере участь у повторенні | Included in revision | `entities.visibility`, `topics.*Tooltip`, `*.someCardsHidden` |
| Повторено · Пропущено / Revised · Skipped (chart) | Згадано · Ще ні | Recalled · Not yet | `activity.daily` |
| Час у Плеєрі / Time in Player | Час повторення | Revision time | `activity.playerTime`, `player.time` |
| …увімкніть їх у плеєрі… / …include cards in the Player… | …увімкніть їхню участь у повторенні… | …include cards in revision… | `player.depleted` |
| Example names "Англійська", "Дієслова" / "English", "Verbs" | Історія України, Незалежність | History of Ukraine, Independence | `categories.namePlaceholder`, `topics.namePlaceholder` (the Home step goes away, §3.2) |

"Ще ні" fits the old data: Tip 3 already explains Skip as "press it if you did not remember".

### 3.4 Player: term first, then the answer

Board: "Player · recall mode (proposal)". This reverses decision §5.5 in [REDESIGN-PLAN.md](../frontend/docs/REDESIGN-PLAN.md), which skipped the board.

| | Term only | Answer shown |
|---|-----------|--------------|
| Card | Breadcrumb, markers, title, dashed blue panel | Breadcrumb, markers, title, all blocks |
| Panel text | "Спершу згадайте" / "Try to recall it first" and "Що ви про це пам’ятаєте? Скажіть подумки, а потім перевірте." / "What do you remember about it? Say it to yourself, then check." | – |
| Main button | "Показати відповідь" / "Show answer" (solid blue `#3F72A6`) in the panel, with the hint "або натисніть **Пробіл**" / "or press **Space**" next to it (not on the example card) | "Пам’ятаю" (green) and "Ще ні" (light blue) |
| "Ще ні" / "Пам’ятаю" | Both in place but disabled, so nothing moves | Active |
| Hint under the buttons | "Кнопки стануть активними після відповіді." / "The buttons work once you see the answer." | "**1** – ще ні, **2** – пам’ятаю" / "**1** not yet, **2** I remember" |

Details:

- There is no streak chip; the app has no streak.
- The button is "Показати відповідь", not "Показати визначення": the card may hold a fact, code or a list.
- Disabled "Пам’ятаю": text `#3D5C31` on `#C3DBB6` (the app's token, 5.1:1).

Rules:

- A card **without blocks** has nothing to hide: no panel, both buttons active at once.
- "Show answer" also opens blocks with their own blur (code, right side of a list). Those settings count only when recall mode is off for the card.
- **Keys:** Space opens the answer, `1` and `2` answer. `D` and `S` are matched by the typed letter today, so they do nothing on a Ukrainian layout; digits work on both.
- A card already answered today has another hint in the "Answer shown" state, in place of the keys (§5.4). The keys still work.
- Focus moves to the first answer block after "Show answer". Space on a focused button must not fire twice.

**Pack finished** (dialog):

- Title: "Пачку завершено" (no change) / "Pack finished" (now "Batch complete"; every other text says "pack").
- The result instead of the text: two tiles with a number each, "Пам’ятаю" / "I remember" (green) and "Ще ні" / "Not yet" (blue).
- Line: "Картки «Ще ні» повернуться завтра." / "“Not yet” cards come back tomorrow." Only when there is at least one "Ще ні". It is true from the new card order on, so it is added in step 6b (§6).
- Buttons: "На сьогодні досить" / "Stop for today" (outline, leaves the Player the way "Go to Home" does now) and "Наступна пачка" / "Next pack" (green).

**Tip 3** (first visit): title "Як працює повторення" / "How revision works", text "**Це повторення.** Прочитайте термін, згадайте, що ви про нього знаєте, і натисніть **Показати відповідь**. Якщо згадали, натисніть **Пам’ятаю**, якщо ні, **Ще ні**: такі картки повернуться завтра. **Зупинити** завершує сесію." / "**This is Revision.** Read the term and recall what you know about it, then press **Show answer**. Press **I remember** if you got it, **Not yet** if not: those cards come back tomorrow. **Stop** ends the session." When the tip is closed, focus goes to "Показати відповідь", because "Пам’ятаю" is still disabled.

### 3.5 First card without a category and a topic

**Stepper.** It explains the loop, not the folders. Three steps, and the current one follows the user's state, not the page:

| Step | Current when |
|------|--------------|
| 1. Створіть картку / Make a card | No card yet |
| 2. Згадайте її / Recall it | A card exists, the Player was never opened |
| 3. Закріпіть / Make it stick | Shown as the goal; the panel is gone after the first Player visit |

**Text under the steps.** It depends on the page. **▶** stands for the button of the row.

| Page | Step 1 is current | Step 2 is current |
|------|-------------------|-------------------|
| Home | "**Створіть першу картку.** Запишіть термін у назві, а під ним його визначення або факт." / "**Make your first card.** Put a term in the title and its definition or a fact below it." | "**Тепер згадайте свою картку.** Натисніть **Повторити мої картки**. Спершу побачите термін, а потім перевірите відповідь." / "**Now recall your card.** Press **Revise my cards**. You see the term first, then check the answer." |
| Categories | "Натисніть **Додати категорію** й дайте їй назву. Далі додайте в неї тему, а в тему картку." / "Click **Add category** and give it a name. Then add a topic to it, and a card to the topic." | "**Тепер згадайте свою картку.** Натисніть **▶** поруч із категорією, щоб повторити всі її картки." / "**Now recall your card.** Press **▶** next to a category to revise all its cards." |
| Category (its topics) | "Натисніть **Додати тему**. У темі зберігаються ваші картки." / "Click **Add topic**. A topic holds your cards." | "**Тепер згадайте свою картку.** Натисніть **▶** поруч із темою, щоб повторити всі її картки." / "**Now recall your card.** Press **▶** next to a topic to revise all its cards." |
| Topic (its cards) | "Натисніть **Додати картку**. У назві запишіть термін, а під ним визначення або факт." / "Click **Add card**. Put a term in the title and its definition or a fact below it." | "**Тепер згадайте її.** Натисніть **▶ Повторити** поруч із карткою. Та сама кнопка на темі чи категорії повторює всі картки в ній." / "**Now recall it.** Press **▶ Revise** next to your card. The same button on a topic or a category revises all the cards inside it." |
| Constructor | "**Складіть першу картку.** Введіть термін у назву, додайте визначення або факт із панелі праворуч і натисніть **Зберегти**." / "**Build your first card.** Type the term in the title, add its definition or a fact from the panel on the right, then press **Save**." | "Збережіть цю картку, а потім натисніть **▶** поруч із нею, її темою чи категорією." / "Save this card, then press **▶** next to it, its topic or its category." |

**Path.** "Створити першу картку" opens the Constructor straight away. The category and topic are created together with the card on **Save**, so leaving without saving leaves nothing behind.

- Names: "Мої картки › Перші картки" / "My cards › First cards", in the user's language. If the user already has a topic, their first topic is used. A category without a topic does not count: both are created.
- A line under the breadcrumbs: "Збережемо в «Мої картки › Перші картки». Назви можна змінити пізніше." / "We'll save it in “My cards › First cards”. You can rename them later." With an existing topic it names that topic.
- **In code:** the Constructor needs a route without ids, `/cards/new`, and one request that creates the category, the topic and the card in one transaction, `POST /entities/first`. Three separate requests could leave an empty category behind if the last one fails.
- After Save the user lands on the topic page, where step 2 is current and a ring marks the card's ▶. "Назад" / "Back" returns to Home.
- A card cannot be moved to another topic today, so renaming is the only way to reorganize. Moving cards is a separate task.

**Constructor** (board "Constructor · colourful", for every card, not only the first):

| Element | Change |
|---------|--------|
| Title field | Label "Термін" / "Term", placeholder "Наприклад: Акт проголошення незалежності України" / "For example: Act of Declaration of Independence of Ukraine", hint "Видно одразу" / "Visible at once". Under the field: "Лише термін. Визначення або факт запишіть нижче." / "The term only. Keep the definition or fact out of the title." |
| Block area | Heading "Визначення або факт" / "Definition or fact", hint "Сховано, доки не натиснете «Показати відповідь»" / "Hidden until you press “Show answer”" |
| Panel switch | New switch "Спершу термін" / "Term first", **on** by default, with the text "Повторення спершу показує термін, а решту ховає до «Показати відповідь»" / "Revision shows the term first and hides the rest until “Show answer”". When off, both this text and the hint of the block area read "Видно одразу" / "Visible at once", and the Player shows the whole card |
| "Included in revision" switch | Renamed (§3.3); shown only when editing a card, as today |
| Block panel | Under "Додати блок" / "Add a block": "Блоки містять визначення або факт." / "Blocks hold the definition or a fact.", instead of today's `entities.templates.hint`. Text, Code, List and Link, as today; Image is still not offered |

**The switch is a setting of each card,** new or existing. It is on in all of them, including the cards made before this change, so the Player works the same way everywhere. To show a whole card at once, the user opens it in the Constructor and turns the switch off.

---

## 4. What stays

The tree, drops, daily activity chart, revision time, categories and topics, block types, markers and hidden cards all stay. They appear once the user has something to measure.

---

## 5. Memory progress

Today the app measures **effort** (minutes, days). This adds **knowledge**: which cards the user can recall. Progress becomes a result of the cards, so it supports the idea of the app instead of hiding it.

### 5.1 Card states

The state depends on how long the user remembers the card. A **series** starts with the first "Пам’ятаю" and ends with "Ще ні". §9 explains the rule and shows it on 12 cards.

| State | Rule | Chip |
|-------|------|------|
| **Нова / New** | Never answered | `#6E6257` on `#EFEAE2` |
| **Вчу / Learning** | Answered, but not yet memorized | `#2F5F8F` on `#EEF5FB`, with three dots for the length of the series: ●●○ |
| **Закріплено / Memorized** | The series is **at least 7 days** long, from its first "Пам’ятаю" to the latest one | `#3F6A2E` on `#E6F0DD`, with a tick |

- **Only an answer changes the state, time never does.** A long break does not take "Закріплено" away.
- Dots: ○○○ no series, ●○○ the series has started, ●●○ it is 3 days long. At 7 days the card is Memorized and the tick replaces the dots.
- "Пам’ятаю" counts only as the first answer of the user's local day, so pressing it three times in a row does not memorize a card.
- "Ще ні" always counts: it ends the series, and a memorized card returns to Learning.
- The state is called "Закріплено", not "Пам’ятаю", so it is not confused with the button: one press does not finish a card.
- Text contrast of all three chips is at least 4.9:1. The dots have a text alternative, "Крок 2 з 3" / "Step 2 of 3": step 0 for ○○○, 1 for ●○○, 2 for ●●○.

```mermaid
stateDiagram-v2
  New --> Learning: first answer
  Learning --> Learning: "I remember", series under 7 days
  Learning --> Learning: "Not yet", series ends
  Learning --> Memorized: "I remember", series of 7 days or more
  Memorized --> Memorized: "I remember"
  Memorized --> Learning: "Not yet", series ends
```

### 5.2 List rows

Board "Styleguide" → *Card states*, *Memory meter*, *List rows · after*. Only the right-hand details change; the row, buttons and markers stay.

| Row | Now | New |
|-----|-----|-----|
| Card | "Переглянуто 3 рази" | State chip. Meta line: "Створено 12-10-2026 · Повторено 3 дні тому" / "Created 12-10-2026 · Revised 3 days ago". A card never answered has only "Створено…". "Змінено…" / "Edited…" goes away |
| Topic | No progress | Meter and "Закріплено 12 з 18" / "12 of 18 memorized" |
| Category | `40%` | The same meter and text |

**Meter:** 96×6px, fully rounded, track `#F4EFE7`, fill `#6FAE52`, text 14px muted with tabular numbers, 10px gap. Hidden cards are not counted. A row with no countable cards has no meter and no text in its place.

The date in the meta line matters most for memorized cards. After a long break the row still says "Закріплено", and "Повторено 6 місяців тому" / "Revised 6 months ago" next to it shows how old the last check is.

The old percentage goes away: it shows the current Player round and drops back to 0% when the round ends, which looks like lost progress.

### 5.3 Home, state C

Board "main page, logged in". The layout stays; everything above the footer fits within 1280×800 without scrolling. The footer (§3.2) comes below it.

| Place | Change |
|-------|--------|
| Tree panel, under the title | "34 краплі" / "34 drops", then "Кожна картка, яку ви згадали сьогодні, дає 1 краплю." / "Each card you recall today gives 1 drop." |
| Tree panel, picture and button | No change: the tree with the watering can, "Відкрити мої категорії" in the accent colour |
| Tree panel, library counters | Replaced by a state bar: 10px high, three segments in the order Memorized `#6FAE52`, Learning `#6FA8D6`, New `#E2D8CA`, 2px gaps. Legend below: "Закріплено 32 · Вчу 43 · Нові 12" / "Memorized 32 · Learning 43 · New 12". Hidden cards are not counted, as in the meters |
| Daily activity | Legend "Згадано · Ще ні". The chart still counts every press (`revised_count`, `skipped_count`), so on a day with repeated cards "Згадано" can be higher than the drops of that day |
| Revision time | Stays as the second chart |
| Texts that go away | "0 / 3 сьогодні", "Кожні 10 хв у Плеєрі…", the daily limit and the "tree shrank" hint |

### 5.4 Drops and the tree

Decided 2026-12-30. These rules replace the ones in [score-progression.md](score-progression.md) and remove cause 5 from §1: the tree grows from remembered cards, not from minutes.

- **1 drop = one card recalled.** A card gives at most one drop a day, however many times "Пам’ятаю" is pressed.
- Only the first answer of the user's local day counts, the same as for the series (§5.1). After "Ще ні" the card can give a drop the next day.
- "Ще ні" never takes a drop away. Otherwise the tree would reward pressing "Пам’ятаю" dishonestly.
- There is no daily limit: more drops come from more cards.
- **The tree never shrinks.** Idle days take nothing away, just as a long break does not take "Закріплено" away.

**Why not every press.** When the cards run out, the Player starts the round again. With 3 cards a user could press "Пам’ятаю" 150 times in a row and get the apple tree in one evening. With this rule the same presses give 3 drops, and the way to grow the tree is to make and recall more cards.

| Stage | Drops from | 3 cards a day | 10 cards a day |
|-------|------------|---------------|----------------|
| Sprout | 0 | Start | Start |
| Seedling | 1 | Day 1 | Day 1 |
| Sapling | 10 | Day 4 | Day 1 |
| Leaves | 30 | Day 10 | Day 3 |
| Blossom | 70 | Day 24 | Day 7 |
| Apples | 150 | Day 50 | Day 15 |

The very first recalled card grows the sprout, so a new user sees a result at once.

**In the Player:**

- The chip "next drop in N min" becomes "4 краплі сьогодні" / "4 drops today" and goes up by one when a card gives a drop.
- When a card was already answered today, the hint under the buttons in the "Answer shown" state explains why there is no new drop: "Сьогодні ви вже відповідали на цю картку. Нову краплю вона може дати завтра." / "You already answered this card today. It can give a new drop tomorrow."

**In code:** the total is the sum of `recalled_count` over all days, so there is no decay to compute. In `contracts/src/score.ts` the constants for minutes, the daily limit and 3 drops per level give way to the six stages above, and `maxPerDay` and `levelLost` leave the response. The sun still follows the level. `POST /player/batch` returns for each card whether it was already answered today.

**Existing trees:** `recalled_count` of past days is filled from `revised_count`, so nobody who has revised cards starts from zero. A tree keeps its stage if the user pressed "Готово" about once a minute or more; with fewer answers it can come out lower.

### 5.5 Data

| Change | Why |
|--------|-----|
| `entities.memory_state` (New / Learning / Memorized, default New) | The state, saved with each answer. It cannot become outdated, because only an answer changes it. Counts by state are a simple `groupBy`. Added in step 6a |
| `entities.recalled_since` (date, null) | First day of the current series; null when there is none. Added in step 3 (§6), so the series are already counted when the states appear |
| `entities.last_revised_on` (date, null) | Length of the series (`last_revised_on − recalled_since`), "once per day" and "Revised 3 days ago". Added in step 3 |
| `entities.next_on` (date, null) | When the card comes back (§9.3). Added in step 6a |
| `entities.recall_mode` (boolean, default true) | The "Term first" switch (§3.5). Existing cards get true as well. Added in step 2a |
| `user_daily_activity.recalled_count` (int, default 0) | Drops of the day (§5.4); counts a card once, unlike `revised_count`. Added in step 3 |

| Change in the API | Why |
|-------------------|-----|
| New / Learning / Memorized counts in the category, topic and library stats responses, without hidden cards | Meters and the state bar; replaces `completion` |
| State, step (0–2) and `last_revised_on` of each card in the card list response | Chip, dots and "Повторено 3 дні тому" (§5.2) |
| `recall_mode` in the card, save and Player responses and requests | The "Term first" switch (§3.5) |
| "Already answered today" for each card in `POST /player/batch` | The hint in §5.4 |
| New Player scope `{ type: 'all' }` in `playerScopeSchema`, `/player?scope=all` in the frontend | "Повторити мої картки" on Home (§3.1): all included cards of the user, in the order of §9.3 (until step 6b, in the order of today). The other scopes stay. Leaving the Player returns to Home |
| `POST /entities/first` | The first card without a category and a topic (§3.5) |

All dates are the user's local days (`X-Timezone`, as in `user_daily_activity`).

**What an answer changes.** `revised_count` and `skipped_count` grow as today.

| Answer | `recalled_since` | `memory_state` | `next_on` | `recalled_count` |
|--------|------------------|----------------|-----------|------------------|
| "Пам’ятаю", first answer today | Today, if it was null | Memorized if the series is 7 days or longer, otherwise Learning | By the length of the series: 0–2 days → its day 3, 3–6 days → its day 7, 7 or more → today + 30 | +1 |
| "Пам’ятаю", already answered today | – | – | – | – |
| "Ще ні" | null | Learning | Tomorrow | – |

In the first and the last row `last_revised_on` becomes today. "Day 3" and "day 7" are counted from `recalled_since`: `recalled_since + 3` and `recalled_since + 7`.

**Where:** `reviseEntity` and `skipEntity` (`entities.service.ts`) save the answer: the dates and `recalled_count` from step 3, `memory_state` and `next_on` from step 6a. `getPlayerBatch` (`player.service.ts`) picks the cards by the new order (step 6b). The Player then no longer reads `schedule_count`, but the category `completion` does until step 7 replaces it. Step 7 stops the code from using `schedule_count` (`getInitialScheduleCount` and the category `completion` go); the column itself was dropped in a separate change after that deploy (user decision, 2026-12-30).

**Existing cards in step 6a:** cards answered since step 3 have dates and get their state from them. Cards with only older answers start as Learning without a series, their `next_on` is the day of the migration, and "Повторено…" appears in the row after the next answer. Cards without answers are New.

If steps 3 and 6a go live together, no card has dates yet: every answered card starts as Learning ○○○, and the first "Закріплено" is possible a week later.

---

## 6. Order of work

One step is one session. Read §1, §2 and the sections named in the step, open the boards that §2 lists for them, and do not start the next step. A step is done when `npm run ci` passes and the changed screens were checked in the browser in both languages. Then change its ⬜ to ✅ with the date.

| Done | Step | Content | Needs |
|------|------|---------|-------|
| ✅ 2026-12-30 | 1 | Words and example names (§3.3) | – |
| ✅ 2026-12-30 | 2a | Constructor: labels, hints and the "Term first" switch (§3.5, table "Constructor"), with the `recall_mode` column in the database and the API (§5.5). The Player does not use it yet | 1 |
| ✅ 2026-12-30 | 2b | Player: term first, then the answer: panel, buttons, hints, keys, focus, cards without blocks, cards with the switch off (§3.4 up to "Pack finished"). The hint for a card already answered today comes in step 3 | 2a |
| ✅ 2026-12-30 | 2c | Player: the "Pack finished" dialog with its two numbers, and Tip 3 (§3.4), both without "tomorrow" | 2b |
| ✅ 2026-12-30 | 3 | Drops for recalled cards, the new tree stages, the drops chip and the "already answered today" hint in the Player (§5.4), the drop texts from §5.3, with `last_revised_on`, `recalled_since` and `recalled_count` | 2b |
| ✅ 2026-12-30 | 4 | First card without a category, new stepper (§3.5) | 2a |
| ✅ 2026-12-30 | 5a | The "all my cards" scope: API, `/player?scope=all`, and Home as the page to return to (§5.5). No button leads to it yet | 1 |
| ✅ 2026-12-30 | 5b | Home state A: the example card with its switch and the panel around it, no charts (§3.1) | 2b, 4 |
| ✅ 2026-12-30 | 5c | Home state B: the tree panel with two buttons, no charts; the header timer hidden in A and B on every page (§3.1) | 3, 4, 5a |
| ✅ 2026-12-30 | 6a | Card states on the server: `memory_state` and `next_on`, what each answer changes, existing cards (§5.1, §5.5). Nothing new on the screen | 3 |
| ✅ 2026-12-30 | 6b | The new card order in the Player (§9.3); the words about tomorrow in "Pack finished" and Tip 3 (§3.4) | 2c, 6a |
| ✅ 2026-12-31 | 7 | Rows and Home bar (§5.2, §5.3); `completion` and `schedule_count` go away. The `schedule_count` column itself was dropped in a separate change after that deploy | 6b |
| ✅ 2026-12-31 | 8 | Guest Home, its footer and the new pictures (§3.2) | 5b, 7 |
| ✅ 2026-12-31 | 8b | The same footer on every page except the Player: it replaces `AppFooter`, and the Player shows no footer (§3.2) | 8 |
| ⬜ | 9 | **Repeat the test (§7)** | 1–8b |

Decided on 2026-12-30: steps 1–8b are all done before the test, so there are no interim texts or pictures, and new people see the final app. Do not release the steps one by one: between them a text can name something that comes later. After 2a the Constructor mentions "Show answer", which appears in 2b; after 4 the stepper on Home names "Revise my cards", which appears in 5c. Leave such texts as they are. The one exception is "tomorrow" in Tip 3 and "Pack finished": it is added only in 6b, when it becomes true.

Each step also updates the docs it makes outdated: [PRODUCT.md](../frontend/docs/PRODUCT.md), [PLAYER.md](../frontend/docs/PLAYER.md), [METRICS.md](../frontend/docs/METRICS.md), [WIREFRAMES.md](../frontend/docs/WIREFRAMES.md), [onboarding-ideas.md](onboarding-ideas.md), and [score-progression.md](score-progression.md), whose rules §5.4 replaces. The new card order also touches [DATABASE.md](../frontend/docs/DATABASE.md), the backend [ARCHITECTURE.md](../backend/docs/ARCHITECTURE.md) and [DATA-FLOWS.md](../backend/docs/DATA-FLOWS.md), and the Player line in [CLAUDE.md](../CLAUDE.md): all of them describe `schedule_count`.

---

## 7. Repeat the test

Show the page to 3–5 people who have not seen the app, after steps 1–8b of §6. They see the finished design, card states included.

1. **Guest Home for 5 seconds,** then hide it: "What is this app? Where do the cards in it come from? What could you put on one?"
2. **New account:** "Do what you think you should do first." Say nothing and note the first click and where they stop.
3. **After the first session:** "What did 'Пам’ятаю' change?"

It works if at least 4 of 5 people (or all 3 of 3) say in their own words that **they make the cards themselves, on any subject they choose, to recall them later**, and nobody calls it a tracker, a course or a history reference.

---

## 8. Decisions

All made by the user. There are no open questions; nothing blocks the work in §6.

| Question | Decision | Date | Section |
|----------|----------|------|---------|
| Which progress to show? | Memory progress: what the user remembers | 2026-12-24 | §5 |
| What sets the state of a card? | The length of the series, together with the new card order in the Player | 2026-12-30 | §9 |
| How long is the series for "Закріплено"? | 7 days | 2026-12-30 | §9.2 |
| Does a long break take "Закріплено" away? | No | 2026-12-30 | §9.2 |
| When does a memorized card come back? | Every 30 days | 2026-12-30 | §9.3 |
| Is the answer hidden in existing cards too? | Yes, in all cards; each card has its own switch | 2026-12-30 | §3.5 |
| What gives a drop? | A recalled card, once per card per day; minutes and the daily limit go away | 2026-12-30 | §5.4 |
| Does the tree shrink on idle days? | No | 2026-12-30 | §5.4 |
| When does the tree grow? | At 0 / 1 / 10 / 30 / 70 / 150 drops, together with the new drops | 2026-12-30 | §5.4 |
| When are the drops changed? | Before the repeated test | 2026-12-30 | §6 |
| What else is done before the test? | Everything: card states, the new card order, rows and the guest Home too | 2026-12-30 | §6 |
| What does Home offer after the first card? | "Повторити мої картки" opens the Player with all cards; under it stays "Відкрити мої категорії", now green | 2026-12-30 | §3.1 |
| What is at the bottom of the guest Home? | The dark block stays, the footer is new and keeps "Знайшли помилку?"; links to pages that do not exist yet lead nowhere | 2026-12-30 | §3.2 |

**Set while checking the plan on 2026-12-30,** not by the user. Each one is easy to change before its step starts:

| Detail | Choice | Section |
|--------|--------|---------|
| Where is the new footer? | On every page except the Player, which has none (decided by the user on 2026-12-30) | §3.2 |
| Colour of "Відкрити мої категорії" in state C | Accent, as today; green only next to "Повторити мої картки" | §3.1 |
| Header timer in states A and B | Hidden on every page. In state C it stays, although the boards do not draw it (confirmed by the user on 2026-12-30) | §3.1 |
| "Як це працює" in the footer for a signed-in user | Superseded on 2026-12-31 (task 111): it opens `/how-it-works` for everyone. It led nowhere for a signed-in user until then (decided by the user on 2026-12-30) | §3.2 |
| States the new boards do not draw | Stay as in the app (decided by the user on 2026-12-30) | §2 |
| First card when a category exists but no topic does | "Мої картки › Перші картки" is created | §3.5 |
| "Згадано" in the daily chart | Counts every press, as today, so it can differ from the drops | §5.3 |
| "Змінено…" in the card row | Goes away; "Повторено…" takes its place | §5.2 |
| Buttons in "Pack finished" | "На сьогодні досить" and "Наступна пачка", as on the board | §3.4 |
| Order inside one group of §9.3 | Random when the dates are equal; new cards by creation date | §9.3 |

---

## 9. Card states by dates and a new card order

Status: **accepted by the user on 2026-12-30**. It is built in steps 6a and 6b (§6). Decided:

- **Both parts go in:** the states by dates (§9.2) and the new card order (§9.3).
- **"Закріплено" stays after a long break.** Only "Ще ні" takes it away.
- **A series of 7 days** makes a card Memorized, not 14.
- **A memorized card comes back every 30 days.** The pause does not grow with each "Пам’ятаю".

The columns and the rule for each answer are in §5.5.

### 9.1 The problem

The Player deals all cards of a category or topic in a circle: it always takes the ones with the lowest `schedule_count`. With 300 cards and 10 answers a day, the same card comes back in about a month. The first idea, "recalled on 3 different days", would take more than two months there, and a forgotten card waits for weeks too.

### 9.2 Part 1: the state depends on how long the card is remembered

The states, dots and chips are in §5.1: a card is Memorized when its series is at least 7 days long.

**Time counts, not the number of presses.** With the first "Пам’ятаю" on day 1, a card can be Memorized on day 8 at the earliest:

| Day | Answer | Series | State |
|-----|--------|--------|-------|
| 1 | "Пам’ятаю" | 0 days | Learning ●○○ |
| 1, five more times | "Пам’ятаю" | 0 days, the same day does not count again | Learning ●○○ |
| 4 | "Пам’ятаю" | 3 days | Learning ●●○ |
| 6 | "Пам’ятаю" | 5 days | Learning ●●○ |
| 8 | "Пам’ятаю" | 7 days | **Memorized** |

Many answers are not needed either: two "Пам’ятаю" at least 7 days apart are enough if there was no "Ще ні" between them. Recalling a card several times in a day or two is easy while it is fresh; only a pause shows that it is really remembered.

The rule fits any number of cards. With a few cards it takes a week. With 300 cards, where a card comes back after a month, the second "Пам’ятаю" is enough.

**Why a break does not change the state.** Time alone does not tell whether a card is forgotten; only an answer does. A returning user would also see their progress gone without a single wrong answer. Memorized cards are still checked: after a break their date has passed, so the Player shows them right after the forgotten ones and the cards that were due earlier.

### 9.3 Part 2: when a card comes back

```mermaid
flowchart TD
  A["The Player shows a card"] --> B{"Answer"}
  B -->|"Ще ні / Not yet"| C["Learning, the series ends<br/>Next time: tomorrow"]
  B -->|"Пам’ятаю / I remember"| D{"How long is the series?"}
  D -->|"0–2 days"| E["Learning ●○○<br/>Next time: day 3 of the series"]
  D -->|"3–6 days"| F["Learning ●●○<br/>Next time: day 7 of the series"]
  D -->|"7 days or more"| G["Memorized<br/>Next time: in 30 days"]
```

A pack has three cards. One place goes to a **new** card, the oldest one first; if there are no new cards, it is filled like the others. The other two are filled in this order:

1. Forgotten cards: no series and the last answer, "Ще ні", on an earlier day.
2. Cards whose date has come, the oldest date first. Cards from before the migration (§5.5) belong here, because they have no date of the last answer.
3. More new cards.
4. Cards with the nearest date, so the Player always has something to show.

Equal dates are mixed at random, as today. A single card opened with its own ▶ is always shown, whatever its date.

### 9.4 Example: 12 cards

One category, one pack of three cards a day for 18 days, then 6 months without the app, then 6 more days. The answers are made up: 9 of 54 are "Ще ні" before the break and 6 of 18 after it.

![Model of 12 cards: New cards become Learning and then Memorized over 18 days, nothing changes during 6 months without the app, and after it only the cards answered with "Not yet" go back to Learning](images/memory-status-model.svg)

A pale cell shows the state on a day when the card was not shown. A bright cell with a mark is an answer, in the colour of the state after it.

| Card | What happens |
|------|--------------|
| **1**, never forgotten | "Пам’ятаю" on days 1, 4 and 8. The series is 7 days long, so the card is Memorized. After the break it is recalled again and stays Memorized |
| **5**, forgotten once | "Ще ні" on day 6 ends the series. The card comes back the next day, a new series starts, and it is Memorized on day 14 |
| **7**, not finished before the break | Learning, with a series that started on day 12. The first "Пам’ятаю" after the break makes it Memorized: it was remembered for 6 months |
| **3**, forgotten during the break | Still Memorized on the first day back. "Ще ні" on day 3 returns it to Learning, and it comes back the next day |

What else the example shows:

- The first card is Memorized on day 8. By day 18 it is 9 of 12, and the other 3 are Learning.
- On days 15–18 cards 7 and 11 are shown every day, because nothing else is waiting. This does not speed them up: only the length of the series counts.
- After the break the cards that were still Learning come first, then the Memorized ones.

### 9.5 The same rules with 300 cards

A model of one category: 10 answers a day, 85% of them "Пам’ятаю", average of 20 runs.

| | First memorized | Memorized on day 30 | On day 60 | On day 90 | A forgotten card comes back |
|---|-----------------|---------------------|-----------|-----------|------------------------------|
| First idea: "3 different days" | Day 71 | 0 | 0 | 131 | In about 2 weeks |
| States by dates only | Day 36 | 0 | 188 | 250 | In about 2 weeks |
| **Both parts (accepted)** | **Day 9** | **71** | **148** | **217** | **The next day** |

- **The price of the new order:** the user meets all 300 cards in about 3 months instead of 1, because part of the time goes to revision.
- **Limits of the model:** the chance to recall a card is the same after 3 days and after 30. In real life more is forgotten in a month, so the first two rows are probably too optimistic.
