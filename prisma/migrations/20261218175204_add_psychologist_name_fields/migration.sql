-- AlterTable
ALTER TABLE "psychologists" ADD COLUMN     "first_name" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "last_name" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "title_prefix" TEXT;
