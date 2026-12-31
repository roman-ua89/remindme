# RemindMe — Page Wireframes (MVP)

Visual layout reference for every v1 screen. Describes **what each page looks like** and how the fixed-width MVP shell is structured.

For product behavior and flows, see [PRODUCT.md](PRODUCT.md). For routes and component ownership, see [ARCHITECTURE.md](ARCHITECTURE.md).

---

## 1. Layout system (MVP)

### 1.1 Fixed width, centered

MVP uses a **1024px content column** centered horizontally. The viewport may be wider; side margins are empty (or a subtle background fill).

Future responsive work should only change the wrapper — page content stays inside `PageContainer`.

```
┌──────────────────────────────────────────────────────────────────────────── viewport ──┐
│                                                                                        │
│     (margin)    ┌────────────────────── 1024px ──────────────────────┐    (margin)   │
│                 │                                                      │               │
│                 │              PageContainer (mx-auto)                 │               │
│                 │                                                      │               │
│                 └──────────────────────────────────────────────────────┘               │
│                                                                                        │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 `PageContainer` wrapper

Implement once in `components/layout/PageContainer.tsx` and use on every page.

| Property | MVP value | Future |
|----------|-----------|--------|
| Max width | `1024px` (`max-w-[1024px]`) | Same or breakpoint-based |
| Horizontal centering | `mx-auto` | Same |
| Width | `w-full` | Same — fills column up to max |
| Horizontal padding | `px-6` (24px) | May increase on small screens |
| Vertical padding | Page-specific | — |

```tsx
// components/layout/PageContainer.tsx
export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1024px] px-6">
      {children}
    </div>
  );
}
```

### 1.3 Layout variants

| Layout | Used on | Shell |
|--------|---------|-------|
| **Auth layout** | Reset password, Verify email (sign in, create account and forgot password are one dialog on Home) | No app nav; centered panel inside viewport |
| **App layout** | Home, Categories, Category detail, Topic detail, Card constructor (full page) | Header + `PageContainer` + page body |
| **Player** | Player (`/player`) | Own top bar (Revision heading, drops-today chip, timer, Stop); no app header |

```mermaid
flowchart TB
  subgraph auth [Auth layout]
    AuthViewport[Full viewport]
    AuthCard[Auth panel ~400px]
    AuthViewport --> AuthCard
  end
  subgraph app [App layout]
    AppHeader[App header 1024px]
    AppBody[PageContainer + page content]
    AppHeader --> AppBody
  end
```

---

## 2. Shared app chrome

All authenticated pages share the same header inside `PageContainer`.

```
┌────────────────────────────── 1024px ──────────────────────────────┐
│  RemindMe                      [ UA | ENG ]  [User menu ▾]         │  ← App header (sticky optional)
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│                         Page content                               │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Logo / app name** | Links to Home (`/`) |
| **Today's Player time** | Logged in only, and only once the user has a card and has opened the Player: a timer ring with today's time in the Player against the 30-minute goal, next to the logo. Hidden while the library stats load; it still shows if they fail to load |
| **Language switcher** | On every page with this header, left of **Log in** (guests) or of the user menu (signed in). A pill with **UA** and **ENG**, each with a small flag; the chosen one is a raised chip that slides between the two. Keyboard: arrow keys move between the two. See [PRODUCT.md §3.7](PRODUCT.md) |
| **Log in** (guests only) | Opens the sign-in dialog on Home (`/?auth=login`); shown instead of the user menu |
| **User menu** | A button with the initial and the email. The menu opens with a header (initial, display name when set, email), then **My categories** (`/categories`), **Account settings** (`/account`, highlighted while there), **Log out**, and **Log out everywhere** (last item, in the stop colour, confirm dialog) |

Auth pages **do not** show this header.

### 2.1 Page breadcrumbs

