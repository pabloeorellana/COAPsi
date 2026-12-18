import React, { Suspense } from "react";
import { Shield, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import {
  ChangePasswordForm,
  CreatePsychologistForm,
} from "@/components/account-forms";
import { requirePsychologist } from "@/lib/auth";
import { db } from "@/lib/db";
import { togglePsychologistStatusAction } from "@/modules/auth/actions";

async function CuentaContent() {
  const user = await requirePsychologist();

  const team =
    user.role === "ADMIN"
      ? await db.psychologist.findMany({
          orderBy: { fullName: "asc" },
          select: {
            id: true,
            fullName: true,
            email: true,
            licenseNumber: true,
            role: true,
            isActive: true,
          },
        })
      : [];

  return (
    <AppShell user={user}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--coapsi-navy)]">
            Mi Cuenta y Seguridad
          </h1>
          <p className="text-sm text-slate-500">
            {user.fullName} · {user.email}
            {user.licenseNumber ? ` · ${user.licenseNumber}` : ""}
          </p>
        </div>

        {/* Cambio de contraseña */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[var(--coapsi-navy)]">
            Cambiar mi contraseña
          </h2>
          <ChangePasswordForm />
        </div>

        {/* Gestión de profesionales (solo ADMIN) */}
        {user.role === "ADMIN" && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-base font-bold text-[var(--coapsi-navy)] flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Gestión de Profesionales
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Administración de cuentas del equipo. Por secreto profesional, este panel no da acceso a pacientes ni notas de otros psicólogos.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-[var(--coapsi-cream)] text-[var(--coapsi-purple)]">
                <Shield className="w-3.5 h-3.5" />
                Rol Administrador
              </span>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {team.map((member) => (
                <div
                  key={member.id}
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                      {member.fullName}
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-semibold ${
                          member.isActive
                            ? "bg-emerald-50 text-[var(--coapsi-green)]"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {member.isActive ? "Activo" : "Inactivo"}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500">
                      {member.email}
                      {member.licenseNumber ? ` · ${member.licenseNumber}` : ""} ·{" "}
                      {member.role === "ADMIN" ? "Administrador" : "Psicólogo"}
                    </div>
                  </div>

                  {member.id !== user.id && (
                    <form
                      action={togglePsychologistStatusAction.bind(null, member.id)}
                    >
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {member.isActive ? "Desactivar acceso" : "Reactivar acceso"}
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="text-sm font-bold text-[var(--coapsi-navy)]">
                Agregar nuevo profesional
              </h3>
              <CreatePsychologistForm />
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function CuentaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Cargando cuenta...
        </div>
      }
    >
      <CuentaContent />
    </Suspense>
  );
}
