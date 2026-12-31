"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  ClipboardList,
  FileOutput,
  FileText,
  HeartHandshake,
  Plus,
  User,
  UserPlus,
  Users,
} from "lucide-react";
import { ProgressNoteForm } from "@/components/progress-note-form";
import { GroupSessionForm } from "@/components/group-session-form";
import { CoupleSessionForm } from "@/components/couple-session-form";
import { CoupleEvaluationForm } from "@/components/couple-evaluation-form";
import { InitialInterviewForm } from "@/components/initial-interview-form";
import { ClinicalClosureForm } from "@/components/clinical-closure-form";
import type {
  ClinicalClosureRecord,
  ClinicalSessionRecord,
  CoupleEvaluationRecord,
  CoupleSessionData,
  GroupSessionData,
  InitialInterviewRecord,
} from "@/modules/clinical-records/types";
import { cn } from "@/lib/utils";

export interface ActivePatientOption {
  id: string;
  patientType: "INDIVIDUAL" | "GROUP" | "COUPLE";
  fullName: string;
  dni: string | null;
  phone: string | null;
  healthInsurance: string | null;
  sessionFrequency: string | null;
  appointmentDay: string | null;
  appointmentTime: string | null;
  agreedFee: number | null;
}

const FREQUENCY_LABELS: Record<string, string> = {
  SEMANAL: "Semanal",
  QUINCENAL: "Cada 15 días",
  MENSUAL: "Mensual",
  A_DEMANDA: "A demanda",
};

function formatARS(amount: number): string {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(amount);
}

interface ClinicalHistoryWorkspaceProps {
  patients: ActivePatientOption[];
  selectedPatient: ActivePatientOption | null;
  sessions: ClinicalSessionRecord[];
  initialInterview: InitialInterviewRecord | null;
  clinicalClosure: ClinicalClosureRecord | null;
  coupleEvaluations: CoupleEvaluationRecord[];
  professionalName: string;
  licenseNumber: string | null;
}

function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

type HcTab = "INTERVIEW" | "SESSIONS" | "COUPLE_EVAL" | "CLOSURE";

