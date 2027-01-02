# Decisions: frontend

Choices that still hold, and why. When a decision changes, replace its entry; don't add a second one.

## Design tokens and styles

- **Brand colour:** `primary` is the brand. `accent`, `secondary` and `muted` are neutral surfaces, because dropdown and select highlight with `accent`. The `secondary` button variant, though, is light blue (`info` tokens), so a neutral button uses `outline` or `ghost`.
- **Tokens only:** `components/` has no hex; colours come from `index.css` tokens. The green glow is `shadow-positive-glow`, because `shadow-positive` would resolve to a shadow colour.
- **Button contrast:** `positive` and `stop-foreground` are darker than the base palette, so their button text passes WCAG AA. The disabled Save keeps dark green text, not white.
- **Disabled secondary:** disabled `secondary` buttons keep their pale blue colours, not reduced opacity. These colours belong to the variant.
- **Dark variant:** `@custom-variant dark` stays, so `dark:` classes in `components/ui` stay inert and do not follow the OS theme.
- **Type:** headings and the logo use the sans stack, with no serif. Cyrillic falls back to Onest, and `font-synthesis: style` slants Cyrillic italics, since Onest has no italic face.
- **Pointer cursor:** one base rule in `index.css` gives enabled buttons the pointer cursor, plain ones too.
- **Onboarding ring:** a CSS outline on a wrapper or panel, never a `box-shadow` on `Button`. The Player's Skip/Done wrapper keeps its padding, so nothing moves when the ring goes.
- **Toasts:** Sonner is the only toast system. Its colours come from `--toast-*` tokens through `unstyled` and Tailwind classes, because Sonner's unlayered `[data-styled]` rules outrank utilities.
- **Sun:** `__root` renders `SunGlow` for every route, so pages don't add their own. It follows the signed-in user's level; guests see gradation 2.
- **Illustrations:** `TreeIllustration` uses the six growth-stage SVGs on one shared scale, not the board's smaller sprout.
- **Syntax colours:** the Player's syntax and link colours are darker than the board, for AA contrast.

## Layout and navigation

- **Header:** the header keeps the Player time beside the logo, because the feature stays, though the boards do not show it.
- **Player:** the Player has its own top bar without `AppHeader`.
- **Footer:** `SiteFooter` is the only footer, and `__root` omits it on `/player` alone. "How it works" and "About" link for everyone. "What's new" has no address yet. A footer link on its own page is plain text.
- **About page:** "See how it works" does nothing on click, on purpose (user request), and is not shown as disabled.
- **Unknown addresses:** a guest gets the 404 page, not the sign-in dialog, because the board draws it with the guest header. `__root` throws `notFound()` before any guard can redirect.
- **Account pages:** each section is its own route sharing `AccountSettingsFrame`. Only built sections are listed; the Administration group keeps its "Later" items. Icon tiles are neutral, except Delete account's red.
- **Mobile:** the placeholder is CSS-only (`md` is 768px, no `matchMedia`), so there is no flash on load and no resize listener. The app stays mounted under it, so guards and queries still run.

## Language and wording

- **Languages:** Ukrainian (`uk`, the default) and English, one JSON file per area per language under `i18n/locales/`. Keys are typed from `en.json`.
- **Language source:** a signed-in user's saved language wins after sign-in. A guest's choice stays in localStorage (`remindme_language`).
- **Server messages:** the frontend translates by `messageKey` and falls back to the server's English text. Form schemas hold translation keys, because contract messages are English.
- **Card wording:** in UI text, docs and comments, "card" names what the code calls an entity. Identifiers, file names, routes, API paths and DB names keep `entity`.
- **Player copy:** on screen the Player is "Revision" / "Повторення", and the buttons are "I remember" / "Пам’ятаю", "Not yet" / "Ще ні" and "Revise" / "Повторити". Code, routes, the API, locale keys and logic docs keep Player, Done, Skip and Play, and the admin pages keep "Time in Player".
- **Levels:** the UI never says "Level"; the drop total is enough. Levels stay internal, in contracts, the tree stage and the sun.
- **Relative times:** in "Revised …", months and years always carry a number ("1 month ago"). Ukrainian yesterday is "вчора", because `Intl` gives "учора".

## Lists and Constructor

