"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, FileCheck2, Save, Users } from "lucide-react";
import { saveStructuredSessionAction } from "@/modules/clinical-records/actions";
import {
  calculateNextSessionDate,
  type ClinicalSessionRecord,
  type GroupSessionData,
  type PaymentStatusOption,
} from "@/modules/clinical-records/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

const CLINICAL_CHECKS = [
  "Mayor implicación subjetiva",
  "Mayor capacidad de expresión",
  "Mayor apertura al intercambio",
  "Mayor reconocimiento de conflictos propios",
  "Posibilidad de escuchar y alojar experiencias ajenas",
  "Ampliación de recursos simbólicos",
  "Mayor tolerancia a la frustración y al desacuerdo",
  "Fortalecimiento de la pertenencia grupal/pareja",
  "Reiteración de modalidades vinculares previas",
  "Persistencia de resistencias",
  "Emergencia de nuevos conflictos o problemáticas",
  "Estancamiento aparente del proceso",
  "Retroceso o desorganización transitoria",
];

const COMPLEMENTARY_OPTIONS = [
  "No",
  "Entrevista individual",
  "Articulación institucional",
  "Interconsulta",
  "Evaluación clínica",
  "Otra",
];

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface GroupSessionFormProps {
  patientId: string;
  patientName: string;
  agreedFee: number | null;
  sessionFrequency?: string | null;
  nextSessionNumber: number;
  professionalName: string;
  licenseNumber: string | null;
  selectedSession: ClinicalSessionRecord | null;
  onSaved?: (sessionId: string) => void;
}

