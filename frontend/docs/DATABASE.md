# RemindMe — Database Schema

Logical relational data model for RemindMe. Defines **tables**, **fields**, **relationships**, and **integrity rules**. No ORM or SQL dialect is assumed.

Product behavior lives in [PRODUCT.md](PRODUCT.md). This document describes how that behavior is persisted.

---

## 1. Design decisions

| Decision | Choice |
|----------|--------|
| Ownership | Each user owns their categories; topics and cards inherit ownership via the FK chain |
| Roles | Extensible RBAC: `roles` + `permissions` + join tables; seed `user` and `admin` |
| Card constructor | **No table** — UI only ([PRODUCT.md §3.4](PRODUCT.md)); persist as `entities.title` + ordered `entity_blocks` (0–20 per card) |
| Text blocks | TipTap JSON in `content_json` (ProseMirror document shape) |
| Code blocks | `{ language, value, blurredByDefault }` in `content_json` — edited via `@uiw/react-codemirror`; v1 languages: `javascript`, `typescript` |
| Image blocks | Upload to object storage; DB holds `media_assets` + FK from the block |
| List blocks | Normalized child rows in `list_block_rows` |
| Link blocks | `{ title, url }` in `content_json` |
| Password reset | Dedicated token table (hashed tokens, expiry, single-use) |
| Revision counters | Lifetime totals on `entities` (`revised_count`, `skipped_count`) plus a per-user, per-local-day rollup in `user_daily_activity` — both updated only by **Player** Done/Skip; no session tables |
| Revision eligibility | `entities.visibility` gates whether a card can enter a Player pack |
| Feedback | One `feedback` row per message from the Send feedback page, with the admin's reply stored on the same row; no audit log ([§3.6](#36-feedback)) |
| Scope | v1 includes **Player** at `/player`; session queue is a client-held pack (see [PLAYER.md](PLAYER.md)); no statistics page or session summary tables |

### Explicit non-tables

- No `entity_constructors` / templates table — the constructor is a page, not a domain entity.
- No revision-session tables (counters live on `entities`; the Player holds the current pack and per-round shown ids on the client — [PLAYER.md](PLAYER.md)). The only aggregate is `user_daily_activity` (§3.5).

---

## 2. Card relationship overview

```mermaid
erDiagram
    users ||--o{ user_roles : has
    roles ||--o{ user_roles : assigned
    roles ||--o{ role_permissions : grants
    permissions ||--o{ role_permissions : included
    users ||--o{ password_reset_tokens : resets
    users ||--o{ categories : owns
    users ||--o{ media_assets : uploads
    users ||--o{ feedback : sends
    users ||--o{ feedback : answers
    categories ||--o{ topics : contains
    topics ||--o{ entities : contains
    entities ||--o{ entity_blocks : composedOf
    entity_blocks ||--o| media_assets : imageRef
    entity_blocks ||--o{ list_block_rows : rows
```

Content hierarchy:

```mermaid
flowchart TD
    User --> Category
    Category --> Topic
    Topic --> Card
    Card --> Blocks["entity_blocks (0–20)"]
    Blocks --> ListRows["list_block_rows (list type)"]
    Blocks --> Media["media_assets (image type)"]
```

---

## 3. Table catalog

Conventions used below:

- **PK** — primary key
- **FK** — foreign key
- **UUID** — opaque unique identifier (preferred for all domain PKs)
- Timestamps are timezone-aware (`timestamptz` or equivalent)

---

### 3.1 Auth & RBAC

#### `users`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `email` | text | no | Unique; login identifier |
| `password_hash` | text | no | Never store plaintext passwords |
| `display_name` | text | yes | Optional profile label |
| `is_active` | boolean | no | Default `true`; inactive users cannot sign in |
| `email_verified_at` | timestamptz | yes | Reserved for a future verify flow |
| `first_entity_created_at` | timestamptz | yes | Set once, when the user creates their first card; never cleared, even when every card is deleted. `NULL` until then. Onboarding flag, see [PRODUCT.md §3.6](PRODUCT.md) |
| `player_opened_at` | timestamptz | yes | Set once, on the first Player visit (`POST /player/opened`); `NULL` until then. Onboarding flag, see [PRODUCT.md §3.6](PRODUCT.md) |
| `language` | varchar(5) | no | Interface language, `uk` or `en`; default `uk`. Set at sign-up (the language shown then) and by `PATCH /auth/me/settings`; returned as `settings.language` on the user |
| `created_at` | timestamptz | no | |
| `updated_at` | timestamptz | no | |

