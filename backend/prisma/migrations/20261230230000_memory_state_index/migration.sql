-- DropIndex
-- The category and topic counts now group by memory_state, so the index on schedule_count is no longer used.
DROP INDEX "entities_topic_id_visibility_schedule_count_idx";

-- CreateIndex
CREATE INDEX "entities_topic_id_visibility_memory_state_idx" ON "entities"("topic_id", "visibility", "memory_state");

-- The schedule_count column is not dropped here: the version still live during the deploy reads it. The next deploy drops it.
