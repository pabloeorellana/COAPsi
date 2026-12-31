"use client";

import React, { useActionState, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  CalendarClock,
  HeartHandshake,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  createPatientAction,
  toggleArchivePatientAction,
  updatePatientAction,
} from "@/modules/patients/actions";
import type { ActionResult } from "@/modules/auth/actions";
import {
  formatMemberFullName,
  type PatientMember,
} from "@/modules/patients/types";
import { useToast } from "@/components/toast-provider";
import { ConfirmModal } from "@/components/confirm-modal";
import { cn } from "@/lib/utils";

export interface PatientSessionSummary {
  monthKey: string; // YYYY-MM
  paymentStatus: "PENDING" | "PAID";
  amount: number;
}

export interface PatientListItem {
  id: string;
  patientType: "INDIVIDUAL" | "GROUP" | "COUPLE";
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  dni: string | null;
  phone: string | null;
  email: string | null;
  healthInsurance: string | null;
  emergencyContact: string | null;
  emergencyContactName: string | null;
  emergencyContactRelation: string | null;
  emergencyContactPhone: string | null;
  sessionFrequency: string | null;
  appointmentDay: string | null;
  appointmentTime: string | null;
  agreedFee: number | null;
  initialNotes: string | null;
  members: PatientMember[];
  isArchived: boolean;
  sessions: PatientSessionSummary[];
}

interface PatientsManagerProps {
  patients: PatientListItem[];
}

const initialActionState: ActionResult = {};

const FREQUENCY_LABELS: Record<string, string> = {
  SEMANAL: "Semanal",
  QUINCENAL: "Cada 15 días",
  MENSUAL: "Mensual",
  A_DEMANDA: "A demanda",
};

const DAYS_OF_WEEK = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

function formatARS(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const months = [
    "Ene",
    "Feb",
    "Mar",
    "Abr",
    "May",
    "Jun",
    "Jul",
    "Ago",
    "Sep",
    "Oct",
    "Nov",
    "Dic",
  ];
  const idx = Number(m) - 1;
  return `${months[idx] ?? m} ${y}`;
}

function buildInitialMembers(
  type: "INDIVIDUAL" | "GROUP" | "COUPLE",
  existing: PatientMember[] | undefined
): PatientMember[] {
  const base = existing ? existing.map((m) => ({ ...m })) : [];
  if (type === "COUPLE") {
    while (base.length < 2) {
      base.push({ lastName: "", firstName: "", dni: "", phone: "", email: "" });
    }
    return base.slice(0, 2);
  }
  if (type === "GROUP") {
    return base.length > 0
      ? base
      : [{ lastName: "", firstName: "", dni: "", phone: "", email: "" }];
  }
  return [];
}

function splitLegacyName(fullName?: string | null): {
  lastName: string;
  firstName: string;
} {
  const raw = (fullName ?? "").trim();
  if (!raw) return { lastName: "", firstName: "" };
  if (raw.includes(",")) {
    const [last, ...rest] = raw.split(",");
    return { lastName: last.trim(), firstName: rest.join(",").trim() };
  }
  const parts = raw.split(/\s+/);
  if (parts.length > 1) {
    return { lastName: parts[0] ?? "", firstName: parts.slice(1).join(" ") };
  }
  return { lastName: "", firstName: raw };
}

