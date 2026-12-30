-- AlterTable
-- Nothing reads the column since task 103, which was deployed before this migration.
ALTER TABLE "entities" DROP COLUMN "schedule_count";
