# Onboarding ideas

Part 1 (guests) and part 2 (new users) are both implemented, part 2 in task 78 and its show-once rules in task 81. The tip labels use AA colour tokens instead of the design's `#8F8378` / `#4C8A35` / `#A65D45` small text (`muted-foreground`, `positive-hover`, `primary-hover`). This document describes their behaviour and implementation.

**The problem.** The guest Home hero already says what RemindMe is, but not how the app is used. A new user who signs in finds empty pages that only ask for the next item, with nothing explaining the app as a whole.

**Design:** canvas "RemindMe Home", boards **"Main page day (not logged in user)"** (the section in place) and **"Guest Home · How it works (variant A, chosen)"**. Both left the canvas on 2026-12-30 and are kept in its files as `project/_backup/2026-12-30/MainDesignCopy.dc.html` and `GuestOnboarding.dc.html`. The new guest Home, with three steps, is on the board **"Guest home · variant A · split hero"**; see [first-impression-research.md](first-impression-research.md) §3.2.

---

## 1. "How it works" for guests

Guests get a short section under the hero, replacing "Grow your tree" because step 4 covers the tree. It has four steps, each with a screenshot:

1. **Organize what you know.** Categories and topics, such as English › Verbs, hold your cards.
2. **Build your cards.** Stack text, code, list and link blocks under a title.
3. **Revise a few minutes a day.** Press Revise, then mark each card I remember or Not yet.
4. **Watch your tree grow.** Daily revision earns drops that grow a sprout into an apple tree.

The section has no button of its own, since sign-up stays in the hero. The tiles are compact, and below 768px the app shows its mobile placeholder, so no mobile layout is needed.

On hover or keyboard focus, a tile scales to 1.4× and lifts above its neighbours. The first grows to the right, the last to the left, and the middle two from the centre. Reduced motion keeps the zoom without the transition. Touch screens get no zoom.

The hero's "See how it works" becomes **"Create a free account"** (with "Free. Takes about 30 seconds." beneath), opening the register dialog at `/?auth=register`.

**Screenshots.** Start with real screenshots of a demo account, exported at 2× as WebP (about 1040×660 px) to `frontend/src/assets/onboarding/step-1.webp` through `step-4.webp`. They need retaking when the UI changes. Live mini-components always match the styles, but cost more and make Home heavier.

**Implementation.** A new `features/home/components/HowItWorks.tsx` holds the section. `GuestHome.tsx` renders it under the hero, drops "Grow your tree" and changes the button. No API calls.

---

## 2. First-run guidance for new users

**Decision: the "Getting started" journey stepper.** Design: canvas "RemindMe Home", board **"First-run tips · Journey stepper (chosen)"**. Since 2026-12-30 this board shows the new three-step stepper, described in [first-impression-research.md](first-impression-research.md) §3.5; the earlier four-step version is in `project/_backup/2026-12-30/FirstRunStepper.dc.html`.

A signed-in user sees at most one tip at a time, always under the breadcrumbs and title row.

| Tip | Pages | Shown when | Hidden when |
|-----|-------|-----------|-------------|
| **1 · Getting started** (stepper, step 1 current) | Home, Categories, Topics, Cards, Constructor | No card has ever been created | The first card is created (for good), or "Got it" |
| **2 · Recall it** (stepper, step 2 current) | The same five pages | An included card exists (a hidden card does not count) and the Player has never been opened | The Player is opened (for good), or "Got it" |
| **3 · How revision works** | Player only | The very first Player visit | Leaving the Player, or "Got it". Never again |

Tip 2 takes Tip 1's place once the first card exists. Tip 3 appears only inside the Player.

### Tip 1: when it is shown

The rule uses a sticky flag, not the card count. `users.first_entity_created_at` is set when the first card is created and never cleared, so Tip 1 stays gone even after every card is deleted. The API exposes it as `firstEntityCreated`.

Only signed-in users get tips: without a user the hook returns no tip. No tip shows until the stats have loaded, or Tip 1 would flash for users who already have cards.

The panel sits under the breadcrumbs and title row (first on Home, which has neither). It appears on the five pages and never on the Player. On the Constructor it sits inside the form, so its "Got it" must be `type="button"`, or pressing it would save the card. It also waits for each page's loading state, so it never jumps into place. Tip 1 can only appear in the Constructor's new mode (edit mode means a card exists), while Tip 2 appears in both modes.

The first-card page, `/cards/new`, shows Tip 1 too: it is the Constructor with no category or topic in the URL. **Create my first card** on Home opens it.

**Fresh stats.** Stats are normally fresh for a day, which could hide a tip late after a change on another device. While onboarding is unfinished, the query uses a 30-second `staleTime`. Once both steps are done, the one-day value returns. The `staleTime` applies only to the hook call that sets it, so other callers (such as `DeleteAccountCard`) keep the one-day value.

