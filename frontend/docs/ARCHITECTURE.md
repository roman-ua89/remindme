# RemindMe — Frontend architecture

How the frontend is built: the stack and why each library is here, where each kind of state lives, how the code is laid out, and what is special about each feature. Product behaviour is in [PRODUCT.md](PRODUCT.md); the Player's pack, keys and timer rules are in [PLAYER.md](PLAYER.md). Sign-in flow: [auth.md](../../docs/auth.md). Tables and fields: [DATA.md](../../backend/docs/DATA.md). Commands and repo-wide conventions: [CLAUDE.md](../../CLAUDE.md). The decisions behind these choices are in [decisions/frontend.md](../../docs/agile/decisions/frontend.md); open traps are in [known-issues/frontend.md](../../docs/agile/known-issues/frontend.md).

If this document and the code disagree, the code is right; fix the document. In code a card is an `entity` (`features/entities`, `entities.*` keys); user-facing text says "card".

## Stack and why

| Layer | Choice | Why it is here |
|---|---|---|
| App | React 19 and Vite single-page app, TypeScript strict | No SSR in v1; the API is a separate Express app |
| Routing | TanStack Router, file-based | URLs come from `src/routes/`; typed params and search params; `beforeLoad` guards |
| Server state | TanStack Query v5 | Owns everything the backend stores; rules in "Server state and cache" below |
| Client state | URL params, react-hook-form, React state, i18next | One owner per kind; no global client-state library (see the decisions file) |
| HTTP | Axios | One instance with `withCredentials`, so the httpOnly auth cookie is sent; errors normalized |
| Forms | react-hook-form and Zod (`zodResolver`) | The same Zod schemas as the API contracts; types from `z.infer` |
| UI | shadcn/ui on Base UI (`@base-ui/react`) | Components are copied into the repo and owned; no second component library |
| Styling | Tailwind v4 | Colours, radius and shadows are CSS variables in `index.css`, exposed as utilities |
| Icons | Lucide (`lucide-react`) | shadcn's default set; imported by name |
| Rich text | TipTap (headless ProseMirror) | Card Text blocks; the toolbar is our own shadcn buttons |
| Code | CodeMirror 6 through `@uiw/react-codemirror` | Card Code blocks; headless, so the language select and chrome are ours |
| Dates | date-fns | Named imports; the only date library |
| Translations | i18next and react-i18next | Typed keys from the English file; Ukrainian is the default |
| Toasts | Sonner | Mutation feedback through `toastApiError` |
| Charts | shadcn chart on Recharts | Home activity chart and Player time chart |
| Drag and drop | dnd-kit | Reordering a card's blocks, with pointer and keyboard sensors |
| Passwords | `@zxcvbn-ts/language-common` | Refuses common passwords; the list loads on first use |
| Lint and format | ESLint (flat config) and Prettier | Checked by `npm run ci` |

Versions: pin major versions; upgrade React and TanStack on a deliberate cadence, and run the tests after a major upgrade.

## Structure and import boundaries

The frontend uses a hybrid layout. Domain code lives in `features/<domain>/`: each feature owns its API calls, query hooks, forms and components. Infrastructure lives in `lib/`. Routes map URLs to pages and hold no business logic. Shared UI starts inside a feature and moves to `components/shared/` only when a second feature needs it. Path aliases `@/` and `#/` both map to `src/` (`frontend/tsconfig.json`).

| Folder (`frontend/src/`) | Holds |
|---|---|
| `routes/` | File-based routes. `routeTree.gen.ts` is generated and never edited; `npm run generate-routes` regenerates it. Guards, search-param validation, then one page component. No Axios, form schemas or page markup |
| `features/<domain>/` | One product area |
| `components/ui/` | shadcn source; imports only `lib/utils` |
| `components/layout/` | Header, footer, page container, auth layout |
| `components/shared/` | Cross-feature pieces, promoted on second use |
| `components/brand/` | Logo, sun glow, tree illustration, drop and watering-can icons |
| `lib/` | API client, query client and keys, auth helpers, TipTap and CodeMirror setup, generic hooks |
| `i18n/` | i18next setup, locale files, translation helpers |

