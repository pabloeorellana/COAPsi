"use client";

import React, { useActionState } from "react";
import { AlertCircle, CheckCircle2, KeyRound, UserPlus } from "lucide-react";
import {
  changePasswordAction,
  createPsychologistAction,
  type ActionResult,
} from "@/modules/auth/actions";

const initialState: ActionResult = {};

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(
    changePasswordAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="flex items-center gap-2 bg-red-50 border border-[var(--coapsi-red)] text-[var(--coapsi-red)] px-3.5 py-2 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-[var(--coapsi-green)] text-emerald-900 px-3.5 py-2 rounded-lg text-sm">
          <CheckCircle2 className="w-4 h-4 text-[var(--coapsi-green)] shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
          Contraseña actual
        </label>
        <input
          name="currentPassword"
          type="password"
          required
          className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nueva contraseña (mín. 8 caracteres)
          </label>
          <input
            name="newPassword"
            type="password"
            required
            minLength={8}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Confirmar nueva contraseña
          </label>
          <input
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
      >
        <KeyRound className="w-4 h-4" />
        {isPending ? "Actualizando..." : "Actualizar contraseña"}
      </button>
    </form>
  );
}

export function CreatePsychologistForm() {
  const [state, formAction, isPending] = useActionState(
    createPsychologistAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="flex items-center gap-2 bg-red-50 border border-[var(--coapsi-red)] text-[var(--coapsi-red)] px-3.5 py-2 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.success && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-[var(--coapsi-green)] text-emerald-900 px-3.5 py-2 rounded-lg text-sm">
          <CheckCircle2 className="w-4 h-4 text-[var(--coapsi-green)] shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nombre y Apellido
          </label>
          <input
            name="fullName"
            type="text"
            required
            placeholder="Ej.: Lic. Ana Pérez"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Correo profesional
          </label>
          <input
            name="email"
            type="email"
            required
            placeholder="ana.perez@coapsi.com.ar"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Matrícula (opcional)
          </label>
          <input
            name="licenseNumber"
            type="text"
            placeholder="MP-1234"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Rol
          </label>
          <select
            name="role"
            defaultValue="PSYCHOLOGIST"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          >
            <option value="PSYCHOLOGIST">Psicólogo</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Contraseña inicial
          </label>
          <input
            name="password"
            type="password"
            required
            minLength={8}
            placeholder="Mínimo 8 caracteres"
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
      >
        <UserPlus className="w-4 h-4" />
        {isPending ? "Creando..." : "Dar de alta profesional"}
      </button>
    </form>
  );
}
