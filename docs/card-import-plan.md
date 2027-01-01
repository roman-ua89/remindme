# Card import plan

Status: idea, nothing is built. Written 2027-01-01, to be picked up later.

## Goal

Let a user upload many cards at once. At first the feature is open only to the admin; after testing it opens to everyone.

## Idea

Most of the target audience are advanced users who know how to use AI. So the app offers a downloadable skill file, the user's own AI tool generates a JSON file with it, and the app accepts only that JSON. The user never has to read or write JSON, and the app needs no AI of its own.

## User flow

1. On the Import page, download the skill and add it to an AI tool.
2. Ask the AI something like "Make RemindMe cards from these notes about closures".
3. The AI creates `remindme-cards.json`.
4. Upload the file, check the preview and confirm.

## The skill (`SKILL.md`)

- **Questions to ask first:** the topic or source notes, how many cards, the level, the category and topic names.
- **How to write a good card:** one idea per card, a title that works as a recall question, short answers, when to use text, code, a list or a link. This matters most: valid JSON can still contain bad cards.
- **The JSON format:** the structure below, its limits and one full example.
- **A final self-check:** at most 20 blocks per card, only supported code languages, valid URLs, no images.

## JSON format (draft)

```json
{
  "version": 1,
  "categories": [
    {
      "name": "JavaScript",
      "topics": [
        {
          "name": "Closures",
          "cards": [
            {
              "title": "What is a closure?",
              "recallMode": true,
              "blocks": [
                { "type": "text", "markdown": "A function that **remembers** its outer scope." },
                { "type": "code", "language": "javascript", "value": "const add = (a) => (b) => a + b;", "blurred": true },
                { "type": "list", "blurRight": true, "rows": [["let", "block scope"], ["var", "function scope"]] },
                { "type": "link", "title": "MDN", "url": "https://developer.mozilla.org/" }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

- It mirrors Category → Topic → Card and keeps the block order.
- Text is Markdown; the importer converts it to the TipTap JSON that text blocks store.
- The checks should reuse the rules in `packages/contracts/src/entities.ts` and name the exact place of an error, such as "card 12, block 3: invalid URL".

Limits of the current card schema: title up to 500 characters, up to 20 blocks, link title up to 75 characters, code only in `javascript` or `typescript`.

## Import page

- Upload a file or paste JSON: some chats return a code block instead of a file.
- **Download skill** button, and **Copy as prompt** for AI tools without skill support.
- Preview before saving: the number of new categories, topics and cards, plus any errors.
- **Copy errors for AI** button: the user pastes the errors back into the AI and gets a corrected file.

## Import rules

- Everything is saved in one transaction, so a bad file never leaves a partial import.
- Categories and topics with the same name are reused.
- Cards whose title already exists in that topic are skipped, so importing the same file twice is safe.
- The backend treats every file as untrusted and checks it fully.
- The skill and the JSON carry a version number, so the app can tell the user that their skill is outdated.
- A test imports the skill's own example, so a change of the card format can't silently break the skill.

Not in the first version: images (they would need a ZIP file or downloads from URLs) and files over about 500 cards.

## Access

- New permission `content:import`, given only to the `admin` role in `backend/prisma/seed-base.ts`. Any other admin gets it too.
- Checked on the backend and hidden in the UI.
- To release it, add the permission to the `user` role and rerun the base seed. Permissions are stored in the login token, so users get access after their next sign-in.

## Order of work

1. Write the skill and generate a few real sets of cards from own notes to judge their quality. If the cards aren't good, this shows it before any import code exists.
2. Build the import: JSON checks, preview and save, behind `content:import`.
3. Add the Import page with the skill download and the copy buttons.
4. When happy with the results, give the permission to the `user` role.

## Formats considered and rejected

| Format | Why not |
|---|---|
| JSON written by the user | Too hard for the end user without the skill |
| CSV | Poor for cards with several blocks |
| Markdown | Lists, blur and recall settings need special syntax, and mistakes are harder to report |
| Anki `.apkg` | Its HTML templates don't map cleanly to blocks |
