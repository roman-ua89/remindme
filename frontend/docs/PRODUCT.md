# RemindMe — Product Specification

Structured product knowledge for RemindMe. Defines **what the app is**, **how it is organized**, and **how it behaves**. No technical implementation details.

For the original raw notes, see [ABOUT.md](ABOUT.md).

For the chosen frontend libraries and conventions, see [TECH_STACK.md](TECH_STACK.md). For codebase folder layout (`frontend/` + `backend/`), see [ARCHITECTURE.md](ARCHITECTURE.md). For page wireframes and the MVP 1024px layout, see [WIREFRAMES.md](WIREFRAMES.md). For tables and fields, see [DATABASE.md](DATABASE.md). For how the Player deals batches and resets rounds, see [PLAYER.md](PLAYER.md).

---

## 1. Vision

| Aspect | Definition |
|--------|------------|
| **Purpose** | Help users revise information they have already learned |
| **Primary loop** | Organize content into categories and topics → add and configure cards → revise information on demand |
| **Not in scope (for now)** | Learning new material, social features, sharing, notifications |

---

## 2. Glossary

Core concepts used consistently throughout this document:

```mermaid
flowchart TD
    User --> Category
    Category --> Topic
    Topic --> Card
```

| Concept | Definition | Notes |
|---------|------------|-------|
| **Category** | A user-defined container for related topics | Can be **empty** (no topics); deletable only when empty |
| **Topic** | A named grouping inside a category that holds a list of cards | Can be **empty**; optional at category creation |
| **Card** | One piece of revisable information inside a topic | Configured on the **Card constructor** page: required **Title** plus an ordered sequence of **constructor blocks** (see §3.4) |

### Clarifications

- **Category creation:** Required **category name** only in the Categories popover (not a separate page). Topics are added later from Category detail.
- **Category metadata:** Icon, color, and description are optional future fields (TBD, not required for v1).
- **Empty states:** A category may have zero topics; a topic may have zero cards.
- **Card list identity:** The card **Title** (required field on the constructor page) is shown as the row label on Topic detail.
- **Card row memory:** Each card row shows a memory chip: **New**, **Learning** with three dots for its progress, or **Memorized** with a tick. After the first answer its meta line adds "Revised {when}" (today, yesterday, 3 days ago, 1 month ago). Categories and topics show a memory meter instead: a bar and "12 of 18 memorized" over their included cards.

---

## 3. Pages & Navigation

### 3.1 Page inventory

| Page | Purpose |
|------|---------|
| **Sign in, create account, forgot password, check your email** | One dialog on Home (`/?auth=login`, `/?auth=register`, `/?auth=forgot`, `/?auth=check-email`), opened from **Log in** or when a guest opens a protected page (signing in then opens that page). The four are views of the same dialog, not separate pages |
| **Reset password** | Set a new password from the link in the reset email (`/auth/reset-password?token=`); opens whether or not the user is signed in |
| **Verify email** | Confirm the address from the link in the verification email (`/auth/verify-email?token=`), then sign in with email and password; opens whether or not the user is signed in |
| **Home** | Public landing page: slogan, an example card to try, **Log in**, **Create an account** and a three-step **How it works** guide for guests, with a sign-up block and the footer; logged-in users see the tree panel, **Open my categories** and the **Your library** counts; once they have opened the Player, the **memory bar** replaces the counts and the **Daily activity** and **Revision time** charts appear. Before that, the tree panel can hold **Revise my cards**. Before their first card, an example card to try and **Create my first card** |
| **Categories** | List categories; add category via popover |
| **Category detail** | List topics in a category; **Add topic**; open a topic |
| **Topic detail** | List cards in a topic; **Add card** (full page); edit or remove each card |
| **Card** | Constructor — split preview (left) and block editor (right); opened as a full page from Topic detail; required Title + 1–20 constructor blocks (see §3.4) |
| **First card** | The same Constructor for a user's first card, at `/cards/new`, with no category or topic in the URL (see §3.3) |
| **Player** | Revise cards one at a time; **Done** / **Skip** update counters (see §3.5) |
| **Send feedback** | Idea, Bug or Other message to the team, from the footer link or the **Found a bug?** pill (`/feedback`, §3.3). Guests and signed-in users |
| **Administration › Feedback** | Admins only: the inbox of feedback messages, opened, marked read or unread, and answered by email (§3.3) |
| **About** | Public page for guests and signed-in users, from the footer's **About** link (`/about`, §3.3): what RemindMe is, how it works, the tree, the principles and a call to action |
| **How it works** | Public page for guests and signed-in users, from the footer's **How it works** link (`/how-it-works`, §3.3): the app in five pictures, then a closing block |
| **Page not found** | Shown for any address no route matches, to guests and signed-in users alike, with the address kept (§3.3) |

### 3.2 Navigation map