**Indexes:** unique on `email`

---

#### `roles`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `code` | text | no | Unique machine key: `user`, `admin`, later `manager`, … |
| `name` | text | no | Human-readable label |
| `description` | text | yes | |
| `created_at` | timestamptz | no | |

**Indexes:** unique on `code`

---

#### `permissions`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `code` | text | no | Unique machine key (see seed list below) |
| `name` | text | no | |
| `description` | text | yes | |

**Indexes:** unique on `code`

---

#### `role_permissions`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `role_id` | UUID | no | FK → `roles.id`; part of composite PK |
| `permission_id` | UUID | no | FK → `permissions.id`; part of composite PK |

**PK:** `(role_id, permission_id)`

---

#### `user_roles`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `user_id` | UUID | no | FK → `users.id`; part of composite PK |
| `role_id` | UUID | no | FK → `roles.id`; part of composite PK |

**PK:** `(user_id, role_id)`

Registration assigns the `user` role. A user may hold multiple roles.

---

#### `password_reset_tokens`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `user_id` | UUID | no | FK → `users.id` |
| `token_hash` | text | no | Unique; store only a hash of the emailed token |
| `expires_at` | timestamptz | no | |
| `used_at` | timestamptz | yes | Set when the token is consumed; null = unused |
| `created_at` | timestamptz | no | |

**Indexes:** unique on `token_hash`; index on `(user_id, created_at)`

---

### 3.2 Content hierarchy

#### `categories`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `user_id` | UUID | no | FK → `users.id`; owner |
| `name` | text | no | Required on creation |
| `position` | integer | no | Stable list order within the owner’s home list |
| `created_at` | timestamptz | no | |
| `updated_at` | timestamptz | no | |

**Indexes:** `(user_id, position)`

**Delete rule:** `topics.category_id` uses `ON DELETE RESTRICT` so a category with topics cannot be deleted (matches PRODUCT: delete only when empty).

---

#### `topics`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `category_id` | UUID | no | FK → `categories.id` (`ON DELETE RESTRICT`) |
| `name` | text | no | |
| `position` | integer | no | Order within the category |
| `created_at` | timestamptz | no | |
| `updated_at` | timestamptz | no | |

**Indexes:** `(category_id, position)`

May exist with zero cards.

---

#### `entities`

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `topic_id` | UUID | no | FK → `topics.id` |
| `title` | text | no | Required; shown as the row label on Topic detail |
| `position` | integer | no | Order within the topic |
| `revised_count` | integer | no | Default `0`; incremented when user presses **Done** in the Player; shown on Topic detail card rows as gray `{count} revised` before the Play button |
| `skipped_count` | integer | no | Default `0`; incremented when user presses **Skip** in the Player; does not increment `revised_count` |
| `schedule_count` | integer | no | Not in API DTOs. Read by category `completion` and to set the value of a new card; the Player no longer reads it. On create: min `schedule_count` of included cards in the topic, else category, else `0`; +1 on **Done** together with `revised_count`. Removed in step 7 of the plan ([first-impression-research.md §5.5](../../docs/first-impression-research.md)) |
| `recalled_since` | date | yes | First day of the current series of **I remember** answers; `NULL` when there is none. A **Done** that is the card's first answer of the local day sets it when it is `NULL`; **Skip** sets it back to `NULL` |
| `last_revised_on` | date | yes | Local day of the last answer (**Done** or **Skip**). A card counts as recalled once per day, when its first answer of that day is **Done** |
| `memory_state` | enum / text | no | Default `new` (never answered). `learning`: answered, and the series is shorter than 7 days or ended with **Not yet**. `memorized`: the series is at least 7 days long. Set by each answer, never by time: a long break does not change it. The pack order reads it ([PLAYER.md §5](PLAYER.md)). Rules: [first-impression-research.md §5.1, §5.5](../../docs/first-impression-research.md) |
| `next_on` | date | yes | Local day the card is due again; `NULL` until its first answer. After **Done**: series day 3 (series of 0–2 days) or day 7 (3–6 days), or today + 30 when `memorized`. After **Skip**: the day after `last_revised_on`. The pack order reads it |
| `visibility` | enum / text | no | `included` \| `excluded`; default `included` |
| `recall_mode` | boolean | no | "Term first" switch, set in the Constructor and saved with the card. Default `true`; existing cards are `true` too. `true` = the Player shows the term and hides the blocks until “Show answer”; `false` = the whole card at once. A card with no blocks is always shown whole |
| `marker` | smallint | yes | `NULL` = none, `1` = needs edit (blue dot), `2` = to remove (red dot); set from the Constructor or Player toggle; values mirror `ENTITY_MARKER` in contracts |
| `created_at` | timestamptz | no | |
| `updated_at` | timestamptz | no | Bumped on any UPDATE (incl. Done/Skip/marker) |
| `edited_at` | timestamptz | yes | `NULL` until saved from Constructor edit mode; shown as "Edited" on the Topic page; not touched by Done/Skip/marker |