function PatientFormModal({
  mode,
  patient,
  onClose,
}: {
  mode: "create" | "edit";
  patient: PatientListItem | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const initialType = patient?.patientType ?? "INDIVIDUAL";
  const [patientType, setPatientType] = useState<
    "INDIVIDUAL" | "GROUP" | "COUPLE"
  >(initialType);
  const [members, setMembers] = useState<PatientMember[]>(() =>
    buildInitialMembers(initialType, patient?.members)
  );

  const legacyIndividual =
    patient?.patientType === "INDIVIDUAL"
      ? splitLegacyName(patient.fullName)
      : { lastName: "", firstName: "" };
  const defaultLastName = patient?.lastName ?? legacyIndividual.lastName;
  const defaultFirstName = patient?.firstName ?? legacyIndividual.firstName;

  const boundAction =
    mode === "edit" && patient
      ? updatePatientAction.bind(null, patient.id)
      : createPatientAction;

  const [, formAction, isPending] = useActionState(
    async (prevState: ActionResult, formData: FormData) => {
      const res = await boundAction(prevState, formData);
      if (res.error) {
        toast.error(res.error);
      } else if (res.success) {
        toast.success(res.success);
        onClose();
      }
      return res;
    },
    initialActionState
  );

  const handleTypeChange = (
    nextType: "INDIVIDUAL" | "GROUP" | "COUPLE"
  ) => {
    setPatientType(nextType);
    if (nextType === "COUPLE") {
      setMembers((prev) => buildInitialMembers("COUPLE", prev));
    } else if (nextType === "GROUP") {
      setMembers((prev) => buildInitialMembers("GROUP", prev));
    }
  };

  const updateMemberField = (
    idx: number,
    field: keyof PatientMember,
    value: string
  ) => {
    setMembers((prev) =>
      prev.map((m, i) => (i === idx ? { ...m, [field]: value } : m))
    );
  };

  const addGroupMember = () => {
    setMembers((prev) => [
      ...prev,
      { lastName: "", firstName: "", dni: "", phone: "", email: "" },
    ]);
  };

  const removeGroupMember = (idx: number) => {
    setMembers((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-5 py-4 bg-[var(--coapsi-navy)] text-white flex items-center justify-between">
          <h2 className="text-base font-bold">
            {mode === "create"
              ? "Registrar Nuevo Paciente / Grupo / Pareja"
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
          <input
            type="hidden"
            name="membersJson"
            value={JSON.stringify(patientType === "INDIVIDUAL" ? [] : members)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Tipo de atención
              </label>
              <select
                name="patientType"
                value={patientType}
                onChange={(e) =>
                  handleTypeChange(
                    e.target.value as "INDIVIDUAL" | "GROUP" | "COUPLE"
                  )
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              >
                <option value="INDIVIDUAL">Individual</option>
                <option value="GROUP">Grupo</option>
                <option value="COUPLE">Pareja</option>
              </select>
            </div>

            {patientType === "INDIVIDUAL" ? (
              <>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Apellido *
                  </label>
                  <input
                    name="lastName"
                    type="text"
                    required
                    defaultValue={defaultLastName}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Nombre *
                  </label>
                  <input
                    name="firstName"
                    type="text"
                    required
                    defaultValue={defaultFirstName}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
              </>
            ) : (
              <div className="sm:col-span-8">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  {patientType === "COUPLE"
                    ? "Nombre identificatorio de la pareja *"
                    : "Nombre del grupo *"}
                </label>
                <input
                  name="fullName"
                  type="text"
                  required
                  defaultValue={patient?.fullName ?? ""}
                  placeholder={
                    patientType === "COUPLE"
                      ? "Ej.: Pérez - Gómez"
                      : "Ej.: Grupo Manejo de Ansiedad - Jueves"
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                />
              </div>
            )}
          </div>

          {patientType !== "INDIVIDUAL" && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
                  {patientType === "COUPLE"
                    ? "Integrantes de la pareja"
                    : "Integrantes del grupo"}
                </div>
                {patientType === "GROUP" && (
                  <button
                    type="button"
                    onClick={addGroupMember}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-semibold text-[var(--coapsi-navy)] hover:bg-slate-100 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar integrante
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {members.map((member, idx) => (
                  <div
                    key={idx}
                    className="bg-white p-3 rounded-lg border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
                        {patientType === "COUPLE"
                          ? `Integrante ${idx + 1}`
                          : `Participante ${idx + 1}`}
                      </span>
                      {patientType === "GROUP" && (
                        <button
                          type="button"
                          onClick={() => removeGroupMember(idx)}
                          disabled={members.length <= 1}
                          className="p-1 rounded-lg text-slate-400 hover:text-[var(--coapsi-red)] hover:bg-red-50 disabled:opacity-30 cursor-pointer"
                          title="Quitar integrante"
                          aria-label="Quitar integrante"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                          Apellido
                        </label>
                        <input
                          type="text"
                          value={member.lastName}
                          onChange={(e) =>
                            updateMemberField(idx, "lastName", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                          Nombre
                        </label>
                        <input
                          type="text"
                          value={member.firstName}
                          onChange={(e) =>
                            updateMemberField(idx, "firstName", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                          DNI
                        </label>
                        <input
                          type="text"
                          value={member.dni ?? ""}
                          onChange={(e) =>
                            updateMemberField(idx, "dni", e.target.value)
                          }
                          placeholder="Sin puntos"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                        />
                      </div>
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                          Teléfono
                        </label>
                        <input
                          type="text"
                          value={member.phone ?? ""}
                          onChange={(e) =>
                            updateMemberField(idx, "phone", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                          Correo electrónico
                        </label>
                        <input
                          type="email"
                          value={member.email ?? ""}
                          onChange={(e) =>
                            updateMemberField(idx, "email", e.target.value)
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {patientType === "INDIVIDUAL" ? (
            <>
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
            </>
          ) : patientType === "COUPLE" ? (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Obra Social / Cobertura (si comparten)
              </label>
              <input
                name="healthInsurance"
                type="text"
                defaultValue={patient?.healthInsurance ?? ""}
                placeholder="Particular, OSDE..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Teléfono de referencia (opcional)
                </label>
                <input
                  name="phone"
                  type="text"
                  defaultValue={patient?.phone ?? ""}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Correo de referencia (opcional)
                </label>
                <input
                  name="email"
                  type="email"
                  defaultValue={patient?.email ?? ""}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                />
              </div>
            </div>
          )}

          {/* Encuadre de turno y honorarios */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
              Turno habitual y honorarios acordados
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Frecuencia
                </label>
                <select
                  name="sessionFrequency"
                  defaultValue={patient?.sessionFrequency ?? ""}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                >
                  <option value="">A definir</option>
                  <option value="SEMANAL">Semanal</option>
                  <option value="QUINCENAL">Cada 15 días</option>
                  <option value="MENSUAL">Mensual</option>
                  <option value="A_DEMANDA">A demanda</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Día del turno
                </label>
                <select
                  name="appointmentDay"
                  defaultValue={patient?.appointmentDay ?? ""}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                >
                  <option value="">A coordinar</option>
                  {DAYS_OF_WEEK.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  Horario
                </label>
                <input
                  name="appointmentTime"
                  type="time"
                  defaultValue={patient?.appointmentTime ?? ""}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                  {patientType === "GROUP"
                    ? "Honorario grupo ($)"
                    : "Honorario ($)"}
                </label>
                <input
                  name="agreedFee"
                  type="number"
                  min={0}
                  step={100}
                  defaultValue={patient?.agreedFee ?? ""}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                />
              </div>
            </div>
          </div>

          {patientType === "INDIVIDUAL" && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
                Contacto de emergencia
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Nombre
                  </label>
                  <input
                    name="emergencyContactName"
                    type="text"
                    defaultValue={
                      patient?.emergencyContactName ??
                      patient?.emergencyContact ??
                      ""
                    }
                    placeholder="Nombre y apellido"
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Vínculo
                  </label>
                  <input
                    name="emergencyContactRelation"
                    type="text"
                    defaultValue={patient?.emergencyContactRelation ?? ""}
                    placeholder="Madre, Pareja, Hermano..."
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1">
                    Teléfono
                  </label>
                  <input
                    name="emergencyContactPhone"
                    type="text"
                    defaultValue={patient?.emergencyContactPhone ?? ""}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              {patientType === "GROUP"
                ? "Encuadre / Descripción del grupo"
                : "Notas iniciales / Observaciones"}
            </label>
            <textarea
              name="initialNotes"
              rows={2}
              defaultValue={patient?.initialNotes ?? ""}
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
  const [typeFilter, setTypeFilter] = useState<
    "ALL" | "INDIVIDUAL" | "GROUP" | "COUPLE"
  >("ALL");
  const [monthFilter, setMonthFilter] = useState<string>("ALL");
  const [paymentFilter, setPaymentFilter] = useState<
    "ALL" | "WITH_DEBT" | "UP_TO_DATE"
  >("ALL");
  const [sortBy, setSortBy] = useState<
    "NAME_ASC" | "DEBT_DESC" | "SESSIONS_DESC"
  >("NAME_ASC");
  const [showFilters, setShowFilters] = useState(false);

  const activeExtraFiltersCount =
    (monthFilter !== "ALL" ? 1 : 0) +
    (paymentFilter !== "ALL" ? 1 : 0) +
    (sortBy !== "NAME_ASC" ? 1 : 0);

  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: "create" | "edit";
    patient: PatientListItem | null;
  }>({ open: false, mode: "create", patient: null });

  const toast = useToast();
  const [archiveTarget, setArchiveTarget] = useState<PatientListItem | null>(
    null
  );
  const [isToggling, startTransition] = useTransition();

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    const currentMonth = new Date().toISOString().slice(0, 7);
    set.add(currentMonth);
    for (const p of patients) {
      for (const s of p.sessions) {
        set.add(s.monthKey);
      }
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [patients]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();

    const getStats = (p: PatientListItem) => {
      const scoped =
        monthFilter === "ALL"
          ? p.sessions
          : p.sessions.filter((s) => s.monthKey === monthFilter);
      const pending = scoped.filter((s) => s.paymentStatus === "PENDING");
      return {
        sessionCount: scoped.length,
        pendingCount: pending.length,
        pendingDebt: pending.reduce((acc, s) => acc + s.amount, 0),
      };
    };

    const list = patients.filter((p) => {
      if (statusFilter === "ACTIVE" && p.isArchived) return false;
      if (statusFilter === "ARCHIVED" && !p.isArchived) return false;
      if (typeFilter !== "ALL" && p.patientType !== typeFilter) return false;

      if (paymentFilter !== "ALL") {
        const stats = getStats(p);
        if (paymentFilter === "WITH_DEBT" && stats.pendingCount === 0) {
          return false;
        }
        if (
          paymentFilter === "UP_TO_DATE" &&
          (stats.sessionCount === 0 || stats.pendingCount > 0)
        ) {
          return false;
        }
      }

      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        (p.dni ?? "").toLowerCase().includes(q) ||
        p.members.some(
          (m) =>
            m.lastName.toLowerCase().includes(q) ||
            m.firstName.toLowerCase().includes(q) ||
            formatMemberFullName(m).toLowerCase().includes(q) ||
            (m.dni ?? "").toLowerCase().includes(q)
        )
      );
    });

    if (sortBy === "NAME_ASC") {
      return [...list].sort((a, b) =>
        a.fullName.localeCompare(b.fullName, "es")
      );
    }

    return [...list].sort((a, b) => {
      const sa = getStats(a);
      const sb = getStats(b);
      if (sortBy === "DEBT_DESC") {
        if (sb.pendingDebt !== sa.pendingDebt) {
          return sb.pendingDebt - sa.pendingDebt;
        }
        if (sb.pendingCount !== sa.pendingCount) {
          return sb.pendingCount - sa.pendingCount;
        }
      } else if (sortBy === "SESSIONS_DESC") {
        if (sb.sessionCount !== sa.sessionCount) {
          return sb.sessionCount - sa.sessionCount;
        }
      }
      return a.fullName.localeCompare(b.fullName, "es");
    });
  }, [patients, query, statusFilter, typeFilter, monthFilter, paymentFilter, sortBy]);

  const activeCount = useMemo(
    () => patients.filter((p) => !p.isArchived).length,
    [patients]
  );
  const archivedCount = patients.length - activeCount;

  const typeCounts = useMemo(() => {
    const scoped = patients.filter((p) =>
      statusFilter === "ACTIVE" ? !p.isArchived : p.isArchived
    );
    return {
      ALL: scoped.length,
      INDIVIDUAL: scoped.filter((p) => p.patientType === "INDIVIDUAL").length,
      COUPLE: scoped.filter((p) => p.patientType === "COUPLE").length,
      GROUP: scoped.filter((p) => p.patientType === "GROUP").length,
    };
  }, [patients, statusFilter]);

  const groupedSections = useMemo(() => {
    const individuals = filtered.filter((p) => p.patientType === "INDIVIDUAL");
    const couples = filtered.filter((p) => p.patientType === "COUPLE");
    const groups = filtered.filter((p) => p.patientType === "GROUP");
    return [
      {
        key: "INDIVIDUAL" as const,
        title: "Pacientes Individuales",
        icon: User,
        accentClass: "text-[var(--coapsi-navy)]",
        items: individuals,
      },
      {
        key: "COUPLE" as const,
        title: "Parejas",
        icon: HeartHandshake,
        accentClass: "text-[var(--coapsi-magenta)]",
        items: couples,
      },
      {
        key: "GROUP" as const,
        title: "Grupos",
        icon: Users,
        accentClass: "text-[var(--coapsi-purple)]",
        items: groups,
      },
    ].filter((sec) => sec.items.length > 0);
  }, [filtered]);

  const handleConfirmToggleArchive = () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    startTransition(async () => {
      try {
        await toggleArchivePatientAction(target.id);
        toast.success(
          target.isArchived
            ? `Paciente "${target.fullName}" restaurado a activos.`
            : `Paciente "${target.fullName}" archivado.`
        );
      } catch {
        toast.error("No se pudo actualizar el estado del paciente.");
      } finally {
        setArchiveTarget(null);
      }
    });
  };

  const renderPatientCard = (p: PatientListItem) => {
    const scopedSessions =
      monthFilter === "ALL"
        ? p.sessions
        : p.sessions.filter((s) => s.monthKey === monthFilter);

    const sessionCount = scopedSessions.length;
    const pendingSessions = scopedSessions.filter(
      (s) => s.paymentStatus === "PENDING"
    );
    const pendingCount = pendingSessions.length;
    const pendingDebt = pendingSessions.reduce((acc, s) => acc + s.amount, 0);

    const scheduleParts = [
      p.sessionFrequency
        ? FREQUENCY_LABELS[p.sessionFrequency] ?? p.sessionFrequency
        : null,
      p.appointmentDay
        ? `${p.appointmentDay}${p.appointmentTime ? ` ${p.appointmentTime}` : ""}`
        : null,
      p.agreedFee !== null ? `Honorario: ${formatARS(p.agreedFee)}` : null,
    ].filter(Boolean);

    return (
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
                : p.patientType === "COUPLE"
                ? "bg-rose-50 text-[var(--coapsi-magenta)]"
                : "bg-[var(--coapsi-navy)]/10 text-[var(--coapsi-navy)]"
            )}
          >
            {p.patientType === "GROUP" ? (
              <Users className="w-5 h-5" />
            ) : p.patientType === "COUPLE" ? (
              <HeartHandshake className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-800">{p.fullName}</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {p.patientType === "GROUP"
                  ? "Grupo"
                  : p.patientType === "COUPLE"
                  ? "Pareja"
                  : "Individual"}
              </span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[var(--coapsi-navy)]">
                {sessionCount} {sessionCount === 1 ? "sesión" : "sesiones"}
                {monthFilter !== "ALL"
                  ? ` (${formatMonthLabel(monthFilter)})`
                  : ""}
              </span>
              {sessionCount > 0 && (
                <span
                  className={cn(
                    "text-[11px] font-bold px-2.5 py-0.5 rounded-full",
                    pendingCount > 0
                      ? "bg-orange-100 text-orange-800"
                      : "bg-emerald-100 text-emerald-800"
                  )}
                >
                  {pendingCount > 0
                    ? `Debe ${pendingCount}${
                        pendingDebt > 0
                          ? ` · Total ${formatARS(pendingDebt)}`
                          : ""
                      }`
                    : "Al día"}
                </span>
              )}
            </div>

            {p.patientType === "INDIVIDUAL" ? (
              <div className="text-xs text-slate-500 mt-1 space-x-2">
                <span>DNI: {p.dni ?? "No cargado"}</span>
                <span>·</span>
                <span>Tel.: {p.phone ?? "No cargado"}</span>
                <span>·</span>
                <span>{p.healthInsurance ?? "Particular"}</span>
              </div>
            ) : (
              <div className="text-xs text-slate-500 mt-1 space-x-2">
                <span>
                  Integrantes:{" "}
                  {p.members.length > 0
                    ? p.members
                        .map(formatMemberFullName)
                        .filter(Boolean)
                        .join(" · ")
                    : "Sin integrantes cargados"}
                </span>
                {p.phone && (
                  <>
                    <span>·</span>
                    <span>Tel.: {p.phone}</span>
                  </>
                )}
                {p.patientType === "COUPLE" && p.healthInsurance && (
                  <>
                    <span>·</span>
                    <span>{p.healthInsurance}</span>
                  </>
                )}
              </div>
            )}

            {scheduleParts.length > 0 && (
              <div className="text-xs text-slate-600 mt-1 flex items-center gap-1.5 flex-wrap">
                <CalendarClock className="w-3.5 h-3.5 text-[var(--coapsi-navy)] shrink-0" />
                <span>{scheduleParts.join(" · ")}</span>
              </div>
            )}

            {p.initialNotes && (
              <p className="text-xs text-slate-600 mt-1 line-clamp-1">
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

          <button
            type="button"
            onClick={() => setArchiveTarget(p)}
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

          <Link
            href={`/?patientId=${p.id}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--coapsi-navy)] text-white text-xs font-semibold hover:bg-[#0e3e60]"
          >
            Historia Clínica
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[var(--coapsi-navy)]">
            Mis Pacientes, Parejas y Grupos
          </h1>
          <p className="text-sm text-slate-500">
            Gestión privada de fichas filiatorias, sesiones mensuales y deuda pendiente.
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

          <div className="flex flex-wrap items-center gap-2 shrink-0">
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

            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors",
                showFilters || activeExtraFiltersCount > 0
                  ? "bg-slate-100 border-[var(--coapsi-navy)] text-[var(--coapsi-navy)]"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filtros</span>
              {activeExtraFiltersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[var(--coapsi-navy)] text-white text-[10px] font-bold">
                  {activeExtraFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {showFilters && (
          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100 bg-slate-50/70 -mx-4 px-4 py-2.5">
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Resumen por mes"
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            >
              <option value="ALL">Todos los meses</option>
              {availableMonths.map((m) => (
                <option key={m} value={m}>
                  Mes: {formatMonthLabel(m)}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(
                  e.target.value as "ALL" | "WITH_DEBT" | "UP_TO_DATE"
                )
              }
              aria-label="Estado de pago"
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            >
              <option value="ALL">Pago: Todos</option>
              <option value="WITH_DEBT">Con deuda</option>
              <option value="UP_TO_DATE">Al día</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "NAME_ASC" | "DEBT_DESC" | "SESSIONS_DESC"
                )
              }
              aria-label="Ordenar por"
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            >
              <option value="NAME_ASC">Orden: Nombre (A-Z)</option>
              <option value="DEBT_DESC">Orden: Mayor deuda</option>
              <option value="SESSIONS_DESC">Orden: Más sesiones</option>
            </select>

            {activeExtraFiltersCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMonthFilter("ALL");
                  setPaymentFilter("ALL");
                  setSortBy("NAME_ASC");
                }}
                className="text-xs font-semibold text-[var(--coapsi-red)] hover:underline px-2 py-1 cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        )}

        {/* Pestañas por tipo de paciente */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-100">
          {(
            [
              {
                id: "ALL",
                label: "Todos",
                count: typeCounts.ALL,
                icon: null,
              },
              {
                id: "INDIVIDUAL",
                label: "Individuales",
                count: typeCounts.INDIVIDUAL,
                icon: User,
              },
              {
                id: "COUPLE",
                label: "Parejas",
                count: typeCounts.COUPLE,
                icon: HeartHandshake,
              },
              {
                id: "GROUP",
                label: "Grupos",
                count: typeCounts.GROUP,
                icon: Users,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors",
                  active
                    ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                )}
              >
                {Icon && <Icon className="w-3.5 h-3.5" />}
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "px-1.5 py-0.5 rounded-full text-[10px] font-bold",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-600 border border-slate-200"
                  )}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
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
      ) : typeFilter === "ALL" ? (
        <div className="space-y-6">
          {groupedSections.map((section) => {
            const SectionIcon = section.icon;
            return (
              <section key={section.key} className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <SectionIcon className={cn("w-4 h-4", section.accentClass)} />
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {section.title}
                  </h2>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700">
                    {section.items.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {section.items.map(renderPatientCard)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">{filtered.map(renderPatientCard)}</div>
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

      <ConfirmModal
        open={!!archiveTarget}
        title={
          archiveTarget?.isArchived
            ? "Confirmar restauración de paciente"
            : "Confirmar archivo de paciente"
        }
        description={
          archiveTarget?.isArchived ? (
            <>
              ¿Confirmás restaurar a{" "}
              <strong className="text-slate-900">
                {archiveTarget.fullName}
              </strong>{" "}
              a la lista de pacientes activos?
            </>
          ) : (
            <>
              ¿Confirmás archivar a{" "}
              <strong className="text-slate-900">
                {archiveTarget?.fullName}
              </strong>
              ? Dejará de mostrarse en la lista activa, pero su Historia Clínica
              seguirá conservándose.
            </>
          )
        }
        confirmLabel={
          archiveTarget?.isArchived ? "Sí, restaurar" : "Sí, archivar"
        }
        variant={archiveTarget?.isArchived ? "navy" : "danger"}
        isPending={isToggling}
        onConfirm={handleConfirmToggleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </div>
  );
}
