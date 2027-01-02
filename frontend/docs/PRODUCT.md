# RemindMe — Product Specification

Structured product knowledge for RemindMe. Defines **what the app is**, **how it is organized**, and **how it behaves**. No technical implementation details.

For the chosen frontend libraries, codebase folder layout (`frontend/` + `backend/`) and conventions, see [ARCHITECTURE.md](ARCHITECTURE.md). For tables and fields, see [DATA.md](../../backend/docs/DATA.md). For how the Player deals batches and resets rounds, see [PLAYER.md](PLAYER.md).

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
| **Confirm email change** | Confirm a new address from the link in the change email (`/auth/confirm-email-change?token=`); opens whether or not the user is signed in (§6) |
| **Home** | Public landing page: slogan, an example card to try, **Log in**, **Create an account** and a three-step **How it works** guide for guests, with a sign-up block and the footer; logged-in users see the tree panel, **Open my categories** and the **Your library** counts; once they have opened the Player, the **memory bar** replaces the counts and the **Daily activity** and **Revision time** charts appear. Before that, the tree panel can hold **Revise my cards**. Before their first card, an example card to try and **Create my first card** |
| **Categories** | List categories; add category via popover |
| **Category detail** | List topics in a category; **Add topic**; open a topic |
| **Topic detail** | List cards in a topic; **Add card** (full page); edit or remove each card |
| **Card** | Constructor — split preview (left) and block editor (right); opened as a full page from Topic detail; required Title + 1–20 constructor blocks (see §3.4) |
| **First card** | The same Constructor for a user's first card, at `/cards/new`, with no category or topic in the URL (see §3.3) |
| **Player** | Revise cards one at a time; **Done** / **Skip** update counters (see §3.5) |
| **Account settings** | Profile, change email, password and security, delete account; admins also see the Overview and the feedback inbox (`/account`, `/account/security`, `/account/delete`, `/account/admin`, `/account/admin/feedback`). Signed in only (§3.3) |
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
    Verify -->|"Verified: sign-in view opens"| Dialog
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

**Header and breadcrumbs** (every page except the Player and the `/auth/*` pages)

- The logo goes to Home. Signed-in users get a user menu with **My categories**, **Account settings** and **Log out**, plus **Log out everywhere** in red, which asks first. **Log out** acts at once. The Account settings entry is highlighted on every account page. **Log in** shows only to a guest, once the session has loaded.
- Breadcrumbs sit under the header: Home › Categories › category › topic › card. Each crumb is a link except the current page, which is plain text. A category or topic not saved yet (on the first card page) is plain text too. A card shows the term as typed. Home, About, Page not found and the Player have none.

**Home** (`/`)

- Guests: a hero in two columns. On the left: the eyebrow "Revision cards", the title "Make cards. Recall them. Remember.", a short subtitle, **Create an account** (opens the dialog on the create-account view, `/?auth=register`) with "Takes about 30 seconds." under it, and **See how it works**, which scrolls down to the steps without changing the address (instantly when the user prefers reduced motion). On the right: the example card of the first-card panel below, with "Try it: press “Show answer”." under it. Below 1024px the card sits under the text. **Log in** is in the header and opens the sign-in dialog (`/?auth=login`).
    - **How it works** shows three steps, each a picture, a number, a title and one sentence: make a card, recall the answer, make it stick. The pictures are screenshots of the app with sample cards, one set per language, and the set follows the language of the page. A step tile zooms to 1.4× on hover or keyboard focus (under reduced motion the zoom is instant, with no transition).
    - Last, a dark block: "Make your first card today.", one sentence and **Create an account**. Below it comes the footer (see Footer).
- Logged in, before the first card: the page shows the first-card panel instead of the tree, the library counts and both charts, which have nothing to measure yet. It lasts until the user has ever created a card (`firstEntityCreated`), so it does not come back when every card is deleted. **Got it** hides only the tip above it. While the stats load, neither version is shown; if they fail to load, the full page is.
    - On the left: "Make a card, then recall it", a short text, **Create my first card** (→ `/cards/new`) and the link **Start with a category** (→ `/categories`).
    - On the right: an **example card** that behaves like the Player with **Term first** on. It shows the term and **Show answer**, then the answer with **Not yet** and **I remember**, and after either of them "Your own cards work the same way." with **Try again**. Nothing is saved, and the card keeps its height in every state.
    - Above the card: "You choose the subject" and a switch between three examples, **History**, **Biology** and **Code**. Picking one starts it from the term. The arrow keys move the choice. **Show answer** moves focus to the answer; after **Not yet** or **I remember** focus goes to **Try again**, and **Try again** returns it to **Show answer**. The example has no keyboard shortcuts, and its answer does not fade when the user prefers reduced motion.
