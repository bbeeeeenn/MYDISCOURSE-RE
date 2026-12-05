-- AlterTable
ALTER TABLE "reservations" ADD COLUMN     "visitors" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "notifications_read_idx" ON "notifications"("read");
