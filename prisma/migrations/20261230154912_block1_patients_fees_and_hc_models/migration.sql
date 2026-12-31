-- AlterEnum
ALTER TYPE "PatientType" ADD VALUE 'COUPLE';

-- AlterTable
ALTER TABLE "clinical_sessions" ADD COLUMN     "dominant_emotions" TEXT,
ADD COLUMN     "legal_note" TEXT,
ADD COLUMN     "paid_at" TIMESTAMP(3),
ADD COLUMN     "session_fee" INTEGER,
ADD COLUMN     "structured_data" JSONB,
ALTER COLUMN "discomfort_score" DROP NOT NULL,
ALTER COLUMN "life_areas" DROP NOT NULL,
ALTER COLUMN "maslow_needs" DROP NOT NULL,
ALTER COLUMN "risk_indicators" DROP NOT NULL;

-- AlterTable
ALTER TABLE "patients" ADD COLUMN     "agreed_fee" INTEGER,
ADD COLUMN     "appointment_day" TEXT,
ADD COLUMN     "appointment_time" TEXT,
ADD COLUMN     "session_frequency" TEXT;

-- CreateTable
CREATE TABLE "initial_interviews" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "psychologist_id" TEXT NOT NULL,
    "interview_date" TIMESTAMP(3) NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "initial_interviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_closures" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "psychologist_id" TEXT NOT NULL,
    "closure_date" TIMESTAMP(3) NOT NULL,
    "epicrisis" TEXT NOT NULL,
    "referred_to" TEXT,
    "closure_reason" TEXT,
    "recommendations" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_closures_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couple_evaluations" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "psychologist_id" TEXT NOT NULL,
    "evaluation_date" TIMESTAMP(3) NOT NULL,
    "session_reference" INTEGER,
    "scores" JSONB NOT NULL,
    "total_score" INTEGER NOT NULL,
    "qualitative_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "couple_evaluations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "initial_interviews_patient_id_key" ON "initial_interviews"("patient_id");

-- CreateIndex
CREATE UNIQUE INDEX "clinical_closures_patient_id_key" ON "clinical_closures"("patient_id");

-- CreateIndex
CREATE INDEX "couple_evaluations_patient_id_evaluation_date_idx" ON "couple_evaluations"("patient_id", "evaluation_date" DESC);

-- AddForeignKey
ALTER TABLE "initial_interviews" ADD CONSTRAINT "initial_interviews_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "initial_interviews" ADD CONSTRAINT "initial_interviews_psychologist_id_fkey" FOREIGN KEY ("psychologist_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_closures" ADD CONSTRAINT "clinical_closures_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_closures" ADD CONSTRAINT "clinical_closures_psychologist_id_fkey" FOREIGN KEY ("psychologist_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_evaluations" ADD CONSTRAINT "couple_evaluations_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couple_evaluations" ADD CONSTRAINT "couple_evaluations_psychologist_id_fkey" FOREIGN KEY ("psychologist_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