- Logged in, once the user has a card: **Your tree** panel — the tree at the stage of the user's total drops (any of the six: Sprout, Seedling, Sapling, Leaves, Blossom or Apples), the total drops ("7 drops") and below it one line: "Each card you recall today gives 1 drop." The tree never shrinks, so there is no line about a lower stage. Until the score loads, the tree slot stays empty and the numbers show a dash.
    - Before the Player has been opened, that line reads "Recall your first card and the sprout starts to grow. Each card you recall gives 1 drop." instead.
    - **Open my categories** (→ `/categories`) sits on the panel. Before the Player has been opened, with at least one included card, **Revise my cards** (→ `/player?scope=all`, the accent button) sits above it and **Open my categories** turns green. With no included card, or once the Player has been opened, **Open my categories** is the only button, in the accent colour.
- Logged in, until the Player has been opened: **Your library** — counts of categories, topics and cards. Card counts include hidden cards. A count shows a dash while loading or after a failed load.
- Logged in, once the Player has been opened: the **memory bar** under the tree — the included cards by state as one bar (Memorized, Learning, New; widths by count) with a legend, e.g. "Memorized 32 · Learning 43 · New 12". Hidden cards are not counted. With no cards: an empty bar and zeros. While it loads or after a failed load: an empty bar and dashes.
- Logged in, on every page with the header: today's Player time next to the logo, only once the user has a card and has opened the Player. It is hidden while the library stats load and shows if they fail to load.
- Logged in, once the Player has been opened: **Daily activity** — stacked bar chart, one bar per day of the selected month: **Not yet** (gold) at the bottom, **Recalled** (terracotta) on top. Defaults to the current month; **Prev month** / **Next** (top right, on the chart title row) page through months: Next is disabled on the current month, Prev is disabled on the first month that has any activity (or on the current month if there is none yet). Empty months in between (e.g. a long break) stay reachable. Days are the user's local calendar days. Counts come only from Player **Done** / **Skip** clicks from the moment the feature shipped. Data is cached for a day and refreshed after any Done/Skip. From 768px wide it sits beside **Revision time**; below that the two stack. The headline gives the month's recalled total and its **Not yet** total, and shows a dash until the data loads. **Recalled** counts every **I remember** press, so it can be higher than that day's drops.
- Logged in, once the Player has been opened: **Revision time** — area chart of Player minutes per day for the selected month, with a dashed line at the 30-minute daily goal, plus the month's total and the average per active day.

**Score (drops and levels):** One drop is one card recalled. Pressing **I remember** on a card gives a drop only for the card's first answer of the local day, so a card gives at most one drop a day, however often it is pressed. **Not yet** counts as that answer too: after it, **I remember** on the same card gives no drop until the next day. **Not yet** never takes a drop away, and it ends the card's series of **I remember** answers. There is no daily limit: more drops come from more cards. Player time gives no drops. The total is the sum of the cards recalled over all days, so it never goes down and the tree never shrinks. Levels open at 0, 1, 10, 30, 70 and 150 drops (levels 1 to 6). The tree stage equals the level, so each level has its own tree, and the sun gradation is `ceil(level / 2)`. Days recorded before this rule count their **Done** presses, so nobody who has revised cards starts from zero. The score comes from `GET /activity/score`, summed from `user_daily_activity.recalled_count` on each request, so the score itself is not stored.

**Categories** (`/categories`)

- Lists all created categories. Each category row shows a memory meter: the memorized share of its included cards, e.g. "12 of 18 memorized" (nothing when it has no included cards). Each row shows one dot per marker in use among its cards, and a grey dot when some of them are hidden (§3.4). Long lists are paged with `?page=`; a page past the last one opens the last page. With no categories, an empty-state prompt shows instead. Categories have no visibility switch.
- **Add category** button opens a **popover** (not a new page).
- Popover contains only **Category name** (required) and a **Save** button below the field.
- Save creates the category and redirects to **Category detail** (empty category page).
- Tap a category → Category detail.
- Icon-only **Rename**, **Delete**, and **Play** buttons on each category row (`aria-label` carries the action name). Delete only if category is empty (no topics). **Play** opens the **Player** for all cards in that category (see §3.5); disabled when the category has no cards.

