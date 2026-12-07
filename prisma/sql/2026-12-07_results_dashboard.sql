-- Results dashboard tables. Additive and safe to re-run.
CREATE TABLE IF NOT EXISTS "SiteEvent" (
  "id"        TEXT NOT NULL,
  "type"      TEXT NOT NULL,
  "path"      TEXT,
  "fromAds"   BOOLEAN NOT NULL DEFAULT false,
  "source"    TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SiteEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "SiteEvent_type_createdAt_idx" ON "SiteEvent"("type", "createdAt");

CREATE TABLE IF NOT EXISTS "WeeklyMetric" (
  "id"            TEXT NOT NULL,
  "weekStart"     TIMESTAMP(3) NOT NULL,
  "adSpend"       INTEGER,
  "adClicks"      INTEGER,
  "adImpressions" INTEGER,
  "adCalls"       INTEGER,
  "shopSales"     INTEGER,
  "shopOrders"    INTEGER,
  "notes"         TEXT,
  "updatedAt"     TIMESTAMP(3) NOT NULL,
  "updatedBy"     TEXT,
  CONSTRAINT "WeeklyMetric_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "WeeklyMetric_weekStart_key" ON "WeeklyMetric"("weekStart");

CREATE TABLE IF NOT EXISTS "MarketingChange" (
  "id"        TEXT NOT NULL,
  "date"      TIMESTAMP(3) NOT NULL,
  "title"     TEXT NOT NULL,
  "details"   TEXT,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MarketingChange_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "MarketingChange_date_idx" ON "MarketingChange"("date");
