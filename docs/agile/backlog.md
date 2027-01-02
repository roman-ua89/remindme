# Tasks

## Done Task 1. Entity visibility

Goal: exclude entity from Player's collection.
Description: database table Entity already has field 'visibility'. Frontend does not handle changing this value. This implements visibility switcher. The switcher is turned on by default, which means that Topic/Entity is visible and can be included in result collection for the player.
Where:
- on Topics list page. If turned off: all nested entities must not be added to result collection for the Player.
- on Entities list page for each item. If turned off: Entity item must not be added to result collection for Player.
- add new marker option for not visible Entities. If Entity set to not visible: indicate it on parent Topics, Categories levels and on Entity itself. Use light gray color. Put the marker on the left from existing. If visibility turned off on Topics level - still add maker on Topics level and make visibility switcher in nested Entities list disabled.
- constructor page in the right panel above the templates. Add label 'Visibility'

Components:
- use shadcn tooltip component when hover over visibility switcher. 

Behavior:
- Topics list level. If visibility is turned on, on hover show tooltip with text 'Exclude all nested entities from Player'. When turned off: 'Make nested entities visible for Player'. 
- If visibility is turned off on Topic level, nested Entities should have switcher turned off. In this case user still able to turn on visibility of some Entities, but now visibility on parent Topic should be turned on automatically.
- Entities list level. If switcher is turned on show tooltip 'Item is visible in Player'. If turned off 'Item is not visible in Player'.

Notes:
- make wording of tooltips text better if you think they sounds not appropriate.

<!-- The tasks below came from the known issues. They have no number: each takes the next free one when it starts. -->

## Task. Save does nothing with an empty image block

Goal: show why the card can't be saved.
Description: the card form refuses an image block without an image, but `ImageBlockEditor` never shows the error (`entities.validation.imageRequired`), so Save seems to do nothing. Found by reading the code, reproduce it first.

## Task. Play opens an empty Player

Goal: don't offer Play when there is nothing to play.
Description: Play on Category, Topic and Card rows stays enabled when every card in it is hidden. Category and Topic already return `memory`, whose sum is the number of included cards.

## Task. "Go to Home" doesn't go to Home

Goal: make the label and the target agree.
Description: on the Player's "Nothing to revise" panel the button goes to the previous page or `/categories`. It goes to Home only when the Player was opened for all categories and has no previous page (`goHome` in `PlayerPage.tsx`).

## Task. Page jumps to the top when the auth dialog changes view

Goal: keep the page behind the dialog where it is.
Description: opening and closing the dialog pass `resetScroll: false`, but the links between its views (`LoginForm`, `RegisterForm`, `ForgotPasswordForm`, `CheckEmailView`) and `use-register.ts` don't.

## Task. Sign in doesn't explain old long passwords

Goal: help owners of old accounts get back in.
Description: passwords set under the old 8–64 rule and longer than 20 characters can't sign in until they are reset. The form says only "Password must be 20 characters or less"; point to Forgot password.

## Task. Term field is too narrow

Goal: give the card title enough room at 768px.
Description: in the Constructor in Ukrainian the field is only 54px wide, because the two marker buttons beside it don't wrap (`EntityContentPanel.tsx`). In English its placeholder is cut off.

## Task. Old numbers on Home and in the Player

Goal: show current numbers without a second visit.
Description:
- Answer a card and press Stop at once: if Home opens before the answer is saved, its bar keeps the old numbers until the next visit. Found by reading the code, reproduce it first.
- A Player left open past midnight shows yesterday's drops until the next answer, and yesterday's "Not yet" cards return only when the round ends.

## Task. Player time can go to another account

Goal: count time only for the account that spent it.
Description: a Player tab keeps the seconds it could not send and adds them to whichever account is signed in when a report succeeds. Until it is fixed, close forgotten Player tabs before testing the timer.

## Task. Quick language switches can save the wrong one

Goal: the last choice wins.
Description: two quick switches by a signed-in user can be saved out of order. A choice made while the user is still loading is replaced by the account's language.

## Task. Feedback: finish checking and fix the stuck reply

Goal: be sure the admin side of feedback works.
Description:
- Not checked in a browser: sending while signed in, the admin list, filters, unread badge, Mark as unread / read, and the reply email.
- If the reply email fails and releasing its claim fails too, the message stays marked as replied with no email sent, and no second reply is offered.

## Task. Text contrast below WCAG AA

Goal: reach 4.5:1 for small text.
Where:
- green step-number badges on guest Home and About (`HowItWorks.tsx`, `AboutPage.tsx`): 3.62
- hints on the admin Overview tiles (`AdminOverviewTile.tsx`): about 4.1 green and 3.9 amber
- text in the top-left 110px for users of level 5–6, where the sun is denser: not measured

## Task. Fill the test gaps

Goal: cover code that has no tests.
Where:
- `vercel-blob` storage driver
- `createEntity` setting `first_entity_created_at`, and `POST /player/opened` setting `player_opened_at`
- `features/onboarding/utils/find-next-focusable.ts` and `tip-flags.ts`
- `entities.answers` and `activity.score` integration tests can fail when a run crosses UTC midnight

## Task. Check real emails and the Ukrainian texts

Goal: confirm what was never checked.
Description: the repo has no record of the `resend` mail driver running against the real Resend API. The Ukrainian texts (app and emails) have had no native read.

## Task. Backend cleanup

Goal: remove leftovers.
Description:
- When deleting a file from storage fails, the error is ignored and the file stays with no database row; nothing cleans it up (`deleteMediaAssetsIfUnreferenced`).
- `npm run build -w backend` also compiles the tests into `dist/`.

## Task. Card form schema repeats the contract

Goal: one source for the card rules.
Description: `features/entities/schemas.ts` re-declares the card and block schemas instead of extending `packages/contracts`. The card title limit differs: 75 in the form, 500 in the contract.

## Task. Repeat the first-impression test

Goal: check that a new person now sees the app as a place to make and recall their own cards, not as a tracker.
Description: show the page to 3–5 people who have not seen the app. All the steps before this test are shipped, so they see the finished design, card states included. Ask them:
- Guest Home for 5 seconds, then hide it: "What is this app? Where do the cards in it come from? What could you put on one?"
- New account: "Do what you think you should do first." Say nothing and note the first click and where they stop.
- After the first session: "What did "Пам’ятаю" change?"

It works if at least 4 of 5 people (or all 3 of 3) say in their own words that they make the cards themselves, on any subject they choose, to recall them later, and nobody calls it a tracker, a course or a history reference.

## Task. Ideas for metrics

Goal: choose the next metric to show from the ideas that are not built yet.
Description: none of these exists in the app today. All but the session summary can be computed from data the app already stores; the session summary needs a record per session.
- Streaks: consecutive days with at least one Done. Keep it forgiving: an active day is any Done.
- Session summary: at the end of a Player session, the cards done and skipped and the minutes. The Pack finished dialog shows only the two answer counts of the pack today.
- Stale cards: cards not revised in 14 or 30 days, as a gentle nudge. Uses the card's last-revised date.
- Skip ratio: skipped ÷ (done + skipped) per card, to show which cards need more work.
- Onboarding funnel: how many accounts from the last 30 days went from sign-up to a category, a topic, a card and a first Player visit. Each stage is one count.
- More admin tiles: for example never revised users (no activity row), cards revised today, Player time today, skip rate and image storage.
- Keep in mind: no leaderboards, no punishing streak loss, and not many numbers on one row.