Feature conventions:

- `api.ts` holds pure Axios functions typed with contract types. No hooks.
- `queries/` holds one exported hook per file, in kebab-case (`use-create-category.ts` exports `useCreateCategory`). Hooks call `api.ts` from `queryFn` or `mutationFn`, take keys from `lib/query-keys.ts`, and invalidate the narrowest keys in `onSuccess`.
- `schemas.ts` exists only where a form does. `types.ts` re-exports contract types from the subpath (`@remindme/contracts/<domain>`), not a barrel, so each feature imports only its own domain.
- `hooks/` holds other hooks of one feature. `utils/` holds pure functions, tested by a `.test.ts` beside them.
- A hook with no feature logic (`lib/use-list-search.ts`) lives in `lib/`.

| From | May import |
|---|---|
| `routes/` | `features/`, `components/`, `lib/` |
| `features/<a>/` | `@remindme/contracts/*`, `components/`, `lib/`, and another feature's exports sparingly (prefer the types that feature exports) |
| `components/shared/` | `components/ui/`, `lib/` |
| `components/layout/` | `components/ui/`, `lib/`, and the features that `AppHeader` shows (auth, language, Player) |
| `components/ui/` | `lib/utils` and other `components/ui/` files |
| `lib/` | Never `features/` or `routes/`; contract types only for the error shape (`common/errors`) and the query-key types (`common/pagination`, `feedback`) |

Anti-patterns: Axios calls in components, routes or utils; several hooks in one file; hand-written DTO interfaces where a contract type exists; page components defined inside route files; `components/ui/` importing features or query hooks; copying list data into client state (the query cache is the source of truth).

## Routes

- Each file under `src/routes/` is a URL. Folders and files prefixed with `_` are pathless layouts. `__root.tsx` holds the providers and the global 404 component.
- Guards: `__root.tsx` fetches the current user (`fetchQuery`) before it checks the auth redirect. An unknown address throws `notFound()` before that check, so a guest sees the 404 page instead of a sign-in redirect. `getAuthRedirect` (`lib/auth.ts`) sends a guest on any non-public page to `/?auth=login`. `_app/route.tsx` requires a signed-in user.
- Public paths (`PUBLIC_PATHNAMES`): `/`, `/feedback`, `/about`, `/how-it-works`, `/auth/verify-email`, `/auth/reset-password`, `/auth/confirm-email-change`.
- No route has a loader. Pages read data through Query hooks inside components. The only prefetch is the current-user fetch in `__root`.
- Search params carry shareable state: `?page=` on list pages (`lib/list-page-search.ts`); `?auth=` picks the view of the one auth dialog on Home; `/player` takes exactly one of `categoryId`, `topicId`, `entityId` or `scope=all` (plus `preview` and `returnTo`); any other count fails the search validation, so the route shows an error, not a redirect; `/feedback` takes `type` and `from`. Card-list search text is not in the URL.
- `/auth/login` is a legacy address that redirects to `/?auth=login`. Category creation is a popover on `/categories`; it has no route.
- `main.tsx` sets `defaultPreload: 'intent'`, `scrollRestoration: true` and `notFoundMode: 'root'`, so the 404 page renders outside the app layout.

## State ownership

| Kind of state | Owner |
|---|---|
| Everything the backend stores: categories, topics, cards, the user, stats, activity | TanStack Query |
| Page of a list, auth view, Player scope, feedback type | URL search params, validated in the route |
| List search text | Local state in `useListSearch`; Clean and a refresh clear it |
| Card draft (Term and blocks) | react-hook-form in `EntityConstructorForm` |
| Player pack and the cards shown this round | `PlayerPage` state (`utils/session.ts`); no cache and no server session |
| Interface language | i18next; for a signed-in user the saved value comes from the current-user query |
| Dialogs, popovers and other transient UI | Local `useState` |
| "Got it" flags for tips | `sessionStorage`, per user, read with `useSyncExternalStore` |
| Sign-in | The httpOnly cookie; the current-user query says who is signed in |

