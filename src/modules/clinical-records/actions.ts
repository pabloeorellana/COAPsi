"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requirePsychologist } from "@/lib/auth";
import {
  clinicalSessionSchema,
  type ClinicalSessionInput,
} from "@/modules/clinical-records/types";

export interface SaveSessionResult {
  ok: boolean;
  error?: string;
  sessionId?: string;
  sessionNumber?: number;
}

export async function saveClinicalSessionAction(
  input: ClinicalSessionInput
): Promise<SaveSessionResult> {
  const user = await requirePsychologist();
  const parsed = clinicalSessionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de sesión inválidos.",
    };
  }

  const data = parsed.data;

  // Verificar que el paciente pertenezca al psicólogo logueado
  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true },
  });

  if (!patient) {
    return {
      ok: false,
      error: "Paciente no encontrado o sin permisos de acceso.",
    };
  }

  // Cálculo en servidor de áreas afectadas y bandera de riesgo
  const affectedAreasCount = Object.values(data.lifeAreas).filter(
    (area) => area.status === "AFECTADA" || area.status === "CRISIS"
  ).length;

  const hasRiskAlert =
    data.riskIndicators.ideacionSuicida ||
    data.riskIndicators.autolesiones ||
    data.riskIndicators.consumoProblematico ||
    data.riskIndicators.violencia;

  const normalizedRisks = {
    ...data.riskIndicators,
    sinIndicadores: !hasRiskAlert,
  };

  const sessionDate = new Date(`${data.sessionDate}T12:00:00-03:00`);
  const nextSessionDate = data.nextSessionDate
    ? new Date(`${data.nextSessionDate}T12:00:00-03:00`)
    : null;

  if (data.sessionId) {
    const existing = await db.clinicalSession.findFirst({
      where: {
        id: data.sessionId,
        patientId: patient.id,
        psychologistId: user.id,
      },
      select: { id: true, sessionNumber: true },
    });

    if (!existing) {
      return {
        ok: false,
        error: "Sesión no encontrada o sin permisos de edición.",
      };
    }

    await db.clinicalSession.update({
      where: { id: existing.id },
      data: {
        sessionDate,
        discomfortScore: data.discomfortScore,
        vsPrevious: data.vsPrevious,
        lifeAreas: data.lifeAreas,
        affectedAreasCount,
        equilibriumState: data.equilibriumState,
        maslowNeeds: data.maslowNeeds,
        priorityNeed: data.priorityNeed.trim() || null,
        riskIndicators: normalizedRisks,
        hasRiskAlert,
        soapSubjective: data.soapSubjective.trim() || null,
        soapObjective: data.soapObjective.trim() || null,
        soapAnalysis: data.soapAnalysis.trim() || null,
        soapPlan: data.soapPlan.trim() || null,
        nextSessionDate,
        referralNote: data.referralNote.trim() || null,
        paymentStatus: data.paymentStatus,
      },
    });

    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: "UPDATE",
        entity: "ClinicalSession",
        entityId: existing.id,
      },
    });

    revalidatePath("/");
    revalidatePath("/pacientes");

    return {
      ok: true,
      sessionId: existing.id,
      sessionNumber: existing.sessionNumber,
    };
  }

  // Creación transaccional con N° de sesión correlativo
  const created = await db.$transaction(async (tx) => {
    const last = await tx.clinicalSession.findFirst({
      where: { patientId: patient.id, psychologistId: user.id },
      orderBy: { sessionNumber: "desc" },
      select: { sessionNumber: true },
    });

    const nextNumber = (last?.sessionNumber ?? 0) + 1;

    const session = await tx.clinicalSession.create({
      data: {
        patientId: patient.id,
        psychologistId: user.id,
        sessionNumber: nextNumber,
        sessionDate,
        discomfortScore: data.discomfortScore,
        vsPrevious: data.vsPrevious,
        lifeAreas: data.lifeAreas,
        affectedAreasCount,
        equilibriumState: data.equilibriumState,
        maslowNeeds: data.maslowNeeds,
        priorityNeed: data.priorityNeed.trim() || null,
        riskIndicators: normalizedRisks,
        hasRiskAlert,
        soapSubjective: data.soapSubjective.trim() || null,
        soapObjective: data.soapObjective.trim() || null,
        soapAnalysis: data.soapAnalysis.trim() || null,
        soapPlan: data.soapPlan.trim() || null,
        nextSessionDate,
        referralNote: data.referralNote.trim() || null,
        paymentStatus: data.paymentStatus,
      },
    });

    await tx.auditLog.create({
      data: {
        actorId: user.id,
        action: "CREATE",
        entity: "ClinicalSession",
        entityId: session.id,
      },
    });

    return session;
  });

  revalidatePath("/");
  revalidatePath("/pacientes");

  return {
    ok: true,
    sessionId: created.id,
    sessionNumber: created.sessionNumber,
  };
}
