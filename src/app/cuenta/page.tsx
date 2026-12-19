import React, { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import {
  ChangePasswordForm,
  UpdateProfileForm,
} from "@/components/account-forms";
import { requirePsychologist } from "@/lib/auth";

async function CuentaContent() {
  const user = await requirePsychologist();

  // Fallback por si algún usuario previo no tenía nombre/apellido separados
  const parts = user.fullName.trim().split(/\s+/);
  const fallbackFirst = user.firstName || parts[0] || "";
  const fallbackLast = user.lastName || parts.slice(1).join(" ") || "";

  return (
    <AppShell user={user}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--coapsi-navy)]">
            Mi Cuenta
          </h1>
          <p className="text-sm text-slate-500">
            Administrá tus datos personales y tu contraseña de acceso.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[var(--coapsi-navy)]">
            Mis datos personales
          </h2>
          <UpdateProfileForm
            titlePrefix={user.titlePrefix ?? ""}
            firstName={fallbackFirst}
            lastName={fallbackLast}
            email={user.email}
            licenseNumber={user.licenseNumber}
          />
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-[var(--coapsi-navy)]">
            Cambiar mi contraseña
          </h2>
          <ChangePasswordForm />
        </div>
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