```mermaid
flowchart LR
    subgraph auth [Auth]
        Dialog["Sign in, create account, forgot password, check your email (dialog on Home)"]
        Reset[Reset password]
        Verify[Verify email]
    end
    subgraph main [Main app]
        Home[Home]
        CatDetail[Category detail]
        TopicDetail[Topic detail]
        EntityPage[Card constructor]
        Player[Player]
        FirstCard["First card (/cards/new)"]
    end
    Dialog -->|"Signed in"| Home
    Reset -->|"Saved: sign in again"| Dialog
    Dialog -->|"Account created: check your email"| Verify
    Verify -->|"Verified: signed in"| Home
    Home --> CatDetail
    CatDetail --> TopicDetail
    TopicDetail --> EntityPage
    Home -->|"Play on category"| Player
    CatDetail -->|"Play on topic"| Player
    TopicDetail -->|"Play on card"| Player
    Home -->|"Create my first card"| FirstCard
    FirstCard -->|"Save"| TopicDetail
    FirstCard -->|"Back"| Home
```

### 3.3 Page-specific notes

**Home** (`/`)

- Guests: a hero in two columns. On the left: the eyebrow "Revision cards", the title "Make cards. Recall them. Remember.", a short subtitle, **Create an account** (opens the dialog on the create-account view, `/?auth=register`) with "Takes about 30 seconds." under it, and **See how it works**, which scrolls down to the steps without changing the address. On the right: the example card of the first-card panel below, with "Try it: press “Show answer”." under it. Below 1024px the card sits under the text. **Log in** is in the header and opens the sign-in dialog (`/?auth=login`).
    - **How it works** shows three steps, each a picture, a number, a title and one sentence: make a card, recall the answer, make it stick. The pictures are screenshots of the app with sample cards, one set per language, and the set follows the language of the page. A step tile zooms to 1.4× on hover or keyboard focus.
    - Last, a dark block: "Make your first card today.", one sentence and **Create an account**. Below it comes the footer (see Footer).
- Logged in, before the first card: the page shows the first-card panel instead of the tree, the library counts and both charts, which have nothing to measure yet. It lasts until the user has ever created a card (`firstEntityCreated`), so it does not come back when every card is deleted. **Got it** hides only the tip above it. While the stats load, neither version is shown; if they fail to load, the full page is.
    - On the left: "Make a card, then recall it", a short text, **Create my first card** (→ `/cards/new`) and the link **Start with a category** (→ `/categories`).
    - On the right: an **example card** that behaves like the Player with **Term first** on. It shows the term and **Show answer**, then the answer with **Not yet** and **I remember**, and after either of them "Your own cards work the same way." with **Try again**. Nothing is saved, and the card keeps its height in every state.
    - Above the card: "You choose the subject" and a switch between three examples, **History**, **Biology** and **Code**. Picking one starts it from the term.
- Logged in, once the user has a card: **Your tree** panel — the tree at the stage of the user's total drops (any of the six: Sprout, Seedling, Sapling, Leaves, Blossom or Apples), the total drops ("7 drops") and below it one line: "Each card you recall today gives 1 drop." The tree never shrinks, so there is no line about a lower stage. Until the score loads, the tree slot stays empty and the numbers show a dash.
    - Before the Player has been opened, that line reads "Recall your first card and the sprout starts to grow. Each card you recall gives 1 drop." instead.
    - **Open my categories** (→ `/categories`) sits on the panel. Before the Player has been opened, with at least one included card, **Revise my cards** (→ `/player?scope=all`, the accent button) sits above it and **Open my categories** turns green. With no included card, or once the Player has been opened, **Open my categories** is the only button, in the accent colour.
- Logged in, until the Player has been opened: **Your library** — counts of categories, topics and cards.
- Logged in, once the Player has been opened: the **memory bar** under the tree — the included cards by state as one bar (Memorized, Learning, New; widths by count) with a legend, e.g. "Memorized 32 · Learning 43 · New 12". Hidden cards are not counted. With no cards: an empty bar and zeros.
- Logged in, on every page with the header: today's Player time next to the logo, only once the user has a card and has opened the Player. It is hidden while the library stats load and shows if they fail to load.
- Logged in, once the Player has been opened: **Daily activity** — stacked bar chart, one bar per day of the selected month: **Not yet** (gold) at the bottom, **Recalled** (terracotta) on top. Defaults to the current month; **Prev month** / **Next** (top right, on the chart title row) page through months: Next is disabled on the current month, Prev is disabled on the first month that has any activity (or on the current month if there is none yet). Empty months in between (e.g. a long break) stay reachable. Days are the user's local calendar days. Counts come only from Player **Done** / **Skip** clicks from the moment the feature shipped. Data is cached for a day and refreshed after any Done/Skip. From 768px wide it sits beside **Revision time**; below that the two stack.
- Logged in, once the Player has been opened: **Revision time** — area chart of Player minutes per day for the selected month, with a dashed line at the 30-minute daily goal, plus the month's total and the average per active day.

**Score (drops and levels):** One drop is one card recalled. Pressing **I remember** on a card gives a drop only for the card's first answer of the local day, so a card gives at most one drop a day, however often it is pressed. **Not yet** counts as that answer too: after it, **I remember** on the same card gives no drop until the next day. **Not yet** never takes a drop away, and it ends the card's series of **I remember** answers. There is no daily limit: more drops come from more cards. Player time gives no drops. The total is the sum of the cards recalled over all days, so it never goes down and the tree never shrinks. Levels open at 0, 1, 10, 30, 70 and 150 drops (levels 1 to 6). The tree stage equals the level, so each level has its own tree, and the sun gradation is `ceil(level / 2)`. Days recorded before this rule count their **Done** presses, so nobody who has revised cards starts from zero. The score comes from `GET /activity/score`, summed from `user_daily_activity.recalled_count` on each request, so the score itself is not stored.

