# Onboarding ideas

Part 1 (guests) and part 2 (new users) are both implemented, part 2 in task 78 and its show-once rules in task 81. The tip labels use AA colour tokens instead of the design's `#8F8378` / `#4C8A35` / `#A65D45` small text (`muted-foreground`, `positive-hover`, `primary-hover`). This document describes their behaviour and implementation.

**The problem.** The guest Home hero already says what RemindMe is, but a visitor can't see how the app is used. A new user who signs in finds empty pages that only ask them to create the next item; nothing explains how the app works as a whole.

**Design:** canvas "RemindMe Home" → board **"Main page day (not logged in user)"** (the section in place), and **"Guest Home · How it works (variant A, chosen)"**.

---

## 1. "How it works" for guests

### What it shows

A section on the guest Home, **directly under the hero**. It **replaces "Grow your tree"**, because step 4 covers the tree. Four steps, each with a screenshot:

| # | Step | Text (draft) | Screenshot |
|---|------|--------------|------------|
| 1 | Organize what you know | Make categories and topics, like English › Verbs. Each topic holds your cards. | Topic page with an entity list |
| 2 | Build your cards | Give a card a title and stack blocks: text, code, lists and links. Shape it the way you remember best. | Constructor with the "Add a block" panel |
| 3 | Revise a few minutes a day | Press Play. Cards come in short packs, least-revised first. Mark each Done or Skip. | Player with the Skip / Done buttons |
| 4 | Watch your tree grow | Every day you revise earns drops. Your tree grows from a sprout to an apple tree. | Tree card with drops + the 6 growth stages |

The section has no button of its own; sign-up lives in the hero (see below).

### Layout

Four cards side by side, each with a small screenshot, a step number, a title and a short text. Compact, so the guest page stays short.

- **Accessibility:** each screenshot has an `alt` text describing what it shows.
- **Small screens:** the app shows the mobile placeholder below 768px, so no mobile layout is needed now.

### Hover zoom

On hover or keyboard focus a tile scales to **1.4×** (`transform: scale(1.4)`, ~0.22 s ease) and lies above its neighbours (`z-index`, soft shadow); overlapping other tiles and the footer is intended. The first tile grows to the right (`transform-origin: left top`), the last to the left (`right top`), the middle two from the centre. Tiles get `tabindex="0"` so keyboard users see the same zoom. With `prefers-reduced-motion: reduce` the zoom stays but without the transition. Touch screens get no zoom.

### The hero button

"See how it works" is replaced by **"Create a free account"** (with "Free. Takes about 30 seconds." under it), which opens the auth dialog on `register` (`/?auth=register`). The "How it works" section itself has no button, so the page has a single call to action.

### Screenshots: how to make them

1. **Static images (recommended for the first version).** Real screenshots of a demo account, exported at 2× as WebP, about 1040×660 px each, kept in `frontend/src/assets/onboarding/step-1.webp` … `step-4.webp`. Simple and fast. They have to be retaken when the UI changes noticeably.
2. **Live mini-components.** The design's mock-ups rendered as React components with demo data. Always match the current styles, but take more work and make Home heavier. Worth it only if the UI changes often.

Load the images lazily (`loading="lazy"`) except the first one, so the hero stays fast.

### Implementation sketch

- `features/home/components/HowItWorks.tsx`: the section; steps defined as a constant array (`id`, `title`, `text`, `image`, `alt`, `accent`).
- `GuestHome.tsx`: render `<HowItWorks />` under the hero, remove the "Grow your tree" block, and change the hero button to "Create a free account" → `/?auth=register`.
- No API calls; guests see only static content.

---

## 2. First-run guidance for new users

**Decision: the "Getting started" journey stepper.** Design: canvas "RemindMe Home" → board **"First-run tips · Journey stepper (chosen)"**. The design may still be adjusted; this section describes the agreed behaviour.

### The three tips at a glance

The user sees at most one tip at a time, always in the same place on the page (under the breadcrumbs and title row).

