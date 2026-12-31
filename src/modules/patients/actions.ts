"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { requirePsychologist } from "@/lib/auth";
import type { ActionResult } from "@/modules/auth/actions";
import { parsePatientMembers } from "@/modules/patients/types";

const memberSchema = z.object({
  lastName: z.string().trim().min(1, "Ingresá el apellido del integrante."),
  firstName: z.string().trim().min(1, "Ingresá el nombre del integrante."),
  dni: z.string().trim().optional(),
  phone: z.string().trim().optional(),
  email: z
    .string()
    .trim()
    .email("El correo electrónico de un integrante no es válido.")
    .optional()
    .or(z.literal("")),
});

const patientSchema = z
  .object({
    patientType: z.enum(["INDIVIDUAL", "GROUP", "COUPLE"]),
    fullName: z.string().trim().optional(),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
    dni: z.string().trim().optional(),
    phone: z.string().trim().optional(),
    email: z
      .string()
      .trim()
      .email("El correo electrónico no es válido.")
      .optional()
      .or(z.literal("")),
    healthInsurance: z.string().trim().optional(),
    emergencyContactName: z.string().trim().optional(),
    emergencyContactRelation: z.string().trim().optional(),
    emergencyContactPhone: z.string().trim().optional(),
    sessionFrequency: z.string().trim().optional(),
    appointmentDay: z.string().trim().optional(),
    appointmentTime: z.string().trim().optional(),
    agreedFee: z.preprocess(
      (val) => {
        if (val === null || val === undefined || val === "") return undefined;
        const n = Number(val);
        return Number.isFinite(n) ? Math.round(n) : NaN;
      },
      z
        .number()
        .int("El monto de honorarios debe ser un número entero.")
        .min(0, "El monto de honorarios no puede ser negativo.")
        .optional()
    ),
    initialNotes: z.string().trim().optional(),
    members: z.array(memberSchema).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.patientType === "INDIVIDUAL") {
      if (!data.lastName || data.lastName.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresá el apellido del paciente.",
          path: ["lastName"],
        });
      }
      if (!data.firstName || data.firstName.length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Ingresá el nombre del paciente.",
          path: ["firstName"],
        });
      }
    } else if (!data.fullName || data.fullName.length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          data.patientType === "COUPLE"
            ? "Ingresá el nombre identificatorio de la pareja."
            : "Ingresá el nombre del grupo.",
        path: ["fullName"],
      });
    }
  });

function parsePatientFormData(formData: FormData) {
  const rawMembersJson = formData.get("membersJson");
  let parsedMembers: ReturnType<typeof parsePatientMembers> = [];
  if (typeof rawMembersJson === "string" && rawMembersJson.trim()) {
    try {
      parsedMembers = parsePatientMembers(JSON.parse(rawMembersJson));
    } catch {
      parsedMembers = [];
    }
  }

  return patientSchema.safeParse({
    patientType: formData.get("patientType") ?? "INDIVIDUAL",
    fullName: formData.get("fullName") || undefined,
    firstName: formData.get("firstName") || undefined,
    lastName: formData.get("lastName") || undefined,
    dni: formData.get("dni") || undefined,
    phone: formData.get("phone") || undefined,
    email: formData.get("email") ?? "",
    healthInsurance: formData.get("healthInsurance") || undefined,
    emergencyContactName: formData.get("emergencyContactName") || undefined,
    emergencyContactRelation:
      formData.get("emergencyContactRelation") || undefined,
    emergencyContactPhone: formData.get("emergencyContactPhone") || undefined,
    sessionFrequency: formData.get("sessionFrequency") || undefined,
    appointmentDay: formData.get("appointmentDay") || undefined,
    appointmentTime: formData.get("appointmentTime") || undefined,
    agreedFee: formData.get("agreedFee"),
    initialNotes: formData.get("initialNotes") || undefined,
    members: parsedMembers,
  });
}

function buildPatientPersistenceData(data: z.infer<typeof patientSchema>) {
  const isIndividual = data.patientType === "INDIVIDUAL";
  const isCouple = data.patientType === "COUPLE";
  const isGroup = data.patientType === "GROUP";

  const computedFullName = isIndividual
    ? `${data.lastName ?? ""}, ${data.firstName ?? ""}`.trim()
    : (data.fullName ?? "").trim();

  const cleanMembers =
    !isIndividual && data.members && data.members.length > 0
      ? data.members.map((m) => ({
          lastName: m.lastName,
          firstName: m.firstName,
          ...(m.dni ? { dni: m.dni } : {}),
          ...(m.phone ? { phone: m.phone } : {}),
          ...(m.email ? { email: m.email } : {}),
        }))
      : null;

  const emergencySummary = isIndividual
    ? [
        data.emergencyContactName,
        data.emergencyContactRelation
          ? `(${data.emergencyContactRelation})`
          : "",
        data.emergencyContactPhone,
      ]
        .filter(Boolean)
        .join(" · ") || null
    : null;

  return {
    patientType: data.patientType,
    fullName: computedFullName,
    firstName: isIndividual ? data.firstName || null : null,
    lastName: isIndividual ? data.lastName || null : null,
    dni: isIndividual ? data.dni || null : null,
    phone: isCouple ? null : data.phone || null,
    email: isCouple ? null : data.email || null,
    healthInsurance: isGroup ? null : data.healthInsurance || null,
    emergencyContact: emergencySummary,
    emergencyContactName: isIndividual
      ? data.emergencyContactName || null
      : null,
    emergencyContactRelation: isIndividual
      ? data.emergencyContactRelation || null
      : null,
    emergencyContactPhone: isIndividual
      ? data.emergencyContactPhone || null
      : null,
    sessionFrequency: data.sessionFrequency || null,
    appointmentDay: data.appointmentDay || null,
    appointmentTime: data.appointmentTime || null,
    agreedFee: data.agreedFee ?? null,
    initialNotes: data.initialNotes || null,
    members: cleanMembers
      ? (cleanMembers as unknown as Prisma.InputJsonValue)
      : Prisma.JsonNull,
  };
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
      ...buildPatientPersistenceData(parsed.data),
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
    data: buildPatientPersistenceData(parsed.data),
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
