"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  FileText,
  Plus,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { ProgressNoteForm } from "@/components/progress-note-form";
import type { ClinicalSessionRecord } from "@/modules/clinical-records/types";
import { cn } from "@/lib/utils";

export interface ActivePatientOption {
  id: string;
  patientType: "INDIVIDUAL" | "GROUP";
  fullName: string;
  dni: string | null;
  phone: string | null;
  healthInsurance: string | null;
}

interface ClinicalHistoryWorkspaceProps {
  patients: ActivePatientOption[];
  selectedPatient: ActivePatientOption | null;
  sessions: ClinicalSessionRecord[];
  professionalName: string;
  licenseNumber: string | null;
}

function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function ClinicalHistoryWorkspace({
  patients,
  selectedPatient,
  sessions,
  professionalName,
  licenseNumber,
}: ClinicalHistoryWorkspaceProps) {
  const router = useRouter();
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null
  );

  if (!selectedPatient || patients.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4 shadow-xs">
          <Users className="w-10 h-10 text-slate-300 mx-auto" />
          <h1 className="text-xl font-bold text-[var(--coapsi-navy)]">
            Todavía no tenés pacientes activos
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Para comenzar a cargar notas de progreso en una historia clínica, primero registrá un paciente o grupo en tu padrón personal.
          </p>
          <Link
            href="/pacientes"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60]"
          >
            <UserPlus className="w-4 h-4" />
            Ir a Mis Pacientes
          </Link>
        </div>
      </div>
    );
  }

  const selectedSession =
    sessions.find((s) => s.id === selectedSessionId) ?? null;

  const nextSessionNumber =
    sessions.length > 0
      ? Math.max(...sessions.map((s) => s.sessionNumber)) + 1
      : 1;

  const pendingPaymentsCount = sessions.filter(
    (s) => s.paymentStatus === "PENDING"
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Navegación de regreso a Pacientes */}
      <div className="flex items-center gap-2 text-sm">
        <Link
          href="/pacientes"
          className="inline-flex items-center gap-1.5 text-slate-600 hover:text-[var(--coapsi-navy)] font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver a Pacientes
        </Link>
        <span className="text-slate-300">/</span>
        <span className="text-slate-500 truncate">
          Historia Clínica · {selectedPatient.fullName}
        </span>
      </div>

      {/* Cabecera del paciente activo + selector rápido */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xs">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-[var(--coapsi-navy)]/10 text-[var(--coapsi-navy)] flex items-center justify-center shrink-0">
            {selectedPatient.patientType === "GROUP" ? (
              <Users className="w-5 h-5" />
            ) : (
              <User className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-[var(--coapsi-navy)]">
                {selectedPatient.fullName}
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {selectedPatient.patientType === "GROUP" ? "Grupo" : "Individual"} ·{" "}
                {selectedPatient.healthInsurance ?? "Particular"}
              </span>
              {sessions.length > 0 && (
                <span
                  className={cn(
                    "text-xs font-bold px-2.5 py-0.5 rounded-full",
                    pendingPaymentsCount > 0
                      ? "bg-orange-100 text-orange-800"
                      : "bg-emerald-100 text-emerald-800"
                  )}
                >
                  {pendingPaymentsCount > 0
                    ? `${pendingPaymentsCount} ${
                        pendingPaymentsCount === 1
                          ? "sesión pendiente"
                          : "sesiones pendientes"
                      }`
                    : "Pagos al día"}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              DNI: {selectedPatient.dni ?? "No cargado"} · Tel.:{" "}
              {selectedPatient.phone ?? "No cargado"} · Historia Clínica Digital
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 w-full md:w-auto min-w-0">
          <label
            htmlFor="patient-switcher"
            className="text-xs font-semibold text-slate-500 whitespace-nowrap"
          >
            Cambiar paciente:
          </label>
          <select
            id="patient-switcher"
            value={selectedPatient.id}
            onChange={(e) => {
              setSelectedSessionId(null);
              router.push(`/?patientId=${e.target.value}`);
            }}
            className="w-full sm:w-auto min-w-0 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)] md:max-w-[240px]"
          >
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Layout principal: historial lateral + nota */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Historial cronológico de sesiones */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <h2 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] flex items-center gap-1.5">
              <FileText className="w-4 h-4" />
              Historial
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {sessions.length}{" "}
              {sessions.length === 1 ? "sesión" : "sesiones"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setSelectedSessionId(null)}
            className={cn(
              "w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer",
              selectedSessionId === null
                ? "border-[var(--coapsi-purple)] bg-purple-50/70 text-[var(--coapsi-purple)]"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
            )}
          >
            <Plus className="w-4 h-4" />
            Nueva Sesión (N° {nextSessionNumber})
          </button>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
            {sessions.map((s) => {
              const active = selectedSessionId === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedSessionId(s.id)}
                  className={cn(
                    "w-full text-left p-3 rounded-lg border transition-colors cursor-pointer",
                    active
                      ? "border-2 border-[var(--coapsi-navy)] bg-blue-50/40"
                      : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
                  )}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-1">
                    <span>Sesión N° {s.sessionNumber}</span>
                    <span className="text-slate-500 font-medium">
                      {formatDisplayDate(s.sessionDate)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    <span
                      className={cn(
                        "text-[11px] font-semibold px-2 py-0.5 rounded",
                        s.discomfortScore <= 3
                          ? "bg-emerald-100 text-emerald-800"
                          : s.discomfortScore <= 6
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-800"
                      )}
                    >
                      Malestar: {s.discomfortScore}/10
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                      Áreas: {s.affectedAreasCount}/5
                    </span>
                    <span
                      className={cn(
                        "text-[11px] font-semibold px-2 py-0.5 rounded",
                        s.paymentStatus === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-orange-100 text-orange-800"
                      )}
                    >
                      {s.paymentStatus === "PAID" ? "Abonada" : "Pendiente"}
                    </span>
                    {s.hasRiskAlert && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[var(--coapsi-red)] text-white">
                        <AlertTriangle className="w-3 h-3" />
                        Riesgo
                      </span>
                    )}
                  </div>
                  {s.soapSubjective && (
                    <p className="text-xs text-slate-600 line-clamp-2">
                      {s.soapSubjective}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Planilla Nota de Progreso */}
        <div className="lg:col-span-8 xl:col-span-9">
          <ProgressNoteForm
            key={`${selectedPatient.id}-${selectedSession?.id ?? "new"}`}
            patientId={selectedPatient.id}
            patientName={selectedPatient.fullName}
            nextSessionNumber={nextSessionNumber}
            professionalName={professionalName}
            licenseNumber={licenseNumber}
            selectedSession={selectedSession}
            onSaved={(savedId) => setSelectedSessionId(savedId)}
          />
        </div>
      </div>
    </div>
  );
}
