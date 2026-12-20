-- CreateEnum
CREATE TYPE "FeedbackType" AS ENUM ('idea', 'bug', 'other');

-- CreateTable
CREATE TABLE "feedback" (
    "id" UUID NOT NULL,
    "type" "FeedbackType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "language" VARCHAR(5) NOT NULL,
    "user_id" UUID,
    "page" TEXT,
    "app_version" TEXT,
    "user_agent" TEXT,
    "screen_size" TEXT,
    "read_at" TIMESTAMPTZ(6),
    "reply_title" TEXT,
    "reply_message" TEXT,
    "replied_at" TIMESTAMPTZ(6),
    "replied_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "feedback_created_at_idx" ON "feedback"("created_at");

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_replied_by_id_fkey" FOREIGN KEY ("replied_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
