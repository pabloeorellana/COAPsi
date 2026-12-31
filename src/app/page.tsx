import React, { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import {
  ClinicalHistoryWorkspace,
  type ActivePatientOption,
} from "@/components/clinical-history-workspace";
import { requirePsychologist } from "@/lib/auth";
import { db } from "@/lib/db";
import type {
  ClinicalClosureRecord,
  ClinicalSessionRecord,
  CoupleEvaluationRecord,
  CoupleEvaluationScoresMap,
  CoupleSessionData,
  EquilibriumOption,
  GroupSessionData,
  InitialInterviewData,
  InitialInterviewRecord,
  LifeAreasMap,
  PaymentStatusOption,
  RiskIndicatorsMap,
  VsPreviousOption,
} from "@/modules/clinical-records/types";

function toIsoDate(d: Date | null): string {
  if (!d) return "";
  return d.toISOString().slice(0, 10);
}

const FALLBACK_LIFE_AREAS: LifeAreasMap = {
  trabajo: { status: "ESTABLE", note: "" },
  familia: { status: "ESTABLE", note: "" },
  pareja: { status: "ESTABLE", note: "" },
  salud: { status: "ESTABLE", note: "" },
  tiempoLibre: { status: "ESTABLE", note: "" },
};

const FALLBACK_RISKS: RiskIndicatorsMap = {
  ideacionSuicida: false,
  autolesiones: false,
  consumoProblematico: false,
  violencia: false,
  exposicionSituacionesRiesgo: false,
  sinIndicadores: true,
};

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
      sessionFrequency: true,
      appointmentDay: true,
      appointmentTime: true,
      agreedFee: true,
    },
  });

  const patients: ActivePatientOption[] = patientRows;
  const selectedPatient =
    patients.find((p) => p.id === params.patientId) ?? patients[0] ?? null;

  const [sessionRows, interviewRow, closureRow, evaluationRows] =
    selectedPatient
      ? await Promise.all([
          db.clinicalSession.findMany({
            where: {
              patientId: selectedPatient.id,
              psychologistId: user.id,
            },
            orderBy: { sessionNumber: "desc" },
          }),
          db.initialInterview.findFirst({
            where: {
              patientId: selectedPatient.id,
              psychologistId: user.id,
            },
          }),
          db.clinicalClosure.findFirst({
            where: {
              patientId: selectedPatient.id,
              psychologistId: user.id,
            },
          }),
          selectedPatient.patientType === "COUPLE"
            ? db.coupleEvaluation.findMany({
                where: {
                  patientId: selectedPatient.id,
                  psychologistId: user.id,
                },
                orderBy: { evaluationDate: "desc" },
              })
            : Promise.resolve([]),
        ])
      : [[], null, null, []];

  const sessions: ClinicalSessionRecord[] = sessionRows.map((row) => ({
    id: row.id,
    patientId: row.patientId,
    sessionNumber: row.sessionNumber,
    sessionDate: toIsoDate(row.sessionDate),
    discomfortScore: row.discomfortScore ?? 0,
    dominantEmotions: row.dominantEmotions ?? "",
    vsPrevious: (row.vsPrevious ?? "FIRST_FOLLOWUP") as VsPreviousOption,
    lifeAreas: (row.lifeAreas as unknown as LifeAreasMap) ?? FALLBACK_LIFE_AREAS,
    affectedAreasCount: row.affectedAreasCount,
    equilibriumState: (row.equilibriumState ?? "HOMEOSTASIS") as EquilibriumOption,
    priorityNeed: row.priorityNeed ?? "",
    riskIndicators:
      (row.riskIndicators as unknown as RiskIndicatorsMap) ?? FALLBACK_RISKS,
    hasRiskAlert: row.hasRiskAlert,
    soapSubjective: row.soapSubjective ?? "",
    soapObjective: row.soapObjective ?? "",
    soapAnalysis: row.soapAnalysis ?? "",
    soapPlan: row.soapPlan ?? "",
    legalNote: row.legalNote ?? "",
    structuredData:
      (row.structuredData as unknown as
        | GroupSessionData
        | CoupleSessionData
        | null) ?? null,
    nextSessionDate: toIsoDate(row.nextSessionDate),
    referralNote: row.referralNote ?? "",
    paymentStatus: row.paymentStatus as PaymentStatusOption,
    sessionFee: row.sessionFee ?? selectedPatient?.agreedFee ?? null,
  }));

  const initialInterview: InitialInterviewRecord | null = interviewRow
    ? {
        id: interviewRow.id,
        patientId: interviewRow.patientId,
        interviewDate: toIsoDate(interviewRow.interviewDate),
        data: interviewRow.data as unknown as InitialInterviewData,
      }
    : null;

  const clinicalClosure: ClinicalClosureRecord | null = closureRow
    ? {
        id: closureRow.id,
        patientId: closureRow.patientId,
        closureDate: toIsoDate(closureRow.closureDate),
        epicrisis: closureRow.epicrisis,
        referredTo: closureRow.referredTo ?? "",
        closureReason: closureRow.closureReason ?? "",
        recommendations: closureRow.recommendations ?? "",
      }
    : null;

  const coupleEvaluations: CoupleEvaluationRecord[] = evaluationRows.map(
    (ev) => ({
      id: ev.id,
      patientId: ev.patientId,
      evaluationDate: toIsoDate(ev.evaluationDate),
      sessionReference: ev.sessionReference,
      scores: ev.scores as unknown as CoupleEvaluationScoresMap,
      totalScore: ev.totalScore,
      qualitativeNotes: ev.qualitativeNotes ?? "",
    })
  );

  return (
    <AppShell user={user}>
      <ClinicalHistoryWorkspace
        patients={patients}
        selectedPatient={selectedPatient}
        sessions={sessions}
        initialInterview={initialInterview}
        clinicalClosure={clinicalClosure}
        coupleEvaluations={coupleEvaluations}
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
