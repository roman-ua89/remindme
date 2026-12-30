-- AlterTable
ALTER TABLE "entities" ADD COLUMN     "recalled_since" DATE,
ADD COLUMN     "last_revised_on" DATE;

-- AlterTable
ALTER TABLE "user_daily_activity" ADD COLUMN     "recalled_count" INTEGER NOT NULL DEFAULT 0;

-- Existing trees: past days start with recalled_count = revised_count, so nobody who has revised cards starts from zero
UPDATE "user_daily_activity" SET "recalled_count" = "revised_count";
