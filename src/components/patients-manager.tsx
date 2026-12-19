"use client";

import React, { useActionState, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Pencil,
  Search,
  User,
  UserPlus,
  Users,
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  createPatientAction,
  toggleArchivePatientAction,
  updatePatientAction,
} from "@/modules/patients/actions";
import type { ActionResult } from "@/modules/auth/actions";
import { cn } from "@/lib/utils";

export interface PatientListItem {
  id: string;
  patientType: "INDIVIDUAL" | "GROUP";
  fullName: string;
  dni: string | null;
  phone: string | null;
  email: string | null;
  healthInsurance: string | null;
  emergencyContact: string | null;
  initialNotes: string | null;
  isArchived: boolean;
  sessionCount: number;
  pendingPaymentCount: number;
}

interface PatientsManagerProps {
  patients: PatientListItem[];
}

const initialActionState: ActionResult = {};

function PatientFormModal({
  mode,
  patient,
  onClose,
}: {
  mode: "create" | "edit";
  patient: PatientListItem | null;
  onClose: () => void;
}) {
  const boundAction =
    mode === "edit" && patient
      ? updatePatientAction.bind(null, patient.id)
      : createPatientAction;

  const [state, formAction, isPending] = useActionState(
    boundAction,
    initialActionState
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 bg-[var(--coapsi-navy)] text-white flex items-center justify-between">
          <h2 className="text-base font-bold">
            {mode === "create"
              ? "Registrar Nuevo Paciente / Grupo"
              : `Editar Ficha: ${patient?.fullName}`}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form action={formAction} className="p-5 space-y-4 overflow-y-auto">
          {state.error && (
            <div className="flex items-center gap-2 bg-red-50 border border-[var(--coapsi-red)] text-[var(--coapsi-red)] px-3.5 py-2 rounded-lg text-sm">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{state.error}</span>
            </div>
          )}

          {state.success && (
            <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-[var(--coapsi-green)] text-emerald-900 px-3.5 py-2 rounded-lg text-sm">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--coapsi-green)] shrink-0" />
                {state.success}
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-xs font-bold underline cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Tipo
              </label>
              <select
                name="patientType"
                defaultValue={patient?.patientType ?? "INDIVIDUAL"}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="GROUP">Grupo</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Nombre completo / Grupo *
              </label>
              <input
                name="fullName"
                type="text"
                required
                defaultValue={patient?.fullName ?? ""}
                placeholder="Ej.: Sofía Herrera o Grupo Ansiedad"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                DNI / Documento
              </label>
              <input
                name="dni"
                type="text"
                defaultValue={patient?.dni ?? ""}
                placeholder="Sin puntos"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Teléfono
              </label>
              <input
                name="phone"
                type="text"
                defaultValue={patient?.phone ?? ""}
                placeholder="Ej.: 3815123456"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Correo electrónico
              </label>
              <input
                name="email"
                type="email"
                defaultValue={patient?.email ?? ""}
                placeholder="opcional@correo.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Obra Social / Cobertura
              </label>
              <input
                name="healthInsurance"
                type="text"
                defaultValue={patient?.healthInsurance ?? ""}
                placeholder="Particular, OSDE, Subsidio..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Contacto de emergencia
            </label>
            <input
              name="emergencyContact"
              type="text"
              defaultValue={patient?.emergencyContact ?? ""}
              placeholder="Nombre, vínculo y teléfono"
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Motivo de consulta / Notas iniciales
            </label>
            <textarea
              name="initialNotes"
              rows={3}
              defaultValue={patient?.initialNotes ?? ""}
              placeholder="Observaciones de admisión o referencia inicial..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)] resize-y"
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
              className="px-5 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 cursor-pointer"
            >
              {isPending
                ? "Guardando..."
                : mode === "create"
                ? "Guardar paciente"
                : "Guardar cambios"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PatientsManager({ patients }: PatientsManagerProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "ARCHIVED">("ACTIVE");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "INDIVIDUAL" | "GROUP">("ALL");
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    patient: PatientListItem | null;
  }>({ open: false, mode: "create", patient: null });

  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);
  const [isToggling, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return patients.filter((p) => {
      if (statusFilter === "ACTIVE" && p.isArchived) return false;
      if (statusFilter === "ARCHIVED" && !p.isArchived) return false;
      if (typeFilter !== "ALL" && p.patientType !== typeFilter) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        (p.dni ?? "").toLowerCase().includes(q)
      );
    });
  }, [patients, query, statusFilter, typeFilter]);

  const activeCount = useMemo(
    () => patients.filter((p) => !p.isArchived).length,
    [patients]
  );
  const archivedCount = patients.length - activeCount;

  const handleToggleArchive = (patientId: string) => {
    startTransition(async () => {
      await toggleArchivePatientAction(patientId);
      setConfirmArchiveId(null);
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--coapsi-navy)]">
            Mis Pacientes y Grupos
          </h1>
          <p className="text-sm text-slate-500">
            Gestión privada de fichas filiatorias e historias clínicas.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setModalState({ open: true, mode: "create", patient: null })
          }
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] shadow-xs cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          Nuevo Paciente
        </button>
      </div>

      {/* Buscador y Filtros */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre o DNI..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setStatusFilter("ACTIVE")}
              className={cn(
                "px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer",
                statusFilter === "ACTIVE"
                  ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Activos ({activeCount})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("ARCHIVED")}
              className={cn(
                "px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer",
                statusFilter === "ARCHIVED"
                  ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Archivados ({archivedCount})
            </button>

            <select
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "ALL" | "INDIVIDUAL" | "GROUP")
              }
              aria-label="Filtrar por tipo"
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            >
              <option value="ALL">Todos los tipos</option>
              <option value="INDIVIDUAL">Individuales</option>
              <option value="GROUP">Grupos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista de pacientes */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <div className="font-semibold text-slate-700">
            No se encontraron pacientes
          </div>
          <p className="text-xs text-slate-500">
            {patients.length === 0
              ? "Todavía no tenés pacientes registrados. Usá el botón \"Nuevo Paciente\" para comenzar."
              : "Probá con otro término de búsqueda o cambiá el filtro."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                    p.patientType === "GROUP"
                      ? "bg-purple-50 text-[var(--coapsi-purple)]"
                      : "bg-[var(--coapsi-navy)]/10 text-[var(--coapsi-navy)]"
                  )}
                >
                  {p.patientType === "GROUP" ? (
                    <Users className="w-5 h-5" />
                  ) : (
                    <User className="w-5 h-5" />
                  )}
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800">{p.fullName}</span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {p.patientType === "GROUP" ? "Grupo" : "Individual"}
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[var(--coapsi-navy)]">
                      {p.sessionCount}{" "}
                      {p.sessionCount === 1 ? "sesión" : "sesiones"}
                    </span>
                    {p.sessionCount > 0 && (
                      <span
                        className={cn(
                          "text-[11px] font-semibold px-2 py-0.5 rounded-full",
                          p.pendingPaymentCount > 0
                            ? "bg-orange-100 text-orange-800"
                            : "bg-emerald-100 text-emerald-800"
                        )}
                      >
                        {p.pendingPaymentCount > 0
                          ? `${p.pendingPaymentCount} ${
                              p.pendingPaymentCount === 1
                                ? "pendiente"
                                : "pendientes"
                            }`
                          : "Al día"}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 space-x-2">
                    <span>DNI: {p.dni ?? "No cargado"}</span>
                    <span>·</span>
                    <span>Tel.: {p.phone ?? "No cargado"}</span>
                    <span>·</span>
                    <span>{p.healthInsurance ?? "Particular"}</span>
                  </div>
                  {p.initialNotes && (
                    <p className="text-xs text-slate-600 mt-1.5 line-clamp-1">
                      {p.initialNotes}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setModalState({ open: true, mode: "edit", patient: p })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Editar
                </button>

                {confirmArchiveId === p.id ? (
                  <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1.5">
                    <span className="text-xs font-semibold text-amber-900">
                      {p.isArchived ? "¿Restaurar?" : "¿Archivar?"}
                    </span>
                    <button
                      type="button"
                      disabled={isToggling}
                      onClick={() => handleToggleArchive(p.id)}
                      className="text-xs font-bold text-[var(--coapsi-red)] hover:underline cursor-pointer"
                    >
                      Sí
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmArchiveId(null)}
                      className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmArchiveId(p.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {p.isArchived ? (
                      <>
                        <ArchiveRestore className="w-3.5 h-3.5" />
                        Restaurar
                      </>
                    ) : (
                      <>
                        <Archive className="w-3.5 h-3.5" />
                        Archivar
                      </>
                    )}
                  </button>
                )}

                <Link
                  href={`/?patientId=${p.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-xs font-semibold hover:bg-[#0e3e60]"
                >
                  Historia Clínica
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalState.open && (
        <PatientFormModal
          mode={modalState.mode}
          patient={modalState.patient}
          onClose={() =>
            setModalState({ open: false, mode: "create", patient: null })
          }
        />
      )}
    </div>
  );
}