**Categories** (`/categories`)

- Lists all created categories. Each category row shows a memory meter: the memorized share of its included cards, e.g. "12 of 18 memorized" (nothing when it has no included cards).
- **Add category** button opens a **popover** (not a new page).
- Popover contains only **Category name** (required) and a **Save** button below the field.
- Save creates the category and redirects to **Category detail** (empty category page).
- Tap a category → Category detail.
- Icon-only **Rename**, **Delete**, and **Play** buttons on each category row (`aria-label` carries the action name). Delete only if category is empty (no topics). **Play** opens the **Player** for all cards in that category (see §3.5); disabled when the category has no eligible cards.

**Category detail**

- **Add topic** button at the top; list of existing topics below.
- Tap a topic → Topic detail.
- Creating a topic does not redirect: the new topic appears in the list on this page.
- Each topic row shows the same memory meter.
- Icon-only **Rename** and **Delete** buttons on the category title row (`aria-label` carries the action name). Delete only when the category has no topics (with confirmation).
- Each topic row has icon-only **Rename**, **Delete**, and **Play** buttons. Delete only when the topic has no cards. **Play** opens the **Player** for all cards in that topic (see §3.5); disabled when the topic has no eligible cards.

**Topic detail**

- **Add card** button; list of existing cards below.
- **Add card** opens the Card constructor as a full page (`…/entities/new`).
- Each card row shows the card's memory chip (**New**, **Learning** with its dots, or **Memorized**) before icon-only **Play**, **Edit** and **Remove** buttons (`aria-label` carries the action name) — **Edit** opens the Card constructor as a full page (`…/entities/$entityId`); **Remove** asks for confirmation; **Play** opens the **Player** for that card only (see §3.5).

**Card (constructor)**

- Opens as a full page: **Add card** at `…/entities/new`, **Edit** at `…/entities/$entityId`.
- Full layout, block types, and limits: see **§3.4 Card constructor**.

**First card** (`/cards/new`)

- The Card constructor for a user's first card, with no category or topic in the URL. Opened with **Create my first card** on Home.
- The card goes into the user's earliest created topic, across their own categories. A category with no topics does not count. If the user has no topic, **Save** creates a category **My category** and a topic **My topic** and puts the card in it. These names are in the user's language, and they are ignored when a topic already exists.
- Nothing is created until **Save**, which creates the category, the topic and the card together. Leaving the page without saving leaves nothing behind.
- A line above the panels says where the card will be saved: "We'll save it in “My category › My topic”. You can rename them later." When a topic exists, it names that topic.
- Until the category and topic exist, the breadcrumb shows them as plain text, not links.
- **Save** opens the topic page. **Back** returns to Home.

**Footer** (every page except the Player)

- Every page except the Player has the same footer, the auth pages included. It scrolls with the page and is not fixed. On the left, the logo with the line "Your own cards, revised a few minutes a day." Then two columns: **Product**, with **How it works** and **What's new**; and **Help**, with **Send feedback** and **About**. Below a thin rule, another line: "© 2026 RemindMe · version 1.0.0", and the **Found a bug?** pill on the right. It is the last thing in tab order.
- The Player has no footer.
- **How it works** opens the How it works page (`/how-it-works`, below) for guests and signed-in users alike, from any page. On that page "How it works" is plain current-page text, not a link.
- **What's new** is not a link yet. It has no address, and a click does nothing. **About** opens the About page (`/about`, below); on that page "About" is plain current-page text, not a link.
- **Send feedback** opens the Send feedback page with Idea selected; **Found a bug?** opens it with Bug selected. Both pass the current page as `from`. On the Send feedback page itself, "Send feedback" is plain current-page text, not a link.

**Send feedback** (`/feedback?type=idea|bug|other&from=…`)

- Public, for guests and signed-in users. The app header is shown, then the breadcrumb `Home` › `Send feedback` above the page title.
- Type: **Idea** (default), **Bug** or **Other**. **Subject** (required, 3–80 characters) and **Message** (required, 5–2000 characters), each with a live counter. Both are counted after trimming spaces. **Send** is disabled (pale green `#C3DBB6`, white text) until the subject and the message each reach their minimum.
- **Email** (required) is shown to guests only. A signed-in user sees no Email field; the account email is the reply address.
- **Send** shows a success toast and returns to `from`. Field errors show under their fields. A send that is blocked (more than 5 an hour from one IP) shows a toast.

**Administration › Feedback** (`/account/admin/feedback`, admins only; English, like the rest of the admin area)