Do not keep form drafts outside react-hook-form unless offline or editing needs it. Components never call Axios.

## Auth in the client

The JWT lives in an httpOnly cookie. The client sends credentials and keeps no token in `localStorage`. The full flow is in [auth.md](../../docs/auth.md). The client rules:

- The current-user query is the guard's source: a guest is `null`.
- `clearSessionQueries` sets the current user to `null` and removes every other query. Login, both logouts, password reset, account deletion and an ended session all call it, so one account's data never shows for another.
- A 401 outside `/auth` ends the session (`utils/session-ended.ts`): the tab becomes a guest, one toast opens (id `session-ended`), and the sign-in view opens. Signed-in requests under `/auth` (`PATCH /auth/me`, `/auth/me/settings`, `/auth/me/email-change…`, `/auth/me/password`) count too. `toastApiError` stays silent for this case.
- The common-password list loads on first use (`features/auth/utils/common-password.ts`). The check fails open, and the API checks the same list.

## Server state and cache

### API client and keys

- `lib/api-client.ts` is the single Axios instance. Its base URL is `VITE_API_URL`, or the relative `/api/v1`, which the Vite proxy forwards in development. Every request sends `X-Timezone`, so the backend buckets Done and Skip into the user's local day.
- Errors become `ApiClientError` with `statusCode`, `code`, `messageKey` and `fieldErrors`.
- Query keys come only from `lib/query-keys.ts`. Keys nest (categories contain topics, topics contain cards), so invalidating a parent refetches its children; invalidate the narrowest key that is correct. To refetch only lists, append `'list'`, as topic visibility does.

### Defaults and exceptions

`lib/query-client.ts`: queries do not retry, stay fresh for 60 seconds and do not refetch on window focus; mutations do not retry.

| Data | Setting |
|---|---|
| Category and topic lists | `staleTime: 0` |
| Library stats (`/stats/library`) | 1 day; 30 seconds, with refetch on focus, while onboarding is pending |
| Score (`/activity/score`) and today's activity | Refetch on every mount |
| Daily activity (Home chart) | 1 day; keeps the previous month while the next one loads |
| Card list | Keeps the previous page while the next one loads |
| First-card target (`GET /entities/first`) | `staleTime: 0` and `gcTime: 0`: read on every visit to `/cards/new` |
| Admin overview | 5 minutes |

### Invalidation after mutations

| Mutation | Invalidates |
|---|---|
| Any card create | Stats are bumped first (`refresh-after-entity-created.ts`), then cards, the topic detail, categories and stats |
| Card update | Cards (list and detail) and the topic detail; not stats |
| Card delete | Cards, the topic detail, categories and stats |
| Topic visibility | Cards, topic lists, the topic detail, category lists and stats, because one change rewrites every card's visibility |
| Category delete | Categories and stats; removes the category's detail from the cache |
| Done or Skip (Player) | Cards, the topic detail, the category's topic lists, categories and activity. Stats are marked stale with `refetchType: 'none'`, so they refetch on the next visit rather than now |
| Mark feedback read or unread | Admin feedback lists and the unread count |

The card-create stats bump updates the cache at once. The visibility switch and the marker toggle update at once too (`useOptimistic`) and roll back when the save fails. Done and Skip wait for the server. `PlayerPage` sets `playerOpened` in the cache before it posts `POST /player/opened`.

### Pagination

- Categories, topics and cards are paged by offset. Pages come from `?page=` (the card list reads `page` too). The default page size is 12.
- `ListPagination` hides itself when there is one page or fewer. The card list's page-clamp effect moves to the last page when results shrink (after a delete or a search).

## Forms

