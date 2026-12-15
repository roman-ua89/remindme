-- AlterTable
ALTER TABLE "users" ADD COLUMN     "first_entity_created_at" TIMESTAMPTZ(6),
ADD COLUMN     "player_opened_at" TIMESTAMPTZ(6);

-- Backfill: users who already used the app keep their onboarding state.
-- Earliest entity creation per user (entities are owned through topics and categories).
UPDATE "users" AS u
SET "first_entity_created_at" = firsts.first_created_at
FROM (
    SELECT c."user_id", MIN(e."created_at") AS first_created_at
    FROM "entities" e
    JOIN "topics" t ON t."id" = e."topic_id"
    JOIN "categories" c ON c."id" = t."category_id"
    GROUP BY c."user_id"
) AS firsts
WHERE firsts."user_id" = u."id" AND u."first_entity_created_at" IS NULL;

-- No entity left but a daily activity row: they created entities before.
UPDATE "users" AS u
SET "first_entity_created_at" = now()
WHERE u."first_entity_created_at" IS NULL
  AND EXISTS (SELECT 1 FROM "user_daily_activity" d WHERE d."user_id" = u."id");

-- Player opened: the same signals the former derived playerOpened used.
UPDATE "users" AS u
SET "player_opened_at" = now()
WHERE u."player_opened_at" IS NULL
  AND (
      EXISTS (
          SELECT 1 FROM "user_daily_activity" d
          WHERE d."user_id" = u."id"
            AND (d."player_seconds" > 0 OR d."revised_count" > 0 OR d."skipped_count" > 0)
      )
      OR EXISTS (
          SELECT 1 FROM "entities" e
          JOIN "topics" t ON t."id" = e."topic_id"
          JOIN "categories" c ON c."id" = t."category_id"
          WHERE c."user_id" = u."id" AND (e."revised_count" > 0 OR e."skipped_count" > 0)
      )
  );
