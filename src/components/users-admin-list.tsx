"use client";

import React, { useActionState, useState, useTransition } from "react";
import {
  KeyRound,
  Pencil,
  Save,
  X,
} from "lucide-react";
import {
  adminResetUserPasswordAction,
  adminUpdateUserAction,
  togglePsychologistStatusAction,
  type ActionResult,
} from "@/modules/auth/actions";
import { PasswordInput } from "@/components/password-input";
import { useToast } from "@/components/toast-provider";
import { ConfirmModal } from "@/components/confirm-modal";

export interface AdminUserItem {
  id: string;
  titlePrefix: string | null;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  licenseNumber: string | null;
  role: "PSYCHOLOGIST" | "ADMIN";
  isActive: boolean;
}

const HEALTH_PREFIXES = [
  { value: "", label: "Sin prefijo" },
  { value: "Lic.", label: "Lic." },
  { value: "Psic.", label: "Psic." },
  { value: "Dr.", label: "Dr." },
  { value: "Dra.", label: "Dra." },
  { value: "Mg.", label: "Mg." },
  { value: "Esp.", label: "Esp." },
];

const initialState: ActionResult = {};

function EditUserModal({
  member,
  onClose,
}: {
  member: AdminUserItem;
  onClose: () => void;
}) {
  const toast = useToast();
  const parts = member.fullName.trim().split(/\s+/);
  const defaultFirst = member.firstName || parts[0] || "";
  const defaultLast = member.lastName || parts.slice(1).join(" ") || "";

  const [selectedRole, setSelectedRole] = useState(member.role);
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null);
  const [isPending, startTransition] = useTransition();

  const executeUpdate = (formData: FormData) => {
    startTransition(async () => {
      const res = await adminUpdateUserAction(member.id, initialState, formData);
      setPendingFormData(null);
      if (res.error) {
        toast.error(res.error);
      } else if (res.success) {
        toast.success(res.success);
        onClose();
      }
    });
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    if (selectedRole !== member.role) {
      setPendingFormData(formData);
      return;
    }
    executeUpdate(formData);
  };

  return (
    <>
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="px-5 py-4 bg-[var(--coapsi-navy)] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">Editar usuario: {member.fullName}</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Prefijo
              </label>
              <select
                name="titlePrefix"
                defaultValue={member.titlePrefix ?? ""}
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
                defaultValue={defaultLast}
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
                defaultValue={defaultFirst}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Correo electrónico
              </label>
              <input
                name="email"
                type="email"
                required
                defaultValue={member.email}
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
                defaultValue={member.licenseNumber ?? ""}
                placeholder="Ej.: MP-1234"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Rol
            </label>
            <select
              name="role"
              value={selectedRole}
              onChange={(e) =>
                setSelectedRole(e.target.value as "PSYCHOLOGIST" | "ADMIN")
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            >
              <option value="PSYCHOLOGIST">Usuario Estándar</option>
              <option value="ADMIN">Administrador</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {isPending ? "Guardando..." : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>

    <ConfirmModal
      open={!!pendingFormData}
      title="Confirmar cambio de rol"
      description={
        <>
          ¿Confirmás cambiar el rol de{" "}
          <strong className="text-slate-900">{member.fullName}</strong> a{" "}
          <strong className="text-slate-900">
            {selectedRole === "ADMIN" ? "Administrador" : "Usuario Estándar"}
          </strong>
          ? Esto modificará sus permisos en el sistema.
        </>
      }
      confirmLabel="Sí, cambiar rol"
      variant={selectedRole === "ADMIN" ? "navy" : "danger"}
      isPending={isPending}
      onConfirm={() => {
        if (pendingFormData) executeUpdate(pendingFormData);
      }}
      onCancel={() => setPendingFormData(null)}
    />
    </>
  );
}

function ResetPasswordModal({
  member,
  onClose,
}: {
  member: AdminUserItem;
  onClose: () => void;
}) {
  const toast = useToast();
  const [, formAction, isPending] = useActionState(
    async (prevState: ActionResult, formData: FormData) => {
      const res = await adminResetUserPasswordAction(
        member.id,
        prevState,
        formData
      );
      if (res.error) {
        toast.error(res.error);
      } else if (res.success) {
        toast.success(res.success);
        onClose();
      }
      return res;
    },
    initialState
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
        <div className="px-5 py-4 bg-[var(--coapsi-navy)] text-white flex items-center justify-between">
          <h3 className="text-base font-bold">
            Resetear contraseña: {member.fullName}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form action={formAction} className="p-5 space-y-4">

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

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              {isPending ? "Reseteando..." : "Confirmar reseteo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UsersAdminList({
  users,
  currentUserId,
}: {
  users: AdminUserItem[];
  currentUserId: string;
}) {
  const toast = useToast();
  const [editingUser, setEditingUser] = useState<AdminUserItem | null>(null);
  const [resettingUser, setResettingUser] = useState<AdminUserItem | null>(null);
  const [statusTarget, setStatusTarget] = useState<AdminUserItem | null>(null);
  const [isTogglingStatus, startStatusTransition] = useTransition();

  const handleConfirmToggleStatus = () => {
    if (!statusTarget) return;
    const target = statusTarget;
    startStatusTransition(async () => {
      try {
        await togglePsychologistStatusAction(target.id);
        toast.success(
          target.isActive
            ? `Acceso de "${target.fullName}" desactivado.`
            : `Acceso de "${target.fullName}" reactivado.`
        );
      } catch {
        toast.error("No se pudo actualizar el estado del usuario.");
      } finally {
        setStatusTarget(null);
      }
    });
  };

  return (
    <>
      <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
        {users.map((member) => (
          <div
            key={member.id}
            className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white"
          >
            <div>
              <div className="text-sm font-semibold text-slate-800 flex flex-wrap items-center gap-2">
                <span>{member.fullName}</span>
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
              <div className="text-xs text-slate-500 mt-0.5">
                {member.email}
                {member.licenseNumber ? ` · ${member.licenseNumber}` : ""} ·{" "}
                {member.role === "ADMIN" ? "Administrador" : "Usuario Estándar"}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setEditingUser(member)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar
              </button>

              <button
                type="button"
                onClick={() => setResettingUser(member)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Resetear clave
              </button>

              {member.id !== currentUserId && (
                <button
                  type="button"
                  onClick={() => setStatusTarget(member)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  {member.isActive ? "Desactivar acceso" : "Reactivar acceso"}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {editingUser && (
        <EditUserModal
          member={editingUser}
          onClose={() => setEditingUser(null)}
        />
      )}

      {resettingUser && (
        <ResetPasswordModal
          member={resettingUser}
          onClose={() => setResettingUser(null)}
        />
      )}

      <ConfirmModal
        open={!!statusTarget}
        title={
          statusTarget?.isActive
            ? "Confirmar desactivación de acceso"
            : "Confirmar reactivación de acceso"
        }
        description={
          statusTarget?.isActive ? (
            <>
              ¿Confirmás desactivar el acceso de{" "}
              <strong className="text-slate-900">
                {statusTarget.fullName}
              </strong>
              ? No podrá iniciar sesión en el sistema hasta que vuelvas a
              reactivarlo.
            </>
          ) : (
            <>
              ¿Confirmás reactivar el acceso de{" "}
              <strong className="text-slate-900">
                {statusTarget?.fullName}
              </strong>
              ? Podrá volver a iniciar sesión normalmente.
            </>
          )
        }
        confirmLabel={
          statusTarget?.isActive ? "Sí, desactivar" : "Sí, reactivar"
        }
        variant={statusTarget?.isActive ? "danger" : "navy"}
        isPending={isTogglingStatus}
        onConfirm={handleConfirmToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />
    </>
  );
}