- react-hook-form with `zodResolver`. Schemas live in `features/<x>/schemas.ts`, never in components. Types come from `z.infer`.
- Request schemas come from the contracts when the payload matches (`createCategorySchema`). Client-only fields are added on top: `confirmPassword` on register and reset, and the feedback email, which only guests fill in.
- The card constructor's save payload is parsed by a local `saveEntitySchema` in `features/entities/schemas.ts`. It is a copy of the contract's `saveEntitySchema`, not a re-export, so a limit change must be made in both places.
- Messages in form schemas are translation keys (`entities.validation.*`, `feedback.validation.*`). Contract messages are English. When a contract limit changes, copy the limit and its message to the form schema.
- Every registered input shows its error through `components/shared/FieldError.tsx`, which translates the message. The Term field does the same inline. There is no shadcn `Form` wrapper.
- API field errors go to `setError` on the matching field. Errors with a `messageKey` are translated by `translateApiMessage`; request-validation errors have no key and stay English.
- TipTap, CodeMirror and the image uploader are wired with `Controller`.
- Edit forms reset only when the card changes. The key is the card id plus `editedAt` (or `createdAt`), so a refetch that changes nothing keeps unsaved edits.
- Back with unsaved changes opens a discard dialog. Delete uses AlertDialog.

## Card constructor and block editors

In code a card is an `entity`; the UI says "card". A card is a **Term** (required, at most 75 characters, `maxTitleSymbols`) and an ordered list of blocks. Save needs at least one block. The form holds up to 20 blocks (`MAX_ENTITY_BLOCKS`), and the counter shows `blocks/20`.

- Templates offered: Text, Code, List and Link. Image is not offered for new blocks in the MVP, but existing image blocks still open, show and save.
- New blocks (`utils/block-factory.ts`): Text starts empty, Code starts as JavaScript, List starts with one empty row.
- Each block in the form carries a client-only `clientId`; the API never sees it. Loaded blocks are sorted by `position`. Blocks are reordered by dragging (dnd-kit, pointer and keyboard).
- `utils/to-form-values.ts` and `utils/to-save-payload.ts` convert between API DTOs and form values. `BlockEditorRouter` and `BlockPreviewRouter` (`components/`) pick the block component by `blockType`.
- Link URLs must be http or https, at most 2000 characters.
- Save is disabled while saving, when nothing has changed, or when there are no blocks.
- Left panel: Term and blocks. Right panel: the recall-mode switch ("Term first"), the visibility switch (edit only), the templates, the counter and Preview (edit only).
- `EntityConstructorPage` shows its error screen only when the data is missing, not on a refetch error. It calls `useOnboarding()` so the stats start loading early.

**Text block** (`TextBlockEditor.tsx`, `lib/tiptap/`)

- The shared extension list (`lib/tiptap/extensions.ts`) is StarterKit with headings limited to levels 1 to 3, plus Underline. The editor adds Highlight and TextAlign. The preview (`tiptapJsonToHtml`) adds Highlight only.
- So TextAlign is stored, but previews do not draw it: a paragraph centred in the editor is not centred in the Player. Keep the preview list in step with the editor if alignment has to show.
- Toolbar: bold, italic, strike, highlight, align left and centre, H1 to H3, paragraph. Underline renders but has no button. There are no list or table buttons.
- Stored as `editor.getJSON()` in `content_json`. HTML is produced only for display.

**Code block** (`CodeBlockEditor.tsx`, `lib/codemirror/`)

- Two languages: JavaScript (the default) and TypeScript. `getLanguageExtension` maps them to `@codemirror/lang-javascript`, with `typescript: true` for TypeScript.
- Stored as `{ language, value, blurredByDefault }`. The editor shows line numbers.
- "Blurred by default" blurs the code in previews until the user clicks "Show code". In the Player the blur applies only when Term first is off; a recall card shows its code once the answer is open ([PLAYER.md](PLAYER.md)).
- The preview is the same CodeMirror with `editable={false}`. Syntax colours come from the tokens in `preview-theme.ts`.

**Image block** (`ImageBlockEditor.tsx`, `features/media/`)