**Category detail**

- **Add topic** button at the top; list of existing topics below.
- Tap a topic → Topic detail.
- Creating a topic does not redirect: the new topic appears in the list on this page.
- Each topic row shows the same memory meter.
- **Back to Categories** returns to the list. Rename and delete a category from its row on **Categories**.
- Each topic row has icon-only **Rename**, **Delete**, and **Play** buttons. Delete only when the topic has no cards. **Play** opens the **Player** for all cards in that topic (see §3.5); disabled when the topic has no cards. The topic's visibility switch sets every card in it at once; the row shows dashed only when it has cards and all of them are hidden, and the switch is disabled when the topic has no cards. With no topics, an empty-state prompt shows instead of the list.

**Topic detail**

- **Add card** button; list of existing cards below. **Back to Topics** returns to Category detail. A search box finds cards by title: it starts at 3 characters, waits half a second after typing and goes back to page 1 on each change. With no cards and no search, an empty-state prompt shows instead.
- **Add card** opens the Card constructor as a full page (`…/entities/new`).
- Each card row shows the card's memory chip (**New**, **Learning** with its dots, or **Memorized**) before icon-only **Play**, **Edit** and **Remove** buttons (`aria-label` carries the action name) — **Edit** opens the Card constructor as a full page (`…/entities/$entityId`); **Remove** asks for confirmation; **Play** opens the **Player** for that card only (see §3.5). The row's visibility switch sets **Included in revision**: off dashes the row and keeps the card out of the Player. A hidden card shows a grey dot, and its marker dot keeps its colour.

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
- **Send feedback** opens the Send feedback page with Idea selected; **Found a bug?** opens it with Bug selected. Both pass the current path and search as `from` (on the Send feedback page itself, the `from` already there is kept). On the Send feedback page itself, "Send feedback" is plain current-page text, not a link.

**Send feedback** (`/feedback?type=idea|bug|other&from=…`)

- Public, for guests and signed-in users. The app header is shown, then the breadcrumb `Home` › `Send feedback` above the page title.
- Type: **Idea** (default), **Bug** or **Other**. The arrow keys move and select the type; an unknown type in the address opens Idea. **Subject** (required, 3–80 characters) and **Message** (required, 5–2000 characters), each with a live counter. Both are counted after trimming spaces. **Send** is disabled (pale green `#C3DBB6`, white text) until the subject and the message each reach their minimum.
- **Email** (required) is shown to guests only. A signed-in user sees no Email field; the account email is the reply address.
- **Send** shows a success toast and returns to `from`, or to Home when there is none. A `from` that is not a site path is dropped. Field errors show under their fields. A send that is blocked (more than 5 an hour from one IP) shows a toast.

**Administration › Overview** (`/account/admin`, admins only; English, like the rest of the admin area)

- Four tiles, then two charts: **Daily active users** (bars, the last 30 days) and **Time in Player** (area, the last 30 days). **Refresh** recomputes the numbers at once; otherwise the page keeps them for five minutes.
- **Registered users** counts active accounts, unverified ones included. Its "this week" figure is the active accounts created in the last 7 days.
- **Active in last 7 days** counts active accounts with an activity row in the last 7 days (today and the 6 days before). A row is made on a day when the user pressed **Done** or **Skip** or had Player time, so someone who only edits cards is not counted; there is no last-login data. The percentage is of active accounts, so it cannot pass 100%.
- **Not verified yet** counts active accounts whose email is not verified.
- **Cards total** counts every card, including those of deactivated accounts. Its "this week" figure counts the cards created in the last 7 days, for all accounts.
- The charts count active accounts only. **Daily active users** is the number of accounts with an activity row on each day. **Time in Player** is each day's total Player time; the line above it is the average per active user over the last 7 days, and the footer total covers the 30 days.
- "Today" and every window use the admin's own local day, not the users' days. A user whose day is ahead of the admin's has a row dated tomorrow in the admin's zone; it is left out until that day arrives, so "today" on the charts can be slightly off.