- Under **Administration** in the settings nav, with a badge for the unread count. No email goes to admins, and there is no audit log yet.
- **Filters:** All · N, Unread · N, Bug, Idea, Other. The list shows 5 messages per page, newest first, with **Newer** and **Older** paging. Unread messages carry a **New** chip.
- **Open** shows the whole message and marks it read. A Bug message also shows what was attached ("Attached automatically": page, app version, browser, screen size). **Mark as unread** returns the message to unread, and the button then reads **Mark as read**, which marks it read again: the button toggles between the two.
- **Reply** (under an open message): **Title** (prefilled "Re: " and the subject, required, 3–80 characters) and **Message** (required, 5–2000 characters), both counted after trimming, then **Send reply**, which is disabled (pale green `#C3DBB6`, white text) until both are long enough. The reply is emailed to the sender in the language the page was in when they sent it; the admin's title and text go out as written. A message is answered once: afterwards the Reply box shows `Sent: <date> to <email>` with the title and text that were sent, and no second reply is offered.

**About** (`/about`)

- Public, for guests and signed-in users. The app header and the footer are shown. Opened from the footer's **About** link.
- The intro: the eyebrow "About RemindMe", the title "A quiet place for what you already know" and one paragraph. Then four sections: **Why it exists** (three short paragraphs), **How it works** (the same three steps as on Home, as numbered text without pictures), **A tree that grows with you** (the sprout beside a paragraph on drops, the tree never shrinking) and **What we care about** (four points: your content, short sessions, calm by design, private).
- Last, a light green panel: "Ready to plant your first card?", then **See how it works**, which does nothing when clicked, on purpose, and **Log in**. **Log in** opens the sign-in dialog on Home (`/?auth=login`). It shows only to a guest: it stays hidden while the user loads and for a signed-in user. Below them: "Have an idea or found a bug? Send us feedback.", where the link opens Send feedback with Idea selected and this page as `from`.

**How it works** (`/how-it-works`)

- Public, for guests and signed-in users. The app header and the footer are shown. Opened from the footer's **How it works** link.
- The breadcrumb `Home` › `How it works`, then the title "Write it down. Recall it. Keep it." and the line "The whole app in five pictures." Five numbered sections follow, each with a heading, a short text and a picture: the loop of making, recalling and keeping a card; what the **Revise** button sends to the Player, where a card with "Included in revision" off never comes up; how the next pack of three cards is picked; one card's answers day by day; and the tree that grows from recalled cards.
- The pictures are built from the app's own labels and components, not from screenshots, so they follow the page's language.
- Last, a dark block, shown once the user has loaded and hidden while they load. A guest sees "Ready to make your first card?" and **Create an account**, which opens the create-account dialog on Home (`/?auth=register`). A signed-in user sees "Ready to make a card?" and **Open my categories** (`/categories`).

**Page not found** (any address no route matches)

- Shown to guests and signed-in users alike, for any address no route matches. The address stays in the address bar, and a guest is not sent to sign in for it. The app header and the footer are shown.
- Missing categories, topics and cards keep their own messages. This page is only for an address that no route matches.
- The number 404 is large, with the sun standing in for the 0 and a small tree beneath it. Then the eyebrow "Page not found", the title "Nothing has grown here yet.", the line "The page you're looking for doesn't exist or was moved. Check the address, or go back to the home page." and **Go to Home**, which opens Home (`/`).
- Below them: "Followed a broken link? Send feedback", where the link opens Send feedback with Bug selected and the address that was not found as `from`.

### 3.4 Card constructor