- A centred "Choose image" button, or a drop onto the container. Accepts `image/*`. A spinner shows while uploading. Remove clears the asset id, revokes the blob URLs and returns to the empty state.
- The upload is `POST /media/upload` (multipart) through `useUploadMedia`. The block stores `mediaAssetId`, and `content_json` stays null.
- `resolveMediaUrl` keeps `http` and `blob:` URLs. It prefixes the API origin only when `VITE_API_URL` is an absolute URL.

**First card** (`/cards/new`): `FirstEntityPage` takes its target from `GET /entities/first`. When there is no topic yet, the names default to "My category" and "My topic" (`entities.firstCard.*`).

## Card lists and list search

Topic detail lists cards with `ListRow`: a stretched title link, the memory chip, the visibility switch, and icon-only Play, Edit and Remove buttons (each with an `aria-label`). A meta line shows the last answer. Hidden cards use the dashed `hidden` variant.

`EntitiesPage` shows the list when the topic has cards or a search is active; otherwise it shows the create prompt. During a search it compares against `topicHasEntitiesRef`, the last unfiltered count, so zero matches never show the create prompt. Tip 2 highlights the first playable card.

### List search (Cards is the reference)

Shared pieces: the contract `listSearchQuerySchema` (pagination plus an optional `search`); the backend helper `textContainsFilter(field, search)` in `backend/src/lib/search.ts`, which is case-insensitive; `useListSearch` (`lib/use-list-search.ts`); `ListSearchInput` (`components/shared/`) with a spinner and Clean; and `lib/debounce.ts`. Only `EntitiesPage` uses them today, and cards search the title.

- The text is trimmed. Under three characters nothing is searched and the full list stays. After 500 ms without typing, the search runs, and `onSearchChange` resets the page to 1.
- The search text is local state, not URL state. Clean (shown when there are results) clears it and resets the page. A refresh clears it too.
- The backend applies the same `where`, with the text filter, to both `count` and `findMany`. Totals and pages describe the matches. Pagination hides when there is one page.
- Zero matches keep the list layout, with no Clean button, instead of the create prompt.
- Do not add per-resource query schemas. Use `ListSearchQuery` everywhere; the shared hook and component hold no resource logic.

## Categories and topics

- Category rows (`CategoryCard`): Play is disabled when the category has no cards. Delete is disabled, with a tooltip, while it still has topics, and it is confirmed with AlertDialog. A `MemoryMeter` shows the category's memory.
- `AddCategoryPopover` asks only for a name; Save is disabled while the name is blank.
- Topic rows (`TopicCard`): Edit is a popover. Visibility switches a whole topic and rewrites its cards (see the invalidation table).
- Both pages use `?page=` with 12 per page.

## Player

The pack, key, round, timer and first-visit rules are in [PLAYER.md](PLAYER.md). The code is in `features/player/`:

