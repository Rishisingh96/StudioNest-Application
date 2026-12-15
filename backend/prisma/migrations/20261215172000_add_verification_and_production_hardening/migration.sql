-- CreateEnum
CREATE TYPE "VerificationChannel" AS ENUM ('EMAIL', 'PHONE');

-- CreateEnum
CREATE TYPE "VerificationPurpose" AS ENUM ('REGISTER_VERIFY', 'PHONE_VERIFY', 'PASSWORD_RESET');

-- AlterEnum
ALTER TYPE "StudioServiceType" ADD VALUE 'DIGITAL_RESTORATION';
ALTER TYPE "StudioServiceType" ADD VALUE 'BANNER_POSTER';
ALTER TYPE "StudioServiceType" ADD VALUE 'EVENT_MATERIALS';
ALTER TYPE "StudioServiceType" ADD VALUE 'INVITATION_CARD';
ALTER TYPE "StudioServiceType" ADD VALUE 'CUSTOM_MUG';
ALTER TYPE "StudioServiceType" ADD VALUE 'TSHIRT_PRINTING';

-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "razorpay_order_id" TEXT;

-- AlterTable
ALTER TABLE "studio_orders" ADD COLUMN     "specifications" JSONB;

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "is_email_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_phone_verified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "phone" TEXT;

-- CreateTable
CREATE TABLE "verification_codes" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "channel" "VerificationChannel" NOT NULL,
    "purpose" "VerificationPurpose" NOT NULL,
    "target" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verification_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "verification_codes_user_id_channel_purpose_idx" ON "verification_codes"("user_id", "channel", "purpose");

-- CreateIndex
CREATE INDEX "verification_codes_target_purpose_idx" ON "verification_codes"("target", "purpose");

-- CreateIndex
CREATE UNIQUE INDEX "orders_razorpay_order_id_key" ON "orders"("razorpay_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_key" ON "users"("phone");

-- CreateIndex
CREATE INDEX "users_phone_idx" ON "users"("phone");

-- AddForeignKey
ALTER TABLE "verification_codes" ADD CONSTRAINT "verification_codes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