**After the first card.** Creating a card (from Topic detail, or on the first-card page) invalidates the stats and opens Topic detail in the same tick, so that page would briefly show Tip 1 above the new card. Both create mutations therefore call `refreshAfterEntityCreated`, which updates the cached stats first (one more card in both `entitiesCount` and `includedEntitiesCount`, since a new card is included, and `firstEntityCreated: true`), then invalidates them. Deleting needs no such step. Changing a card's or a topic's visibility invalidates the stats too, so Tip 2 follows a hide or a show at once.

### What it looks like

The panel has "Getting started" on the left and "Got it" on the right, above a three-step stepper: **Make a card → Recall it → Make it stick**. Done steps are green with a tick, the current step is a terracotta circle with a bold label, and upcoming steps are grey. Tip 1 and Tip 2 share this neutral panel. The tip line below the stepper has no link; Home and the Constructor open it with a bold sentence.

### Step state

The stepper follows the tip, so it shows where the user is. Tip 1 has step 1 current. Tip 2 has step 1 done and step 2 current. Step 3, **Make it stick**, is the goal and is never current. The tip comes from the stats, so nothing is stored for the stepper.

| Tip | Done | Current | Upcoming |
|-----|------|---------|----------|
| 1 (no card yet) | — | 1. Make a card | 2, 3 |
| 2 (an included card exists, Player not opened) | 1 | 2. Recall it | 3 |

On Categories, a user who already has a category still sees Tip 1 with step 1 current, since no card exists yet. That is accepted: the text still fits, and the tip changes once a card exists.

### Tip text per page

Each page has one text per tip, whatever the user has created. The texts are the design's, as in [first-impression-research.md §3.5](first-impression-research.md).

| Page | Tip 1 (step 1 current) | Tip 2 (step 2 current) |
|------|------------------------|------------------------|
| Home | **Make your first card.** Put a term in the title and its definition or a fact below it. | **Now recall your card.** Press **Revise my cards**. You see the term first, then check the answer. |
| Categories | Click **Add category** and give it a name. Then add a topic to it, and a card to the topic. | **Now recall your card.** Press **▶** next to a category to revise all its cards. |
| Category detail | Click **Add topic**. A topic holds your cards. | **Now recall your card.** Press **▶** next to a topic to revise all its cards. |
| Topic detail | Click **Add card**. Put a term in the title and its definition or a fact below it. | **Now recall it.** Press **▶ Revise** next to your card. The same button on a topic or a category revises all the cards inside it. |
| Constructor | **Build your first card.** Type the term in the title, add its definition or a fact from the panel on the right, then press **Save**. | Save this card, then press **▶** next to it, its topic or its category. |

Home's Tip 2 names **Revise my cards**, the button on the tree panel. It is there whenever Tip 2 shows, since Tip 2 needs an included card. Home puts it above a green **Open my categories**, and it opens the Player with the all-cards scope (`/player?scope=all`).

The Constructor leaves out the Image block, since images are not in the MVP. Tip texts say "card", as in the design.

### Highlighting the next action

The next control gets a soft yellow ring in the styleguide's Sun colour. `index.css` has Sun only as translucent glow variables, so it needs a solid `--sun: #F2C95C` token, mapped as `--color-sun`.

For Tip 1, the ring goes on the Add button of an empty prompt (Categories, Topics, Cards) and on the whole "Add a block" panel in the Constructor. A page that already lists a category or topic shows the tip without a ring, since a ring there would invite duplicates. Home has no ring, since its tip points at no control.