**Administration › Feedback** (`/account/admin/feedback`, admins only; English, like the rest of the admin area)

- Under **Administration** in the settings nav, with a badge for the unread count. No email goes to admins, and there is no audit log yet.
- **Filters:** All · N, Unread · N, Bug, Idea, Other. The list shows 5 messages per page, newest first, with **Newer** and **Older** paging. Unread messages carry a **New** chip. The filter and page live in the address: a new filter goes back to page 1, and **All feedback** on an open message returns to the same filter and page.
- **Open** shows the whole message and marks it read. A Bug message also shows what was attached ("Attached automatically": page, app version, browser, screen size). **Mark as unread** returns the message to unread, and the button then reads **Mark as read**, which marks it read again: the button toggles between the two.
- **Reply** (under an open message): **Title** (prefilled "Re: " and the subject, required, 3–80 characters) and **Message** (required, 5–2000 characters), both counted after trimming, then **Send reply**, which is disabled (pale green `#C3DBB6`, white text) until both are long enough. The reply is emailed to the sender in the language the page was in when they sent it; the admin's title and text go out as written. A message is answered once: afterwards the Reply box shows `Sent: <date> to <email>` with the title and text that were sent, and no second reply is offered.

**Account settings** (`/account`, `/account/security`, `/account/delete`)

- Signed in only. A left nav lists **Profile**, **Password & security** and **Delete account** (a red tile); the current page is plain text in the nav. Admins also see **Administration**, with **Overview**, **Feedback** (and its unread badge), and **Users**, **Audit log** and **Maintenance**, which are marked **Later** and not built yet.
- **Profile:** the display name is optional, up to 100 characters; surrounding spaces are trimmed, and an empty name is saved as none, so the card shows the email. **Save** stays disabled until the name changes and is valid; a toast confirms the save.
- **Change email:** a panel with **New email** and **Current password**, both required. The new address must be valid and differ from the current one, ignoring case; **Send** stays disabled until it does. **Cancel** clears and closes the panel. The change takes effect when the link in the email is opened (§6). While a change is pending, a banner shows it with **Resend** (same address) and **Cancel** (withdraws it at once, with no confirmation), and the panel stays open.
- **Password & security:** **Forgot it?** sends a reset link to the account email at once and is disabled while it sends. **Current password**, **New password** and **Confirm password** each have an eye toggle; **Update password** stays disabled until the form is valid. A wrong current password, or a new one equal to the current, shows under its field; a common password shows under **New password**. Success clears the fields, shows a toast and ends the other sessions (§6).
- **Strength meter** under **New password** is advisory and never blocks. It reads **Too short** under 6 characters and **Weak** for a common password or one repeated character. Otherwise the score starts at 1 and gains a point for 10 or more characters, for two or more kinds of character (lower case, upper case, digits, other), and for 12 or more characters with three kinds; 1 to 4 read **Weak**, **Fair**, **Good** and **Strong**. A green hint shows when the new and confirmed passwords match.
- **Delete account:** needs the current password and the email typed again (case ignored). **Delete forever** stays disabled until both are valid and no request runs. The dialog cannot close while the request runs; **Cancel** clears both fields. Wrong values show under their fields. Success opens Home as a guest. The account's categories, topics and cards are removed (topics first), along with its sessions, roles, media and daily activity; its feedback messages stay, unlinked (§5). The last active admin cannot delete their account.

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
- Not counted toward the block limit. Up to 75 characters.
- Shown as the card name on **Topic detail**.

**Term first switch**

- A setting of each card, shown in the right panel above **Add a block**. Under it the text is "Revision shows the term first and hides the rest until “Show answer”" when on, and "Visible at once" when off.
- **On** by default, for new cards and for existing cards. **Off:** the whole card is shown at once.
- It is saved with the card on **Save**.
- The **Included in revision** switch is separate. It appears only when editing a card, as today.
- The Player uses this switch. **On** means: the Player shows the term and hides the blocks until **Show answer** (see §3.5). **Off** means the whole card at once. A card with no blocks is always shown whole.

**Marker**

- A card has one marker, **Needs edit** or **To remove**, or none. In edit mode the toggle sits beside the Term. On a new card it shows disabled, with no marker. On the Player card the toggle saves at once and does not move to the next card.