| Tip | What it is | Pages | Shown when | Hidden when |
|-----|-----------|-------|-----------|-------------|
| **Tip 1** · Getting started | The 4-step stepper | Home, Categories, Topics, Entities, Constructor | `firstEntityCreated` is `false` **and** the Tip 1 "Got it" flag isn't set | the user creates their first entity (for good), or "Got it" is pressed |
| **Tip 2** · Now you have something to revise | Invites the user to try the Player | the same five pages | `firstEntityCreated` **and** `entitiesCount ≥ 1` **and** the user has never opened the Player **and** the Tip 2 "Got it" flag isn't set | the Player is opened for the first time (never shown again), or "Got it" is pressed |
| **Tip 3** · How the Player works | Explains Done / Skip / Stop | Player only | the user opens the Player **for the very first time** | the user leaves the Player page, or presses "Got it". Never shown again |

Tip 2 replaces Tip 1 on the same spot as soon as the first entity exists. Tip 3 appears only inside the Player.

### Tip 1: when it is shown

Only until the signed-in user creates their **first entity**, ever (`GET /stats/library` → `firstEntityCreated === false`).

The rule uses a sticky flag, not the current count. `users.first_entity_created_at` is set when the user creates their first entity and is never cleared, so Tip 1 never comes back, even after the user deletes every entity. Being a timestamp, it also records when that happened.

Only signed-in users get tips. Home renders for guests too, so call `useOnboarding` there only inside the logged-in branch (inside `GettingStarted`); guests must never request `/stats/library`. The other four pages are under the authenticated `_app` layout.

The user can also close it early with **"Got it"** (see "Remembering Got it").

**While the stats load, or if the request fails,** no tip is shown (Tip 1 or Tip 2). Otherwise Tip 1 would flash for users who already have entities, because `useLibraryStats` starts with no data. The hook returns `tip: null` until the stats have loaded successfully.

**Fresh stats while onboarding.** `useLibraryStats` is normally fresh for a day, so an entity created or a Player session on another device wouldn't hide a tip here until the cache expires. While onboarding isn't finished (`firstEntityCreated === false` or `playerOpened === false`, or no data yet), the stats use a **`staleTime` of 30 seconds**; React Query then refetches them on page navigation and window focus. Once both are done, the normal 1-day `staleTime` applies again. `staleTime` applies only to the hook call that sets it, so the other callers of `useLibraryStats` (e.g. `DeleteAccountCard`) keep the 1-day value.

**Right after the first entity is saved.** `useCreateEntity` invalidates the stats and navigates to the Entities page in the same tick, so that page would first render with the cached `entitiesCount: 0` and show Tip 1 (step 3) over a list that already has the new entity, until the refetch lands. In its `onSuccess`, bump the cached stats before invalidating: `queryClient.setQueryData(queryKeys.stats.library, (old) => old && { ...old, entitiesCount: old.entitiesCount + 1, firstEntityCreated: true })`. Deleting needs no such step: after the last entity is deleted, Tip 2 stays for the moment the refetch takes, then no tip shows, because Tip 1 never returns.

### Where it is shown

On these five pages. Page order is always **breadcrumbs → page title row → Getting started card → page content**. Home has no breadcrumbs or title, so there the card is the first thing under the header. On the Constructor the card sits under the breadcrumb row with Back / Save, above the title field and the "Add a block" panel.