- **Visibility switches:** card visibility switches stay enabled when their topic is hidden.
- **List titles:** they stay on one line, cut with an ellipsis.
- **Row clicks:** a stretched title link covers the row, not an `onClick` on the row, so each row has one real link (keyboard, middle-click and new tab work) and no nested interactive elements. Controls in the row stay above the link.
- **Hidden rows:** they keep the dashed border and paper background and get only the shadow and a `primary-hover` title, because `primary` on paper is under AA.
- **Pagination:** controls use the `icon` size, so Previous and Next override the default height.
- **Counts:** meta counts read singular or plural ("1 topic · 3 cards"). Categories have no visibility field, so they never show a hidden state.
- **Memory meters:** a row with no included card shows no meter (what the counts include is in `backend.md`).
- **Add popovers:** Save is disabled while the name is blank (user request), so no "name is required" message appears. A dismissed popover keeps its text.
- **Constructor form:** `EntityConstructorForm` is shared by the create, edit and first-card pages, and the pages only load and save. A page shows its error screen only when data is missing, never on `isError` alone, so a failed refetch keeps unsaved text.
- **Block tiles:** `BlockChrome` and the hover placeholder take the tile from `BLOCK_TYPE_VISUALS`. Image's amber tile gives its icon 3:1 contrast.
- **Image block:** its editor and preview keep their pre-redesign look apart from global tokens, because Image was out of the redesign's scope.
- **Code preview:** the language is on the left and the hidden hint on the right, because code blocks have no file name. "Show code" is one-way.
- **Term first:** it is a card form field, saved with Save and bumping `edited_at`. "Included in revision" saves at once through its own endpoint.
- **Term label:** it shows no length limit, as on the board, and the input still enforces it. Link blocks keep their own Title label.

## Player

- **Keys:** `1` is Not yet, `2` is I remember, and Space opens the answer while it is hidden. Keys are ignored while typing, with modifiers, on key repeat, while saving and outside a playing pack. Digits replaced `D` and `S`, which did nothing on a Ukrainian keyboard layout.
- **Answer state:** whether the answer is open is client state (`isAnswerShown`). It resets for each card and pack and is never sent to the server.
- **Recall cards:** "Show answer" opens the card's own code and list blur (`openBlurredBlocks`). The stored blur settings stay unchanged.
- **Pack finished:** the `rememberedInBatch` numbers are client state for the current pack only.
- **Pack dialog:** it focuses Next pack on open, because Space also opens the answer, and a stray press must not leave the Player.
- **Scope return:** a valid `returnTo` decides where Stop, "Stop for today" and "Go to Home" lead. Without one, scope `all` goes to Home and the other scopes to `/categories`.

## Home and onboarding

- **Home version:** `SignedInHome` picks its version by `firstEntityCreated`, so the first-card panel does not come back when every card is deleted.
- **Home loading:** while the library stats load, Home shows neither version and the header timer stays hidden, so a new user never sees a flash. If the stats fail to load, the full page shows.
- **Chart totals:** both summaries total the month on screen, not today.
- **Included cards:** Tip 2 and "Revise my cards" need an included card, not any card. A Player with only hidden cards comes back empty.
- **Home layout:** below `lg` the tree buttons sit under the text, so the text keeps its width at 768px.
- **Getting started:** the stepper follows the user's tip, not the page. Tip 1 is the first step and Tip 2 the second; only the tip text varies by page.
- **Got it:** the flags live in one module store (`tip-flags.ts`), so every tip on a page hides together. They are stored per tab in sessionStorage.
- **Onboarding fetch:** while onboarding is pending, library stats go stale after 30 seconds and refetch on focus. The QueryClient keeps focus refetch off otherwise.
- **Onboarding text:** small text uses AA tokens. "Got it" and upcoming steps use `muted-foreground`, and labels use `primary-hover` or `positive-hover`, because the design's lighter colours fail AA.
- **Guest steps:** the pictures are screenshots of the real app, one set per language. Tiles zoom to 1.4× on hover and focus, because the card text is too small to read otherwise.

## Public pages

- **How-it-works pictures:** they are markup, not images, so they are translated and reuse `MemoryChip`, `TreeIllustration` and `LEVEL_DROPS`.
- **How-it-works copy:** some label colours are darker than the board, for AA contrast. The board draws only the guest's last block ("Create an account"); signed-in users get "Open my categories" there.
- **Feedback page:** guests must give an email, and signed-in users see no Email field. "Send" and "Send reply" stay disabled until `canSendFeedback` from `@remindme/contracts/feedback` passes.
- **App version:** it comes from `frontend/package.json`, is bumped by hand, and reaches the app through Vite's `define` as `APP_VERSION`. The footer shows it as plain text.

## State and tooling

- **No client state library:** shared state has an owner: TanStack Query, the URL, react-hook-form, i18next and `PlayerPage`. `tip-flags.ts` is the only hand-written store. Reconsider Zustand if state must outlive navigation across features, such as a resumable Player session or an offline answer queue.
- **Library stats:** Done and Skip mark `stats.library` stale with `refetchType: 'none'`, so Home refetches when it opens and the Player makes no extra request per answer.
- **Lint fixes:** a null check goes only when the types prove it cannot fail. A value that can be missing keeps its check, typed optional (`PlayerPage`'s `queue.at(0)`).
- **Vitest:** `vitest.config.ts` has no TanStack router plugin, so `npm run test` does not rewrite `routeTree.gen.ts`.
- **API base:** relative `/api/v1` unless `VITE_API_URL` is set; Vite proxies `/api`, so dev and production are same-origin.
- **Codemirror:** `@codemirror/language` and `@lezer/highlight` are direct dependencies, because `preview-theme.ts` imports them.
