"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requirePsychologist } from "@/lib/auth";
import {
  clinicalClosureSchema,
  clinicalSessionSchema,
  coupleEvaluationSchema,
  initialInterviewSchema,
  structuredSessionSchema,
  type ClinicalClosureInput,
  type ClinicalSessionInput,
  type CoupleEvaluationInput,
  type InitialInterviewInput,
  type StructuredSessionInput,
} from "@/modules/clinical-records/types";

export interface SaveSessionResult {
  ok: boolean;
  error?: string;
  sessionId?: string;
  sessionNumber?: number;
}

export interface SaveRecordResult {
  ok: boolean;
  error?: string;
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

  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true, agreedFee: true },
  });

  if (!patient) {
    return {
      ok: false,
      error: "Paciente no encontrado o sin permisos de acceso.",
    };
  }

  const affectedAreasCount = Object.values(data.lifeAreas).filter(
    (area) => area.status === "AFECTADA" || area.status === "CRISIS"
  ).length;

  const hasRiskAlert =
    data.riskIndicators.ideacionSuicida ||
    data.riskIndicators.autolesiones ||
    data.riskIndicators.consumoProblematico ||
    data.riskIndicators.violencia ||
    data.riskIndicators.exposicionSituacionesRiesgo;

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
      select: { id: true, sessionNumber: true, sessionFee: true, paidAt: true },
    });

    if (!existing) {
      return {
        ok: false,
        error: "Sesión no encontrada o sin permisos de edición.",
      };
    }

    const resolvedFee =
      data.sessionFee !== undefined
        ? data.sessionFee
        : existing.sessionFee ?? patient.agreedFee ?? null;
    const resolvedPaidAt =
      data.paymentStatus === "PAID" ? (existing.paidAt ?? new Date()) : null;

    await db.clinicalSession.update({
      where: { id: existing.id },
      data: {
        sessionDate,
        discomfortScore: data.discomfortScore,
        dominantEmotions: data.dominantEmotions.trim() || null,
        vsPrevious: data.vsPrevious,
        lifeAreas: data.lifeAreas,
        affectedAreasCount,
        equilibriumState: data.equilibriumState,
        riskIndicators: normalizedRisks,
        hasRiskAlert,
        soapSubjective: data.soapSubjective.trim() || null,
        soapObjective: data.soapObjective.trim() || null,
        soapAnalysis: data.soapAnalysis.trim() || null,
        soapPlan: data.soapPlan.trim() || null,
        legalNote: data.legalNote.trim() || null,
        nextSessionDate,
        referralNote: data.referralNote.trim() || null,
        paymentStatus: data.paymentStatus,
        sessionFee: resolvedFee,
        paidAt: resolvedPaidAt,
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

  const created = await db.$transaction(async (tx) => {
    const last = await tx.clinicalSession.findFirst({
      where: { patientId: patient.id, psychologistId: user.id },
      orderBy: { sessionNumber: "desc" },
      select: { sessionNumber: true },
    });

    const nextNumber = (last?.sessionNumber ?? 0) + 1;
    const resolvedFee =
      data.sessionFee !== undefined ? data.sessionFee : patient.agreedFee ?? null;
    const resolvedPaidAt = data.paymentStatus === "PAID" ? new Date() : null;

    const session = await tx.clinicalSession.create({
      data: {
        patientId: patient.id,
        psychologistId: user.id,
        sessionNumber: nextNumber,
        sessionDate,
        discomfortScore: data.discomfortScore,
        dominantEmotions: data.dominantEmotions.trim() || null,
        vsPrevious: data.vsPrevious,
        lifeAreas: data.lifeAreas,
        affectedAreasCount,
        equilibriumState: data.equilibriumState,
        riskIndicators: normalizedRisks,
        hasRiskAlert,
        soapSubjective: data.soapSubjective.trim() || null,
        soapObjective: data.soapObjective.trim() || null,
        soapAnalysis: data.soapAnalysis.trim() || null,
        soapPlan: data.soapPlan.trim() || null,
        legalNote: data.legalNote.trim() || null,
        nextSessionDate,
        referralNote: data.referralNote.trim() || null,
        paymentStatus: data.paymentStatus,
        sessionFee: resolvedFee,
        paidAt: resolvedPaidAt,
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

export async function saveInitialInterviewAction(
  input: InitialInterviewInput
): Promise<SaveRecordResult> {
  const user = await requirePsychologist();
  const parsed = initialInterviewSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const data = parsed.data;
  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true },
  });

  if (!patient) {
    return { ok: false, error: "Paciente no encontrado o sin permisos." };
  }

  const interviewDate = new Date(`${data.interviewDate}T12:00:00-03:00`);

  const saved = await db.initialInterview.upsert({
    where: { patientId: patient.id },
    update: {
      interviewDate,
      data: data.data,
    },
    create: {
      patientId: patient.id,
      psychologistId: user.id,
      interviewDate,
      data: data.data,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "UPDATE",
      entity: "InitialInterview",
      entityId: saved.id,
    },
  });

  revalidatePath("/");
  return { ok: true };
}

export async function saveClinicalClosureAction(
  input: ClinicalClosureInput
): Promise<SaveRecordResult> {
  const user = await requirePsychologist();
  const parsed = clinicalClosureSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const data = parsed.data;
  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true },
  });

  if (!patient) {
    return { ok: false, error: "Paciente no encontrado o sin permisos." };
  }

  const closureDate = new Date(`${data.closureDate}T12:00:00-03:00`);

  const saved = await db.clinicalClosure.upsert({
    where: { patientId: patient.id },
    update: {
      closureDate,
      epicrisis: data.epicrisis,
      referredTo: data.referredTo.trim() || null,
      closureReason: data.closureReason.trim() || null,
      recommendations: data.recommendations.trim() || null,
    },
    create: {
      patientId: patient.id,
      psychologistId: user.id,
      closureDate,
      epicrisis: data.epicrisis,
      referredTo: data.referredTo.trim() || null,
      closureReason: data.closureReason.trim() || null,
      recommendations: data.recommendations.trim() || null,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "UPDATE",
      entity: "ClinicalClosure",
      entityId: saved.id,
    },
  });

  revalidatePath("/");
  return { ok: true };
}

export async function saveStructuredSessionAction(
  input: StructuredSessionInput
): Promise<SaveSessionResult> {
  const user = await requirePsychologist();
  const parsed = structuredSessionSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos de sesión inválidos.",
    };
  }

  const data = parsed.data;
  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true, agreedFee: true },
  });

  if (!patient) {
    return {
      ok: false,
      error: "Paciente no encontrado o sin permisos de acceso.",
    };
  }

  const sessionDate = new Date(`${data.sessionDate}T12:00:00-03:00`);
  const nextSessionDate = data.nextSessionDate
    ? new Date(`${data.nextSessionDate}T12:00:00-03:00`)
    : null;
  const jsonPayload = JSON.parse(JSON.stringify(data.structuredData));

  if (data.sessionId) {
    const existing = await db.clinicalSession.findFirst({
      where: {
        id: data.sessionId,
        patientId: patient.id,
        psychologistId: user.id,
      },
      select: { id: true, sessionNumber: true, sessionFee: true, paidAt: true },
    });

    if (!existing) {
      return { ok: false, error: "Sesión no encontrada." };
    }

    const resolvedFee =
      data.sessionFee !== undefined
        ? data.sessionFee
        : existing.sessionFee ?? patient.agreedFee ?? null;
    const resolvedPaidAt =
      data.paymentStatus === "PAID" ? (existing.paidAt ?? new Date()) : null;

    await db.clinicalSession.update({
      where: { id: existing.id },
      data: {
        sessionDate,
        nextSessionDate,
        structuredData: jsonPayload,
        paymentStatus: data.paymentStatus,
        sessionFee: resolvedFee,
        paidAt: resolvedPaidAt,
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

  const created = await db.$transaction(async (tx) => {
    const last = await tx.clinicalSession.findFirst({
      where: { patientId: patient.id, psychologistId: user.id },
      orderBy: { sessionNumber: "desc" },
      select: { sessionNumber: true },
    });

    const nextNumber = (last?.sessionNumber ?? 0) + 1;
    const resolvedFee =
      data.sessionFee !== undefined ? data.sessionFee : patient.agreedFee ?? null;
    const resolvedPaidAt = data.paymentStatus === "PAID" ? new Date() : null;

    const session = await tx.clinicalSession.create({
      data: {
        patientId: patient.id,
        psychologistId: user.id,
        sessionNumber: nextNumber,
        sessionDate,
        nextSessionDate,
        structuredData: jsonPayload,
        paymentStatus: data.paymentStatus,
        sessionFee: resolvedFee,
        paidAt: resolvedPaidAt,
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

export async function saveCoupleEvaluationAction(
  input: CoupleEvaluationInput
): Promise<SaveRecordResult & { evaluationId?: string }> {
  const user = await requirePsychologist();
  const parsed = coupleEvaluationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
    };
  }

  const data = parsed.data;
  const patient = await db.patient.findFirst({
    where: { id: data.patientId, psychologistId: user.id },
    select: { id: true },
  });

  if (!patient) {
    return { ok: false, error: "Paciente no encontrado o sin permisos." };
  }

  const totalScore =
    data.scores.seguridadVincular.score +
    data.scores.comunicacion.score +
    data.scores.empatiaMutua.score +
    data.scores.responsabilidadAfectiva.score +
    data.scores.compromisoProceso.score;

  const evaluationDate = new Date(`${data.evaluationDate}T12:00:00-03:00`);

  if (data.evaluationId) {
    const existing = await db.coupleEvaluation.findFirst({
      where: {
        id: data.evaluationId,
        patientId: patient.id,
        psychologistId: user.id,
      },
      select: { id: true },
    });

    if (!existing) {
      return { ok: false, error: "Evaluación no encontrada." };
    }

    await db.coupleEvaluation.update({
      where: { id: existing.id },
      data: {
        evaluationDate,
        sessionReference: data.sessionReference ?? null,
        scores: data.scores,
        totalScore,
        qualitativeNotes: data.qualitativeNotes.trim() || null,
      },
    });

    await db.auditLog.create({
      data: {
        actorId: user.id,
        action: "UPDATE",
        entity: "CoupleEvaluation",
        entityId: existing.id,
      },
    });

    revalidatePath("/");
    return { ok: true, evaluationId: existing.id };
  }

  const created = await db.coupleEvaluation.create({
    data: {
      patientId: patient.id,
      psychologistId: user.id,
      evaluationDate,
      sessionReference: data.sessionReference ?? null,
      scores: data.scores,
      totalScore,
      qualitativeNotes: data.qualitativeNotes.trim() || null,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "CREATE",
      entity: "CoupleEvaluation",
      entityId: created.id,
    },
  });

  revalidatePath("/");
  return { ok: true, evaluationId: created.id };
}