export function ClinicalHistoryWorkspace({
  patients,
  selectedPatient,
  sessions,
  initialInterview,
  clinicalClosure,
  coupleEvaluations,
  professionalName,
  licenseNumber,
}: ClinicalHistoryWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<HcTab>("SESSIONS");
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
            Para comenzar a cargar notas de progreso en una historia clínica, primero registrá un paciente, pareja o grupo en tu padrón personal.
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

  const pendingSessions = sessions.filter((s) => s.paymentStatus === "PENDING");
  const pendingPaymentsCount = pendingSessions.length;
  const pendingDebtTotal = pendingSessions.reduce(
    (acc, s) => acc + (s.sessionFee ?? selectedPatient.agreedFee ?? 0),
    0
  );

  const scheduleInfo = [
    selectedPatient.sessionFrequency
      ? FREQUENCY_LABELS[selectedPatient.sessionFrequency] ??
        selectedPatient.sessionFrequency
      : null,
    selectedPatient.appointmentDay
      ? `${selectedPatient.appointmentDay}${
          selectedPatient.appointmentTime
            ? ` ${selectedPatient.appointmentTime}`
            : ""
        }`
      : null,
    selectedPatient.agreedFee !== null
      ? `Honorario: ${formatARS(selectedPatient.agreedFee)}`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const effectiveTab =
    activeTab === "COUPLE_EVAL" && selectedPatient.patientType !== "COUPLE"
      ? "SESSIONS"
      : activeTab;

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
            ) : selectedPatient.patientType === "COUPLE" ? (
              <HeartHandshake className="w-5 h-5" />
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
                {selectedPatient.patientType === "GROUP"
                  ? "Grupo"
                  : selectedPatient.patientType === "COUPLE"
                  ? "Pareja"
                  : "Individual"}{" "}
                · {selectedPatient.healthInsurance ?? "Particular"}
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
                    ? `Debe ${pendingPaymentsCount}${
                        pendingDebtTotal > 0
                          ? ` · Total ${formatARS(pendingDebtTotal)}`
                          : ""
                      }`
                    : "Pagos al día"}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              DNI: {selectedPatient.dni ?? "No cargado"} · Tel.:{" "}
              {selectedPatient.phone ?? "No cargado"}
              {scheduleInfo ? ` · ${scheduleInfo}` : ""}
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

      {/* Pestañas de la Historia Clínica */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("INTERVIEW")}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap",
            effectiveTab === "INTERVIEW"
              ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
          )}
        >
          <ClipboardList className="w-4 h-4 shrink-0" />
          1. Primera Entrevista
          <span
            className={cn(
              "text-[10px] px-2 py-0.5 rounded-full font-bold",
              effectiveTab === "INTERVIEW"
                ? "bg-white/20 text-white"
                : initialInterview
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-100 text-slate-500"
            )}
          >
            {initialInterview ? "Completa" : "Pendiente"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("SESSIONS")}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap",
            effectiveTab === "SESSIONS"
              ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
          )}
        >
          <FileText className="w-4 h-4 shrink-0" />
          {selectedPatient.patientType === "GROUP"
            ? "2. Encuentros / Nota de progreso"
            : selectedPatient.patientType === "COUPLE"
            ? "2. Registro Clínico de Pareja"
            : "2. Sesiones / Notas de Progreso"}
          <span
            className={cn(
              "text-[10px] px-2 py-0.5 rounded-full font-bold",
              effectiveTab === "SESSIONS"
                ? "bg-white/20 text-white"
                : "bg-slate-100 text-slate-600"
            )}
          >
            {sessions.length}
          </span>
        </button>

        {selectedPatient.patientType === "COUPLE" && (
          <button
            type="button"
            onClick={() => setActiveTab("COUPLE_EVAL")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap",
              effectiveTab === "COUPLE_EVAL"
                ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
            )}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            Evaluación del Terapeuta
            <span
              className={cn(
                "text-[10px] px-2 py-0.5 rounded-full font-bold",
                effectiveTab === "COUPLE_EVAL"
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {coupleEvaluations.length}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setActiveTab("CLOSURE")}
          className={cn(
            "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-[13px] font-semibold border transition-colors cursor-pointer whitespace-nowrap",
            effectiveTab === "CLOSURE"
              ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
              : "bg-white border-slate-200 text-slate-700 hover:bg-slate-100"
          )}
        >
          <FileOutput className="w-4 h-4 shrink-0" />
          Alta / Cierre / Derivación
          {clinicalClosure && (
            <span
              className={cn(
                "text-[10px] px-2 py-0.5 rounded-full font-bold",
                effectiveTab === "CLOSURE"
                  ? "bg-white/20 text-white"
                  : "bg-amber-100 text-amber-800"
              )}
            >
              Registrado
            </span>
          )}
        </button>
      </div>

      {/* Contenido de cada pestaña */}
      {effectiveTab === "INTERVIEW" && (
        <InitialInterviewForm
          key={`interview-${selectedPatient.id}`}
          patientId={selectedPatient.id}
          patientName={selectedPatient.fullName}
          record={initialInterview}
        />
      )}

      {effectiveTab === "COUPLE_EVAL" &&
        selectedPatient.patientType === "COUPLE" && (
          <CoupleEvaluationForm
            key={`couple-eval-${selectedPatient.id}`}
            patientId={selectedPatient.id}
            patientName={selectedPatient.fullName}
            evaluations={coupleEvaluations}
          />
        )}

      {effectiveTab === "CLOSURE" && (
        <ClinicalClosureForm
          key={`closure-${selectedPatient.id}`}
          patientId={selectedPatient.id}
          patientName={selectedPatient.fullName}
          record={clinicalClosure}
        />
      )}

      {effectiveTab === "SESSIONS" && (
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
                {sessions.length === 1 ? "registro" : "registros"}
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
              {selectedPatient.patientType === "GROUP"
                ? `Nuevo Encuentro (N° ${nextSessionNumber})`
                : `Nueva Sesión (N° ${nextSessionNumber})`}
            </button>

            <div className="space-y-2 max-h-[520px] overflow-y-auto pr-0.5">
              {sessions.map((s) => {
                const active = selectedSessionId === s.id;
                const groupData =
                  selectedPatient.patientType === "GROUP"
                    ? (s.structuredData as Partial<GroupSessionData> | null)
                    : null;
                const coupleData =
                  selectedPatient.patientType === "COUPLE"
                    ? (s.structuredData as Partial<CoupleSessionData> | null)
                    : null;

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
                      <span>
                        {selectedPatient.patientType === "GROUP"
                          ? `Encuentro N° ${s.sessionNumber}`
                          : `Sesión N° ${s.sessionNumber}`}
                      </span>
                      <span className="text-slate-500 font-medium">
                        {formatDisplayDate(s.sessionDate)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-1.5">
                      {selectedPatient.patientType === "INDIVIDUAL" && (
                        <>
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
                        </>
                      )}

                      {groupData?.modality && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                          {groupData.modality === "VIRTUAL"
                            ? "Virtual"
                            : "Presencial"}
                        </span>
                      )}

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

                    {selectedPatient.patientType === "INDIVIDUAL" &&
                      s.soapSubjective && (
                        <p className="text-xs text-slate-600 line-clamp-2">
                          {s.soapSubjective}
                        </p>
                      )}
                    {groupData?.topicAxis && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {groupData.topicAxis}
                      </p>
                    )}
                    {coupleData?.workedSituation && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {coupleData.workedSituation}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Planilla según tipo de atención */}
          <div className="lg:col-span-8 xl:col-span-9">
            {selectedPatient.patientType === "GROUP" ? (
              <GroupSessionForm
                key={`${selectedPatient.id}-group-${selectedSession?.id ?? "new"}`}
                patientId={selectedPatient.id}
                patientName={selectedPatient.fullName}
                agreedFee={selectedPatient.agreedFee}
                sessionFrequency={selectedPatient.sessionFrequency}
                nextSessionNumber={nextSessionNumber}
                professionalName={professionalName}
                licenseNumber={licenseNumber}
                selectedSession={selectedSession}
                onSaved={(savedId) => setSelectedSessionId(savedId)}
              />
            ) : selectedPatient.patientType === "COUPLE" ? (
              <CoupleSessionForm
                key={`${selectedPatient.id}-couple-${selectedSession?.id ?? "new"}`}
                patientId={selectedPatient.id}
                patientName={selectedPatient.fullName}
                agreedFee={selectedPatient.agreedFee}
                sessionFrequency={selectedPatient.sessionFrequency}
                nextSessionNumber={nextSessionNumber}
                professionalName={professionalName}
                licenseNumber={licenseNumber}
                selectedSession={selectedSession}
                onSaved={(savedId) => setSelectedSessionId(savedId)}
              />
            ) : (
              <ProgressNoteForm
                key={`${selectedPatient.id}-ind-${selectedSession?.id ?? "new"}`}
                patientId={selectedPatient.id}
                patientName={selectedPatient.fullName}
                agreedFee={selectedPatient.agreedFee}
                sessionFrequency={selectedPatient.sessionFrequency}
                nextSessionNumber={nextSessionNumber}
                professionalName={professionalName}
                licenseNumber={licenseNumber}
                selectedSession={selectedSession}
                onSaved={(savedId) => setSelectedSessionId(savedId)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
