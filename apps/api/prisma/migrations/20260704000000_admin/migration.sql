CREATE TABLE settings (
 id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id=1),
 "reviewPercent" INTEGER NOT NULL DEFAULT 50 CHECK ("reviewPercent" BETWEEN 1 AND 500),
 notice TEXT NOT NULL DEFAULT ''
);
INSERT INTO settings DEFAULT VALUES;
ALTER TABLE billing_cycles ADD CONSTRAINT distinct_periods EXCLUDE USING gist
 (tstzrange("startsAt","endsAt",'[)') WITH &&);
