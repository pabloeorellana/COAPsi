import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { Shield, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { CreatePsychologistForm } from "@/components/account-forms";
import {
  UsersAdminList,
  type AdminUserItem,
} from "@/components/users-admin-list";
import { requirePsychologist } from "@/lib/auth";
import { db } from "@/lib/db";

async function UsuariosContent() {
  const user = await requirePsychologist();

  if (user.role !== "ADMIN") {
    redirect("/");
  }

  const rows = await db.psychologist.findMany({
    orderBy: [{ lastName: "asc" }, { fullName: "asc" }],
    select: {
      id: true,
      titlePrefix: true,
      firstName: true,
      lastName: true,
      fullName: true,
      email: true,
      licenseNumber: true,
      role: true,
      isActive: true,
    },
  });

  const users: AdminUserItem[] = rows;

  return (
    <AppShell user={user}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--coapsi-navy)] flex items-center gap-2">
              <Users className="w-6 h-6" />
              Gestión de Usuarios
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Administración de cuentas del sistema. Por secreto profesional, este módulo no da acceso a pacientes ni notas clínicas de otros usuarios.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--coapsi-cream)] text-[var(--coapsi-purple)]">
            <Shield className="w-3.5 h-3.5" />
            Solo Administrador
          </span>
        </div>

        {/* Listado de usuarios */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[var(--coapsi-navy)]">
            Usuarios registrados ({users.length})
          </h2>
          <UsersAdminList users={users} currentUserId={user.id} />
        </div>

        {/* Alta de nuevo usuario */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
          <h2 className="text-base font-bold text-[var(--coapsi-navy)]">
            Agregar nuevo usuario
          </h2>
          <CreatePsychologistForm />
        </div>
      </div>
    </AppShell>
  );
}

export default function UsuariosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Cargando usuarios...
        </div>
      }
    >
      <UsuariosContent />
    </Suspense>
  );
}
