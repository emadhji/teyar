CREATE TYPE "LinkState" AS ENUM ('PENDING','APPROVED','REJECTED');
CREATE TABLE meter_link_requests (
 id SERIAL PRIMARY KEY,
 "subscriberId" INTEGER NOT NULL REFERENCES subscribers(id) ON UPDATE CASCADE,
 "meterNo" TEXT NOT NULL CHECK ("meterNo" ~ '^[0-9]{6}$'),
 state "LinkState" NOT NULL DEFAULT 'PENDING',
 reason TEXT,
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
 "decidedAt" TIMESTAMP(3),
 "reviewerId" INTEGER REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
 CHECK ((state='PENDING') = ("decidedAt" IS NULL)),
 CHECK ((state='REJECTED') = (reason IS NOT NULL))
);
CREATE INDEX "meter_link_requests_subscriberId_createdAt_idx" ON meter_link_requests("subscriberId","createdAt");
CREATE UNIQUE INDEX one_pending_meter ON meter_link_requests("meterNo") WHERE state='PENDING';
UPDATE users u SET "areaId"=m.area FROM (
 SELECT "subscriberId",min("areaId") AS area FROM meters GROUP BY "subscriberId" HAVING count(DISTINCT "areaId")=1
) m WHERE u.id=m."subscriberId" AND u.role='SUBSCRIBER' AND u."areaId" IS NULL;
