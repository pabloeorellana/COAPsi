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

const createPsychologistSchema = z
  .object({
    titlePrefix: z.string().trim().max(20).optional(),
    firstName: z.string().trim().min(2, "Ingresá el nombre."),
    lastName: z.string().trim().min(2, "Ingresá el apellido."),
    email: z.string().trim().email("Ingresá un correo válido."),
    licenseNumber: z.string().trim().optional(),
    role: z.enum(["PSYCHOLOGIST", "ADMIN"]),
    password: z
      .string()
      .min(8, "La contraseña inicial debe tener al menos 8 caracteres."),
    confirmPassword: z.string().min(1, "Confirmá la contraseña inicial."),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

const adminUpdateUserSchema = z.object({
  titlePrefix: z.string().trim().max(20).optional(),
  firstName: z.string().trim().min(2, "Ingresá el nombre."),
  lastName: z.string().trim().min(2, "Ingresá el apellido."),
  email: z.string().trim().email("Ingresá un correo válido."),
  licenseNumber: z.string().trim().optional(),
  role: z.enum(["PSYCHOLOGIST", "ADMIN"]),
});

const adminResetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres."),
    confirmPassword: z.string().min(1, "Confirmá la nueva contraseña."),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Las contraseñas no coinciden.",
    path: ["confirmPassword"],
  });

const updateProfileSchema = z.object({
  titlePrefix: z.string().trim().max(20).optional(),
  firstName: z.string().trim().min(2, "Ingresá tu nombre."),
  lastName: z.string().trim().min(2, "Ingresá tu apellido."),
  email: z.string().trim().email("Ingresá un correo electrónico válido."),
  licenseNumber: z.string().trim().optional(),
});

function buildFullName(
  titlePrefix: string | undefined,
  firstName: string,
  lastName: string
): string {
  return [titlePrefix?.trim(), firstName.trim(), lastName.trim()]
    .filter(Boolean)
    .join(" ");
}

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

  let user;
  try {
    try {
      user = await db.psychologist.findUnique({ where: { email } });
    } catch {
      // Reintento único por si Neon está despertando de suspensión por inactividad
      await new Promise((r) => setTimeout(r, 1200));
      user = await db.psychologist.findUnique({ where: { email } });
    }
  } catch {
    return {
      error:
        "No se pudo conectar con la base de datos en este momento. Intentá nuevamente en unos segundos.",
    };
  }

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

  try {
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
  } catch {
    return {
      error: "Ocurrió un problema al iniciar la sesión. Intentá nuevamente.",
    };
  }

  redirect("/cuenta");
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
    titlePrefix: formData.get("titlePrefix") || undefined,
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    licenseNumber: formData.get("licenseNumber") || undefined,
    role: formData.get("role") ?? "PSYCHOLOGIST",
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const email = parsed.data.email.toLowerCase();
  const exists = await db.psychologist.findUnique({ where: { email } });
  if (exists) {
    return { error: "Ya existe un usuario registrado con ese correo." };
  }

  const fullName = buildFullName(
    parsed.data.titlePrefix,
    parsed.data.firstName,
    parsed.data.lastName
  );

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const created = await db.psychologist.create({
    data: {
      titlePrefix: parsed.data.titlePrefix || null,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      fullName,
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

  revalidatePath("/usuarios");
  return { success: `Usuario ${created.fullName} creado correctamente.` };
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

  revalidatePath("/usuarios");
}

export async function updateProfileAction(
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentUser = await requirePsychologist();

  const parsed = updateProfileSchema.safeParse({
    titlePrefix: formData.get("titlePrefix") || undefined,
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    licenseNumber: formData.get("licenseNumber") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const email = parsed.data.email.toLowerCase();
  const conflict = await db.psychologist.findFirst({
    where: {
      email,
      NOT: { id: currentUser.id },
    },
    select: { id: true },
  });

  if (conflict) {
    return { error: "Ese correo electrónico ya está en uso por otro usuario." };
  }

  const fullName = buildFullName(
    parsed.data.titlePrefix,
    parsed.data.firstName,
    parsed.data.lastName
  );

  const updated = await db.psychologist.update({
    where: { id: currentUser.id },
    data: {
      titlePrefix: parsed.data.titlePrefix || null,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      fullName,
      email,
      licenseNumber: parsed.data.licenseNumber || null,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      licenseNumber: true,
      role: true,
    },
  });

  await createSessionCookie(updated);

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "UPDATE",
      entity: "Psychologist",
      entityId: currentUser.id,
    },
  });

  revalidatePath("/cuenta");
  revalidatePath("/usuarios");
  revalidatePath("/");
  return { success: "Datos de tu cuenta actualizados correctamente." };
}

export async function adminUpdateUserAction(
  targetUserId: string,
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentUser = await requirePsychologist();
  if (currentUser.role !== "ADMIN") {
    return { error: "No tenés permisos para editar usuarios." };
  }

  const parsed = adminUpdateUserSchema.safeParse({
    titlePrefix: formData.get("titlePrefix") || undefined,
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    licenseNumber: formData.get("licenseNumber") || undefined,
    role: formData.get("role") ?? "PSYCHOLOGIST",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const email = parsed.data.email.toLowerCase();
  const conflict = await db.psychologist.findFirst({
    where: {
      email,
      NOT: { id: targetUserId },
    },
    select: { id: true },
  });

  if (conflict) {
    return { error: "Ese correo electrónico ya está en uso por otro usuario." };
  }

  const fullName = buildFullName(
    parsed.data.titlePrefix,
    parsed.data.firstName,
    parsed.data.lastName
  );

  await db.psychologist.update({
    where: { id: targetUserId },
    data: {
      titlePrefix: parsed.data.titlePrefix || null,
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      fullName,
      email,
      licenseNumber: parsed.data.licenseNumber || null,
      role: parsed.data.role,
    },
  });

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "UPDATE",
      entity: "Psychologist",
      entityId: targetUserId,
    },
  });

  revalidatePath("/usuarios");
  revalidatePath("/cuenta");
  revalidatePath("/");
  return { success: `Usuario ${fullName} actualizado correctamente.` };
}

export async function adminResetUserPasswordAction(
  targetUserId: string,
  _prevState: ActionResult,
  formData: FormData
): Promise<ActionResult> {
  const currentUser = await requirePsychologist();
  if (currentUser.role !== "ADMIN") {
    return { error: "No tenés permisos para resetear contraseñas." };
  }

  const parsed = adminResetPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 12);

  await db.psychologist.update({
    where: { id: targetUserId },
    data: { passwordHash },
  });

  await db.auditLog.create({
    data: {
      actorId: currentUser.id,
      action: "UPDATE",
      entity: "Psychologist",
      entityId: targetUserId,
    },
  });

  revalidatePath("/usuarios");
  return { success: "Contraseña reseteada correctamente." };
}
