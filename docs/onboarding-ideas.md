# Onboarding ideas

A proposal, not a decision yet. Part 1 has designs; part 2 describes behaviour and implementation for review.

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

### Who counts as new

A signed-in user who has **no categories** (`GET /stats/library` → `categoriesCount === 0`). It's the simplest rule and matches the first thing they need to do. Once they create a category, the "empty" guidance turns into the checklist below.

### What they see

1. **Welcome dialog (once).** On the first visit to Home after sign-up: "Welcome to RemindMe" with three short lines (organize → build cards → revise) and two buttons:
   - **Create my first category:** closes the dialog and opens the Add category popover on `/categories`.
   - **Add an example category:** creates the starter content (see below).
2. **"Getting started" checklist on Home.** A card above the tree card with 4 steps. Each tick is computed from real data, so nothing needs to be stored:

   | Step | Done when |
   |------|-----------|
   | Create a category | `categoriesCount` ≥ 1 |
   | Add a topic | `topicsCount` ≥ 1 |
   | Create your first card | `entitiesCount` ≥ 1 |
   | Revise in the Player | any `user_daily_activity` row exists (revised + skipped ≥ 1) |

   Each step links to where it happens. A step that is done shows a green check. When all four are done, the card says "You're all set" once and then disappears. The card also has a "Hide" link.
3. **Empty states with hints.** The empty Categories, Topics and Entities pages keep their "create" button and add one short line on what this level is for, e.g. "Topics group cards inside a category, like *Verbs* in *English*". `EmptyCategoryPrompt` and its siblings already exist; only the text changes.

### Starter content (optional)

"Add an example category" creates a category **"Getting started with RemindMe"** with one topic and 4–5 entities that explain the app: one per block type (text, code, list, link) plus one about the Player and the tree. The user learns the app by revising it.

- Created by a backend endpoint (`POST /onboarding/starter-content`) in one transaction, so it's all or nothing.
- It's ordinary content: the user can edit or delete it like any other category (deleting asks for confirmation, as today).

### Remembering what was shown

- **MVP:** store "welcome dialog seen" and "checklist hidden" in `localStorage` under a key that includes the user id. This is per browser, so a user on a second device sees the welcome once more. Acceptable for a start.
- **Later:** add `onboarding_dismissed_at` (nullable timestamp) to `users`, return it from `/auth/me`, and set it with `PATCH /auth/me`. This works across devices.

### Implementation sketch

- `features/onboarding/` with `WelcomeDialog.tsx`, `GettingStartedCard.tsx` and `use-onboarding-state.ts` (reads stats plus the stored flags).
- Rendered from the logged-in Home only; other pages are untouched apart from the empty-state text.
- The checklist reuses the existing library stats query (`useLibraryStats`, `GET /stats/library`). Activity comes from the existing daily-activity query; no new tracking is needed.

---

## Open questions

- **Guest guide:** whether screenshots are static images or live components.
- **Starter content:** add it at all, and if so, the exact entities.
- **Persistence:** is per-browser (`localStorage`) acceptable for the first version?