| Page | Shown when |
|------|-----------|
| Home (logged in) | always, while Tip 1 or Tip 2 applies |
| Categories | always, while Tip 1 or Tip 2 applies |
| Topics (a category's page) | always, while Tip 1 or Tip 2 applies |
| Entities (a topic's page) | always, while Tip 1 or Tip 2 applies |
| Constructor (new entity) | always, while Tip 1 or Tip 2 applies |

Other pages (Player, Account settings, etc.) never show it.

**In the code.** Tip 2 uses the same spot.

| Page | Component | Goes after | Not rendered while |
|------|-----------|-----------|--------------------|
| Home | `HomePage`, logged-in branch | the start of the `PageContainer`, before `TreeCard` | guest view |
| Categories | `CategoriesPage` | the breadcrumbs/title row, in both the list and the empty branch | "Loading categories…" |
| Topics | `TopicsPage` | the breadcrumbs/title row, in both branches | "Loading topics…", "Category not found" |
| Entities | `EntitiesPage` | the breadcrumbs/title row, in both branches | "Loading entities…", "Topic not found" |
| Constructor | `EntityConstructorPage`, new **and** edit route | the breadcrumb row with Back / Save, inside the `<form>` | "Loading entity constructor…", "Entity not found", preview mode (its `PageContainer` is hidden) |

- The tip waits for the page's own loading state to end, so it doesn't appear above a loading line and then jump.
- On the Constructor the card is inside the `<form>`, so "Got it" must be `type="button"`; otherwise pressing it submits the form and saves the entity.
- Tip 1 can only appear in the Constructor's new mode (edit mode means an entity exists); Tip 2 appears in both modes.

### What it looks like

A card with three parts:

1. **Header:** the label "Getting started" on the left and a **"Got it"** link on the right.
2. **Stepper:** four steps in a row, connected by lines: **Create a category → Add a topic → Add an entity → Build a card**.
   - **Done** steps: green circle with a tick, green connecting line.
   - **Current** step: primary (terracotta, `--primary`) circle with its number, bold label.
   - **Upcoming** steps: grey circle with the number, muted label.
3. **Tip line:** one or two sentences on what to do on *this* page. Home and Constructor start with a short bold title; Categories, Topics and Entities go straight to the action ("Click **Add …**"). On Home it also has a link to the next action.

### Step state

**The stepper shows only where the user is now.** The current step is taken from the page; it does not look at what the user has already created. Steps before it are drawn as done, steps after it as upcoming. Nothing is computed from the library stats (they only decide which tip shows, if any) and nothing is stored.

| Page | Done | Current | Upcoming |
|------|------|---------|----------|
| Home | — | 1. Create a category | 2, 3, 4 |
| Categories | — | 1. Create a category | 2, 3, 4 |
| Topics (a category's page) | 1 | 2. Add a topic | 3, 4 |
| Entities (a topic's page) | 1, 2 | 3. Add an entity | 4 |
| Constructor (new entity) | 1, 2, 3 | 4. Build a card | — |

So `currentStep` is a fixed value per `page` prop: `home` and `categories` → 1, `topics` → 2, `entities` → 3, `constructor` → 4.

Side effect, accepted on purpose: a user who already has a category and opens Categories again sees step 1 as current. The tip text there ("Click Add category…") is still correct, and the stepper disappears once the first entity exists. That page lists the category, so it gets no ring (see "Highlighting the next action").

### Tip text per page

Each page has one fixed text, independent of what the user created before.

| Page | Bold title | Text | Action |
|------|-----------|------|--------|
| Home | Welcome! Let's plant your first card. | Everything in RemindMe lives in categories: the big subjects you want to remember. Start by creating one. | Link "Create my first category" → `/categories` (navigation only; the user then clicks the ringed **Add category**) |
| Categories | — | Click **Add category** and give it a name. You can rename it later. | — |
| Topics | — | Click **Add topic**. Topics split a category into smaller parts. Each topic holds your cards. | — |
| Entities | — | Click **Add entity**. It opens the constructor, where you'll build the card: a word, a fact, a code snippet. | — |
| Constructor | Build your first card. | Type a title, then add blocks from the panel on the right: **text**, **code**, **list** or **link**. Press **Save** when you're done. | — |

The Constructor tip leaves out the **Image** block on purpose: images are not part of the MVP.

No text needs the category or topic name, so `GettingStarted` needs only the `page` prop.

**"Card" in user-facing text.** All tip texts say "card", as in the design. The frontend will rename "entity" to "card" in its UI text (a separate task), so the current labels **Add entity**, "Entities" and step 3 "Add an entity" become **Add card**, "Cards" and "Add a card" then; the tips follow the UI labels. Code names (`entitiesCount`, `EntitiesPage`, the `entities` page value) stay as they are.

### Highlighting the next action

The control the user should use next gets a soft yellow ring in the styleguide's **Sun** colour. `index.css` has Sun only inside the translucent sun-glow variables (`--sun-r70`, `--sun-r110`…), so add a solid token `--sun: #F2C95C` next to them, mapped as `--color-sun` in `@theme`.

**Where (Tip 1).** Only on a page in its **empty layout**, i.e. on the Add button inside the empty prompt card:

- Categories → **Add category** in `EmptyCategoryPrompt`;
- Topics → **Add topic** in `EmptyTopicPrompt`;
- Entities → **Add entity** in `EmptyEntityPrompt`;
- Constructor → the whole **Add a block** panel: the `EntityTemplatesPanel` `<aside>` (sticky, rounded 20 px).

While Tip 1 is shown the user has no entities, so the Entities page is always in its empty layout. Categories and Topics are not: once the first category (or topic) exists, the page lists it and shows its normal layout, with the Add button in the title row. **Such a page shows the tip but no ring.** The next step there may be opening the item rather than adding another, and the ring shouldn't push the user to create duplicates.

The ringed button keeps its normal look (default `Button` variant, `--primary` terracotta `#A65D45`); only the ring is added.

**How to draw the ring.** The design draws it as `box-shadow: 0 0 0 4px <surface>, 0 0 0 7px var(--sun)`: a 4 px gap, then a 3 px Sun line. Build the same look as an **outline on a wrapper element**: `outline: 3px solid var(--sun); outline-offset: 4px`, with the control's border radius.

- Don't put a `box-shadow` on the `Button` itself. `Button` already uses box-shadows for its focus ring (`focus-visible:ring-3`) and for the `positive` variant's glow (`shadow-positive-glow`), so on focus one would replace the other.
- The outline's gap is transparent, so it matches any surface (the prompt card, a hovered list row, the page) with no colour to choose.
- Outlines follow `border-radius` and aren't clipped by the element's own `overflow`. On the Constructor the outline can therefore sit on the `<aside>` itself, despite its `overflow-y-auto`.
- Wrappers: the empty prompts put an `inline-flex rounded-full` `<span>` around the Add button (for `AddCategoryPopover` / `AddTopicPopover`, around the whole popover). `PlayButton` (Tip 2) already wraps its button in an `inline-flex` `<span>`, its tooltip trigger, which takes the ring and `rounded-full`.

**Breadcrumbs and title are left-aligned on all pages, including empty ones**, the same as on pages with content. Today only the empty branch of `CategoriesPage` centres them (`items-center` on the wrapper and on the breadcrumbs/title block); change it to the normal left-aligned header. The empty branches of `TopicsPage` and `EntitiesPage` are already left-aligned. Only the inside of the empty prompt card stays centred. The empty Topics and Entities pages keep the category / topic name as their `<h1>` (the layout with items says "Topics" / "Entities"); that doesn't change here.

The empty prompts lose their "Create your first…" / "Add your first…" description, because the tip already says it. Each prompt keeps its icon (unchanged: the `EmptyMedia` icon variant, `--muted` background with a `--foreground` icon; no per-page colours), its title ("No categories yet" / "No topics yet" / "No entities yet") and its Add button:

| Prompt | Removed text |
|--------|--------------|
| `EmptyCategoryPrompt` | "Create your first category to start organizing topics and reminders." |
| `EmptyTopicPrompt` | "Create your first topic to start adding reminders and entities." |
| `EmptyEntityPrompt` | "Add your first entity to start building revisable content." |

The text is removed for good, not only while Tip 1 is shown: after "Got it", the title and the button say enough on their own.

Home has no ring, because the tip's own link is the action. The ring is shown only while the guide is visible.

**Pulse.** When the ring appears (on page load, or when it moves to a new control) it pulses **2 times, 1 s each** (`animation: onboarding-ring-pulse 1s ease-in-out 2`), then stays static. The keyframes animate the outline, e.g. at 50 % `outline-offset: 7px` and the Sun colour at half opacity. With `prefers-reduced-motion: reduce` there is no pulse: the ring is static from the start.

### Tip 2: "Now you have something to revise"

Once the **first entity is created**, Tip 1 is hidden and Tip 2 takes **the same place** on the page. Design: frame 6 of the journey stepper board.

**When it is shown:** `firstEntityCreated` **and** `entitiesCount ≥ 1` **and** the user has **never opened the Player** **and** the Tip 2 "Got it" flag isn't set in session storage. A user who empties the library before the first Player visit sees no tip: Tip 2 would point at a ▶ that isn't there.

**Where it is shown:** the same five pages as Tip 1: Home, Categories, Topics, Entities, Constructor (new and edit mode). Never in the Player.

**Never shown again** once the user has opened the Player. The visit is recorded when the Player opens (see below), so even a very short visit with no Done or Skip counts.

**"Player opened" signal.** It has to survive reloads and other devices, so it is stored on the server: `users.player_opened_at`, set once by `POST /player/opened`. `GET /stats/library` returns it as the boolean `playerOpened`.

- Contract: `firstEntityCreated: z.boolean()` and `playerOpened: z.boolean()` in `libraryStatsResponseSchema` (`packages/contracts/src/stats.ts`).
- Backend (`stats.service.ts`): reads the two timestamps from the user row, in the existing `Promise.all`. `playerOpened` is `playerOpenedAt !== null`, `firstEntityCreated` is `firstEntityCreatedAt !== null`. No derived queries.
- `POST /player/opened` (`player.routes.ts`, same `auth` and `content:manage_own` as the batch): sets `player_opened_at` while it is still `NULL` and answers `204`. Idempotent.
- OpenAPI: the `/stats/library` summary in `backend/src/openapi/spec.ts` lists both fields, and `/player/opened` is documented.

**When the server learns it.** On the first Player visit, when the stats say `playerOpened: false`, the Player sends `POST /player/opened` at once. It does not wait for Done, Skip or Player time. Player *time* is still reported later: `usePlayerTimer` reports it every 30 s and when the user leaves the Player (fetch keepalive), and only whole visible seconds. Invalidating the stats right after the POST could refetch the old `false`, because the request may not have landed yet, so the Player **writes the value into the cache** too. Once it has read the old value for Tip 3 (see Tip 3), it calls `queryClient.setQueryData(queryKeys.stats.library, (old) => old && { ...old, playerOpened: true })`. Tip 2 is then gone everywhere in this tab, with no refetch. If the POST fails, the error is ignored and the server flag stays `false`, so the next visit shows Tip 3 again.

**What it looks like:** the same card shape as the stepper, in green:

1. **Header:** the label **"Ready to revise"** on the left (no icon, like Tip 1), a **"Got it"** link on the right. Like "Getting started" in Tip 1, this is the tip's name, the same on every page.
2. **Tip line** (green background): the bold title **"Now you have something to revise."**, the same on every page, then one or two sentences that depend on the page.

`index.css` has no soft green yet (the `--positive-*` tokens are for buttons), so add tokens for this card, e.g. `--positive-soft` and `--positive-soft-border`, with the colours from frames 6–7. Tip 3 uses them too.

| Page | Text after the title | Action |
|------|----------------------|--------|
| Entities | Press **▶** next to it to revise it in the Player. The same button on a category or a topic starts the Player with all the cards inside it. *(as in the design, frame 6)* | — |
| Topics | Press **▶** next to a topic to revise all its cards in the Player. The same button works on a category or a single card. | — |
| Categories | Press **▶** next to a category to revise all its cards in the Player. The same button works on a topic or a single card. | — |
| Home | Press **▶** next to a category, a topic or a card to revise it in the Player. | Link "Open my categories" → `/categories` |
| Constructor | Save this card, then press **▶** next to any card, topic or category to revise it in the Player. | — |

Only the Entities text is in the design; the other four follow its wording.

**Highlighting the next action:**

- Entities page → the **▶** of the first **included** entity (`visibility === 'included'`); an entity hidden from the Player is skipped. If every entity on the page is hidden, no ring;
- Categories and Topics pages → the **▶** of the first category / topic row whose **▶** is enabled;
- Home and Constructor → no ring.

"First" means the first matching row on the list page currently shown (pagination and, on Entities, search included). The ring is drawn as described in "Highlighting the next action", on `PlayButton`'s wrapper `<span>` through a new `isHighlighted` prop; `CategoryList` / `TopicList` / `EntityList` pass it to the chosen row.

- **Ring size on a list row.** The row's action buttons are only 4 px apart (`gap-1`), so the 4 + 3 px ring would cover 3 px of the Edit button next to **▶**. On **▶** use a tighter ring, `outline-width: 2px; outline-offset: 2px`. Check it against frame 6.
- A category's or topic's **▶** is enabled when it holds any entity (`entityCount > 0`, hidden ones included). If all of them are hidden from the Player, the Player opens with nothing to show. Accepted: a new user rarely hides cards.

Tip 2 replaces the one-time toast that was planned earlier.

**Existing accounts, on purpose.** The tips are not limited to new sign-ups. The migration sets both flags from existing data: `first_entity_created_at` from the earliest entity (or now, when the account has daily activity but no entity left), `player_opened_at` from any Player time or revision. So on release, an account with no entities and no past activity (e.g. the dev admin from `db:seed:dev`) sees Tip 1, an account with entities but no Player time and no revisions sees Tip 2, and its first Player visit shows Tip 3.

### Tip 3: "How the Player works"

Shown **only on the Player page**, and only the **very first time** the user opens the Player. Design: frame 7 of the journey stepper board.

- **Shown when:** the Player opens and `playerOpened` was still `false` when the Player was entered. The Player reads this value once on mount, before it reports any time, so the tip doesn't vanish mid-session.
- **Reading the value:** on mount `PlayerPage` calls `queryClient.ensureQueryData` for the library stats. It returns the cached value at once if there is one, and fetches it otherwise (e.g. when `/player` is opened directly). Tip 3 shows if that value has `playerOpened: false`; right after, the Player writes `playerOpened: true` into the cache (see Tip 2). If the request fails, there is no Tip 3. The decision lives in `PlayerPage` state, so later refetches don't change it. `PlayerPage` remounts when the scope changes (route `key`), and by then the cache says `true`.
- **Only with a card on screen:** Tip 3 renders while `session.status === 'playing'`. It is hidden while the pack loads, on an error, in the depleted state and under the batch-complete dialog. If the first visit has no card to show (e.g. every card is hidden from the Player), the visit still counts as opened and Tip 3 is never seen. Accepted.
- **Position:** under the title row (Player · timer · Stop), above the progress bar.
- **Hidden when:** the user presses **"Got it"** (hidden for the rest of this Player session), or leaves the Player page.
- **Never shown again** once `POST /player/opened` has succeeded, because `playerOpened` is then `true` on the server. A failed request lets Tip 3 show on the next visit. No storage flag is needed.
- **Header:** the label "How the Player works" on the left (no icon), a **"Got it"** link on the right. Same green card as Tip 2, but its own label, so the two tips are never confused.
- **Text:** "**This is the Player.** Read the card and try to recall it. Press **Done** if you remembered it, **Skip** if not: skipped cards come back sooner. **Stop** ends the session."
- **Highlight:** the **Skip / Done** pair: `PlayerActions` gets an `isHighlighted` prop and the ring goes on the `div` that holds the two buttons (`rounded-full`).

### Remembering "Got it"

- Tip 1 and Tip 2 each have their **own boolean flag in `sessionStorage`**, set when the user presses "Got it". The tip is hidden at once and stays hidden while the flag is set.
  - Tip 1: `remindme:tip1-dismissed:<userId>` = `true`
  - Tip 2: `remindme:tip2-dismissed:<userId>` = `true`
- `sessionStorage` lives per browser tab and is cleared when the tab is closed. So a dismissed tip comes back in a new tab or next visit, as long as its "shown when" rule still holds. Tip 1 and Tip 2 still disappear for good on their data rules (first entity, first Player visit).
- Wrap reads and writes in `try/catch`. If storage is blocked, "Got it" hides the tip until the next page load.
- Tip 3 needs no flag: it is tied to the first Player visit.

### Accessibility

All three tips:

- Each tip is a `<section>` with an `aria-label` equal to its header label, so screen-reader users can jump to it as a landmark.
- The tip text isn't announced when it appears (no `aria-live`), so screen readers aren't interrupted. Tip 2 replacing Tip 1 isn't announced either.
- A tip never takes focus when it appears.
- "Got it" is a real `<button>`, reachable by keyboard. After it is pressed and the tip disappears, focus moves to the **next focusable element after the tip**, not to `<body>`. (The app pages have no `<main>` element today.) For example: the empty prompt's Add button, the first list row, the Constructor's title field. Find that element before the tip unmounts.
- The Sun ring is only a visual cue; the tip text always names the control (**Add category**, **▶**, **Skip** / **Done**), so the next action is clear without seeing the ring.
- Icons in the tip (the check in Tip 2) are decorative: `aria-hidden="true"`.

Tip 1 (Getting started):

- `<section aria-label="Getting started">`; the stepper is an ordered list (`<ol>`), each step with a visually hidden state ("done", "current step", "not started").

Tip 2 (Ready to revise):

- `<section aria-label="Ready to revise">` (follows the header label if it changes). No stepper, so no list.
- **▶** is an icon button; its existing `aria-label` ("Play entity", etc.) is what screen readers hear, so the tip text says "Press **▶** (Play)" in its visually hidden part.
- The green background keeps a text contrast of at least 4.5:1.

Tip 3 (How the Player works):

- `<section aria-label="How the Player works">`, placed in the DOM **before** the entity and the Skip / Done buttons, so a screen reader reaches it first.
- It doesn't take focus and doesn't block the Player's keyboard shortcuts: **D** (Done) and **S** (Skip) keep working while the tip is open, also when "Got it" has focus (the handler only ignores editable fields).
- Pressing "Got it" hides the tip and moves focus to the **Done** button. `PlayerActions` exposes it through a `doneButtonRef` prop. If Done is disabled at that moment (a Done / Skip request is running), focus the next focusable element instead.

### Implementation sketch

**Contract and backend**

- `packages/contracts/src/stats.ts`: add `firstEntityCreated: z.boolean()` and `playerOpened: z.boolean()`.
- `backend/src/modules/stats/stats.service.ts`: read both flags from the user row (see Tip 2); `POST /player/opened` in `player.routes.ts`; both are documented in `backend/src/openapi/spec.ts`.

**Frontend**

- `features/stats/queries/use-library-stats.ts`: optional `{ staleTime }` argument, default 1 day.
- `features/onboarding/utils/get-onboarding-tip.ts`: a pure function `(stats, flags) → 1 | 2 | null`, with a Vitest test: no stats yet → `null`; `firstEntityCreated` is `false` → 1 unless dismissed; `firstEntityCreated`, ≥ 1 entity and Player never opened → 2 unless dismissed; otherwise `null`.
- `features/onboarding/hooks/use-onboarding.ts`: reads `useCurrentUser()` (the `id` for the session keys), `useLibraryStats({ staleTime })` (30 s while onboarding isn't finished, else 1 day) and the two session flags, and returns `{ tip: 1 | 2 | null, dismiss() }` (Tip 3 is handled by the Player page itself).
- `features/onboarding/components/GettingStarted.tsx`: the card. Props: `page` (`'home' | 'categories' | 'topics' | 'entities' | 'constructor'`). Renders Tip 1 or Tip 2 from the hook; the current step and the tip texts are looked up from `page`.
- `features/onboarding/components/PlayerTip.tsx`: Tip 3, rendered by `PlayerPage`, which owns its show / hide state, reads `playerOpened` once, writes `true` into the cache and sends `POST /player/opened`.
- Render `<GettingStarted page="…" />` in `HomePage`, `CategoriesPage`, `TopicsPage`, `EntitiesPage` and `EntityConstructorPage` at the spots in "Where it is shown".
- Rings, each through an `isHighlighted` prop computed by the page from the same hook:
  - Tip 1: the empty prompts (`EmptyCategoryPrompt`, `EmptyTopicPrompt`, `EmptyEntityPrompt`) and `EntityTemplatesPanel`;
  - Tip 2: `PlayButton`, on the row that `CategoryList` / `TopicList` / `EntityList` choose;
  - Tip 3: `PlayerActions`, which also gets `doneButtonRef`.
- The empty prompts keep their look but drop their `EmptyDescription`; the empty branch of `CategoriesPage` becomes left-aligned.
- `index.css`: `--sun` (+ `--color-sun`), the ring rule, the `onboarding-ring-pulse` keyframes with the reduced-motion override, and the soft green tokens for Tip 2 / Tip 3.
- `useCreateEntity`: bump the cached `entitiesCount` and set `firstEntityCreated` before invalidating (see "Fresh stats while onboarding").

### Not in this version

- Welcome dialog and the "Getting started" checklist card on Home (replaced by the stepper).
- Starter content (an example "Getting started with RemindMe" category). It could come later as an optional button in the tip on Home.
- Onboarding analytics (where new users drop off, "Got it" clicks). Kept as a future idea in [METRICS.md](../frontend/docs/METRICS.md#onboarding-funnel-for-the-future).

---

## Open questions

- **Guest guide:** whether screenshots are static images or live components.
- **Starter content:** add an optional "Add an example category" later, or not at all.
