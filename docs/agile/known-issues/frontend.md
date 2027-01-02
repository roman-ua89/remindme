# Known issues: frontend

Traps that the code you are changing doesn't show. Bugs go to the backlog. When an entry stops being true, delete it.

- **Screen support:** for now only screens 768px wide and above are supported. Don't run browser, screenshot or layout checks below 768px or report problems seen only there. Narrower screens get only the placeholder (`features/mobile-placeholder/`).
- **`npx shadcn add`** adds a stray `cn` dependency and generates `import { cn } from "cn"`. Revert `package.json` and the lock file, and import from `@/lib/utils`.
- **Accent text:** `primary` on `background` is 4.48, just under WCAG AA for normal-size text, so small accent text uses `primary-hover`. The sun lowers contrast further: keep muted text out of the top-left 110px.
- **Page backgrounds:** an opaque background on a page wrapper hides `SunGlow` (`-z-10` in `__root`). Put backgrounds on tiles and panels.
- **Checked styles lose to `hover:`:** variants from `shadcn/tailwind.css` (`data-checked`, `data-unchecked` and the like) use `:where()`, so a plain `hover:` on the same element wins. Write the hover for unchecked only: `data-unchecked:hover:…`.
- **`isPending` as a gate:** don't hide a component behind `isPending` when it or a child uses the same query. After an error the new observer refetches, the query goes back to pending, the component unmounts, and the request repeats forever. Gate on `isFetched`, as `SignedInHome` does.
- **Hash links on the same page:** when the address already has the hash, a router `Link` or `navigate` to it does nothing. Call `scrollToSection` (`lib/scroll-to-section.ts`) instead.
- **Limits in form messages:** contract messages are English, so form schemas repeat the rules with translation keys, and the numbers are typed into both locales. Changing a limit means editing both locales, and these hand-written copies: email length and password bytes (`features/auth/schemas.ts`), display name (`features/account/schemas.ts`), category and topic name (their `schemas.ts`), block count (`features/entities/types.ts`), link URL (`features/entities/schemas.ts`), card and link title (`lib/constants.ts`).
- **Tests:** a `*.test.ts` file that imports `@/i18n` fails (Node, no `localStorage`); initialise i18next in the test, as `PasswordSecurityCard.test.tsx` does. A component that uses `APP_VERSION` needs `@/lib/app-version` mocked.
- **Cancelling a pending email change** has no `AlertDialog` on purpose: it deletes no data, and a new request can follow at once.
- **Pictures of the app go stale:** guest Home (`assets/onboarding/`) uses screenshots of the Constructor, Player and Categories pages, and the README (`docs/images/`) of the main pages. Tell the user when a change makes them outdated.