**Indexes:** `(topic_id, position)`; partial or composite index on `(topic_id, visibility, schedule_count)`, which the Player no longer uses

Belongs to exactly one topic. Title is not a constructor block and does not count toward the block limit.

**Revision fields (Player UI):**

Player scheduling ([PRODUCT.md §3.5](PRODUCT.md), [PLAYER.md](PLAYER.md)) uses these fields within a scope (category, topic, single card, or `all`, which is every card of the user):

- **Eligibility:** only `visibility = included` cards enter a Player pack.
- **Pack contents:** up to 3 cards (the client sends 3; the server allows up to 10), picked by `pickPack` from eligible rows not in the client’s `shownEntityIds` for the current round, in the order of [first-impression-research.md §9.3](../../docs/first-impression-research.md). The picked pack is shuffled.
- **After Done:** increment `revised_count` and `schedule_count`. If the Done is the card's first answer of the local day (`last_revised_on` before today), also increment `user_daily_activity.recalled_count` (one drop), set `recalled_since` if it is `NULL`, and set `last_revised_on` to today. It also sets `memory_state` and `next_on` from the series length: `learning` due on series day 3 (0–2 days) or day 7 (3–6 days), or `memorized` due 30 days later (7 days or more). A second Done that day changes neither. The next card is the next item already in the client pack. The following pack is picked again from the current rows.
- **After Skip:** increment `skipped_count`, set `recalled_since` to `NULL` and `last_revised_on` to today only where it is `NULL` or an earlier day (it moves forward only); `recalled_count` is not changed and no drop is given. It also sets `memory_state` to `learning` and `next_on` to the day after `last_revised_on`. Navigation is the same as Done. The card is due tomorrow (`next_on`), and it can come back after a **round reset**.
- **Once per round:** each card in scope is shown at most once per round (`shownEntityIds` on the client; no session table). When a pack request returns empty, shown ids are cleared and a new round starts.
- **Single-card scope:** Play on one card row deals a pack of 1; continue after Done/Skip resets the round and can show the same card again.
- `visibility = excluded` removes the card from the Player candidate set (still editable on Topic detail / constructor).
- The pack order does not read `schedule_count`; the index `(topic_id, visibility, schedule_count)` goes with the column in step 7 of the plan.

---

### 3.3 Constructor blocks

#### `entity_blocks`

Ordered content units for one card. There is **no** separate constructor table.

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `entity_id` | UUID | no | FK → `entities.id` (`ON DELETE CASCADE`) |
| `block_type` | enum / text | no | `text` \| `code` \| `image` \| `list` \| `link` |
| `position` | integer | no | `0`–`19`; unique per card |
| `content_json` | jsonb | yes | Used by `text` and `code` (see §4) |
| `media_asset_id` | UUID | yes | FK → `media_assets.id`; used by `image` |
| `created_at` | timestamptz | no | |
| `updated_at` | timestamptz | no | |

**Indexes / constraints:**

- Unique `(entity_id, position)`
- Check: `position` between `0` and `19` (max **20** blocks per card)
- Type-specific nullability (enforce in DB checks and/or application):

| `block_type` | `content_json` | `media_asset_id` | Child rows |
|--------------|----------------|------------------|------------|
| `text` | required | null | none |
| `code` | required | null | none |
| `image` | null | required | none |
| `list` | options JSON (see §4) | null | `list_block_rows` |
| `link` | required (see §4) | null | none |

---

#### `list_block_rows`

Key–value rows inside a **List** block.

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `block_id` | UUID | no | FK → `entity_blocks.id` (`ON DELETE CASCADE`); block must be `list` |
| `position` | integer | no | Order within the block |
| `left_value` | text | no | Left column |
| `right_value` | text | no | Right column |

**Indexes:** unique `(block_id, position)`

The “+” control in the UI adds a row here; it does not create a new top-level constructor block.

---

### 3.4 Media

#### `media_assets`