The Card page is a two-panel editor. The user builds revisable content from a required term (the card's title) and an ordered list of constructor blocks. The blocks hold the term's definition or a fact.

```mermaid
flowchart LR
  subgraph entityPage [Card constructor]
    ContentPanel["Left: term and blocks"]
    BlockPanel["Right: switches and Add a block"]
  end
  BlockPanel -->|"adds a block"| ContentPanel
```

**Layout**

- **Left — content:** the **Term** field and the ordered block list with an editor per block type. Blocks are edited, reordered and removed here.
- **Right — block panel:** the switches (**Included in revision** when editing, and **Term first**), **Add a block**, the block counter and, when editing, **Preview**, which shows the saved card read-only.

**Title (the term)**

- Required text field at the top of the left panel, labelled **Term**. A blank term cannot be saved; the message is "Term is required".
- The title is the term only. The definition or fact goes into the blocks. The label row shows "Visible at once", and the field has the hint "The term only. Keep the definition or fact out of the title."
- Not counted toward the block limit.
- Shown as the card name on **Topic detail**.

**Term first switch**

- A setting of each card, shown in the right panel above **Add a block**. Under it the text is "Revision shows the term first and hides the rest until “Show answer”" when on, and "Visible at once" when off.
- **On** by default, for new cards and for existing cards. **Off:** the whole card is shown at once.
- It is saved with the card on **Save**.
- The **Included in revision** switch is separate. It appears only when editing a card, as today.
- The Player uses this switch. **On** means: the Player shows the term and hides the blocks until **Show answer** (see §3.5). **Off** means the whole card at once. A card with no blocks is always shown whole.

**Constructor blocks**

Each card has its own ordered sequence of blocks. Types can be mixed and ordered freely per card.

The block area has the heading **Definition or fact**. Its hint is **Hidden until you press “Show answer”** when the switch is on, and **Visible at once** when it is off. The block panel's hint reads **Blocks hold the definition or a fact.**

| Block type | Purpose | Editor behavior |
|------------|---------|-----------------|
| **Text** | Prose / notes | TipTap rich text editor (bold, italic, underline, headings, lists, tables) |
| **Code** | Code snippet | `@uiw/react-codemirror` editor with language selector; MVP: **JavaScript** and **TypeScript**; optional checkbox: **Blured by default** |
| **Image** | Visual content | Custom upload container: centered file picker + drag-drop; preview after upload; remove to re-upload |
| **List** | Key–value pairs | Rows with **left** and **right** columns; **+** adds a row within the block; optional checkbox: **Blur right side by default** |
| **Link** | External resource | **Title** (optional, max 75 symbols) + **URL** (required, `http://` or `https://`) |

Additional block types may be added in future versions; v1 supports the five types above.

**Code block options** (checkbox below the editor):

| Option | Default | Behavior |
|--------|---------|----------|
| **Blured by default** | off | Code is blurred until the user clicks/taps to reveal (revision-style guess-then-check). In the Player it counts only when **Term first** is off; with **Term first** on, the code shows at once when the answer is open |

**List block:** The **+** button adds a row inside that List block (left/right values). It does not add a new top-level constructor block.

**List block options** (checkbox below **+ Add row**):

| Option | Default | Behavior |
|--------|---------|----------|
| **Blur right side by default** | off | Right column text is blurred until the user clicks/taps to reveal (revision-style guess-then-check). In the Player it counts only when **Term first** is off; with **Term first** on, the right column shows at once when the answer is open |

**Link block:** In preview and the Player the title (if set) is shown above the URL; the URL is a link that opens in a new tab, with an external-link icon to its right.

**Image block:** Empty state shows a drop zone with a centered **Choose image** button. Drag-and-drop onto the container triggers the same upload flow. Once uploaded, the image preview fills the container. A remove control clears the image and returns to the empty state so the user can upload again.

**Block management**

- User adds blocks from the right panel, and reorders and removes them in the left one.
- When the card already has **20 blocks**, adding new blocks is disabled.

**Limits**

- Maximum **20 constructor blocks** per card (Title excluded).
- A card needs at least one block; Save is disabled with none.

### 3.5 Player

The **Player** (`/player`) is where the user revises information. It shows one card at a time as a read-only preview (Title + all constructor blocks — same content as the Card constructor left panel). Implementation detail: [PLAYER.md](PLAYER.md).

In the interface the Player is called **Revision** (Повторення), its answers are **I remember** (Пам’ятаю) and **Not yet** (Ще ні), and the ▶ button is **Revise** (Повторити). The code, the API and these docs keep the names Player, Done, Skip and Play for them.

**Layout**

- **Top bar:** the **Revision** heading, a drops chip ("4 drops today", the cards recalled today) left of the timer ring (time in Player today against the 30-minute goal), and **Stop**. Stop exits the Player immediately and returns to the page it was opened from (an internal `returnTo` path). Without one, it goes to **Home** for the `all` scope and to **Categories** for the others. Does not change counters for the current card.
- **Progress:** A segmented bar under the top bar (`completed of total` plus how many are left in this pack).
- **Center — card preview:** Read-only render of the current card in a panel. The top row has the muted **Category › Topic** line on the left and the marker toggle (**Needs edit** / **To remove**) on the right. Under it come the title and the blocks in sequence. On a recall card the blocks are replaced by a panel until **Show answer** is pressed (see Behavior).
- **Bottom — actions:** **Not yet** (secondary, left) and **I remember** (positive, right) below the preview, with one hint line under them: "**1** not yet, **2** I remember", with the numbers as key chips. While the answer is hidden both buttons are off and the hint reads "The buttons work once you see the answer." Once the answer is open, a card already answered today shows the hint "You already answered this card today. It can give a new drop tomorrow." instead of the key chips.

**Behavior**

- The Player deals **packs of up to 3** eligible cards (fewer if fewer cards are eligible). The next card is already in the client queue.
- **Done** — increments `revised_count` for the current card. If that Done is the card's first answer of the local day, it also counts one recalled card (one drop); advances to the next item in the current pack.
- **Skip** — increments `skipped_count` (does not increment `revised_count`) and gives no drop; it ends the card's series of **I remember** answers. Advances to the next item in the current pack. Done and Skip differ in the counters they update, and only Done can give a drop.
- **Recall card** — a card with **Term first** on and at least one block shows only its title and a panel: "Try to recall it first", with a **Show answer** button. **Show answer** or **Space** opens the answer and shows the blocks. **Not yet** and **I remember** stay off until then. A card with no blocks, or with **Term first** off, is shown whole at once. Once the answer is open, focus moves to the first block. Every new recall card starts with its answer hidden. Once the answer is open, the **Blured by default** and **Blur right side by default** options no longer apply on a recall card.
- **Pack finished** — when the current pack is exhausted, a dialog shows the pack's result: two numbers, the cards answered **I remember** and the cards answered **Not yet**. When at least one card was **Not yet**, it also says “Not yet” cards come back tomorrow. It offers **Stop for today** (leaves the Player, like **Stop**) or **Next pack**. The user stays on `/player` until one of them is pressed (no auto-redirect).
- **Round reset** — if the next pack is empty because every eligible card was already shown this round, shown ids are cleared and a new pack is dealt. Play continues.
- **Empty scope** — if there are no eligible cards in scope, **Play** is disabled on the list row when possible; navigating to `/player` with an empty scope shows a depleted state (Home only).
- **Keyboard** — while the answer is hidden, **Space** opens it (not when focus is on a button, link or other control, where Space keeps its own action), and **1** and **2** do nothing. When the answer is open, **1** marks Not yet (Skip) and **2** marks I remember (Done) for the card on screen. Ignored when Ctrl, Cmd, Alt or Shift is held, on key repeat, while typing in a field, while a Done or Skip request is pending, and between packs.

**Entry points**

| Page | Play button | Session scope |
|------|-------------|---------------|
| Categories list | Each category row | All cards in that category (across topics) |
| Category detail (topics list) | Each topic row | All cards in that topic |
| Topic detail (cards list) | Each card row | That card only (packs of 1; continues after a round reset) |
| Home | **Revise my cards** on the tree panel, until the Player has been opened and while the user has an included card (§3.3) | All cards of the user, across categories, in the same order as the other scopes. Own cards only, also for a user with `content:manage_any` |

Tapping a row name still navigates to detail; **Play** navigates to `/player` with the scope encoded in route search params (`categoryId`, `topicId`, or `entityId`). The scope of all cards is `scope=all`.

**Scheduling**

1. Only cards with `visibility = included` are eligible (see [DATABASE.md](DATABASE.md)).
2. Each pack has up to 3 cards, picked from those not yet shown this round in this order (the full rules are in [first-impression-research.md §9.3](../../docs/first-impression-research.md)): the oldest new card (only when the pack has room for more than one), forgotten cards (no series, last answered **Not yet** on an earlier day), cards whose date has come (oldest first), more new cards, then the cards with the nearest date. Cards with equal dates are picked at random, and the pack is shuffled.
3. A card is shown at most once per **round** (the current pass through the scope). A new round starts when every eligible card has been shown.
4. After **I remember** (Done), that card’s `revised_count` rises and its next date moves out by the length of its series.
5. After **Not yet** (Skip), `revised_count` stays the same and the card is due tomorrow; it can re-enter on the next round.

### 3.6 First-run tips

New-user onboarding: signed-in users see a tip that names their next step until they have created a card and opened the Player. Guests never see tips. At most one tip shows at a time, in the same place: under the breadcrumbs and title row. Home has no title row, so there the tip is the first thing under the header.

| Tip | Shown on | Shown when | Hidden when |
|-----|----------|------------|-------------|
| **Tip 1 · Getting started**: the three steps (Make a card → Recall it → Make it stick), with step 1 marked as current, and one line on what to do on this page | Home, Categories, Topics, Cards, Constructor (the first card page counts as Constructor) | The user has never created a card | The user creates their first card (for good, even if they delete every card later), or presses **Got it** |
| **Tip 2 · Recall it**: the same panel with step 1 done and step 2 current, and one line on how to revise | The same five pages | The library has an included card (a card set to hidden does not count), and the user has never opened the Player | The user opens the Player for the first time, or presses **Got it** |
| **Tip 3 · How revision works**: Read the term and recall it, press **Show answer**, then **I remember** or **Not yet**; **Stop** ends the session | Player only, above the progress bar | The user opens the Player for the first time, while a card is on screen | The user presses **Got it** or leaves the Player. Never shown again |

- Tip 1 and Tip 2 share one neutral panel, with the stepper on top. The panel has no link: **Got it** is its only button. Home's Tip 2 names **Revise my cards**, the button on the tree panel (§3.3), which is there whenever Tip 2 shows.
- **Got it** hides Tip 1 or Tip 2 for the rest of the browser tab's session. A new tab, or a visit after the tab was closed, shows the tip again as long as its rule still holds. Tip 3 has no such memory: it is tied to the first Player visit.
- The first Player visit is recorded on the server as soon as the Player opens, so Tip 2 stays hidden after a reload or on another device. Player time or a revision is not needed.
- No tip shows while the library counts are loading or if they fail to load, so a user with cards never sees Tip 1 flash.

### 3.7 Language

The interface comes in two languages: Ukrainian (the default) and English. The **language switcher** sits in the header of every page that has the app header, left of **Log in** for guests and left of the user menu when signed in. The Player and the `/auth/*` pages have no header, so they have no switcher. It shows **UA** and **ENG**, each with a small flag; the chosen one is a raised chip.

- A guest's choice stays in this browser. A signed-in user's choice is saved to the account, so it follows them to every device.
- After sign-in the account's saved language wins over the guest's choice on that browser. The account's language applies on every page, including the Player and the `/auth/*` pages, not only where the switcher is.
- A new account opens in the language shown at sign-up.
- Every page is translated except the admin pages, which stay in English.

---

## 4. User Flows

### 4.1 New category (popover on Categories)

1. Categories → **Add category**
2. Popover: enter **category name** (required) — the only field
3. Tap **Save** (below the field) → category created
4. User is redirected to **Category detail** (empty category page)

Notes:

- Category may have no topics; user adds topics from Category detail.

### 4.2 Existing category (browse topics)

1. Categories → tap category → **Category detail**
2. **Add topic** button at the top; list of previously created topics below
3. Tap a topic → **Topic detail**

### 4.3 Add topic (from Category detail)

1. Category detail → **Add topic**
2. **Add topic** popover: enter the topic name, then **Save**
3. After save, the topic appears in the list on Category detail (no redirect)

### 4.4 Topic detail (cards)

1. Topic detail → **Add card** button at the top; list of previously created cards below
2. **Add card** opens the Card constructor as a full page (`…/entities/new`)
3. On each existing card: **Edit** (Card constructor) or **Remove** (with confirmation)

### 4.5 Revision flow (Player)

**Start from a category (Categories)**

1. Categories → **Play** on a category row → **Player** (`/player?categoryId=…`)
2. First pack: up to 3 cards in that category, picked in the order of §3.5 (only `visibility = included`)
3. User reads the card. On a recall card the user presses **Show answer** (or Space) first, then reviews the whole card
4. **Done** or **Skip** → matching counter incremented → next card in the current pack
5. When the pack is empty → **Pack finished** dialog: the pack's two numbers (and the “Not yet” tomorrow line, when there is one), then **Stop for today** or **Next pack**
6. Continue deals another pack, excluding cards already shown this round
7. When a pack request is empty, the round resets and play continues

**Start from a topic (Category detail)**

1. Category detail → **Play** on a topic row → **Player** (`/player?topicId=…`)
2. Same pack / Done / Skip / continue rules, limited to cards in that topic

**Start from a single card (Topic detail)**

1. Topic detail → **Play** on a card row → **Player** (`/player?entityId=…`)
2. That card is shown (pack of 1) if eligible
3. **Done** or **Skip** → **Pack finished** dialog; next pack after a round reset is the same card again

**Stop at any time**

1. **Stop** (top of Player) → return to the page the Player was opened from, or, when there is none, **Home** for the `all` scope and **Categories** for the others, immediately; current card counters are unchanged

---

## 5. Business Rules

### Categories

- User can create unlimited categories
- Category name is required on creation
- Category may exist with zero topics
- Delete category only when it contains zero topics
- Topics are added separately from Category detail, not during category creation

### Topics

- Belong to exactly one category
- May exist empty (zero cards)
- Added from Category detail via **Add topic**
- Naming, edit, and delete rules TBD (see Open decisions)

### Cards

- Belong to exactly one topic (not directly to category)
- Created and edited via **Card constructor** page
- Removed individually from Topic detail (with confirmation)
- **Title** is required before save
- Block sequence: **1–20** constructor blocks per card; block order is persisted and drives the content preview and Player display
- **Revision (Player):**
  - **Done** increments `revised_count`; **Skip** increments `skipped_count` only
  - Cards with `visibility = excluded` are not eligible for the Player
  - Packs of up to 3, picked by due date and newness; each eligible card at most once per round (see §3.5 and [PLAYER.md](PLAYER.md))
  - **Play** disabled on list rows when scope has zero eligible cards

### Feedback

- Every message sent from the Send feedback page is stored, with its type, subject, message, page language and reply email.
- A guest must give an email. A signed-in user's account email is used, and any email the client sends for a signed-in user is ignored.
- Page, app version, browser and screen size are kept only for **Bug** messages.
- Guests and signed-in users alike are limited to 5 messages an hour per IP.
- A message is answered at most once. The reply is emailed to the sender and kept on the message.
- Deleting an account keeps its messages; only the link to the account is cleared.

---

## 6. Auth

Minimal structure — no technical detail:

| Flow | Behavior |
|------|----------|
| **Create account** | Email + password in the dialog on Home; success does **not** sign in. The dialog shows **Check your email**, with a **Resend link** button. Signing in before opening the link answers "Invalid email or password" |
| **Sign in** | Credentials in the sign-in dialog on Home (`?auth=login`) → Home (dialog closes), or the page the guest was trying to open. The view also has **Send a new link** for an account still waiting for verification |
| **Forgot password** | Email in the dialog (`?auth=forgot`) → reset link by email → reset page → new password → sign in again |
| **Verify email** | Link in the verification email → verify page → sign-in view on Home → sign in with the password. The link verifies once and works for 24 hours; opened again, it says the email is already verified. An expired one offers **Get a new link**. A password reset also verifies the email |
| **Sessions** | Resetting the password, **Log out everywhere** and a role change by an admin end every session. Changing the password on Account settings ends every other session and keeps this browser signed in. A tab whose session ended this way says so on its next action and opens sign-in, then returns to the same page |
| **Password rules** | 6–20 characters for every password: create account, reset, change password and sign-in. A password on the common-password list (such as "password" or "qwerty123") is refused when a password is set (create account, reset, change password), with "This password is too common. Choose a different one." Sign-in does not check the list, so an account whose password is on it still signs in. A password set under the old 8–64 rule that is longer than 20 characters cannot sign in; its owner resets it with **Forgot password** |

Users have roles (`user`, `admin`; extensible). Regular users see only their own categories, topics, and cards. Schema details: [DATABASE.md](DATABASE.md). Multi-device sync is an implicit benefit of accounts, not a separate feature spec.

---

## 7. Open Decisions

Items not blocking product structure but needing confirmation before implementation:

1. **Add topic UI** — decided: a popover on Category detail.
2. **Topic rename / delete** — rules and empty-topic delete behavior
3. **Category rename** — inline on Category detail or separate edit screen?
4. **Card edit entry point** — decided: Edit opens the full Card page, the same as Add card.

---

## 8. Changelog from Original Notes

Changes made when structuring [ABOUT.md](ABOUT.md):

| Topic | Original | Structured |
|-------|----------|------------|
| Category creation | Implied template + fields during category creation | Category created **empty** with name only; cards added separately |
| Revision session | Described only as "pick category and press Start" | Added **Revision session** and **Session summary** pages; session is a **fixed pass** through eligible cards |
| Skip counter | Only "Revised" counter mentioned in scheduling logic | **Skipped counter** added for statistics; skip does not increment revised counter |
| Skip scheduling effect | Not stated | Skipped cards reappear in future sessions sooner (stay in minimum revised pool) |
| Session set | "Random order" among cards with lower revised counter | Clarified: session includes cards at **minimum** revised counter only; shuffled randomly; each shown once |
| Template scope | Ambiguous (category flow included template step) | Templates assigned **per card**, not per category |
| Category metadata | Not mentioned | **Category name** required on creation |
| Empty category revision | Not addressed | **Blocked** — cannot start revision on empty category |
| Statistics scope | Chart of revised vs skipped | Global totals for v1; session summary is per-session |
| Missing pages | Auth, Home, Cards only | Added Create category, Add card flows, Edit card, Revision session, Session summary, Statistics |

### Restructuring (Topics, flows, remove Statistics)

| Topic | Previous | Updated |
|-------|----------|---------|
| Content hierarchy | Category → Card | Category → Topic → Card |
| Category creation | Dedicated Create category page | Categories page popover (name only) → redirect to Category detail |
| Card model | Template-bound fields | User-configured constructor: Title + ordered blocks (Text, Code, Image, List, Link) |
| Card constructor | Elements TBD | Split layout (preview left, editor right); max 20 blocks per card |
| Statistics page | Global chart page | **Removed** from product spec |
| Revision / Templates | Full session + template flows | **Player** page at `/player` replaces session/summary pages; template flows removed |

### Player (2026-07-13)

| Topic | Previous | Updated |
|-------|----------|---------|
| Revision UI | Deferred — removed from product spec | **Player** page at `/player` — read-only card preview, Done/Skip, Stop → Home |
| Entry points | Not defined | **Play** button on category, topic, and card list rows |
| Session scope | Category-only "Start" | Category (all cards), topic (topic cards), or single card |
| Scheduling | Min revised_count pool, random, once per session | Restored with Done → min pool; Skip → random in scope |
| Session end | Session summary page | Completion message on `/player` (no summary screen) |
| Counter mutations | Schema only | Done → `revised_count + 1`; Skip → `skipped_count + 1` |

### Link block (2026-10-23)

| Topic | Previous | Updated |
|-------|----------|---------|
| Block types | Text, Code, Image, List | Added **Link**: optional title (≤75 symbols) + required http(s) URL; opens in a new tab with an external-link icon |

### Code block blur (2026-08-31)

| Topic | Previous | Updated |
|-------|----------|---------|
| Code block options | Language selector + editor only | Optional **Blured by default** checkbox; preview/Player click-to-reveal |

### Player batches (2026-08-18)

| Topic | Previous | Updated |
|-------|----------|---------|
| Queue | Load all eligible client-side; once per session | Packs of ≤3 full cards; next card already in the client queue |
| Session end | Completion message after every eligible card once | Continue modal each pack; **round reset** when the scope is fully shown |
| Skip scheduling | Random from all remaining in scope | Next in current pack (counter only differs) |
| Progress | None | Pack-only progress bar (`completed of total`) |

### Feedback (2026-12-20)

| Topic | Previous | Updated |
|-------|----------|---------|
| Feedback | No way to send a report or an idea | **Send feedback** page from the footer link and the **Found a bug?** pill on every page except the Player; guests give an email, signed-in users use their account email. Administration › Feedback lists and filters messages, marks them read or unread, and answers them by email |

### Memory states (2026-12-31)

| Topic | Previous | Updated |
|-------|----------|---------|
| Card row | `{revised_count} revised` and "Edited" | Memory chip (**New**, **Learning** with three dots, **Memorized** with a tick); meta line "Revised {when}" after the first answer |
| Category and topic rows | Round completion percentage | **Memory meter**: a bar and "N of M memorized" over the included cards |
| Home, after the Player was opened | Library counts | **Memory bar** with a legend (Memorized, Learning, New) in place of the counts; the counts stay before that |