- `constants.ts` holds `PLAYER_BATCH_SIZE` and `PLAYER_DAILY_GOAL_MINUTES`.
- `queries/use-player-batch.ts` is the mutation that fetches a pack. `PlayerPage` holds the session state and `utils/session.ts` the queue. There is no query cache for the queue.
- `components/PlayerPreview.tsx` and `components/RecallPanel.tsx` show the card on screen. `components/PlayerBatchCompleteDialog.tsx` is the pack-end dialog.
- `hooks/use-player-timer.ts` and `utils/visible-time.ts` count the time. `components/TodayPlayerTime.tsx` is the header's total, and `components/DropsTodayChip.tsx` is the drops chip.
- Tip 3 is `features/onboarding/components/PlayerTip.tsx`, shown by `PlayerPage`.
- `PlayButton` passes the current address as `returnTo`; see [PLAYER.md §1](PLAYER.md#1-what-the-player-is) for where Stop goes.

## Home, stats and score

- `HomePage` is the public landing for guests and the dashboard for signed-in users.
- Guests see a hero with the ExampleCard (client-only; nothing is saved), a "See how it works" button that scrolls to the steps on the same page (`scrollToSection`, no navigation), the three steps in `HowItWorks` and a closing block. The steps use one picture per language (`assets/onboarding/step-N.uk.png` and `step-N.en.png`); hover and focus scale a picture to 1.4.
- Signed-in users see a view chosen once the stats load. The render waits for `isFetched`, so nothing flashes. With no card: FirstCardPanel. A card but the Player not yet opened: TreeCard with the first-recall rule and library counts. Otherwise: TreeCard, MemoryBar and both charts. A failed stats request must not loop; a test covers this.
- TreeCard: the tree stage comes from the drops total via `levelForDrops` (`LEVEL_DROPS` in the score contract). The [drop rule](../../docs/score-progression.md): an "I remember" is a drop when it is the card's first answer (Done or Skip) of the local day. "Revise my cards" shows only when at least one card is included. Below `lg` the buttons move under the text.
- MemoryBar shows the included cards as one bar with a legend: memorized, learning and new.
- Endpoints used: `GET /stats/library`, `GET /activity/score`, `GET /activity/today`, `GET /activity/daily?month=YYYY-MM`, `POST /activity/player-time`.
- Daily chart (`DailyActivityChart`): stacked revised and skipped bars (`--chart-revised`, `--chart-skipped`). The API returns only active days, so the chart fills in zeros. Prev is disabled at the first activity month (or the current month when there is none) and while the previous month loads (`isPlaceholderData`). Next is disabled on the current month.
- Player time chart: a goal line at `PLAYER_DAILY_GOAL_MINUTES`.

## Onboarding

The tips, their conditions and their copy are in [PRODUCT.md §3.6](PRODUCT.md#36-first-run-tips).

- `get-onboarding-tip.ts` is pure and tested. `is-onboarding-pending` is true until a card exists and the Player has been opened. While it is true, the stats query has a 30 s `staleTime`; it does not refetch every 30 seconds.
- `firstEntityCreated` and `playerOpened` are sticky: the server sets them, and the frontend never clears them.
- "Got it" keys are `remindme:tip1-dismissed:<userId>` and `remindme:tip2-dismissed:<userId>` in `sessionStorage`. After a dismissal, focus moves to the next focusable element (`find-next-focusable.ts`). Tip 3 needs no flag.
- The element a tip points at gets the `onboarding-ring` outline class.

## Interface language

The UI language is i18next's current language: `uk` (the default) or `en`.

| Who | Where it is kept |
|---|---|
| Guest | `localStorage` key `remindme_language`, written on each change |
| Signed in | `users.language`, returned as `settings.language` by `GET /auth/me` and saved with `PATCH /auth/me/settings`; the current-user query holds it |

`applyLanguage()` (`i18n/index.ts`) sets i18next, writes `remindme_language` and sets `<html lang>`. The account wins: when the current user loads with a saved language, the page switches and localStorage follows, so a reload paints in the account's language. `AccountLanguageSync`, mounted once in the root, does this on every page, including the Player and the auth pages. Registration sends the current language on `POST /auth/register`, so a new account opens in the language shown at sign-up.

`useLanguage()` (`features/language`) is the switch. `setLanguage` applies the language at once, saves it for a signed-in user, and switches back if the save fails. Components only read the language.

To translate a component:

- Locales live in `frontend/src/i18n/locales/{uk,en}/`, one JSON file per area. The area is the top-level key of the single `translation` namespace, so `home.json` gives `home.guest.*`. The `index.ts` in each folder merges the files.
- Add each key to the area's file in both languages. `uk` is checked against `en` (`satisfies`), and `i18next.d.ts` types the `t()` keys from `en`, so a missing or misspelt key fails `tsc`. A new area needs a file in each language and a line in both index files.
- Use `const { t } = useTranslation();` and `t('group.key')`. Escaping is off because React escapes output. Plurals use `count` with `_one`, `_few`, `_many` and `_other` for Ukrainian.
- Shared words (Cancel, Save, Delete, Back, Loading, Something went wrong) live in `common.*`.
- API messages: the server sends a `messageKey` (for example `auth.invalid_credentials`) on messages it can translate, and `apiMessages.<messageKey>` holds the text in each language. `translateApiMessage(result)` (`i18n/translate.ts`) returns that text, or the server's English when there is no key or entry. `getApiErrorMessage`, `toastApiError` and the success toasts use it. Field errors with a key go through `translateApiMessage` into `setError`. Request-validation errors have no key and stay English.
- Form messages are translation keys. `FieldError` shows `translateMessage(message)`, which translates a key and returns any other text unchanged.
- Dates: `getDateLocale()` (`i18n/date-locale.ts`) returns the date-fns locale for `uk` or `enUS`. Pass it as `{ locale }` to every `format()` shown to users.
- Admin pages stay English. User content (card text) is never translated.

## Styling and design tokens

Tailwind v4 handles layout and type. shadcn components (on Base UI) are copied into `components/ui/` and are owned source: change them in place when the product needs it, add only what a feature needs through the shadcn CLI, and use `cn()` from `lib/utils.ts` for conditional classes. Do not add a second component library.

**Tokens.** `src/index.css` holds every colour, radius and shadow as a CSS variable in one `:root` block. `@theme inline` maps each one to a utility (`bg-card`, `text-primary-hover`, `bg-positive`). Components use these names and never hex values. The groups are: base, actions (positive, secondary, stop, destructive), block types, code, constructor, card list, memory states, markers, tree illustration, sun, charts, Player, recall, example card, toast, onboarding, About, How it works and not-found. The `about-*`, `how-*` and `not-found-*` tokens hold colours the designs give without a matching token.

- Radius: one `--radius` of 1rem. `rounded-sm` through `rounded-2xl` scale from it.
- Shadows are named tokens: `shadow-positive-glow`, `shadow-reveal-glow`, `shadow-tile-hover`, `shadow-list-row-hover`, `shadow-toast`, `shadow-footer-pill`, `shadow-not-found-sun`.
- `.onboarding-ring` is the outline for a tip's target.
- Dark mode: the `dark` variant is declared, but there are no dark tokens, so `dark:` classes in `components/ui` do nothing yet.
- Hex literals appear only in the language flags and in the mobile placeholder art.

**Buttons** (`components/ui/button.tsx`):

| Variant | Use |
|---|---|
| `default` | Primary accent actions |
| `positive` | Green confirm, e.g. Done in the Player |
| `secondary` | Light blue alternative, e.g. Skip |
| `reveal` | Solid blue Show answer |
| `stop` | Red-tinted stop, e.g. Stop in the Player |
| `outline` | Secondary actions on a panel, e.g. Back in the constructor |
| `ghost` | Low emphasis |
| `destructive` | Delete actions, confirmed with AlertDialog |
| `defaultEditorBtn`, `selectedEditorBtn` | TipTap toolbar; they use the accent tokens (`primary-soft`, `primary`), not Tailwind's blue |

Sizes: `sm` 32px, default 44px, `lg` 52px, `xl` 62px; icon 40px and `icon-sm` 32px. Buttons are pills (`rounded-full`), except the two editor variants, which use a small radius.

**Row actions and icons.** List rows use icon-only round buttons, each with an `aria-label`. List pages have no dropdown menus; dropdowns belong to app chrome such as the user menu. Icons are Lucide only, imported by name and sized with Tailwind. One icon per action everywhere (a trash can for delete).

**Fonts.** Figtree Variable is the UI and heading font. `--font-heading` uses the same stack as `--font-sans`, so the Home hero, the tree panel title, the counts and the logo wordmark are all Figtree. Figtree has no Cyrillic, so Onest Variable follows it in both stacks, and the browser loads only Onest's Cyrillic faces (`unicode-range`). The Figtree packages ship only latin and latin-ext subsets. Onest has no italic, so `font-synthesis: style` slants Cyrillic italics.

**Brand and layout.** `components/brand/` holds SproutLogo, SunGlow (rendered once, in the root), TreeIllustration (stages 1 to 6), DropIcon and WateringCan. `PageContainer` is 1024px maximum with 24px side padding. Below `md` (768px) `MobileGate` hides the app and shows a placeholder instead.

## Dates

date-fns with named imports. API timestamps are ISO strings, so parse them with `parseISO` before formatting. Every user-facing format passes `{ locale: getDateLocale() }`.

- Card rows format their date as `d-MM-yyyy`.
- The "last answered" line on a card (`utils/when.ts`) is relative: `Intl.RelativeTimeFormat` with `numeric: 'always'`, day words from `memory.when.*`, and the API's local day read with `parseLocalDay`.
- Chart tooltips use `EEE, d MMM`.
- Admin pages use English formats with no locale (`d MMM yyyy`, and `d MMM yyyy, HH:mm` for feedback).

## Other features

- **Auth** (`features/auth`): one dialog on Home (`AuthDialog`) with the views login, register, forgot password and check-email, chosen by `?auth=`. Check-email reads the address from history state and offers a resend. The verify-email page only verifies; on success the sign-in view opens. The flow is in [auth.md](../../docs/auth.md).
- **Account** (`features/account`): Profile, Password and security, and Delete account. A banner shows while an email change is pending. Delete is confirmed with AlertDialog. Navigation items for pages not built yet show as "Later".
- **Feedback** (`features/feedback`): `/feedback` takes its type from `?type` (default idea), and `from` is checked with `getSafeRedirect`. Guests give an email. Page, app version, browser and screen size are sent only with a Bug report. The app version is `__APP_VERSION__`, set at build from `frontend/package.json`. The footer and the "Found a bug?" pill link here with the current address as `from`.
- **Admin** (`features/admin`): `/account/admin` needs `users:manage`, otherwise it redirects to `/account`. Overview has a 5-minute cache. Feedback shows 5 per page, and opening a message marks it read. Admin is English only. Users, Audit log and Maintenance are "Later". The spec is in [PRODUCT.md §3.3](PRODUCT.md#33-page-specific-notes).
- **About, How it works, 404**: public pages in `PUBLIC_PATHNAMES`, with no API calls of their own. About uses the `about-*` tokens. How it works draws its pictures in HTML, reusing `MemoryChip`, the tree illustration and `LEVEL_DROPS`. The 404 page is the root's `notFoundComponent`; its feedback link reads the current address (`use-feedback-from.ts`).
- **Footer** (`SiteFooter`): shown on every page except the Player. "What's new" is plain text with no link.

## Tests

- `npm run test` in `frontend/` runs Vitest with two projects (`vitest.config.ts`):
  - `src/**/*.test.ts` runs in Node: utils, schemas, the API client and cache helpers.
  - `src/**/*.test.tsx` runs in jsdom through `src/test/jsdom-environment.ts`. Vitest's built-in jsdom environment imports jsdom from the root `node_modules`, but npm installs it under `frontend/node_modules`, so the custom environment imports it from there.
- Component tests use React Testing Library and sit beside the component. Tests that check translated text need the i18n setup; see the known issues.
- `npx tsc --noEmit` is the type check. `vite build` does not type-check.

## Adding a feature (checklist)

1. If the API changes, start with the contract in `packages/contracts/src/<domain>.ts`.
2. Create `features/<name>/`: `api.ts`, `queries/` (one hook per API operation), `schemas.ts` if there is a form, `types.ts` re-exports if they help, and `components/`.
3. Add a thin route file under `src/routes/` with its guard, then run `npm run generate-routes`.
4. Register query keys in `lib/query-keys.ts`. Invalidate the narrowest keys in `onSuccess`.
5. Put every user-facing string in both the `en` and `uk` locale files.
6. Every form input renders its error. Schemas go in `schemas.ts`.
7. Add tests beside the code: `.test.ts` for logic, `.test.tsx` for components.
8. Read the area's decisions and known-issues files first, and update the section of this document that changes.