Metadata for uploaded files. Binary data lives in object storage; the DB stores the key and attributes only.

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `user_id` | UUID | no | FK → `users.id`; uploader / owner |
| `storage_key` | text | no | Object-storage path or key |
| `mime_type` | text | no | e.g. `image/jpeg` |
| `byte_size` | bigint | no | Size in bytes |
| `original_filename` | text | yes | Client filename at upload |
| `created_at` | timestamptz | no | |

**Indexes:** `(user_id)`

Image blocks reference a row via `entity_blocks.media_asset_id`. Orphan cleanup (unused assets) is an application concern.

---

### 3.5 Activity

#### `user_daily_activity`

Per-user, per-day revision counters for the Home **Daily activity** chart. Written in the same transaction as the card counter on Player **Done** / **Skip** (upsert + increment); read by month. Never recomputed from `entities`.

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `user_id` | UUID | no | PK part; FK → `users.id` (CASCADE); the user who pressed Done/Skip |
| `activity_date` | date | no | PK part; the user's **local** calendar day (from the `X-Timezone` header the frontend sends; UTC fallback) |
| `revised_count` | integer | no | Default `0`; +1 per Done that day |
| `recalled_count` | integer | no | Default `0`; +1 on a card's first answer of the local day when it is Done (one drop each). The drops total is the sum over all days. Never lowered by Skip. The migration fills past days from `revised_count` |
| `skipped_count` | integer | no | Default `0`; +1 per Skip that day |
| `updated_at` | timestamptz | no | |

**Keys:** PK `(user_id, activity_date)` — also serves the month range read.

**Extending:** new daily metrics (e.g. sessions completed) are added as counter columns with default `0`. History is per user, so deleting cards/topics/categories does not change it. Lifetime counters that existed before this table are not backfilled.

---

### 3.6 Feedback

#### `feedback`

A message from the Send feedback page (`POST /feedback`), read and answered by admins. A row is inserted when the message is sent; afterwards it changes only when it is opened (`read_at`), marked unread, or answered.

| Field | Type | Null | Notes |
|-------|------|------|-------|
| `id` | UUID | no | PK |
| `type` | enum | no | `idea`, `bug` or `other` |
| `title` | text | no | Subject, 3–80 characters after trimming |
| `message` | text | no | 5–2000 characters after trimming |
| `email` | text | no | Reply address: the account email for a signed-in user, the typed email for a guest |
| `language` | varchar(5) | no | `uk` or `en`: the page language when sent; the reply email is written in it |
| `user_id` | UUID | yes | FK → `users.id` (SET NULL on delete); null for a guest |
| `page` | text | yes | Bug only: the page the user came from |
| `app_version` | text | yes | Bug only |
| `user_agent` | text | yes | Bug only |
| `screen_size` | text | yes | Bug only, `WIDTHxHEIGHT` |
| `read_at` | timestamptz | yes | Null while unread; set when opened, cleared by Mark as unread |
| `reply_title` | text | yes | Title of the reply, 3–80 characters after trimming |
| `reply_message` | text | yes | Text of the reply, 5–2000 characters after trimming |
| `replied_at` | timestamptz | yes | Set once, when the reply is sent; non-null means answered |
| `replied_by_id` | UUID | yes | FK → `users.id` (SET NULL on delete): the admin who replied |
| `created_at` | timestamptz | no | Default now |

**Keys:** PK `id`; index on `created_at` for the newest-first list. The unread and total counts shown with the list cover the whole table, whatever the filter.

**Extending:** `email` is required today. It could become nullable only if an anonymous mode is added.

---

## 4. `content_json` payload shapes

Editor-specific document schemas may evolve; the DB stores opaque JSON validated by the API.

### Text (`block_type = text`)

Structured rich-text document from **TipTap** (ProseMirror JSON via `editor.getJSON()`):

```json
{
  "type": "doc",
  "content": [
    {
      "type": "paragraph",
      "content": [{ "type": "text", "text": "Example note" }]
    }
  ]
}
```

Exact node schema follows the TipTap extension set configured in the app; treat this as an illustrative shape.

### Code (`block_type = code`)