export function GroupSessionForm({
  patientId,
  patientName,
  agreedFee,
  sessionFrequency,
  nextSessionNumber,
  professionalName,
  licenseNumber,
  selectedSession,
  onSaved,
}: GroupSessionFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const existingData = (selectedSession?.structuredData ??
    null) as Partial<GroupSessionData> | null;

  const [sessionDate, setSessionDate] = useState(
    selectedSession?.sessionDate ?? todayIsoDate()
  );
  const [nextSessionDate, setNextSessionDate] = useState(() =>
    selectedSession
      ? selectedSession.nextSessionDate ?? ""
      : calculateNextSessionDate(todayIsoDate(), sessionFrequency)
  );
  const [isNextDateManual, setIsNextDateManual] = useState(
    Boolean(selectedSession)
  );

  const handleSessionDateChange = (nextDate: string) => {
    setSessionDate(nextDate);
    if (!isNextDateManual) {
      setNextSessionDate(calculateNextSessionDate(nextDate, sessionFrequency));
    }
  };
  const [formData, setFormData] = useState<GroupSessionData>({
    deviceName: existingData?.deviceName ?? patientName,
    deviceType: existingData?.deviceType ?? "",
    workshopSubtype: existingData?.workshopSubtype ?? "",
    expectedParticipants: existingData?.expectedParticipants ?? "",
    presentParticipants: existingData?.presentParticipants ?? "",
    duration: existingData?.duration ?? "",
    modality: existingData?.modality ?? "",
    topicAxis: existingData?.topicAxis ?? "",
    clinicalChecks: existingData?.clinicalChecks ?? [],
    otherCheckText: existingData?.otherCheckText ?? "",
    evolutionReading: existingData?.evolutionReading ?? "",
    significantEmergents: existingData?.significantEmergents ?? "",
    professionalValuation: existingData?.professionalValuation ?? "",
    goalsToSustain: existingData?.goalsToSustain ?? "",
    aspectsNextMeetings: existingData?.aspectsNextMeetings ?? "",
    plannedStrategies: existingData?.plannedStrategies ?? "",
    complementaryInterventions: existingData?.complementaryInterventions ?? [],
    complementaryOther: existingData?.complementaryOther ?? "",
    complementaryRationale: existingData?.complementaryRationale ?? "",
  });

  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusOption>(
    selectedSession?.paymentStatus ?? "PENDING"
  );
  const [sessionFeeText, setSessionFeeText] = useState<string>(
    selectedSession?.sessionFee !== null &&
      selectedSession?.sessionFee !== undefined
      ? String(selectedSession.sessionFee)
      : agreedFee !== null
      ? String(agreedFee)
      : ""
  );

  const toggleCheck = (label: string) => {
    setFormData((prev) => {
      const exists = prev.clinicalChecks.includes(label);
      return {
        ...prev,
        clinicalChecks: exists
          ? prev.clinicalChecks.filter((c) => c !== label)
          : [...prev.clinicalChecks, label],
      };
    });
  };

  const toggleComplementary = (label: string) => {
    setFormData((prev) => {
      if (label === "No") {
        return {
          ...prev,
          complementaryInterventions: prev.complementaryInterventions.includes(
            "No"
          )
            ? []
            : ["No"],
          complementaryOther: "",
        };
      }
      const withoutNo = prev.complementaryInterventions.filter(
        (c) => c !== "No"
      );
      const exists = withoutNo.includes(label);
      return {
        ...prev,
        complementaryInterventions: exists
          ? withoutNo.filter((c) => c !== label)
          : [...withoutNo, label],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const parsedFee =
      sessionFeeText.trim() === ""
        ? null
        : Math.max(0, Math.round(Number(sessionFeeText)));

    startTransition(async () => {
      const res = await saveStructuredSessionAction({
        sessionId: selectedSession?.id,
        patientId,
        sessionDate,
        nextSessionDate,
        structuredData: formData as unknown as Record<string, unknown>,
        paymentStatus,
        sessionFee: Number.isFinite(parsedFee as number) ? parsedFee : null,
      });

      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el encuentro grupal.");
        return;
      }

      toast.success(
        selectedSession
          ? `Encuentro N° ${res.sessionNumber} actualizado correctamente.`
          : `Encuentro N° ${res.sessionNumber} guardado en la historia clínica.`
      );
      router.refresh();
      if (res.sessionId && onSaved) {
        onSaved(res.sessionId);
      }
    });
  };

  const activeNumber = selectedSession
    ? selectedSession.sessionNumber
    : nextSessionNumber;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Cabecera */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="bg-[var(--coapsi-navy)] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
                Nota de Progreso — Modo Grupal
              </h2>
              <p className="text-xs text-white/80">
                Evaluación clínica de dispositivos grupales y talleres psicoeducativos
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full self-start sm:self-auto">
            <FileCheck2 className="w-3.5 h-3.5" />
            Encuentro N° {activeNumber}
          </span>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Nombre del dispositivo
            </label>
            <input
              type="text"
              value={formData.deviceName}
              onChange={(e) =>
                setFormData((p) => ({ ...p, deviceName: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Profesional responsable
            </label>
            <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 truncate">
              {professionalName}
              {licenseNumber ? ` (${licenseNumber})` : ""}
            </div>
          </div>
          <div>
            <label
              htmlFor="group-date"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
            >
              Fecha
            </label>
            <input
              id="group-date"
              type="date"
              required
              value={sessionDate}
              onChange={(e) => handleSessionDateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
        </div>

        {/* Tipo de dispositivo */}
        <div className="px-4 sm:px-5 pb-5 space-y-3 border-t border-slate-100 pt-4">
          <span className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
            Tipo de dispositivo
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setFormData((p) => ({
                  ...p,
                  deviceType: "GRUPO_TERAPEUTICO",
                  workshopSubtype: "",
                }))
              }
              className={cn(
                "px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer",
                formData.deviceType === "GRUPO_TERAPEUTICO"
                  ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Grupo terapéutico
            </button>
            <button
              type="button"
              onClick={() =>
                setFormData((p) => ({
                  ...p,
                  deviceType: "TALLER_PSICOEDUCATIVO",
                }))
              }
              className={cn(
                "px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold cursor-pointer",
                formData.deviceType === "TALLER_PSICOEDUCATIVO"
                  ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Taller psicoeducativo
            </button>

            {formData.deviceType === "TALLER_PSICOEDUCATIVO" && (
              <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto pt-1 sm:pt-0 sm:ml-3">
                <span className="text-xs font-semibold text-slate-500">
                  Subtipo:
                </span>
                {(["DEPA", "RADAR", "LUPA"] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() =>
                      setFormData((p) => ({ ...p, workshopSubtype: sub }))
                    }
                    className={cn(
                      "px-3 py-1.5 rounded-md border text-xs font-bold cursor-pointer",
                      formData.workshopSubtype === sub
                        ? "bg-[var(--coapsi-purple)] border-[var(--coapsi-purple)] text-white"
                        : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Registro de la sesión */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] border-b border-slate-100 pb-2">
          Registro de la sesión
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Participantes previstos
            </label>
            <input
              type="number"
              min={0}
              value={formData.expectedParticipants}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  expectedParticipants: e.target.value,
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Participantes presentes
            </label>
            <input
              type="number"
              min={0}
              value={formData.presentParticipants}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  presentParticipants: e.target.value,
                }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Duración de la sesión
            </label>
            <input
              type="text"
              placeholder="Ej.: 90 min"
              value={formData.duration}
              onChange={(e) =>
                setFormData((p) => ({ ...p, duration: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <span className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Modalidad
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: "PRESENCIAL", label: "Presencial" },
                  { id: "VIRTUAL", label: "Virtual" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFormData((p) => ({ ...p, modality: m.id }))}
                  className={cn(
                    "px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer",
                    formData.modality === m.id
                      ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Temática / eje de trabajo propuesto
          </label>
          <input
            type="text"
            value={formData.topicAxis}
            onChange={(e) =>
              setFormData((p) => ({ ...p, topicAxis: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      {/* Evaluación clínica (checkboxes + textos) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] border-b border-slate-100 pb-2">
          Evaluación clínica
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {CLINICAL_CHECKS.map((item) => {
            const checked = formData.clinicalChecks.includes(item);
            return (
              <label
                key={item}
                className={cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded-lg border text-xs sm:text-sm cursor-pointer transition-colors",
                  checked
                    ? "bg-blue-50/70 border-[var(--coapsi-navy)] text-slate-900 font-medium"
                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                )}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCheck(item)}
                  className="accent-[var(--coapsi-navy)] w-4 h-4 shrink-0"
                />
                <span>{item}</span>
              </label>
            );
          })}
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Otro (especificar)
          </label>
          <input
            type="text"
            value={formData.otherCheckText}
            onChange={(e) =>
              setFormData((p) => ({ ...p, otherCheckText: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Lectura clínica de la evolución
            </label>
            <textarea
              rows={3}
              value={formData.evolutionReading}
              onChange={(e) =>
                setFormData((p) => ({ ...p, evolutionReading: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Emergentes significativos de la sesión
            </label>
            <textarea
              rows={3}
              value={formData.significantEmergents}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  significantEmergents: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
        </div>
      </div>

      {/* Evaluación y planificación clínica */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] border-b border-slate-100 pb-2">
          Evaluación y planificación clínica
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Valoración profesional de la sesión
            </label>
            <textarea
              rows={2}
              value={formData.professionalValuation}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  professionalValuation: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Objetivos a sostener / profundizar
            </label>
            <textarea
              rows={2}
              value={formData.goalsToSustain}
              onChange={(e) =>
                setFormData((p) => ({ ...p, goalsToSustain: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Aspectos a trabajar en próximos encuentros
            </label>
            <textarea
              rows={2}
              value={formData.aspectsNextMeetings}
              onChange={(e) =>
                setFormData((p) => ({
                  ...p,
                  aspectsNextMeetings: e.target.value,
                }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
              Estrategias o intervenciones previstas
            </label>
            <textarea
              rows={2}
              value={formData.plannedStrategies}
              onChange={(e) =>
                setFormData((p) => ({ ...p, plannedStrategies: e.target.value }))
              }
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <span className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
            ¿Se considera necesaria alguna intervención complementaria?
          </span>
          <div className="flex flex-wrap gap-2">
            {COMPLEMENTARY_OPTIONS.map((opt) => {
              const active = formData.complementaryInterventions.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleComplementary(opt)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer",
                    active
                      ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                      : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <textarea
            rows={2}
            placeholder={
              formData.complementaryInterventions.includes("Otra")
                ? "Especificá cuál es la intervención y su fundamentación..."
                : "Fundamentación..."
            }
            value={formData.complementaryRationale}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                complementaryRationale: e.target.value,
              }))
            }
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      {/* Próximo encuentro, honorario, pago y firma */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="group-next-session"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            Próximo encuentro
          </label>
          <input
            id="group-next-session"
            type="date"
            value={nextSessionDate}
            onChange={(e) => {
              setNextSessionDate(e.target.value);
              setIsNextDateManual(true);
            }}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Honorario encuentro ($)
          </label>
          <input
            type="number"
            min={0}
            step={100}
            value={sessionFeeText}
            onChange={(e) => setSessionFeeText(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Confirmar pago
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPaymentStatus("PENDING")}
              className={cn(
                "px-2 py-2 rounded-lg border text-xs font-bold cursor-pointer",
                paymentStatus === "PENDING"
                  ? "bg-[var(--coapsi-orange)] border-[var(--coapsi-orange)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Pendiente
            </button>
            <button
              type="button"
              onClick={() => setPaymentStatus("PAID")}
              className={cn(
                "px-2 py-2 rounded-lg border text-xs font-bold cursor-pointer",
                paymentStatus === "PAID"
                  ? "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white"
                  : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
              )}
            >
              Abonada
            </button>
          </div>
        </div>
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Firma automática
          </span>
          <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700 truncate">
            {professionalName}
            {licenseNumber ? ` · ${licenseNumber}` : ""}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--coapsi-navy)] text-white text-sm font-semibold hover:bg-[#0e3e60] disabled:opacity-60 shadow-xs cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {isPending
            ? "Guardando..."
            : selectedSession
            ? "Guardar cambios"
            : "Guardar Encuentro Grupal"}
        </button>
      </div>
    </form>
  );
}
