-- CreateEnum
CREATE TYPE "MemoryState" AS ENUM ('new', 'learning', 'memorized');

-- AlterTable
ALTER TABLE "entities" ADD COLUMN     "memory_state" "MemoryState" NOT NULL DEFAULT 'new',
ADD COLUMN     "next_on" DATE;

-- Existing cards with a last answer: the same rule as the answers (lib/memory-state.ts), from the stored dates.
-- The series is the days from recalled_since to last_revised_on. recalled_since NULL means the last answer was "Not yet".
UPDATE "entities"
SET
    "memory_state" = CASE
        WHEN "recalled_since" IS NOT NULL AND "last_revised_on" - "recalled_since" >= 7 THEN 'memorized'::"MemoryState"
        ELSE 'learning'::"MemoryState"
    END,
    "next_on" = CASE
        WHEN "recalled_since" IS NULL THEN "last_revised_on" + 1
        WHEN "last_revised_on" - "recalled_since" >= 7 THEN "last_revised_on" + 30
        WHEN "last_revised_on" - "recalled_since" >= 3 THEN "recalled_since" + 7
        ELSE "recalled_since" + 3
    END
WHERE "last_revised_on" IS NOT NULL;

-- Existing cards answered before last_revised_on was stored: learning, due today (no series is known)
UPDATE "entities"
SET "memory_state" = 'learning'::"MemoryState", "next_on" = CURRENT_DATE
WHERE "last_revised_on" IS NULL AND ("revised_count" > 0 OR "skipped_count" > 0);