**Constructor blocks**

Each card has its own ordered sequence of blocks. Types can be mixed and ordered freely per card.

The block area has the heading **Definition or fact**. Its hint is **Hidden until you press “Show answer”** when the switch is on, and **Visible at once** when it is off. The block panel's hint reads **Blocks hold the definition or a fact.**

| Block type | Purpose | Editor behavior |
|------------|---------|-----------------|
| **Text** | Prose / notes | TipTap rich text editor (bold, italic, strikethrough, highlight, left or centre alignment, headings H1 to H3, paragraph) |
| **Code** | Code snippet | `@uiw/react-codemirror` editor with language selector; MVP: **JavaScript** and **TypeScript**; optional checkbox: **Blured by default** |
| **Image** | Visual content | Custom upload container: centered file picker + drag-drop; preview after upload; remove to re-upload |
| **List** | Key–value pairs | Rows with **left** and **right** columns; **+** adds a row within the block; optional checkbox: **Blur right side by default** |
| **Link** | External resource | **Title** (optional, max 75 symbols) + **URL** (required, `http://` or `https://`) |

Additional block types may be added in future versions; v1 supports the five types above.

**Code block options** (checkbox below the editor):

| Option | Default | Behavior |
|--------|---------|----------|
| **Blured by default** | off | Code is blurred until the user clicks/taps to reveal (revision-style guess-then-check). In the Player it counts only when **Term first** is off; with **Term first** on, the code shows at once when the answer is open |

In the preview, **Show code** reveals the code and it stays revealed.

**List block:** The **+** button adds a row inside that List block (left/right values). It does not add a new top-level constructor block.

**List block options** (checkbox below **+ Add row**):

| Option | Default | Behavior |
|--------|---------|----------|
| **Blur right side by default** | off | Right column text is blurred until the user clicks/taps to reveal (revision-style guess-then-check). In the Player it counts only when **Term first** is off; with **Term first** on, the right column shows at once when the answer is open |

In the preview, clicking a row's right column (or pressing Enter or Space on it) toggles that row's blur, so it can be hidden again. Each row has its own toggle.

**Link block:** In preview and the Player the title (if set) is shown above the URL; the URL is a link that opens in a new tab, with an external-link icon to its right.

**Image block:** Not offered as a new block in the MVP; existing image blocks still open and save. The file picker accepts image files only. Empty state shows a drop zone with a centered **Choose image** button. Drag-and-drop onto the container triggers the same upload flow. Once uploaded, the image preview fills the container. A remove control clears the image and returns to the empty state so the user can upload again.

**Block management**

- User adds blocks from the right panel, and reorders and removes them in the left one.
- When the card already has **20 blocks**, adding new blocks is disabled.
- Clicking a block type in the right panel adds it at the end of the card. Hovering or focusing it shows where the block will land, below the blocks.
- **Save** is disabled while a save runs, until something has changed, and with no blocks. A successful save, new or edited, opens Topic detail. **Back** leaves at once when nothing is unsaved; otherwise it asks, with **Keep editing** or **Discard**. **Delete this card** (edit mode only) asks first and then opens Topic detail.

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
- **Pack finished** — when the current pack is exhausted, a dialog shows the pack's result: two numbers, the cards answered **I remember** and the cards answered **Not yet**. When at least one card was **Not yet**, it also says “Not yet” cards come back tomorrow. It offers **Stop for today** (leaves the Player, like **Stop**) or **Next pack**. The user stays on `/player` until one of them is pressed (no auto-redirect). The dialog has no close button and closes only through those two. **Next pack** closes it at once, and the spinner shows while the pack loads. Focus starts on **Next pack**.
- **Loading and errors** — the first pack shows a spinner. If the request fails, the page shows an error with **Try again**, which asks again and still excludes the cards already shown this round.
- **Round reset** — if the next pack is empty because every eligible card was already shown this round, shown ids are cleared and a new pack is dealt. Play continues.
- **Empty scope** — when a scope has no eligible cards, `/player` for it shows a depleted state with **Go to Home**, which leaves like **Stop**. On a category or topic row, **Play** is disabled when that scope has no cards at all.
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

