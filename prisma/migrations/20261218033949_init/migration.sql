-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('PSYCHOLOGIST', 'ADMIN');

-- CreateEnum
CREATE TYPE "PatientType" AS ENUM ('INDIVIDUAL', 'GROUP');

-- CreateEnum
CREATE TYPE "SessionComparison" AS ENUM ('BETTER', 'SAME', 'WORSE', 'FIRST_FOLLOWUP');

-- CreateEnum
CREATE TYPE "EquilibriumState" AS ENUM ('HOMEOSTASIS', 'PARTIAL', 'CHAOS');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('LOGIN', 'CREATE', 'UPDATE', 'ARCHIVE', 'RESTORE');

-- CreateTable
CREATE TABLE "psychologists" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "license_number" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'PSYCHOLOGIST',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "psychologists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "psychologist_id" TEXT NOT NULL,
    "patient_type" "PatientType" NOT NULL DEFAULT 'INDIVIDUAL',
    "full_name" TEXT NOT NULL,
    "dni" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "health_insurance" TEXT,
    "emergency_contact" TEXT,
    "initial_notes" TEXT,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clinical_sessions" (
    "id" TEXT NOT NULL,
    "patient_id" TEXT NOT NULL,
    "psychologist_id" TEXT NOT NULL,
    "session_number" INTEGER NOT NULL,
    "session_date" TIMESTAMP(3) NOT NULL,
    "discomfort_score" INTEGER NOT NULL,
    "vs_previous" "SessionComparison",
    "life_areas" JSONB NOT NULL,
    "affected_areas_count" INTEGER NOT NULL DEFAULT 0,
    "equilibrium_state" "EquilibriumState",
    "maslow_needs" JSONB NOT NULL,
    "priority_need" TEXT,
    "risk_indicators" JSONB NOT NULL,
    "has_risk_alert" BOOLEAN NOT NULL DEFAULT false,
    "soap_subjective" TEXT,
    "soap_objective" TEXT,
    "soap_analysis" TEXT,
    "soap_plan" TEXT,
    "next_session_date" TIMESTAMP(3),
    "referral_note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "clinical_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "entity" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "psychologists_email_key" ON "psychologists"("email");

-- CreateIndex
CREATE INDEX "patients_psychologist_id_is_archived_full_name_idx" ON "patients"("psychologist_id", "is_archived", "full_name");

-- CreateIndex
CREATE INDEX "patients_psychologist_id_dni_idx" ON "patients"("psychologist_id", "dni");

-- CreateIndex
CREATE INDEX "clinical_sessions_patient_id_session_date_idx" ON "clinical_sessions"("patient_id", "session_date" DESC);

-- CreateIndex
CREATE INDEX "clinical_sessions_psychologist_id_has_risk_alert_idx" ON "clinical_sessions"("psychologist_id", "has_risk_alert");

-- CreateIndex
CREATE INDEX "audit_logs_actor_id_created_at_idx" ON "audit_logs"("actor_id", "created_at" DESC);

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_psychologist_id_fkey" FOREIGN KEY ("psychologist_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_sessions" ADD CONSTRAINT "clinical_sessions_patient_id_fkey" FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clinical_sessions" ADD CONSTRAINT "clinical_sessions_psychologist_id_fkey" FOREIGN KEY ("psychologist_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "psychologists"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