```json
{
  "language": "typescript",
  "value": "const x = 1;",
  "blurredByDefault": false
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `language` | yes | CodeMirror language id; v1 values: `javascript`, `typescript`; empty string allowed if language is unknown |
| `value` | yes | Source text |
| `blurredByDefault` | yes | When `true`, code is blurred until user reveals it; missing values default to `false` on read |

### Image / List

Image blocks use `media_asset_id` only (no `content_json`). List blocks use `list_block_rows` for row data and `content_json` for display options.

### List (`block_type = list`)

```json
{
  "blurRightSideByDefault": true
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `blurRightSideByDefault` | yes | When `true`, right column is blurred until user reveals it |

### Link (`block_type = link`)

```json
{
  "title": "React docs",
  "url": "https://react.dev/reference/react"
}
```

| Field | Required | Notes |
|-------|----------|-------|
| `title` | yes (may be empty string) | Optional label shown above the link; max 75 characters |
| `url` | yes | Must be a valid `http://` or `https://` URL (max 2000 characters); opened in a new tab |

---

## 5. Seed roles and permissions

### Roles

| `code` | `name` | Purpose |
|--------|--------|---------|
| `user` | Regular user | Default on registration; manages own content |
| `admin` | Admin user | Platform administration; manage users and any content |

Additional roles (e.g. `manager`) are added as rows + `role_permissions` mappings without schema changes.

### Permissions (v1 seed)

| `code` | Meaning |
|--------|---------|
| `content:manage_own` | Create/update/delete own categories, topics, cards, blocks, media |
| `content:manage_any` | Manage any user’s content (admin) |
| `users:manage` | List, activate/deactivate, assign roles to users (admin) |

### Default role → permission map

| Role | Permissions |
|------|-------------|
| `user` | `content:manage_own` |
| `admin` | `content:manage_own`, `content:manage_any`, `users:manage` |

---

## 6. Integrity and business rules

Rules that the schema and application should uphold together (see PRODUCT.md):

| Rule | Enforcement |
|------|-------------|
| Category name required | `categories.name` NOT NULL |
| Category may have zero topics | Allowed |
| Delete category only when empty | `ON DELETE RESTRICT` on `topics.category_id` + app check |
| Topic belongs to exactly one category | `topics.category_id` NOT NULL FK |
| Topic may have zero cards | Allowed |
| Card belongs to exactly one topic | `entities.topic_id` NOT NULL FK |
| Card title required | `entities.title` NOT NULL |
| Revised / skipped counters start at 0 | `revised_count` / `skipped_count` NOT NULL, default `0`; non-negative |
| Done increments revised_count | Player **Done** → `revised_count + 1`; if the Done is the card's first answer of the local day, also `recalled_count + 1` |
| Skip does not count as revised or recalled | Player **Skip** → `skipped_count + 1`; `recalled_count` is never lowered |
| Excluded cards are not Player-eligible | Filter `visibility = 'included'` when building a Player pack |
| 0–20 constructor blocks per card | Unique positions 0–19; app disables add at 20 |
| Block order persisted | `entity_blocks.position` |
| User sees only own content | Filter via `categories.user_id` (admins use `content:manage_any`) |
| Registration assigns regular role | Insert into `user_roles` with `user` |
| Reset tokens are single-use and expiring | `used_at` + `expires_at` checks on consume |
| Onboarding flags are set once | `users.first_entity_created_at` and `users.player_opened_at` are written only while `NULL`; never cleared |
| Feedback email is required | `feedback.email` NOT NULL; the API requires it from a guest and copies it from the account for a signed-in user |
| Feedback context is kept for bugs only | `page`, `app_version`, `user_agent` and `screen_size` are written only when `type = 'bug'` |
| One reply per feedback message | `replied_at` is claimed before the reply mail is sent; a second reply gets 409 |
| Feedback outlives its sender | `user_id` and `replied_by_id` are SET NULL when the account is deleted |

### Ownership queries

- List a user’s categories: `WHERE categories.user_id = :userId`
- Topics / cards / blocks: join through `categories` → `topics` → `entities` → `entity_blocks`
- Admins with `content:manage_any` may omit the owner filter

---

## 7. Scalability notes

- **UUID PKs** keep IDs safe for distributed generation and client-side create flows.
- **Ownership at category level** avoids denormalizing `user_id` onto every child while keeping ACL joins short; add covering indexes on FK columns as volume grows.
- **New block types** extend the `block_type` enum (or check constraint) and either reuse `content_json` / a new side table — hierarchy tables stay unchanged.
- **List rows and media** stay normalized so large lists and many images do not bloat card or block rows.
- **RBAC join tables** allow new roles and permissions without altering `users`.

---

## 8. Out of scope / future

Not modeled in v1 (may appear in later schema revisions):

- Revision **session** / **session summary** tables (Player session state is client-side; durable counters and eligibility are on `entities`)
- Templates / template fields
- Statistics aggregates (beyond summing card counters)
- Category icon, color, description (PRODUCT: optional future fields)
- Email verification tokens (column `email_verified_at` is reserved only)
- Soft deletes / audit log tables
- Sharing or multi-user collaboration on a category
