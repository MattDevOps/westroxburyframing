-- Personal promo codes for the welcome popup. Additive and safe to re-run.
CREATE TABLE IF NOT EXISTS "PromoCode" (
  "id"               TEXT NOT NULL,
  "code"             TEXT NOT NULL,
  "campaign"         TEXT NOT NULL,
  "percentOff"       INTEGER NOT NULL,
  "customerId"       TEXT NOT NULL,
  "createdAt"        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "redeemedAt"       TIMESTAMP(3),
  "redeemedByUserId" TEXT,
  "redeemedNote"     TEXT,
  CONSTRAINT "PromoCode_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PromoCode_code_key" ON "PromoCode"("code");
CREATE UNIQUE INDEX IF NOT EXISTS "PromoCode_customerId_campaign_key" ON "PromoCode"("customerId", "campaign");
CREATE INDEX IF NOT EXISTS "PromoCode_campaign_createdAt_idx" ON "PromoCode"("campaign", "createdAt");

DO $$ BEGIN
  ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_customerId_fkey"
    FOREIGN KEY ("customerId") REFERENCES "Customer"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "PromoCode" ADD CONSTRAINT "PromoCode_redeemedByUserId_fkey"
    FOREIGN KEY ("redeemedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
