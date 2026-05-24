-- Remove CLICK payments first (replace with TELEGRAM as fallback, shouldn't exist in prod)
UPDATE "Payment" SET provider = 'TELEGRAM'::"PaymentProvider" WHERE provider = 'CLICK'::"PaymentProvider";

-- Add UZUM value to enum
ALTER TYPE "PaymentProvider" ADD VALUE IF NOT EXISTS 'UZUM';

-- Remove CLICK value (requires recreating the type in PostgreSQL)
-- Step 1: rename old type
ALTER TYPE "PaymentProvider" RENAME TO "PaymentProvider_old";

-- Step 2: create new type without CLICK
CREATE TYPE "PaymentProvider" AS ENUM ('UZUM', 'PAYME', 'TELEGRAM');

-- Step 3: update Payment table to use new type
ALTER TABLE "Payment" ALTER COLUMN provider TYPE "PaymentProvider" USING provider::text::"PaymentProvider";

-- Step 4: drop old type
DROP TYPE "PaymentProvider_old";
