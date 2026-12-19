import React, { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import {
  ClinicalHistoryWorkspace,
  type ActivePatientOption,
} from "@/components/clinical-history-workspace";
import { requirePsychologist } from "@/lib/auth";
import { db } from "@/lib/db";
import type {
  ClinicalSessionRecord,
  EquilibriumOption,
  LifeAreasMap,
  MaslowNeedsMap,
  PaymentStatusOption,
  RiskIndicatorsMap,
  VsPreviousOption,
} from "@/modules/clinical-records/types";

function toIsoDate(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

interface HomePageProps {
  searchParams: Promise<{ patientId?: string }>;
}

async function HomeContent({
  searchParams,
}: {
  searchParams: Promise<{ patientId?: string }>;
}) {
  const user = await requirePsychologist();
  const params = await searchParams;

  const patientRows = await db.patient.findMany({
    where: { psychologistId: user.id, isArchived: false },
    orderBy: { fullName: "asc" },
    select: {
      id: true,
      patientType: true,
      fullName: true,
      dni: true,
      phone: true,
      healthInsurance: true,
    },
  });

  const patients: ActivePatientOption[] = patientRows;
  const selectedPatient =
    patients.find((p) => p.id === params.patientId) ?? patients[0] ?? null;

  const sessionRows = selectedPatient
    ? await db.clinicalSession.findMany({
        where: {
          patientId: selectedPatient.id,
          psychologistId: user.id,
        },
        orderBy: { sessionNumber: "desc" },
      })
    : [];

  const sessions: ClinicalSessionRecord[] = sessionRows.map((row) => ({
    id: row.id,
    patientId: row.patientId,
    sessionNumber: row.sessionNumber,
    sessionDate: toIsoDate(row.sessionDate),
    discomfortScore: row.discomfortScore,
    vsPrevious: (row.vsPrevious ?? "FIRST_FOLLOWUP") as VsPreviousOption,
    lifeAreas: row.lifeAreas as unknown as LifeAreasMap,
    affectedAreasCount: row.affectedAreasCount,
    equilibriumState: (row.equilibriumState ?? "HOMEOSTASIS") as EquilibriumOption,
    maslowNeeds: row.maslowNeeds as unknown as MaslowNeedsMap,
    priorityNeed: row.priorityNeed ?? "",
    riskIndicators: row.riskIndicators as unknown as RiskIndicatorsMap,
    hasRiskAlert: row.hasRiskAlert,
    soapSubjective: row.soapSubjective ?? "",
    soapObjective: row.soapObjective ?? "",
    soapAnalysis: row.soapAnalysis ?? "",
    soapPlan: row.soapPlan ?? "",
    nextSessionDate: toIsoDate(row.nextSessionDate),
    referralNote: row.referralNote ?? "",
    paymentStatus: row.paymentStatus as PaymentStatusOption,
  }));

  return (
    <AppShell user={user}>
      <ClinicalHistoryWorkspace
        patients={patients}
        selectedPatient={selectedPatient}
        sessions={sessions}
        professionalName={user.fullName}
        licenseNumber={user.licenseNumber}
      />
    </AppShell>
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Cargando historia clínica...
        </div>
      }
    >
      <HomeContent searchParams={searchParams} />
    </Suspense>
  );
}