1. Only cards with `visibility = included` are eligible (see [DATA.md](../../backend/docs/DATA.md)).
2. Each pack has up to 3 cards, picked from those not yet shown this round, with new, forgotten and due cards first; the full order is in [PLAYER.md §8](PLAYER.md#8-card-states).
3. A card is shown at most once per **round** (the current pass through the scope). A new round starts when every eligible card has been shown.
4. After **I remember** (Done), that card’s `revised_count` rises and its next date is set by the length of its series. The exact dates are in [DATA.md §5](../../backend/docs/DATA.md#5-card-answers-done-and-skip).
5. After **Not yet** (Skip), `revised_count` stays the same and the card is due tomorrow; it can re-enter on the next round.

### 3.6 First-run tips

New-user onboarding: signed-in users see a tip that names their next step until they have created a card and opened the Player. Guests never see tips. At most one tip shows at a time, in the same place: under the breadcrumbs and title row. Home has no title row, so there the tip is the first thing under the header.

| Tip | Shown on | Shown when | Hidden when |
|-----|----------|------------|-------------|
| **Tip 1 · Getting started**: the three steps (Make a card → Recall it → Make it stick), with step 1 marked as current, and one line on what to do on this page | Home, Categories, Topics, Cards, Constructor (the first card page counts as Constructor) | The user has never created a card | The user creates their first card (for good, even if they delete every card later), or presses **Got it** |
| **Tip 2 · Recall it**: the same panel with step 1 done and step 2 current, and one line on how to revise | The same five pages | The library has an included card (a card set to hidden does not count), and the user has never opened the Player | The user opens the Player for the first time, or presses **Got it** |
| **Tip 3 · How revision works**: Read the term and recall it, press **Show answer**, then **I remember** or **Not yet**; **Stop** ends the session | Player only, above the progress bar | The user opens the Player for the first time, while a card is on screen | The user presses **Got it** or leaves the Player. Never shown again |

- Tip 1 and Tip 2 share one neutral panel, with the stepper on top. The panel has no link: **Got it** is its only button. Home's Tip 2 names **Revise my cards**, the button on the tree panel (§3.3), which is there whenever Tip 2 shows.
- **Got it** hides Tip 1 or Tip 2 for the rest of the browser tab's session. A new tab, or a visit after the tab was closed, shows the tip again as long as its rule still holds. Tip 3 has no such memory: it is tied to the first Player visit. If the browser blocks storage, the hiding lasts until the page reloads.
- The first Player visit is recorded on the server as soon as the Player opens, so Tip 2 stays hidden after a reload or on another device. Player time or a revision is not needed.
- No tip shows while the library counts are loading or if they fail to load, so a user with cards never sees Tip 1 flash.
- **Counts while onboarding is unfinished.** Until the user has a card and has opened the Player, a change made on another device shows up in the library counts soon. This ends once both steps are done.
- **Creating a card** updates the counts at once, so Tip 1 does not show above the new card for a moment. Changing a card's or a topic's visibility refreshes the counts at once, so Tip 2 follows it.
- **Rules that do not expire.** Tip 1 stays hidden for good after the first card, even when every card is later deleted, and Tip 2 stays hidden for good once the Player has opened. A library where every card is hidden shows no tip, and neither does a user who empties the library before the first Player visit. A category list with no card yet still shows Tip 1, which is accepted.
- **Rings.** The next control gets a yellow ring that pulses twice and then stays; reduced motion turns the pulse off. Tip 1 rings the Add button of an empty Categories, Topics or Cards list, and the Add a block panel in the Constructor. Tip 2 rings the first ▶ that can play on screen: on Cards, the first included card; on Categories and Topics, the first row with cards. Home and the Constructor have no Tip 2 ring. A page that already lists a category or topic shows Tip 1 without a ring, so the ring does not invite duplicates.
- **Focus.** "Got it" is a real button. On Tip 1 and Tip 2, focus moves to the next focusable control after the tip, not to the page body. On Tip 3, focus goes to **Show answer** while the answer is hidden, and to **I remember** once the answer is open (or to the next control when **I remember** is disabled).
- **Inside a form.** On the Constructor, **Got it** does not save the card.
- **Tip 3 is decided once.** Whether it shows is read when the Player mounts and later refetches do not change it. It shows only while a card is on screen, so a first visit with nothing to show still counts as a visit and the tip is never seen (accepted). If recording the visit fails, Tip 3 returns on the next visit.
- **Screen readers.** Each tip is a labelled section that is not announced and never takes focus. The ▶ glyph is hidden from screen readers, and the button is named in words.

### 3.7 Language

The interface comes in two languages: Ukrainian (the default) and English. The **language switcher** sits in the header of every page that has the app header, left of **Log in** for guests and left of the user menu when signed in. The Player and the `/auth/*` pages have no header, so they have no switcher. It shows **UA** and **ENG**, each with a small flag; the chosen one is a raised chip. It is a radio group: the arrow keys move between the two and switch the language at once.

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
- Renamed in a popover on the topic row. Deleted only when it has no cards, with confirmation.

### Cards

- Belong to exactly one topic (not directly to category)
- A card can't be moved to another topic
- Created and edited via **Card constructor** page
- Removed individually from Topic detail (with confirmation)
- **Title** is required before save
- Block sequence: **1–20** constructor blocks per card; block order is persisted and drives the content preview and Player display
- **Revision (Player):**
  - **Done** increments `revised_count`; **Skip** increments `skipped_count` only
  - Cards with `visibility = excluded` are not eligible for the Player
  - Packs of up to 3, picked by due date and newness; each eligible card at most once per round (see §3.5 and [PLAYER.md](PLAYER.md))
  - **Play** on a category or topic row is disabled when that scope has no cards

### Confirmations

- Deleting a category, topic, card or account asks first, in a dialog with Cancel. So do **Log out everywhere**, and **Back** in the card constructor when there are unsaved changes (**Keep editing** or **Discard**). Other links in the constructor leave without asking.
- **Log out** and withdrawing a pending email change act at once.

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
| **Auth dialog** | Sign in, create account, forgot password and check your email are views of one dialog on Home. Closing it (×, Escape or a click outside) returns to Home with no view open. The old addresses `/auth/login` and `/?login=true` open the sign-in view. Password fields have an eye toggle that does not submit; Enter submits the form |
| **Create account** | Email + password in the dialog on Home; success does **not** sign in. The dialog shows **Check your email**, with a **Resend link** button. Signing in before opening the link answers "Invalid email or password". If the email already has an account, a toast offers **Send a new link** for ten seconds |
| **Check your email** | The address is filled in from the form. **Resend link** gets the same reply whatever the account's state; a new link is mailed only to an active, unverified account, and older links keep working until they expire |
| **Sign in** | Credentials in the sign-in dialog on Home (`?auth=login`) → Home (dialog closes), or the page the guest was trying to open. The view also has **Send a new link** for an account still waiting for verification, and links to **Forgot password** and **Create account** |
| **Forgot password** | Email in the dialog (`?auth=forgot`) → reset link by email → reset page → new password → sign in again. The dialog shows the server's reply. |
| **Reset password** | From the reset link. Without a token the page says so and links back to **Forgot password**. Success ends every session, shows the server's reply as a toast and opens the sign-in view. An error shows a toast and keeps the form for another try. Its password fields have no eye toggle |
| **Verify email** | Link in the verification email → verify page → sign-in view on Home → sign in with the password. The link verifies once and works for 24 hours; opened again, it says the email is already verified. An expired one offers **Get a new link**. A password reset also verifies the email |
| **Change email** | The link in the change email opens Confirm email change. Success updates the address, shows a toast and opens Account settings when the browser is signed in, or the sign-in view when it is not. No token, or an error, shows the message with **Go to account settings** |
| **Sessions** | Resetting the password, **Log out everywhere** and a role change by an admin end every session. Changing the password on Account settings ends every other session and keeps this browser signed in. A tab whose session ended this way says so on its next action and opens sign-in, then returns to the same page |
| **Password rules** | 6–20 characters for every password: create account, reset, change password and sign-in. A password on the common-password list (such as "password" or "qwerty123") is refused when a password is set (create account, reset, change password), with "This password is too common. Choose a different one." Sign-in does not check the list, so an account whose password is on it still signs in. A password set under the old 8–64 rule that is longer than 20 characters cannot sign in; its owner resets it with **Forgot password** |

Users have roles (`user`, `admin`; extensible). Regular users see only their own categories, topics, and cards. Schema details: [DATA.md](../../backend/docs/DATA.md). Multi-device sync is an implicit benefit of accounts, not a separate feature spec.
