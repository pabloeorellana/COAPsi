import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { CoapsiLogo } from "@/components/coapsi-logo";
import { LoginForm } from "@/components/login-form";
import { getSessionPsychologist } from "@/lib/auth";

async function RedirectIfAuthenticated() {
  const session = await getSessionPsychologist();
  if (session) {
    redirect("/cuenta");
  }
  return null;
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full overflow-x-hidden flex flex-col bg-slate-50">
      <Suspense fallback={null}>
        <RedirectIfAuthenticated />
      </Suspense>

      <div className="h-1.5 w-full grid grid-cols-4 shrink-0">
        <span className="bg-[var(--coapsi-purple)]" />
        <span className="bg-[var(--coapsi-green)]" />
        <span className="bg-[var(--coapsi-orange)]" />
        <span className="bg-[var(--coapsi-red)]" />
      </div>

      <div className="flex-1 w-full flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md min-w-0 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="px-6 pt-8 pb-6 text-center border-b border-slate-100">
            <div className="flex justify-center mb-3">
              <CoapsiLogo size={64} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--coapsi-navy)]">
              COAPsi
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Historias Clínicas y Notas de Progreso
            </p>
          </div>

          <div className="p-6 sm:p-7 space-y-5">
            <LoginForm />

            <div className="flex items-start gap-2.5 bg-[var(--coapsi-cream)] border border-amber-200/80 rounded-lg px-3.5 py-2.5 text-xs text-slate-700">
              <ShieldCheck className="w-4 h-4 text-[var(--coapsi-purple)] shrink-0 mt-0.5" />
              <span>
                Acceso privado por profesional. Cada psicólogo visualiza únicamente sus propios pacientes e historias clínicas.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
