"use client";

import React, { useActionState, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Pencil,
  Save,
  UserPlus,
  X,
} from "lucide-react";
import {
  changePasswordAction,
  createPsychologistAction,
  updateProfileAction,
  type ActionResult,
} from "@/modules/auth/actions";
import { PasswordInput } from "@/components/password-input";
import { cn } from "@/lib/utils";

const initialState: ActionResult = {};

const HEALTH_PREFIXES = [
  { value: "", label: "Sin prefijo" },
  { value: "Lic.", label: "Lic." },
  { value: "Psic.", label: "Psic." },
  { value: "Dr.", label: "Dr." },
  { value: "Dra.", label: "Dra." },
  { value: "Mg.", label: "Mg." },
  { value: "Esp.", label: "Esp." },
];

interface UpdateProfileFormProps {
  titlePrefix: string;
  firstName: string;
  lastName: string;
  email: string;
  licenseNumber: string | null;
}

export function UpdateProfileForm({
  titlePrefix,
  firstName,
  lastName,
  email,
  licenseNumber,
}: UpdateProfileFormProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [formValues, setFormValues] = useState({
    titlePrefix,
    firstName,
    lastName,
    licenseNumber: licenseNumber ?? "",
    email,
  });

  const [state, formAction, isPending] = useActionState(
    async (prevState: ActionResult, formData: FormData) => {
      const res = await updateProfileAction(prevState, formData);
      if (res.success) {
        setIsEditing(false);
      }
      return res;
    },
    initialState
  );

  const handleCancel = () => {
    setFormValues({
      titlePrefix,
      firstName,
      lastName,
      licenseNumber: licenseNumber ?? "",
      email,
    });
    setIsEditing(false);
  };

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="flex items-center gap-2 bg-red-50 border border-[var(--coapsi-red)] text-[var(--coapsi-red)] px-3.5 py-2 rounded-lg text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{state.error}</span>
        </div>
      )}
      {state.success && !isEditing && (
        <div className="flex items-center gap-2 bg-emerald-50 border border-[var(--coapsi-green)] text-emerald-900 px-3.5 py-2 rounded-lg text-sm">
          <CheckCircle2 className="w-4 h-4 text-[var(--coapsi-green)] shrink-0" />
          <span>{state.success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
        <div className="sm:col-span-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Prefijo
          </label>
          <select
            name="titlePrefix"
            disabled={!isEditing}
            value={formValues.titlePrefix}
            onChange={(e) =>
              setFormValues((prev) => ({ ...prev, titlePrefix: e.target.value }))
            }
            className={cn(
              "w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]",
              isEditing
                ? "border-slate-300 bg-white text-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
            )}
          >
            {HEALTH_PREFIXES.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Apellido
          </label>
          <input
            name="lastName"
            type="text"
            required
            disabled={!isEditing}
            value={formValues.lastName}
            onChange={(e) =>
              setFormValues((prev) => ({ ...prev, lastName: e.target.value }))
            }
            className={cn(
              "w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]",
              isEditing
                ? "border-slate-300 bg-white text-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
            )}
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nombre
          </label>
          <input
            name="firstName"
            type="text"
            required
            disabled={!isEditing}
            value={formValues.firstName}
            onChange={(e) =>
              setFormValues((prev) => ({ ...prev, firstName: e.target.value }))
            }
            className={cn(
              "w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]",
              isEditing
                ? "border-slate-300 bg-white text-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
            )}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Matrícula Profesional
          </label>
          <input
            name="licenseNumber"
            type="text"
            disabled={!isEditing}
            value={formValues.licenseNumber}
            onChange={(e) =>
              setFormValues((prev) => ({
                ...prev,
                licenseNumber: e.target.value,
              }))
            }
            placeholder="Ej.: MP-0001"
            className={cn(
              "w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]",
              isEditing
                ? "border-slate-300 bg-white text-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
            )}
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Correo electrónico
          </label>
          <input
            name="email"
            type="email"
            required
            disabled={!isEditing}
            value={formValues.email}
            onChange={(e) =>
              setFormValues((prev) => ({ ...prev, email: e.target.value }))
            }
            className={cn(
              "w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]",
              isEditing
                ? "border-slate-300 bg-white text-slate-800"
                : "border-slate-200 bg-slate-50 text-slate-600 cursor-not-allowed"
            )}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        {!isEditing ? (
          <button
            key="btn-edit-profile"
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setIsEditing(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            Modificar datos
          </button>
        ) : (
          <>
            <button
              key="btn-save-profile"
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isPending ? "Guardando..." : "Guardar modificaciones"}
            </button>
            <button
              key="btn-cancel-profile"
              type="button"
              disabled={isPending}
              onClick={handleCancel}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
              Cancelar
            </button>
          </>
        )}
      </div>
    </form>
  );
}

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
        <PasswordInput
          name="currentPassword"
          required
          autoComplete="current-password"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nueva contraseña (mín. 8 caracteres)
          </label>
          <PasswordInput
            name="newPassword"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Confirmar nueva contraseña
          </label>
          <PasswordInput
            name="confirmPassword"
            required
            minLength={8}
            autoComplete="new-password"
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

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
        <div className="sm:col-span-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Prefijo
          </label>
          <select
            name="titlePrefix"
            defaultValue=""
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          >
            {HEALTH_PREFIXES.map((p) => (
              <option key={p.label} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Apellido
          </label>
          <input
            name="lastName"
            type="text"
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div className="sm:col-span-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nombre
          </label>
          <input
            name="firstName"
            type="text"
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Correo electrónico
          </label>
          <input
            name="email"
            type="email"
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Matrícula (opcional)
          </label>
          <input
            name="licenseNumber"
            type="text"
            placeholder="Ej.: MP-1234"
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
            <option value="PSYCHOLOGIST">Usuario Estándar</option>
            <option value="ADMIN">Administrador</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Contraseña inicial (mín. 8 caracteres)
          </label>
          <PasswordInput
            name="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Confirmar contraseña
          </label>
          <PasswordInput
            name="confirmPassword"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          {isPending ? "Creando..." : "Dar de alta usuario"}
        </button>
      </div>
    </form>
  );
}
