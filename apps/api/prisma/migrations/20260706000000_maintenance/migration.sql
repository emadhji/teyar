ALTER TABLE fault_reports
 ADD COLUMN "outageAt" TIMESTAMP(3),
 ADD COLUMN "repairStartedAt" TIMESTAMP(3),
 ADD COLUMN cause TEXT,
 ADD COLUMN "repairResult" TEXT,
 ADD COLUMN "restoredAt" TIMESTAMP(3),
 ADD CONSTRAINT maintenance_steps CHECK (
   ("repairStartedAt" IS NULL OR cause IS NOT NULL) AND
   ("repairResult" IS NULL OR "repairStartedAt" IS NOT NULL) AND
   ("restoredAt" IS NULL OR ("repairResult" IS NOT NULL AND state='RESOLVED'))
 );
CREATE UNIQUE INDEX one_active_outage ON fault_reports("meterNo") WHERE cause IS NOT NULL AND "restoredAt" IS NULL;
