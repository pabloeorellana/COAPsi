"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import {
  clearSessionCookie,
  createSessionCookie,
  requirePsychologist,
} from "@/lib/auth";

export interface ActionResult {
  error?: string;
  success?: string;
}

const loginSchema = z.object({
  email: z.string().trim().email("Ingresá un correo válido."),
  password: z.string().min(1, "Ingresá tu contraseña."),
});

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Ingresá tu contraseña actual."),
    newPassword: z
      .string()
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres."),
    confirmPassword: z.string().min(1, "Confirmá la nueva contraseña."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Las contraseñas nuevas no coinciden.",
    path: ["confirmPassword"],
  });

const createPsychologistSchema = z.object({
  fullName: z.string().trim().min(3, "Ingresá el nombre completo."),
  email: z.string().trim().email("Ingresá un correo válido."),
  licenseNumber: z.string().trim().optional(),
  role: z.enum(["PSYCHOLOGIST", "ADMIN"]),
  password: z
    .string()
    .min(8, "La contraseña inicial debe tener al menos 8 caracteres."),
});

export async function loginAction(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const email = parsed.data.email.toLowerCase();
  const user = await db.psychologist.findUnique({
    where: { email },
  });

  if (!user || !user.isActive) {
    return { error: "Credenciales inválidas." };
  }

  const validPassword = await bcrypt.compare(
    parsed.data.password,
    user.passwordHash
  );
  if (!validPassword) {
    return { error: "Credenciales inválidas." };
  }

  await createSessionCookie({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    licenseNumber: user.licenseNumber,
    role: user.role,
  });

  await db.auditLog.create({
    data: {
      actorId: user.id,
      action: "LOGIN",
      entity: "Psychologist",
      entityId: user.id,
    },
  });

  redirect("/");
}

export async function logoutAction() {
  await clearSessionCookie();
  redirect("/login");
}

export async function changePasswordAction(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentUser = await requirePsychologist();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const dbUser = await db.psychologist.findUnique({
    where: { id: currentUser.id },
    select: { id: true, passwordHash: true },
  });

  if (!dbUser) {
    return { error: "Usuario no encontrado." };
  }

  const matches = await bcrypt.compare(
    parsed.data.currentPassword,
    dbUser.passwordHash
  );
  if (!matches) {
    return { error: "La contraseña actual es incorrecta." };
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 12);
  await db.psychologist.update({
    where: { id: currentUser.id },
    data: { passwordHash: newHash },
  });

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "UPDATE",
      entity: "Psychologist",
      entityId: currentUser.id,
    },
  });

  return { success: "Contraseña actualizada correctamente." };
}

export async function createPsychologistAction(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentUser = await requirePsychologist();
  if (currentUser.role !== "ADMIN") {
    return { error: "No tenés permisos para crear profesionales." };
  }

  const parsed = createPsychologistSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    licenseNumber: formData.get("licenseNumber") || undefined,
    role: formData.get("role") ?? "PSYCHOLOGIST",
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await db.psychologist.findUnique({ where: { email } });
  if (exists) {
    return { error: "Ya existe un profesional registrado con ese correo." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await db.psychologist.create({
    data: {
      fullName: parsed.data.fullName,
      email,
      licenseNumber: parsed.data.licenseNumber || null,
      role: parsed.data.role,
      passwordHash,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "CREATE",
      entity: "Psychologist",
      entityId: created.id,
    },
  });

  revalidatePath("/cuenta");
  return { success: `Profesional ${created.fullName} creado correctamente.` };
}

export async function togglePsychologistStatusAction(psychologistId: string) {
  const currentUser = await requirePsychologist();
  if (currentUser.role !== "ADMIN") {
    return;
  }
  if (psychologistId === currentUser.id) {
    return;
  }

  const target = await db.psychologist.findUnique({
    where: { id: psychologistId },
    select: { id: true, isActive: true },
  });
  if (!target) return;

  await db.psychologist.update({
    where: { id: target.id },
    data: { isActive: !target.isActive },
  });

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "UPDATE",
      entity: "Psychologist",
      entityId: target.id,
    },
  });

  revalidatePath("/cuenta");
}