The ring is an outline on a wrapper (`3px solid var(--sun)`, a 4px offset and the control's radius), because a box-shadow on `Button` would clash with its focus ring and glow. It pulses twice, one second each, then stays still. Reduced motion turns the pulse off.

Breadcrumbs and titles are left-aligned on every page, including empty ones, so the empty Categories page changes. The empty prompts lose their description line, since the tip says it, for good.

### Tip 2: recall it

Tip 2 takes Tip 1's place once the first card exists. Design: frame 6 of the journey stepper board.

It shows while an included card exists, the Player has never been opened, and "Got it" wasn't pressed this session. Hidden cards do not count: a library where every card is hidden shows nothing, since there is no card to revise. A user who empties the library before their first Player visit sees nothing either, since the tip would point at a missing ▶. It never shows in the Player.

**The "Player opened" signal lives on the server,** so it survives reloads and other devices. `POST /player/opened` sets `users.player_opened_at` once. It is idempotent, answers `204`, and is exposed as `playerOpened` on `GET /stats/library`. The Player sends the POST on its first visit, without waiting for Done or Skip. A refetch could still return the old `false`, so the Player also writes `playerOpened: true` into the cache, which hides Tip 2 at once. If the POST fails, the next visit shows Tip 3 again.

**Look.** Tip 2 uses the same panel as Tip 1, with step 1 ticked and step 2 current. The panel is not green. `index.css` has the `--positive-soft` and `--positive-soft-border` tokens, which Tip 3 uses.

The ring marks the ▶ to press next: on Cards, the first included card (hidden cards are skipped, and if every card is hidden there is no ring); on Categories and Topics, the first row with an enabled ▶. "First" means the first row on screen, including pagination and search. Home and the Constructor have no ring. Here the ring is 2px wide with a 2px offset, because list-row buttons sit only 4px apart. A category's or topic's ▶ is enabled whenever it holds any card, so if every card is hidden, the Player opens empty. That is accepted.

**Existing accounts** are covered too: the migration sets both flags from existing data. `first_entity_created_at` comes from the earliest card, or from now if the account has daily activity but no card left; `player_opened_at` comes from any Player time or revision. An account with no cards and no history sees Tip 1; one with cards but no Player history sees Tip 2, then Tip 3.

### Tip 3: "How revision works"

Tip 3 appears only on the very first Player visit. Design: frame 7 of the journey stepper board.

It shows when the Player opens while `playerOpened` is false. That value is read once on mount, before any time is reported, so the tip never vanishes mid-session. `PlayerPage` reads it through `ensureQueryData`, which fetches the stats if the cache is empty. If that request fails, there is no Tip 3.

It shows only while a card is on screen: not while the pack loads, on an error, when the session is depleted, or under the Pack finished dialog. A first visit with nothing to show still counts as opened, so the tip is never seen, which is accepted.

It sits under the title row, above the progress bar. "Got it" or leaving the Player hides it for the rest of the session, and it never returns once the POST has succeeded. It has a green tip line under the header "How revision works" and reads: "**This is Revision.** Read the term and recall what you know about it, then press **Show answer**. Press **I remember** if you got it, **Not yet** if not: those cards come back tomorrow. **Stop** ends the session." The Sun ring is on **Show answer** while the answer is hidden, and on the Not yet and I remember pair once it is shown.

### Remembering "Got it"

Pressing "Got it" on Tip 1 or Tip 2 sets a boolean in `sessionStorage`: `remindme:tip1-dismissed:<userId>` or `remindme:tip2-dismissed:<userId>`. Session storage is per tab, so a dismissed tip returns in a new tab or a later visit while its rule still holds. Reads and writes are wrapped in `try/catch`. If storage is blocked, "Got it" hides the tip until the next page load. Tip 3 needs no flag.

### Accessibility

- Each tip is a labelled `<section>`, so it works as a landmark. Tips are not announced (no `aria-live`) and never take focus.
- "Got it" is a real button. Focus moves to the next focusable element after the tip, not to `<body>`. On Tip 3 that is Show answer while the answer is hidden, then I remember, or the next element if I remember is disabled.
- The ring is visual only, because each tip names its control in the text.
- The stepper is an ordered list with visually hidden state text. In Tip 2 the ▶ glyph is hidden from screen readers, and a visually hidden "(Revise)" names the button.
- Tip 3 comes before the card and the Not yet and I remember buttons in the DOM, and takes no focus. The keys (Space, **1** and **2**) keep working while it is open.

### Implementation

- **Contract and backend:** `packages/contracts/src/stats.ts` adds `firstEntityCreated`, `playerOpened` and `includedEntitiesCount` (cards with visibility `included` only; `entitiesCount` still counts every card). `stats.service.ts` reads both flags and counts the included cards, `player.routes.ts` adds `POST /player/opened`, and the OpenAPI spec documents them.
- **Frontend:** `use-library-stats.ts` takes an optional `staleTime`. `get-onboarding-tip.ts`, a pure function with a Vitest test, picks the tip, and `use-onboarding.ts` wraps it. `is-onboarding-pending.ts` holds the "not finished" rule that `use-onboarding.ts` and the header timer share. `GettingStarted.tsx` and `PlayerTip.tsx` render the tips. Pages and player controls take `isHighlighted` props.
- **Styles and cache:** `index.css` gets the Sun, green and pulse styles. Both create mutations (`useCreateEntity` and `useCreateFirstEntity`) bump the cached stats through `refreshAfterEntityCreated`.

### Not in this version

- A welcome dialog and a checklist on Home. The stepper replaces both.
- Starter content, such as an example category, which could come later as an optional Home button.
- Onboarding analytics. This stays a future idea in [METRICS.md](../frontend/docs/METRICS.md#onboarding-funnel-for-the-future).

---

## Open questions

- **Guest guide:** whether the screenshots are static images or live components.
- **Starter content:** whether to add an optional example category later, or not at all.
