-- AlterTable
ALTER TABLE "users" ADD COLUMN     "notifyFinance" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "notifySupport" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP;

-- AlterTable
ALTER TABLE "meters" ADD COLUMN     "budget" INTEGER;

-- AlterTable
ALTER TABLE "objections" ADD COLUMN     "history" JSONB NOT NULL DEFAULT '[]';

-- AlterTable
ALTER TABLE "fault_reports" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'أخرى',
ADD COLUMN     "decision" TEXT,
ADD COLUMN     "history" JSONB NOT NULL DEFAULT '[]';

-- CreateTable
CREATE TABLE "objection_files" (
    "objectionId" INTEGER NOT NULL,
    "content" BYTEA NOT NULL,
    "extension" TEXT NOT NULL,

    CONSTRAINT "objection_files_pkey" PRIMARY KEY ("objectionId")
);

-- AddForeignKey
ALTER TABLE "objection_files" ADD CONSTRAINT "objection_files_objectionId_fkey" FOREIGN KEY ("objectionId") REFERENCES "objections"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE meters ADD CHECK (budget IS NULL OR budget > 0);
ALTER TABLE objection_files ADD CHECK (octet_length(content) BETWEEN 1 AND 2097152);

-- Keep a status timeline for both current and future staff workflows.
CREATE FUNCTION track_ticket() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' OR NEW.state IS DISTINCT FROM OLD.state OR NEW.decision IS DISTINCT FROM OLD.decision THEN
  NEW.history := NEW.history || jsonb_build_array(jsonb_build_object('state',NEW.state,'at',now(),'decision',NEW.decision));
 END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER objection_history BEFORE INSERT OR UPDATE OF state, decision ON objections
FOR EACH ROW EXECUTE FUNCTION track_ticket();
CREATE TRIGGER fault_history BEFORE INSERT OR UPDATE OF state, decision ON fault_reports
FOR EACH ROW EXECUTE FUNCTION track_ticket();
