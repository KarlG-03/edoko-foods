-- Manual bookings may not know these details yet, and carry an admin note.
ALTER TABLE "orders" ADD COLUMN     "notes" TEXT,
ALTER COLUMN "customerEmail" DROP NOT NULL,
ALTER COLUMN "customerPhone" DROP NOT NULL,
ALTER COLUMN "eventTime" DROP NOT NULL,
ALTER COLUMN "eventLocation" DROP NOT NULL,
ALTER COLUMN "guestCount" DROP NOT NULL;
