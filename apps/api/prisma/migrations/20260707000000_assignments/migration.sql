ALTER TABLE meters ALTER COLUMN "subscriberId" DROP NOT NULL;
CREATE TABLE meter_assignments (
 id SERIAL PRIMARY KEY,
 "meterNo" TEXT NOT NULL REFERENCES meters(number) ON UPDATE CASCADE,
 "subscriberId" INTEGER NOT NULL REFERENCES subscribers(id) ON UPDATE CASCADE,
 "startedAt" TIMESTAMPTZ(3),
 "endedAt" TIMESTAMPTZ(3),
 CHECK ("endedAt" >= "startedAt")
);
CREATE UNIQUE INDEX one_active_assignment ON meter_assignments("meterNo") WHERE "endedAt" IS NULL;
CREATE INDEX "meter_assignments_subscriberId_idx" ON meter_assignments("subscriberId");
INSERT INTO meter_assignments("meterNo","subscriberId") SELECT number,"subscriberId" FROM meters;
CREATE TABLE unlink_requests (
 id SERIAL PRIMARY KEY,
 "assignmentId" INT NOT NULL REFERENCES meter_assignments(id) ON UPDATE CASCADE,
 reason TEXT NOT NULL, state "LinkState" NOT NULL DEFAULT 'PENDING',
 "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT now(),
 "decidedAt" TIMESTAMPTZ(3), "reviewerId" INT REFERENCES users(id), decision TEXT,
 CHECK ((state='PENDING') = ("decidedAt" IS NULL))
);
CREATE UNIQUE INDEX one_pending_unlink ON unlink_requests("assignmentId") WHERE state='PENDING';
-- Bind readings to their actual time interval, even if imported late.
CREATE FUNCTION bind_assignment() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_TABLE_NAME='meter_readings' THEN
   SELECT id INTO STRICT NEW."assignmentId" FROM meter_assignments
    WHERE "meterNo"=NEW."meterNo" AND ("startedAt" IS NULL OR "startedAt" <= NEW."measuredAt")
      AND ("endedAt" IS NULL OR NEW."measuredAt" < "endedAt");
 ELSE
   SELECT id INTO STRICT NEW."assignmentId" FROM meter_assignments
    WHERE "meterNo"=NEW."meterNo" AND "endedAt" IS NULL;
 END IF;
 RETURN NEW;
END $$;
DO $$
DECLARE t text;
BEGIN
 FOREACH t IN ARRAY ARRAY['meter_readings','invoices','fault_reports'] LOOP
 EXECUTE format('ALTER TABLE %I ADD COLUMN "assignmentId" INT REFERENCES meter_assignments(id) ON UPDATE CASCADE',t);
 EXECUTE format('UPDATE %I AS x SET "assignmentId"=a.id FROM meter_assignments a WHERE x."meterNo"=a."meterNo"',t);
 EXECUTE format('ALTER TABLE %I ALTER COLUMN "assignmentId" SET NOT NULL',t);
 EXECUTE format('CREATE INDEX ON %I("assignmentId")',t);
 EXECUTE format('CREATE TRIGGER stamp_assignment BEFORE INSERT ON %I FOR EACH ROW EXECUTE FUNCTION bind_assignment()',t);
 END LOOP;
END $$;
ALTER TABLE wallet_transactions ADD COLUMN method TEXT;
ALTER TABLE invoices ADD COLUMN "remindedAt" TIMESTAMPTZ(3);