Every app-layout page shows an **`AppBreadcrumbs`** component directly **above the page title** (not in the header). Built on shadcn/ui [`Breadcrumb`](https://ui.shadcn.com/docs/components/breadcrumb); wrapped in a shared component at `components/shared/AppBreadcrumbs.tsx`.

| Page | Breadcrumb trail | Link behavior |
|------|------------------|---------------|
| Home | *(none)* | Public landing page — no breadcrumbs |
| Categories | `Home` › `Categories` | Home → `/`; Categories is current |
| Category detail | `Home` › `Categories` › `Category: English` | Home → `/`; Categories → `/categories`; category segment is current |
| Topic detail | `Home` › `Categories` › `Category: English` › `Topic: Verbs` | Home → `/`; Categories → `/categories`; category → category detail; topic segment is current |
| Card constructor (full page) | `Home` › `Categories` › `Category: English` › `Topic: Verbs` › `Card: {title}` | Same as topic detail; the card segment is current and shows the title as typed |
| Player | *(none); the card shows a muted Category › Topic line | Immersive revision mode; **Stop** replaces back navigation |

Label format is fixed: **`Category: <name>`**, **`Topic: <name>`** and **`Card: <title>`** — include the prefix in the visible text. The current (last) segment uses `BreadcrumbPage` (non-link); ancestors use `BreadcrumbLink`.

Auth pages do **not** show breadcrumbs.

```tsx
// components/shared/AppBreadcrumbs.tsx — import on every app-layout page
<AppBreadcrumbs />
<AppBreadcrumbs category={{ id, name }} />
<AppBreadcrumbs category={{ id, name }} topic={{ id, name }} />
```

Page title block pattern (breadcrumbs above the title):

```
Home › Categories                              [ + Add category ]
Categories

Home › Category: English › Topic: Verbs        [ + Add card ]
Cards
```

### 2.2 First-run tip panel

Signed-in users see a tip panel that names the next step: Tip 1 (Getting started) until they create their first card, ever, then Tip 2 (Recall it) while the library has an included card (a hidden card does not count) and the Player has never been opened ([PRODUCT.md §3.6](PRODUCT.md)). Page order is breadcrumbs → title row → tip panel → content. The panel is the Getting started tip (Tip 1), shown here on Categories:

```
┌──────────────────────────────────────────────────────────────────────────┐
│  GETTING STARTED                                                 Got it  │
│  1 Make a card › 2 Recall it › 3 Make it stick                           │
│  Click Add category and give it a name. Then add a topic to it, and a    │
│  card to the topic.                                                      │
└──────────────────────────────────────────────────────────────────────────┘
```

| Page | Where the panel sits |
|------|---------------------|
| Home | First thing under the header, above the first-card panel or the tree panel (Home has no breadcrumbs or title) |
| Categories, Topics, Cards | Under the breadcrumbs and title row, above the list or the empty prompt |
| Constructor | Under the breadcrumb row with **Back** / **Save**, above the Term field and the **Add a block** panel |

- **Stepper:** three steps, Make a card › Recall it › Make it stick. The current step is a terracotta circle with a bold label, earlier steps are done (green, ticked), later steps are upcoming (grey). Tip 1 has step 1 current; Tip 2 has step 1 done and step 2 current. Step 3 is upcoming in both.
- **Recall it** (Tip 2) uses the same neutral panel as Tip 1; only the stepper and the line change.
- The tip line has no link. **Got it** closes the panel for the rest of the browser tab's session. The Player has its own panel (Tip 3, §8.1).

### 2.3 Footer

Every page except the Player has the footer, the auth pages included. The Player has no footer. The footer sits under the page content, scrolls with the page and is not fixed.

| Element | Behavior |
|---------|----------|
| **Logo and tagline** | The logo, then "Your own cards, revised a few minutes a day." under it |
| **Product** | Heading, then **How it works** and **What's new**. **How it works** opens the How it works page (§4g) for guests and signed-in users alike; on that page it is plain current-page text. **What's new** is not a link yet: no address, and a click does nothing |
| **Help** | Heading, then **Send feedback** (opens the Send feedback page with **Idea** selected) and **About** (opens the About page, §4e; on that page it is plain current-page text). On the Send feedback page itself, "Send feedback" is plain current-page text, not a link |
| **Bottom line** | "© 2026 RemindMe · version 1.0.0", plain text, the number from `frontend/package.json`, and the **Found a bug?** pill aligned right (opens the Send feedback page with **Bug** selected). Last in tab order |

Send feedback and Found a bug? pass the current path and search as `from`, so a successful send returns to the page the user came from ([PRODUCT.md §3.3](PRODUCT.md)).

---

## 3. Auth pages

Auth screens are a centered panel (**~400px**) on a full-height viewport, inside the 1024px column. Sign in, create account, forgot password and check your email are one dialog on Home (§3.1). Reset password and verify email are pages opened from links in emails (§3.2 and §3.3). They open whether or not the user is signed in.

There are no separate `/auth/register` or `/auth/forgot-password` pages any more. Those screens are views of the dialog.

### 3.1 Auth dialog — `/?auth=login|register|forgot|check-email`

Sign in, create account, forgot password and check your email are **four views of one dialog** on Home. The **Log in** button in the header opens it at `/?auth=login`. The `auth` search param picks the view (`login`, `register`, `forgot` or `check-email`), and the links inside the dialog switch between views.

Legacy links still work: `/?login=true` (legacy) opens the sign-in view, and `/auth/login` (legacy) redirects to `/?auth=login`. A guest who opens a protected page is sent to `/?auth=login&redirect=<that page>`, and signing in opens that page.

| View | `auth` value | Fields | Button | Links inside the view |
|------|--------------|--------|--------|-----------------------|
| **Sign in** | `login` | Email, Password | Sign in | **Forgot password?** → forgot view; **Create account** → create view; **Send a new link** → check-email view, with the typed email |
| **Create account** | `register` | Email, Password, Confirm password | Create account | **Sign in** → sign-in view |
| **Forgot password** | `forgot` | Email | Send reset link | **Back to sign in** → sign-in view |
| **Check your email** | `check-email` | Email (prefilled when known: after registration, or the email typed on sign-in or create account) | Resend link | **Sign in** → sign-in view |

Each password field in **Sign in** and **Create account** has an eye button that shows or hides the typed password. It is not a submit button, so pressing Enter in a field still submits the form.

**Check your email** — `/?auth=check-email`, shown after **Create account**, from **Send a new link** under the sign-in form, and from the **Send a new link** action on the "Email is already registered" toast

```
┌────────────────────────────────────────────────┐
│  Check your email                          ×   │
│  Open the link we emailed you to verify your   │
│  address, then sign in with your password.     │
│  It works for 24 hours.                        │
│                                                │
│  Didn't get the email, or the link expired?    │
│  Check your spam folder, or send a new link.   │
│  Email                                         │
│  [ you@example.com                         ]   │
│  [            Resend link                  ]   │
│                                                │
│        Already verified? Sign in               │
└────────────────────────────────────────────────┘
```

**Sign in** — `/?auth=login`

```
┌────────────────────────────────────────────────┐
│  Sign in                                       │
│  Enter your email and password to continue.    │
│                                                │
│  Email                                         │
│  [                                          ]  │
│  Password                      Forgot password?│
│  [                                          ]  │
│                                                │
│  [                 Sign in                  ]  │
│                                                │
│  No account yet? Create account                │
│  Didn't get the verification email?            │
│  Send a new link                               │
└────────────────────────────────────────────────┘
```

**Create account** — `/?auth=register`

```
┌────────────────────────────────────────────────┐
│  Create account                                │
│  Enter an email and a password to get started. │
│                                                │
│  Email                                         │
│  [                                          ]  │
│  Password                                      │
│  [                                          ]  │
│  Confirm password                              │
│  [                                          ]  │
│                                                │
│  [              Create account              ]  │
│                                                │
│  Already have an account? Sign in              │
└────────────────────────────────────────────────┘
```

**Forgot password** — `/?auth=forgot`

```
┌────────────────────────────────────────────────┐
│  Forgot password                               │
│  Enter your email and we will send you a link  │
│  to reset your password.                       │
│                                                │
│  Email                                         │
│  [                                          ]  │
│                                                │
│  [             Send reset link              ]  │
│                                                │
│  The server message appears here.              │
│                                                │
│  Back to sign in                               │
└────────────────────────────────────────────────┘
```

| Action | Result |
|--------|--------|
| Sign in | Dialog closes; user stays on Home, which now shows the first-card panel or, once a card was ever created, the tree panel (and the charts once the Player has been opened) (§4) |
| Create account | The user is **not** signed in. The dialog switches to **Check your email**; the user opens the link in the email, then signs in with their password. Signing in before opening the link answers "Invalid email or password" |
| Resend link | The server's message as a toast (the same for every email); a new link arrives only if the account is still unverified |
| Send reset link | The server's message appears in the dialog; the reset link arrives by email |
| × / Escape / click outside | Dialog closes; URL returns to `/` |

### 3.2 Reset password — `/auth/reset-password?token=`

Opened from the link in the reset email. It uses the auth layout (no app header) and opens whether or not the user is signed in.

```
┌────────────────────────────────────────────────┐
│  RemindMe                                      │
│                                                │
│  Reset password                                │
│  Choose a new password for your account.       │
│                                                │
│  New password                                  │
│  [                                          ]  │
│  Confirm new password                          │
│  [                                          ]  │
│                                                │
│  [              Reset password              ]  │
└────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Token** | Read from the `token` search param. Without one, the page says the link is missing its token and offers **Request a new reset link** (→ `/?auth=forgot`) |
| **Reset password** | Sends the token and the new password. On success the server's message appears as a toast, every session ends (the cached user becomes a guest) and the user goes to the sign-in dialog (`/?auth=login`) |
| **Invalid or used link** | Error toast with the server's message; the form stays on the page |

### 3.3 Verify email — `/auth/verify-email?token=`

Opened from the link in the verification email. It uses the auth layout (no app header) and opens whether or not the user is signed in. The page sends the token to the API once, when it opens; a valid link verifies the email but does not sign in.

```
┌────────────────────────────────────────────────┐
│  RemindMe                                      │
│                                                │
│  Verify email                                  │
│  Invalid or expired verification token         │
│                                                │
│  Get a new link      Sign in                   │
└────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Token** | Sent once when the page opens. Without a token the page says the link is missing its token |
| **While it runs** | "Verifying your email…" |
| **Success** | "Email verified. Opening sign-in…", then Home with the sign-in view open and the toast "Email verified. Sign in to continue." An account already signed in on that browser stays signed in |
| **Already verified** | A link opened again (or opened by a mail scanner first), or of an account verified another way: the same as success, with the toast "Email already verified. Sign in to continue." |
| **Invalid or expired link** | The error message in red, then **Get a new link** (→ `/?auth=check-email`) and **Sign in** (→ `/?auth=login`) |

### 3.4 Confirm email change — `/auth/confirm-email-change?token=`

Opened from the link sent to the new address. It uses the auth layout and opens whether or not the user is signed in. The page calls the API once, when it opens.

| Element | Behavior |
|---------|----------|
| **Token** | Without a token the page says the link is missing its token, and offers the link below |
| **While it runs** | "Confirming your new email…" |
| **Success** | "Email address changed. Redirecting…", then `/account` when the browser still has a session, otherwise Home with the sign-in view open (`/?auth=login`). A toast says "Email address changed" |
| **Invalid, expired or used link** | The error message in red, then **Go to account settings** (→ `/account`) |
| **Address taken meanwhile** | The error message in red ("Email is already registered"), with the same link |

---

## 4. Home — `/`

Public landing page. Guests see a hero with an example card, the "How it works" steps, a sign-up block and the footer. Logged-in users see the tree panel and the library counts; once they have opened the Player, the memory bar replaces the counts and the two activity charts appear. Before their first card, an example card to try instead.

**Guest** — the header shows **Log in** instead of the user menu. No stats.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                                [ UA | ENG ]  [ Log in ]  │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  REVISION CARDS                      ┌──────────────────────────┐  │
│  Make cards. Recall them.            │ Act of Declaration of    │  │
│  Remember.                           │ Independence of Ukraine  │  │
│                                      │                          │  │
│  (subtitle)                          │ ┌──────────────────────┐ │  │
│                                      │ │  (recall prompt)     │ │  │
│  [ Create an account ]               │ │  [ Show answer ]     │ │  │
│  [ See how it works ]  (side by side)│ └──────────────────────┘ │  │
│  Takes about 30 seconds.             └──────────────────────────┘  │
│                                                                    │
│                            HOW IT WORKS                            │
│                      Three steps to remember                       │
│                                                                    │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐  │
│  │   (picture)      │  │   (picture)      │  │   (picture)      │  │
│  │                  │  │                  │  │                  │  │
│  │ 1 Make a card    │  │ 2 Recall it      │  │ 3 Make it stick  │  │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘  │
│                                                                    │
│  (dark block)                                                      │
│  Make your first card today.                                       │
│  (one sentence)                                          (tree)    │
│  [ Create an account ]                                             │
│                                                                    │
├────────────────────────────────────────────────────────────────────┤
│  Footer (§2.3)                                                     │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Hero** | From 1024px two columns: on the left the accent eyebrow "Revision cards", the H1, the muted subtitle, the buttons and the hint; on the right the example card. Below 1024px the card moves under the text |
| **Create an account** | Large accent button with an arrow. Opens the auth dialog on the create-account view (`/?auth=register`, §3.1); the muted line "Takes about 30 seconds." sits under it |
| **See how it works** | Outline button. Scrolls to the **How it works** steps on this page without changing the address; every click scrolls again. With reduced motion the scroll is instant |
| **Example card** | The example card of the first-card panel (§4, logged in before the first card): the subject switch above it and "Try it: press “Show answer”." under it. Nothing is saved |
| **How it works** | Eyebrow "How it works", the title "Three steps to remember", then three tiles in one row: picture, step number in a block colour, title, one sentence. Pictures are screenshots of the app with sample cards, one set per language (`src/assets/onboarding/step-N.uk.png` and `step-N.en.png`), chosen by the current language. The third picture has a small tree over its corner. On hover or keyboard focus a tile zooms to 1.4× above its neighbours (the first grows to the right, the last to the left); with reduced motion the zoom has no transition |
| **Sign-up block** | Dark block under the steps: "Make your first card today.", one sentence and **Create an account**, with a decorative tree on the right |
| **Footer** | The footer (§2.3) |
| **Log in** | Header button (§2) |

**Logged in, before the first card** — until the user has ever created a card, the page has no tree, library counts or charts.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                                   [ you@example.com ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│  (Getting started tip, §2.2)                                       │
│                                                                    │
│ ┌────────────────────────────────────────────────────────────────┐ │
│ │                        You choose the subject                  │ │
│ │                              (History) ( Biology ) ( Code )    │ │
│ │                        ┌─────────────────────────────────────┐ │ │
│ │  Make a card,          │ History of Ukraine › …    [Example] │ │ │
│ │  then recall it        │ Act of Declaration of Independence  │ │ │
│ │                        │ of Ukraine                          │ │ │
│ │  Write down a term …   │ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │ │ │
│ │                        │ │     Try to recall it first      │ │ │ │
│ │ [Create my first card] │ │ What do you remember about it?  │ │ │ │
│ │  Start with a category │ │         [ Show answer ]         │ │ │ │
│ │                        │ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │ │ │
│ │                        └─────────────────────────────────────┘ │ │
│ └────────────────────────────────────────────────────────────────┘ │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **First-card panel** | Two columns, text and a 420px example card. Below 1024px the card moves under the text, centred |
| **Create my first card** | Large accent button → `/cards/new` |
| **Start with a category** | Text link → `/categories` |
| **Subject switch** | Three pill chips, a radio group, so arrow keys move the choice. A chip swaps the example and returns it to the term |
| **Example card: term only** | Breadcrumb, **Example** label, term (always two lines high) and the recall panel with **Show answer**. It has no Space hint and no lightbulb, unlike the Player (§8.1) |
| **Example card: answer shown** | The answer fades in (no fade with reduced motion) above **Not yet** and **I remember**. Focus moves to the answer |
| **Example card: after either button** | "Your own cards work the same way." and **Try again**, which takes the focus and returns to the term |

The card is 330px high for every example and state, so the page does not jump. Nothing is saved.

**Logged in, after the first card, before the Player was opened** — the header shows the user menu. The page shows the tree panel with its buttons and the library counts. There are no charts yet.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                                   [ you@example.com ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│  (Recall it tip, §2.2)                                             │
│                                                                    │
│ ┌────────────────────────────────────────────────────────────────┐ │
│ │  (tree) (can)   Your tree · Sprout     [ Revise my cards ]     │ │
│ │          (drop) 0 drops                [ Open my categories ]  │ │
│ │          Recall your first card and the sprout starts          │ │
│ │          to grow. Each card you recall gives 1 drop.           │ │
│ │          1 category · 1 topic · 3 cards                        │ │
│ └────────────────────────────────────────────────────────────────┘ │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Tree panel** | The panel described below, with the first-recall line in place of the drop line: "Recall your first card and the sprout starts to grow. Each card you recall gives 1 drop." |
| **Revise my cards** | Large accent button with a filled play icon → `/player?scope=all`, above **Open my categories**. Shown when the library has at least one included card; without one it is not there |
| **Open my categories** | Large button → `/categories`. Green under **Revise my cards**; accent on its own when no card is included. Below 1024px both buttons move under the text column, stacked |
| **Library counts** | The counts line under the tree text, from `GET /stats/library`: categories, topics and all cards, hidden ones included (e.g. "1 category · 1 topic · 3 cards"). Loading or error: dashes. Replaced by the memory bar once the Player has been opened |
| **Charts** | None. The two charts appear once the Player has been opened |
| **First-run tip** | Getting started panel (§2.2), first under the header, while it applies: Tip 1 sits above the first-card panel, Tip 2 above the tree panel |

**Logged in, after the Player was opened** — the header shows the user menu. The page shows the tree panel with the memory bar and two charts side by side.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                                   [ you@example.com ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │ (tree) (can)    Your tree · Sapling   [ Open my categories ] │   │
│ │              (drop) 7 drops                                  │   │
│ │              Each card you recall today gives 1 drop.        │   │
│ │              ████████████████▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒▒░░░░░░    │   │
│ │              Memorized 32 · Learning 43 · New 12             │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
│ ┌──────────────────────────────┐  ┌──────────────────────────────┐ │
│ │ DAILY ACTIVITY  ‹ Nov 2026 › │  │ REVISION TIME                │ │
│ │ 42 recalled · 8 not yet      │  │ total for the month          │ │
│ │                              │  │ average per active day       │ │
│ │ ▂ ▅ ▇ ▃ ▆ ▂ ▅ ▇ ▃ ▂          │  │                              │ │
│ │ not yet below, recalled above│  │ area chart, dashed goal line │ │
│ │                              │  │                              │ │
│ └──────────────────────────────┘  └──────────────────────────────┘ │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Tree panel** | Tree at the stage of the user's total drops (any of the six), a grey watering can with a drop, the title "Your tree · {stage}", the total drops ("{drops} drops") and a line under them: "Each card you recall today gives 1 drop." The tree never shrinks, so there is no line about a lower stage. Until the score loads: an empty tree slot and dashes (see [PRODUCT.md §3.3](PRODUCT.md)) |
| **Memory bar** | Included cards by memory state from the API: one bar (Memorized, Learning, New; widths by count) with a legend under it, e.g. "Memorized 32 · Learning 43 · New 12". No cards: an empty track and zeros. Loading or error: an empty track and dashes. Replaces the library counts, which show until the Player is opened |
| **Open my categories** | Large accent button → `/categories`. Below 1024px it moves under the text column. Before the Player was opened it is green under **Revise my cards** (see above) |
| **Daily activity** | Left chart panel. Headline: recalled and not yet totals for the month on screen. Stacked bars per day: not yet at the bottom, recalled on top; x-axis labels 1, 5, 10 … 30. **Prev** / **Next** buttons on the title row (right side) page through months; Next is disabled on the current month |
| **Revision time** | Right chart panel. Headline: Player time total for the month on screen and the average per active day. Area chart of minutes per day with a dashed line at the 30-minute goal; a dot marks the last day with time |

The two chart panels sit side by side from 768px wide. They show only once the Player has been opened.

---

## 4a. Categories — `/categories`

Lists all categories. **Add category** opens a popover (not a separate page). This used to be the home page.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                           [ UA | ENG ]  [ User menu ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│  Home › Categories                                                 │
│  Categories                                    [ + Add category ]  │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  English   █████████░ 9 of 10 memorized   [ ▶ ] [ ✎ ] [ × ]  │   │
│ │  2 topics · 12 cards                                         │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  TypeScript █████░░░░░ 1 of 2 memorized   [ ▶ ] [ ✎ ] [ × ]  │   │
│ │  1 topic · 3 cards                                           │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
│                             ‹  1  2  ›                             │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

Each row is the shared `ListRow` component: title and meta line on the left; markers, the memory meter and three round 40px buttons on the right. Row actions are icon-only buttons with the action name in `aria-label`; there are no dropdown menus. The pagination sits below the list, with the current page in the accent colour.

| Element | Behavior |
|---------|----------|
| Row title | Tap name → Category detail |
| Meta line | `N topics · M cards`, singular for one (`1 topic`, `1 card`) |
| Memory meter | A 96px bar and "N of M memorized" over the category's included cards; not shown when it has no included cards |
| Markers | Dots for Needs edit and To remove; a grey dot when some cards are hidden from the Player |
| **Play** | `/player?categoryId=…`; disabled, with a tooltip, when the category has no cards |
| **Edit** | Opens the rename popover |
| **Delete** | Opens a confirmation; disabled, with a tooltip, unless the category has no topics |
| **+ Add category** | Primary button; opens the popover (§4.1) |
| **Tip panel** | Under the breadcrumbs and title row, above the list (§2.2), while it applies |

Categories have no visibility switch, so their rows are never hidden.

### 4.1 Add category popover (overlay)

Anchored to **+ Add category** button.

```
                              [ + Add category ]
                              ┌─────────────────────────┐
                              │  Category name          │
                              │  ┌───────────────────┐  │
                              │  │                   │  │
                              │  └───────────────────┘  │
                              │                         │
                              │  [       Save       ]   │
                              └─────────────────────────┘
```

| Field | Required |
|-------|----------|
| Category name | Yes |

**Save** → creates category → redirect to **Category detail** (empty).

---

### 4.2 Categories — empty state

Shown when the user has no categories yet.

```
┌────────────────────────────── 1024px ──────────────────────────────┐
│  RemindMe                      [ UA | ENG ]  [User menu ▾]         │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Home › Categories                                                 │
│  Categories                                                        │
│                                                                    │
│                    ┌─────────────────────┐                         │
│                    │   (folder icon)     │                         │
│                    │                     │                         │
│                    │  No categories yet  │                         │
│                    │                     │                         │
│                    │ [ + Add category ]  │                         │
│                    └─────────────────────┘                         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

The header is left-aligned, as on every page; only the prompt panel is centred. The prompt has no description line: its title and **+ Add category** are all it shows, and the tip panel (§2.2) above it explains the step.

---

## 4b. Account settings — `/account`

Signed-in users only. Opened from **Account settings** in the user menu, which stays highlighted while the page is open. Every Account settings page has the app header, the breadcrumb `Home` › `Account settings`, the title, and two columns: a section nav on the left and one section on the right, the one the open page is for. Inside the **Profile** section, the avatar and the name line show the display name, or the email when no name is set, and **Member since** with the account's creation date.

| Element | Behavior |
|---------|----------|
| **Breadcrumb `Home`** | Goes to Home (`/`) |
| **Section nav** | Three links, each to its own page: **Profile** (`/account`), **Password & security** (`/account/security`) and **Delete account** (`/account/delete`). The open page is shown as current, without a link. Sections that are not built yet are not listed |
| **Display name** | Optional, trimmed, max 100 characters. An empty name saves as no name. **Save profile** (green) is enabled only when the name differs from the saved one and is valid; saving shows "Profile saved" |
| **Email row** | Read-only: the current address and **Change**. **Change** opens the Change email panel below and focuses **New email**; it is hidden while the panel is open |
| **Change email panel** | **New email** (valid, different from the current address) and **Current password** (required). **Send confirmation link** (green) is enabled once both are valid. The email does not change until the link is opened. **Cancel** clears the fields and collapses the panel. While a request is pending the panel stays open, and Cancel does not touch the request |
| **Pending banner** | "Pending: confirmation sent to …", shown whenever a request is pending, including after a reload (`pendingEmail` on `/me`). It keeps the panel open. **Resend** sends a new link to the same address; **Cancel** withdraws the request |
| **Password & security section** | Its own page (`/account/security`). Its header says changing the password signs out all other devices. **Current password** (required), **New password** and **Confirm new password**, each with the eye toggle; the confirmation shows a green **Passwords match** hint when it matches. **Update password** (green) is enabled once the form is valid: the new password is 6–20 characters and not on the common-password list, the confirmation matches it, and it differs from the current one. On success the fields clear, this browser stays signed in, every other session ends, and the toast says "Password changed. Other devices were signed out." A wrong current password, or a new one equal to it, shows under its field, with no toast. A new password on the common-password list shows "This password is too common. Choose a different one." under **New password**, also with no toast |
| **Forgot it? link** | Under **Current password**: "Forgot it? Reset by email". It emails a reset link to the account address straight away, with no form, and toasts "We sent a reset link to {email}". Disabled while the request is pending |
| **Strength meter** | Under **New password**: four bars and a hint such as "Good · 6–20 characters". The label is Too short, Weak, Fair, Good or Strong, and it updates as you type. It is advisory and never blocks **Update password**. A field error replaces the hint; until something is typed, only a field error shows |
| **Delete account section** | Its own page (`/account/delete`), with a red tint. It says what is removed: the account, the library counts (categories, topics, cards from the library stats), uploaded images and activity history. **Delete my account…** opens a confirmation dialog |
| **Delete account dialog** | "Delete your account?" with **Password** and **Type your email** (must match the account email, case ignored). **Delete forever** (solid red) is enabled once both are valid. A wrong password or email shows under its field; the last admin gets an error toast. On success the session ends, the app goes to Home as a guest and shows "Your account has been deleted". **Cancel** clears the fields |

---

## 4c. Send feedback — `/feedback`

Guests and signed-in users. Opened from the footer's **Send feedback** link (Idea selected) or **Found a bug?** pill (Bug selected), or by a link to `/feedback?type=bug&from=…`. The page has the app header, the breadcrumb `Home` › `Send feedback` above the title, and one form.

| Element | Behavior |
|---------|----------|
| **Type** | Pill group **Idea** / **Bug** / **Other**, Idea by default. Arrow keys move between them |
| **Subject** | Required, 3–80 characters after trimming, live counter |
| **Message** | Required, 5–2000 characters after trimming, live counter |
| **Email** | Guests only, required and checked as an email address. Signed-in users see no field: the account email is used |
| **Send** | Green button, disabled (pale green `#C3DBB6`, white text) until the subject and the message each reach their minimum. On success a toast, then back to `from`. Field errors show under their fields; other errors, such as too many messages, show as a toast |

---

## 4d. Administration › Feedback — `/account/admin/feedback`

Admins only (`users:manage`), under **Administration** in the account settings nav. The breadcrumb is `Home` › `Account settings` › `Administration` › `Feedback`. Admin pages stay in English. The nav item shows the unread count. Spec for the admin area: [ADMINISTRATION_SETTINGS.md](ADMINISTRATION_SETTINGS.md).

| Element | Behavior |
|---------|----------|
| **Filter** | Segmented pill: **All · N**, **Unread · N**, **Bug**, **Idea**, **Other**. The choice is kept in the URL |
| **Row** | Newest first, 5 per page. Type chip, subject, sender and time; a **New** chip while unread; **Open** |
| **Paging** | **Newer** (the previous page) and **Older**, with page numbers between them |
| **Open** | Shows the whole message, and for Bug messages the attached context. Marks it read. **All feedback** returns to the same filter and page |
| **Mark as read** / **Mark as unread** | One toggle on the open message: **Mark as unread** returns it to the unread state, and the button then reads **Mark as read**, which marks it read again |
| **Reply form** | Under the message until it is answered: **Title** (prefilled "Re: " and the subject, 3–80 characters) and **Message** (5–2000 characters), both counted after trimming, with live counters and **Send reply**, which is disabled (pale green `#C3DBB6`, white text) until both are valid. The reply is emailed to the sender |
| **Replied** | After a reply, the Reply box shows `Sent: <date> to <email>` with the title and text that were sent. No form |

---

## 4e. About — `/about`

Guests and signed-in users. Opened from the footer's **About** link. The page has the app header and the footer (§2.3), and no breadcrumb. Everything sits in one column, 760px wide.

| Element | Behavior |
|---------|----------|
| **Intro** | Centered: the eyebrow "About RemindMe" in the accent colour, the title "A quiet place for what you already know" and one paragraph |
| **Why it exists** | Heading and three short paragraphs |
| **How it works** | Heading, then three tiles side by side. Each has a number badge (blue, violet, green, as on Home), a title and two short sentences. Text only, no pictures |
| **Tree** | A pale green panel: the sprout (120px) beside the heading "A tree that grows with you" and one paragraph |
| **What we care about** | Heading and four points in two columns, each with a coloured dot |
| **Call to action** | A pale green panel: "Ready to plant your first card?", then **See how it works** (green button) and **Log in** (blue button), then "Have an idea or found a bug? Send us feedback." **See how it works** has no action: a click does nothing, on purpose. **Log in** opens the sign-in dialog on Home (`/?auth=login`) and shows only to a guest, not while the user loads. **Send us feedback** opens Send feedback with Idea selected and this page as `from` |

---

## 4f. Page not found — any address no route matches

Guests and signed-in users, for any address no route matches. The page has the app header and the footer (§2.3), and no breadcrumb. Everything sits in one centered column.

| Element | Behavior |
|---------|----------|
| **404** | The digits 4 and 4 in the heading font, very large, with the sun between them in place of the 0: a disc with a soft ring and a halo. Screen readers read the figure as "404" |
| **Tree** | A small tree on a pale ground line, just under the figure. Decoration only, hidden from screen readers |
| **Eyebrow** | "Page not found" in small uppercase text, in the accent colour |
| **Title** | "Nothing has grown here yet." as the page heading |
| **Body** | One paragraph in muted text: "The page you're looking for doesn't exist or was moved. Check the address, or go back to the home page." |
| **Go to Home** | A large button. Opens Home (`/`) |
| **Feedback line** | "Followed a broken link? Send feedback", in muted text, with the link underlined and in the accent colour. Opens Send feedback with Bug selected and the address that was not found as `from` |

---

## 4g. How it works — `/how-it-works`

Guests and signed-in users. Opened from the footer's **How it works** link; on the page itself that footer link is plain current-page text. The page has the app header, the breadcrumb `Home` › `How it works` above the title, and the footer (§2.3). The content sits in the 1024px column, the intro is 720px wide and the sections are 64px apart. The pictures are HTML built from the app's own labels and components, not screenshots, so they follow the page's language.

| Element | Behavior |
|---------|----------|
| **Title** | The H1 "Write it down. Recall it. Keep it.", then the muted line "The whole app in five pictures." |
| **Sections 1 to 5** | Each has a number badge in a pale accent circle, a heading, a short text and the picture in a bordered card. The number is hidden from screen readers; the heading names the section |
| **1 The loop** | Three columns, each with a picture, a title and a sentence: make a card, recall it, make it stick. An arrow sits in the gap before steps 2 and 3. The third picture shows a small tree over the Learning and Memorized chips, side by side with an arrow between them; below 1024px the chips stack with a down arrow |
| **2 What goes into a revision** | Four coloured areas, each inside the one above: Home, a category, a topic and a card. Each has its label and what one **Revise** press on it sends to the Player. A card with "Included in revision" off is crossed out, with a dashed chip that says why |
| **3 The next pack** | From 1024px three columns: the five groups (New, Forgotten, Due, More new, Nearest day) on the left, the curves between them, and the next pack on the right with three places. Below 1024px the curves are hidden, the groups stack, and the pack goes below them with its three places in a row. Four fact chips sit under the pack |
| **4 One card, day by day** | Six columns, one for each answer of one card: day 1, 4, 5, 8 and 12, then six months later. A line runs behind the dots. Each column has the answer (**I remember** or **Not yet**), a dot, the memory chip and a note. Three fact chips sit under it |
| **5 The tree** | Six columns, one for each stage from the sprout to the apples, with its name and the drops that open it; the trees stand on one bottom line. Then three fact tiles: one recalled card gives one drop, once per card per day, and the tree never shrinks |
| **Closing block** | A dark block: the title and a sentence on the left, a white button on the right. A guest sees "Ready to make your first card?" and **Create an account** (`/?auth=register`). A signed-in user sees "Ready to make a card?" and **Open my categories** (`/categories`). Neither shows while the user loads |

---

## 5. Category detail — `/categories/$categoryId`

Lists topics in one category.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                           [ UA | ENG ]  [ User menu ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│  Home › Categories › Category: English                             │
│  Topics                 [ ‹ Back to Categories ]  [ + Add topic ]  │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  Verbs     ███████░░░ 2 of 3 memorized   [ on ]   ▶   ✎   ×  │   │
│ │  3 cards                                                     │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  Idioms                                  [ off ]  ▶   ✎   ×  │   │
│ │  5 cards                                                     │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Breadcrumbs** | `Home` › `Categories` › `Category: {name}`, above the title |
| **Back to Categories** | Outline button → `/categories` |
| **+ Add topic** | Primary button; opens the popover (§5.1) |
| Topic row | Title links to Topic detail; meta line `N cards` (singular for one); the memory meter sits after the markers, as on the category rows |
| **Visibility switch** | Topic visibility. Switching it changes every card in the topic (in or out of the Player). Disabled while the topic has no cards. When off, the row is dashed (hidden) |
| Markers | As on the category rows |
| **Play** | `/player?topicId=…`; disabled when the topic has no cards |
| **Edit** | Opens the rename popover |
| **Delete** | Opens a confirmation; disabled unless the topic has no cards |
| **Tip panel** | Under the breadcrumbs and title row, above the list (§2.2), while it applies |

The category itself is renamed or deleted from the Categories list (§4a).

### 5.1 Add topic popover (overlay)

Anchored to **+ Add topic**, same pattern as the category popover (§4.1).

```
                              [ + Add topic ]
                              ┌─────────────────────────┐
                              │  Topic name             │
                              │  ┌───────────────────┐  │
                              │  │                   │  │
                              │  └───────────────────┘  │
                              │                         │
                              │  [       Save       ]   │
                              └─────────────────────────┘
```

| Field | Required |
|-------|----------|
| Topic name | Yes |

**Save** creates the topic. Unlike category creation, it does not redirect.

---

### 5.2 Category detail — empty state

```
┌────────────────────────────── 1024px ──────────────────────────────┐
│  RemindMe                      [ UA | ENG ]  [User menu ▾]         │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Home › Categories › Category: English                             │
│  English                                                           │
│                                                                    │
│                    ┌─────────────────────┐                         │
│                    │   (topic icon)      │                         │
│                    │                     │                         │
│                    │   No topics yet     │                         │
│                    │                     │                         │
│                    │  [ + Add topic ]    │                         │
│                    └─────────────────────┘                         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

The tip panel (§2.2) sits above the prompt, which has no description line: its title and **+ Add topic** are all it shows.

---

## 6. Topic detail — `/categories/$categoryId/topics/$topicId`

Lists cards (shown by **Title**) in one topic.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  RemindMe                           [ UA | ENG ]  [ User menu ▾ ]  │
├────────────────────────────────────────────────────────────────────┤
│  Home › Categories › Category: English › Topic: Verbs              │
│  Cards                  [ ‹ Back to Topics ]  [ + Add card ]       │
│  [ Search … ]                                                      │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  Present Simple — usage [ Learning ●●○ ] [ on ]   ▶   ✎   ×  │   │
│ │  Created 12-11-2026 · Revised 3 days ago                     │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
│ ┌──────────────────────────────────────────────────────────────┐   │
│ │  Irregular verbs list      [ New ]      [ off ]   ▶   ✎   ×  │   │
│ │  Created 02-11-2026                                          │   │
│ └──────────────────────────────────────────────────────────────┘   │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Breadcrumbs** | `Home` › `Categories` › `Category: {name}` › `Topic: {name}`, above the title |
| **Back to Topics** | Outline button → Category detail |
| **+ Add card** | Primary button → Card constructor page (`…/entities/new`, §7.1) |
| **Search** | Field above the list (`ListSearchInput`) |
| Card row | Title links to the Card constructor (`…/entities/$entityId`). Meta line: `Created {date}`, then `· Revised {when}` after the first answer (dates as d-MM-yyyy; `when` is relative: today, yesterday, 3 days ago, 1 month ago) |
| **Memory chip** | New; Learning with three dots (the step, 0 to 2, is read as text); Memorized with a tick. Before the visibility switch |
| **Visibility switch** | "Included in revision" when on, "Not included in revision" when off. When off, the row is dashed (hidden) |
| Markers | Dots for Needs edit and To remove; a grey dot when hidden |
| **Play** | `/player?entityId=…` (a pack of one card) |
| **Edit** | Pencil button → Card constructor page |
| **Remove** | Trash button; opens a confirmation |
| **Tip panel** | Under the breadcrumbs and title row, above the search and the list (§2.2), while it applies |

---

### 6.1 Topic detail — empty state

```
┌────────────────────────────── 1024px ──────────────────────────────┐
│  RemindMe                      [ UA | ENG ]  [User menu ▾]         │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│  Home › Categories › Category: English › Topic: Verbs              │
│  Verbs                                                             │
│                                                                    │
│                    ┌─────────────────────┐                         │
│                    │   (card icon)       │                         │
│                    │                     │                         │
│                    │  No cards yet       │                         │
│                    │                     │                         │
│                    │  [ + Add card ]     │                         │
│                    └─────────────────────┘                         │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

The tip panel (§2.2) sits above the prompt, which has no description line: its title and **+ Add card** are all it shows.

---

## 7. Card constructor

The Card constructor is a full page with two panels: the content on the left and the block templates on the right. It opens from **+ Add card** (`…/entities/new`) and from **Edit** on a card row (`…/entities/$entityId`). The modal in §7.2 is not built yet.

The first card opens at `/cards/new`, with no category or topic in the URL. It is the same page: a category or topic shows as plain text in the breadcrumb until it exists, a line above the panels says where the card will be saved, and **Save** creates the category and topic together with the card when they are missing ([PRODUCT.md §3.3](PRODUCT.md)).

### 7.1 Full page — `/categories/…/topics/…/entities/new` or `…/$entityId`

Uses the app header and `PageContainer`.

**Header row:** the breadcrumb trail (`Home` › `Category: {name}` › `Topic: {name}` › `Card: {title}`, title as typed) on the left, and **Back** (outline) and **Save** (green) on the right of the same row. **Save** is disabled until the form has changes and at least one block; on success it returns to Topic detail. **Back** returns to Topic detail and asks to discard first when there are unsaved changes.

While a first-run tip applies (§2.2), a tip panel sits under the header row, above the Term field and the **Add a block** panel.

```
┌─ 1024px ───────────────────────────────────────────────────────────────┐
│ Home › … › Topic: Verbs › Card: Present Simple       [ Back ] [ Save ] │
├────────────────────────────────────────────────────────────────────────┤
│ ┌─ Content ────────────────────────────────┐ ┌─ Templates ───────────┐ │
│ │ Term                     Visible at once │ │ Included in revision  │ │
│ │ [ Present Simple ]                       │ │ [ on ]                │ │
│ │ The term only. Keep the definition or    │ │                       │ │
│ │ fact out of the title.                   │ │ Term first            │ │
│ │                                          │ │ [ on ]                │ │
│ │ Definition or fact                       │ │ Revision shows the    │ │
│ │ Hidden until you press “Show answer”     │ │ term first and hides  │ │
│ │                                          │ │ the rest until        │ │
│ │ Text block                               │ │ “Show answer”         │ │
│ │ (TipTap rich text)                       │ │ ───────────────────── │ │
│ │                                          │ │ Add a block           │ │
│ │ Code block                               │ │ Blocks hold the       │ │
│ │ (CodeMirror, JavaScript / TypeScript)    │ │ definition or a fact. │ │
│ │                                          │ │ [ Text ]              │ │
│ │                                          │ │ [ Code ]              │ │
│ │                                          │ │ [ List ]              │ │
│ │                                          │ │ [ Link ]              │ │
│ │                                          │ │                       │ │
│ │                                          │ │ Blocks 2 / 20         │ │
│ │                                          │ │ ▓▓▓▓▓▓▓▓░░░░░░░░░░░░░ │ │
│ │                                          │ │                       │ │
│ │                                          │ │ [ Preview ]           │ │
│ └──────────────────────────────────────────┘ └───────────────────────┘ │
│                                                                        │
│  [ Delete this card ]                                                  │
└────────────────────────────────────────────────────────────────────────┘
```

| Panel | Contents |
|-------|----------|
| **Left — Content** | **Term** field (the card's title; required, up to 75 symbols), with "Visible at once" on its label row and the hint "The term only. Keep the definition or fact out of the title." under it. In edit mode the marker toggle (Needs edit / To remove) sits beside the field. Then the heading **Definition or fact** with the hint "Hidden until you press “Show answer”" (or "Visible at once" when the switch is off), and the blocks in order |
| **Right — Templates** | In edit mode: **Included in revision** switch. Then the **Term first** switch with its text ("Revision shows the term first and hides the rest until “Show answer”", or "Visible at once" when off) and a divider. Then **Add a block** with the hint "Blocks hold the definition or a fact.", the four templates, a divider, the **N / 20** block counter with a thin bar, and in edit mode a **Preview** button (light blue) |

The panel is a plain surface. Each template is a button with a coloured icon tile (Text grey, Code lavender, List green, Link blue; Image is hidden in the MVP, though existing image blocks still open and save), its name and a one-line description. A hovered or focused template gets a stronger border, a white background, a shadow and a + icon.

| Template | Block editor (left column, after insert) |
|----------|------------------------------------------|
| **Text** | TipTap rich text editor |
| **Code** | `@uiw/react-codemirror` editor + language selector (JavaScript, TypeScript); optional **Blured by default** (see §7.5) |
| **Image** | Custom `ImageBlockEditor` (unchanged, §7.4) |
| **List** | Rows: left + right columns; **+** adds row (see §7.3) |
| **Link** | Title (optional) + URL (required) inputs (see §7.6) |

| Interaction | Behavior |
|-------------|----------|
| **Hover template** | A dashed placeholder appears after the last block, with the block's icon, "A {type} block will be added here" and a grey skeleton of that type. |
| **Click template** | Adds a block of that type at the end; the placeholder becomes its editor |
| `≡` | Drag handle, reorders blocks |
| `×` | Removes the block |
| **Delete this card** | Edit mode only, below the form; asks for confirmation |

Templates are disabled when the card already has **20 blocks** (Title excluded); the panel then shows "Maximum 20 blocks reached".

---

### 7.2 Card constructor modal (from Topic detail)

**Not built yet:** cards open the full page (§7.1) instead. The layout below is the planned modal: same two-panel layout inside a large dialog. Modal width ≈ **960px** (fits inside 1024px column with margin).

```
┌──────────────────────────── viewport ────────────────────────────────┐
│ ░░░░░░░░░░░░░░░░░░░░░░░░░ backdrop ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
│ ░░░  ┌────────────────────── ~960px ──────────────────────────┐ ░░ │
│ ░░░  │  New card                                           [×]  │ ░░ │
│ ░░░  ├────────────────────────────┬─────────────────────────────┤ ░░ │
│ ░░░  │  Content                   │  Templates                  │ ░░ │
│ ░░░  │  (same as §7.1 left)       │  (same as §7.1 right)       │ ░░ │
│ ░░░  │                            │                             │ ░░ │
│ ░░░  ├────────────────────────────┴─────────────────────────────┤ ░░ │
│ ░░░  │                        [ Cancel ]  [ Save ]               │ ░░ │
│ ░░░  └───────────────────────────────────────────────────────────┘ ░░ │
│ ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ │
└──────────────────────────────────────────────────────────────────────┘
```

On small viewports (post-MVP), the modal may stack preview above editor. MVP fixed width keeps side-by-side panels.

---

### 7.3 Constructor block — List type (detail)

One List block in the left column, expanded:

```
┌─ List ─────────────────────────────────────────────── [≡] [×] ─┐
│                                                                 │
│  ┌──────────────────────┐    ┌──────────────────────┐           │
│  │ left                 │    │ right                │  [×]    │
│  └──────────────────────┘    └──────────────────────┘           │
│  ┌──────────────────────┐    ┌──────────────────────┐           │
│  │ another              │    │ pair                 │  [×]    │
│  └──────────────────────┘    └──────────────────────┘           │
│                                                                 │
│  [ + Add row ]                                                  │
│                                                                 │
│  ☐ Blur right side by default                                   │
└─────────────────────────────────────────────────────────────────┘
```

**+ Add row** adds a row inside this List block only (not a new top-level block).

---

### 7.4 Constructor block — Image type (detail)

One Image block in the left column.

**Empty state** — no image selected yet:

```
┌─ Image ────────────────────────────────────────────── [≡] [×] ─┐
│                                                                 │
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐ │
│  │                                                             │ │
│  │              [ Choose image ]   (or drag and drop)          │ │
│  │                                                             │ │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘ │
└─────────────────────────────────────────────────────────────────┘
```

**With image** — uploaded image shown inside the container:

```
┌─ Image ────────────────────────────────────────────── [≡] [×] ─┐
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐ │
│  │                                                             │ │
│  │                    [ image preview ]                   [×]  │ │
│  │                                                             │ │
│  └─────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

| Interaction | Behavior |
|-------------|----------|
| **Choose image** | Opens native file picker; accepts image mime types |
| **Drag and drop** | Drop onto the dashed container; same upload flow as file picker |
| **Upload** | Calls `POST /media/upload`; on success, preview renders inside the container |
| **Remove** (`[×]` on preview) | Clears the image and returns to empty state; user can upload again |

---

### 7.5 Constructor block — Code type (detail)

One Code block in the left column, expanded:

```
┌─ Code ─────────────────────────────────────────────── [≡] [×] ─┐
│                                                                 │
│  [ JavaScript ▼ ]                                               │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ [CodeMirror — JS / TS]                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ☐ Blured by default                                            │
└─────────────────────────────────────────────────────────────────┘
```

**Blured by default** blurs the snippet in preview until the user clicks/taps to reveal. In the Player it applies only when **Term first** is off.

---

### 7.6 Constructor block — Link type (detail)

One Link block in the left column (same white panel as other blocks):

```
┌─ Link ─────────────────────────────────────────────── [≡] [×] ─┐
│                                                                 │
│  Title (max 75 symbols)                                         │
│  [ Link title                                               ]   │
│  URL *                                                          │
│  [ https://example.com                                      ]   │
└─────────────────────────────────────────────────────────────────┘
```

Preview / Player rendering: a blue panel with an icon tile, the title (only when set), the URL and an arrow on the right.

```
┌────────────────────────────────────────────────────────────┐
│  (link) React docs                                      ↗  │
│        https://react.dev/reference/react                   │
└────────────────────────────────────────────────────────────┘
```

Title is optional (hidden when empty). The whole panel is a link: it opens the URL in a new tab (`target="_blank"`, `rel="noopener noreferrer"`).

---

## 8. Player — `/player`

Revision page. Shows one card at a time as a read-only preview. The Player has its own top bar (Revision heading, drops-today chip, daily timer and Stop) and no app header; the card's top row shows a muted Category › Topic line and the marker toggle. On a recall card the blocks stay hidden until **Show answer** is pressed. It is an immersive revision mode, so it has no footer (§2.3).

### 8.1 Active session

Answer open, or a card without recall:

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  Revision   (drop) 4 drops today   (◔) 12:40 of 30 min   [ Stop ]  │
├────────────────────────────────────────────────────────────────────┤
│  2 of 3                                       1 left in this pack  │
│  ██████████████████ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ ░░░░░░░░░░░░░░░░░░              │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                                                              │  │
│  │  Category › Topic                ● Needs edit   ● To remove  │  │
│  │                                                              │  │
│  │  Present Simple — usage                                      │  │
│  │                                                              │  │
│  │  Use for habits, facts and general truths.                   │  │
│  │                                                              │  │
│  │  I work       every day                                      │  │
│  │  She works    in London                                      │  │
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│                 [ Not yet ]        [ I remember ]                  │
│                      1 not yet, 2 I remember                       │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

Answer hidden (recall card: **Term first** on and at least one block):

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  Revision   (drop) 4 drops today   (◔) 12:40 of 30 min   [ Stop ]  │
├────────────────────────────────────────────────────────────────────┤
│  2 of 3                                       1 left in this pack  │
│  ██████████████████ ▓▓▓▓▓▓▓▓▓▓▓▓▓▓ ░░░░░░░░░░░░░░░░░░              │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │                                                              │  │
│  │  Category › Topic                ● Needs edit   ● To remove  │  │
│  │                                                              │  │
│  │  Present Simple — usage                                      │  │
│  │                                                              │  │
│  │  ┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐  │  │
│  │  ┆                 Try to recall it first                 ┆  │  │
│  │  ┆                    [ Show answer ]                     ┆  │  │
│  │  ┆                     or press Space                     ┆  │  │
│  │  └╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘  │  │
│  │                                                              │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                    │
│             [ Not yet ]        [ I remember ]   (off)              │
│             The buttons work once you see the answer.              │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **Timer** | Pill with a blue progress ring: Player time today against the 30-minute daily goal. Shows `--:--` until today's total has loaded |
| **Drops chip** | Pill left of the timer with a droplet icon: "{earned} drops today" (the cards recalled today). Hidden until the score has loaded |
| **Stop** | Top bar, soft coral (`stop`) button. Leaves the Player for the page it was opened from or, when there is none, Home for the `all` scope and Categories for the others; does not change the counters for the current card |
| **Tip panel** | Green "How revision works" panel (Tip 3) above the progress bar. Shown only on the first Player visit, while a card is on screen; see [PLAYER.md §7.2](PLAYER.md) |
| **Progress** | Under the top bar, while a pack plays: `{completed} of {total}` and `{left} left in this pack`. One segment per card: done (accent), current (soft coral), upcoming (grey) |
| **Card** | 24px radius, soft shadow. Top row: muted `Category › Topic` line on the left, marker toggle (Needs edit / To remove) on the right. Then the title in Figtree 40px and the blocks. A marker change does not advance |
| **Recall panel** | Replaces the blocks on a recall card (**Term first** on, at least one block) until the answer is open. Dashed blue panel with a lightbulb icon, the title "Try to recall it first", a short line, a **Show answer** button (solid blue `reveal`) and the hint "or press Space" with a key chip. The ring is on **Show answer** while Tip 3 is open |
| **I remember** | Green `positive` button (right), 52px tall, at least 200px wide. Increments `revised_count`; on the card's first answer of the local day it also counts one recalled card (one drop); advances to the next card in the pack. Off while the answer is hidden |
| **Not yet** | Light blue `secondary` button (left), 52px tall, at least 160px wide. Increments `skipped_count`; gives no drop and takes none away; ends the card's series of **I remember** answers; the card is due tomorrow; advances to the next card in the pack. Off while the answer is hidden |
| **Keyboard** | While the answer is hidden, `Space` opens it (not when focus is on a button or link); `1` and `2` do nothing. When it is open, `1` = Not yet and `2` = I remember. The hint line under the buttons reads "1 not yet, 2 I remember", with the digits as key chips; while the answer is hidden it reads "The buttons work once you see the answer." Once it is open, a card already answered today reads "You already answered this card today. It can give a new drop tomorrow." instead of the digits. Ignored while typing in a field, with Ctrl, Cmd, Alt or Shift held, on key repeat, while an update is saving, and when no pack is playing |
| **In-memory next** | The next card is already in the client pack queue: no extra request while playing |

Block previews on the card (same render as the constructor preview):

- **Text:** 18px body text; inline code and highlights use a soft paper chip.
- **Code:** lavender panel. The header shows the language on the left and, while blurred, "Hidden until you reveal it" on the right. When blurred by default, a white **Show code** pill sits over the code. The reveal is one-way. In the Player the blur applies only when **Term first** is off; on a recall card the code shows at once when the answer is open.
- **List:** two-column table with thin dividers and no header row. With **Blur right side by default** on, the right column is blurred until the user clicks/taps it. In the Player that applies only when **Term first** is off; on a recall card the right column shows at once when the answer is open.
- **Link:** blue panel (§7.6).
- **Image:** unchanged (§7.4).

Search params (one required): `categoryId`, `topicId`, or `entityId`.

### 8.2 Pack finished / depleted

**Pack finished** — this dialog appears when the last card in the pack is Done or Skipped. It shows two numbers: the cards answered **I remember** and the cards answered **Not yet**. It has no close button; the user stays on `/player` until a button is pressed.

```
┌─ 1024px ───────────────────────────────────────────────────────────┐
│  Revision   (drop) 4 drops today   (◔) 12:40 of 30 min   [ Stop ]  │
├────────────────────────────────────────────────────────────────────┤
│                                                                    │
│                                                                    │
│           ┌────────────────────────────────────────────┐           │
│           │                                            │           │
│           │ Pack finished                              │           │
│           │                                            │           │
│           │ ┌──────────────────┐  ┌──────────────────┐ │           │
│           │ │ 2                │  │ 1                │ │           │
│           │ │ I remember       │  │ Not yet          │ │           │
│           │ └──────────────────┘  └──────────────────┘ │           │
│           │                                            │           │
│           │ “Not yet” cards come back tomorrow.        │           │
│           │                                            │           │
│           │ [ Stop for today ]   [ → Next pack ]       │           │
│           │                                            │           │
│           └────────────────────────────────────────────┘           │
│                                                                    │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
```

| Element | Behavior |
|---------|----------|
| **I remember** and **Not yet** tiles | Green and blue; each shows how many cards in this pack were answered that way |
| **“Not yet” line** | Under the tiles, only when at least one card was answered **Not yet**: “Not yet” cards come back tomorrow. |
| **Stop for today** | Outline button; leaves the Player, like **Stop** |
| **Next pack** | Green button with an arrow; fetches another pack (round reset if the scope was fully shown). It has the focus when the dialog opens, so a stray Space does not leave the Player |
| **Stop** | Still available in the top bar |

**Depleted** — "Nothing to revise" panel, shown when the scope has no eligible cards (on open, or after a failed round reset). Its only button is **Go to Home**.

**Loading and error** — "Loading revision pack…" with a spinner; on failure, "Unable to load a revision pack." with **Try again**.

---

## 9. Confirm dialogs (shared pattern)

Used for destructive actions: delete category, delete topic, remove card. The confirm button is **Remove** in all three; the dialog title names the action.

```
        ┌─────────────────────────────────────────┐
        │  Delete category?                  [×]  │
        ├─────────────────────────────────────────┤
        │                                         │
        │  This cannot be undone.                 │
        │                                         │
        │              [ Cancel ]  [ Remove ]     │
        └─────────────────────────────────────────┘
```

---

## 10. Page → route map

| Wireframe | Route | Layout |
|-----------|-------|--------|
| Sign in, create account, forgot password, check your email (dialog on Home, §3.1) | `/?auth=login`, `/?auth=register`, `/?auth=forgot`, `/?auth=check-email` (legacy `/?login=true` and `/auth/login` map to `?auth=login`) | Dialog on Home |
| Reset password (§3.2) | `/auth/reset-password?token=` | Auth |
| Verify email (§3.3) | `/auth/verify-email?token=` | Auth |
| Confirm email change (§3.4) | `/auth/confirm-email-change?token=` | Auth |
| Home | `/` | App |
| Category detail | `/categories/$categoryId` | App |
| Topic detail | `/categories/$categoryId/topics/$topicId` | App |
| Account settings: Profile (§4b) | `/account` | App |
| Account settings: Password & security (§4b) | `/account/security` | App |
| Account settings: Delete account (§4b) | `/account/delete` | App |
| Send feedback (§4c) | `/feedback` (`?type=idea` \| `bug` \| `other`, `&from=…`) | App |
| Administration › Feedback (§4d) | `/account/admin/feedback`, `/account/admin/feedback/$feedbackId` | App |
| About (§4e) | `/about` | App |
| How it works (§4g) | `/how-it-works` | App |
| Page not found (§4f) | Any address no route matches | App |
| Player | `/player` (`?categoryId` \| `?topicId` \| `?entityId` \| `?scope=all`) | Own top bar, no app header |
| Card constructor (full page) | `/categories/…/topics/…/entities/new` or `…/$entityId` | App |
| Card constructor (modal, not built) | — (§7.2) | Dialog |
| Add category popover | — (overlay on Categories) | Popover |
| Add topic popover | — (overlay on Category detail) | Popover |

---

## 11. Implementation checklist

When building UI, wire layouts to these components (see [ARCHITECTURE.md §6.2](ARCHITECTURE.md)):

| Component | Role |
|-----------|------|
| `PageContainer` | 1024px centered wrapper (`components/layout/PageContainer.tsx`) |
| `AuthLayout` | Full-viewport centering for auth panel |
| `AppHeader` | Header: logo, today's Player time (logged in), the language switcher, and the user menu or **Log in** |
| `SiteFooter` | The footer on every page except the Player: logo and tagline, Product and Help links, the version line and the **Found a bug?** pill (`components/layout/SiteFooter.tsx`, rendered in `routes/__root.tsx`, which leaves it out on the Player) |
| `FoundBugButton` | The **Found a bug?** pill, used by `SiteFooter` (`components/layout/FoundBugButton.tsx`) |
| `AppBreadcrumbs` | Shared shadcn breadcrumb trail — import on every app-layout page, placed above the title |
| `PlayButton` | Icon-only play action on category, topic, and card list rows → `/player` with scope search param |
| `ListRow` | Row for the Categories, Topics and Cards lists (`components/shared/ListRow.tsx`) |
| `components/brand/` | Logo, sun glow and tree or drop illustrations for the header and Home |

Suggested Tailwind on app shell outer wrapper:

```tsx
<div className="min-h-screen">
  <AppHeader />
  <PageContainer>{/* page */}</PageContainer>
</div>
```

The wrapper sets no background: the paper colour comes from `body`, and an opaque wrapper would hide the sun glow ([TECH_STACK.md §10](TECH_STACK.md)).

---

## 12. Related documents

| Document | Covers |
|----------|--------|
| [PRODUCT.md](PRODUCT.md) | Flows, business rules, card block types |
| [PLAYER.md](PLAYER.md) | How the Player deals packs, Done/Skip, and round reset |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Routes, feature folders, layout components |
| [TECH_STACK.md](TECH_STACK.md) | Tailwind, shadcn/ui, TanStack Router |

---

## Changelog

| Date | Change |
|------|--------|
| 2026-12-31 | How it works page (`/how-it-works`, §4g) for guests and signed-in users: five pictures and a closing block. The footer's **How it works** link opens it for both, and is plain current-page text on it (§2.3) |
| 2026-12-31 | Page not found (§4f): any address no route matches shows the 404 page to guests and signed-in users alike, with the address kept; a guest is no longer sent to sign in for such an address. **Go to Home** opens `/`; the feedback line opens Send feedback with Bug selected and the address as `from` |
| 2026-12-31 | About page (`/about`, §4e), opened from the footer's **About** link, which is a link now |
| 2026-12-31 | Footer on every page except the Player (§2.3, §4, §8): one footer table replaces the one-line footer and the guest footer. For a guest **How it works** leads to the steps on Home from any page; for a signed-in user it is not a link yet. On the Send feedback page **Send feedback** is plain text |
| 2026-12-31 | Guest Home (§4): a two-column hero with the example card on the right, three steps with pictures per language, a dark sign-up block at the foot, and the guest footer (§2.3) on that page only; every other page keeps the one-line footer |
| 2026-12-31 | Card rows show the memory chip (New, Learning with dots, Memorized) and the "Revised {when}" meta line instead of `N revised` and "Edited"; category and topic rows show the memory meter instead of the completion percentage; Home after the Player was opened shows the memory bar in the tree panel (§4) |
| 2026-12-30 | Home after the first card, before the Player was opened (§4): the tree panel with the first-recall line, **Revise my cards** above a green **Open my categories**, and no charts. The header timer appears only once the user has a card and has opened the Player (§2) |
| 2026-12-30 | Home before the first card (§4): an example card with a subject switch and **Create my first card** replace the tree panel, the library counts and the charts |
| 2026-12-30 | Player recall mode: with **Term first** on, a card with blocks shows its title and a **Show answer** panel until the answer opens (§8.1). Keys `1` and `2` replace `D` and `S`; the marker toggle moves to the breadcrumb row; focus moves to the first block when the answer opens |
| 2026-12-21 | Account settings splits into one page per nav item: Profile (`/account`), Password & security (`/account/security`) and Delete account (`/account/delete`), sharing one frame. The nav drops the unbuilt Sessions, Revision, Notifications, Appearance and Your data items (§4b, §10) |
| 2026-12-20 | Send feedback page (§4c), shared footer with the version and the **Found a bug?** pill (§2.3), and Administration › Feedback with filters, paging, read / unread and reply by email (§4d) |
| 2026-12-05 | Password & security panel on Account settings (§4b): change password, a Forgot it? reset link and a strength meter. Eye toggle on the Sign in and Create account password fields (§3.1) |
| 2026-12-04 | Delete account panel and confirmation dialog on Account settings (§4b) |
| 2026-12-04 | Account settings (`/account`) with the Profile and Change email panels, the user menu items, and the confirm-email-change page (§2, §3.4, §4b) |
| 2026-11-23 | Redesign: Home (guest and logged in), list pages on the shared `ListRow`, Constructor and Player match the shipped design; Add topic is a popover; the Player has its own top bar |
| 2026-08-31 | Code template: **Blured by default** checkbox below the editor (§7.1, §7.5) |
| 2026-08-18 | Player pack progress bar; batch-complete modal (Next 10 / Home); depleted empty state |
| 2026-07-13 | Card list rows show gray `{revised_count} revised` label before Play button |
| 2026-07-13 | Add Player wireframe (`/player`); Play button on category, topic, and card list rows; completion state |
| 2026-07-13 | List row actions use icon-only buttons (pencil / trash) with `aria-label` text — not visible labels |
| 2026-07-13 | Categories, Topics, and Cards list rows use inline action buttons — not dropdown menus |
| 2026-07-13 | Add `AppBreadcrumbs` (shadcn) under page titles on all app-layout pages; label format `Home` › `Category: …` › `Topic: …`; replace back links |
| 2026-07-13 | Initial wireframes — MVP 1024px fixed layout, all v1 pages and overlays |
| 2026-07-13 | Text template: TipTap rich text editor |
| 2026-07-13 | Code template: `@uiw/react-codemirror` (JavaScript + TypeScript) |
| 2026-07-13 | Image template: custom `ImageBlockEditor` — file picker + drag-drop; preview with remove |
| 2026-10-23 | Link template: optional title + required URL; preview/Player opens URL in new tab with external-link icon (§7.6) |
