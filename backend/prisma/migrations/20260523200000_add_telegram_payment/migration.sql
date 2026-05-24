-- AlterEnum
ALTER TYPE "PaymentProvider" ADD VALUE 'TELEGRAM';

-- Remove CLICK value (rename existing CLICK values first if any, then drop - since DB is fresh we can just remove)
-- Since the DB is in development and likely has no CLICK payments, we create a new type
CREATE TYPE "PaymentProvider_new" AS ENUM ('PAYME', 'TELEGRAM');
ALTER TABLE "Payment" ALTER COLUMN "provider" TYPE "PaymentProvider_new" USING ("provider"::text::"PaymentProvider_new");
ALTER TYPE "PaymentProvider" RENAME TO "PaymentProvider_old";
ALTER TYPE "PaymentProvider_new" RENAME TO "PaymentProvider";
DROP TYPE "PaymentProvider_old";
