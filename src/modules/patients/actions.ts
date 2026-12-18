"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePsychologist } from "@/lib/auth";
import type { ActionResult } from "@/modules/auth/actions";

const patientSchema = z.object({
  patientType: z.enum(["INDIVIDUAL", "GROUP"]),
  fullName: z
    .string()
    .trim()
    .min(2, "Ingresá el nombre del paciente o denominación del grupo."),
  dni: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z
    .string()
    .trim()
    .email("El correo electrónico no es válido.")
    .optional()
    .or(z.literal("")),
  healthInsurance: z.string().trim().optional(),
  emergencyContact: z.string().trim().optional(),
  initialNotes: z.string().trim().optional(),
});

function parsePatientFormData(formData: FormData) {
  return patientSchema.safeParse({
    patientType: formData.get("patientType") ?? "INDIVIDUAL",
    fullName: formData.get("fullName"),
    dni: formData.get("dni") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") ?? "",
    healthInsurance: formData.get("healthInsurance") || undefined,
    emergencyContact: formData.get("emergencyContact") || undefined,
    initialNotes: formData.get("initialNotes") || undefined,
  });
}

export async function createPatientAction(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const user = await requirePsychologist();
  const parsed = parsePatientFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const created = await db.patient.create({
    data: {
      psychologistId: user.id,
      patientType: parsed.data.patientType,
      fullName: parsed.data.fullName,
      dni: parsed.data.dni || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      healthInsurance: parsed.data.healthInsurance || null,
      emergencyContact: parsed.data.emergencyContact || null,
      initialNotes: parsed.data.initialNotes || null,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "CREATE",
      entity: "Patient",
      entityId: created.id,
    },
  });

  revalidatePath("/pacientes");
  return { success: `Paciente "${created.fullName}" registrado.` };
}

export async function updatePatientAction(
  patientId: string,
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const user = await requirePsychologist();
  const parsed = parsePatientFormData(formData);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const existing = await db.patient.findFirst({
    where: { id: patientId, psychologistId: user.id },
    select: { id: true },
  });

  if (!existing) {
    return { error: "Paciente no encontrado o sin permisos de acceso." };
  }

  await db.patient.update({
    where: { id: existing.id },
    data: {
      patientType: parsed.data.patientType,
      fullName: parsed.data.fullName,
      dni: parsed.data.dni || null,
      phone: parsed.data.phone || null,
      email: parsed.data.email || null,
      healthInsurance: parsed.data.healthInsurance || null,
      emergencyContact: parsed.data.emergencyContact || null,
      initialNotes: parsed.data.initialNotes || null,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "UPDATE",
      entity: "Patient",
      entityId: existing.id,
    },
  });

  revalidatePath("/pacientes");
  revalidatePath("/");
  return { success: `Ficha de "${parsed.data.fullName}" actualizada.` };
}

export async function toggleArchivePatientAction(patientId: string) {
  const user = await requirePsychologist();

  const existing = await db.patient.findFirst({
    where: { id: patientId, psychologistId: user.id },
    select: { id: true, isArchived: true },
  });

  if (!existing) {
    return;
  }

  const nextArchived = !existing.isArchived;

  await db.patient.update({
    where: { id: existing.id },
    data: { isArchived: nextArchived },
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: nextArchived ? "ARCHIVE" : "RESTORE",
      entity: "Patient",
      entityId: existing.id,
    },
  });

  revalidatePath("/pacientes");
}
