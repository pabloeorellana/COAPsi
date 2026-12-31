"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Calendar, FileCheck2, HeartHandshake, Save } from "lucide-react";
import { saveStructuredSessionAction } from "@/modules/clinical-records/actions";
import {
  calculateNextSessionDate,
  type ClinicalSessionRecord,
  type CoupleSessionData,
  type PaymentStatusOption,
} from "@/modules/clinical-records/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface CoupleSessionFormProps {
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

export function CoupleSessionForm({
  patientId,
  patientName,
  agreedFee,
  sessionFrequency,
  nextSessionNumber,
  professionalName,
  licenseNumber,
  selectedSession,
  onSaved,
}: CoupleSessionFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const existingData = (selectedSession?.structuredData ??
    null) as Partial<CoupleSessionData> | null;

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
  const [formData, setFormData] = useState<CoupleSessionData>({
    consultationReason: existingData?.consultationReason ?? "",
    securityThreatLevel: existingData?.securityThreatLevel ?? "",
    keyInteractions: existingData?.keyInteractions ?? "",
    connectionSignals: existingData?.connectionSignals ?? "",
    workedSituation: existingData?.workedSituation ?? "",
    interventionsMade: existingData?.interventionsMade ?? "",
    rehearsedStrategies: existingData?.rehearsedStrategies ?? "",
    attachmentHypothesis: existingData?.attachmentHypothesis ?? "",
    therapistObservations: existingData?.therapistObservations ?? "",
    nextSessionPlan: existingData?.nextSessionPlan ?? "",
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
        toast.error(res.error ?? "No se pudo guardar la sesión de pareja.");
        return;
      }

      toast.success(
        selectedSession
          ? `Sesión N° ${res.sessionNumber} actualizada correctamente.`
          : `Sesión N° ${res.sessionNumber} guardada en el registro clínico.`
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
            <HeartHandshake className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
                Registro Clínico de Pareja
              </h2>
              <p className="text-xs text-white/80">
                Dinámicas vinculares desde el modelo de Apego y Tatkin
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full self-start sm:self-auto">
            <FileCheck2 className="w-3.5 h-3.5" />
            Sesión N° {activeNumber}
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-4 bg-slate-50/70 border-b border-slate-200">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Pareja (iniciales o nombres)
              </label>
              <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-800 truncate">
                {patientName}
              </div>
            </div>
            <div>
              <label
                htmlFor="couple-date"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Fecha
              </label>
              <input
                id="couple-date"
                type="date"
                required
                value={sessionDate}
                onChange={(e) => handleSessionDateChange(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
              Motivo de consulta
            </label>
            <textarea
              rows={3}
              value={formData.consultationReason}
              onChange={(e) =>
                setFormData((p) => ({ ...p, consultationReason: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)] resize-y"
            />
          </div>
        </div>
      </div>

      {/* Observaciones vinculares */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] border-b border-slate-100 pb-2">
          Observaciones vinculares
        </h3>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Nivel de seguridad / amenaza (calmo, hiperactivado, hipoactivado)
          </label>
          <input
            type="text"
            value={formData.securityThreatLevel}
            onChange={(e) =>
              setFormData((p) => ({ ...p, securityThreatLevel: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Interacciones destacadas: ¿co-regulación o desregulación?
          </label>
          <textarea
            rows={2}
            value={formData.keyInteractions}
            onChange={(e) =>
              setFormData((p) => ({ ...p, keyInteractions: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Señales de conexión (mirada, tono, sincronía, contacto físico, humor, etc.)
          </label>
          <textarea
            rows={2}
            value={formData.connectionSignals}
            onChange={(e) =>
              setFormData((p) => ({ ...p, connectionSignals: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      {/* Temas trabajados e intervenciones */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 shadow-xs">
        <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] border-b border-slate-100 pb-2">
          Temas trabajados e intervenciones
        </h3>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Situación trabajada
          </label>
          <textarea
            rows={3}
            value={formData.workedSituation}
            onChange={(e) =>
              setFormData((p) => ({ ...p, workedSituation: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Intervenciones realizadas
          </label>
          <textarea
            rows={3}
            value={formData.interventionsMade}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                interventionsMade: e.target.value,
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Estrategias o recursos ensayados
          </label>
          <textarea
            rows={2}
            value={formData.rehearsedStrategies}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                rehearsedStrategies: e.target.value,
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Hipótesis y estilo de apego o vínculo predominante
          </label>
          <textarea
            rows={2}
            value={formData.attachmentHypothesis}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                attachmentHypothesis: e.target.value,
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Observaciones del terapeuta
          </label>
          <textarea
            rows={2}
            value={formData.therapistObservations}
            onChange={(e) =>
              setFormData((p) => ({
                ...p,
                therapistObservations: e.target.value,
              }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
            Plan para próxima sesión / tareas
          </label>
          <textarea
            rows={2}
            value={formData.nextSessionPlan}
            onChange={(e) =>
              setFormData((p) => ({ ...p, nextSessionPlan: e.target.value }))
            }
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
      </div>

      {/* Próxima sesión, honorario, pago y firma */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="couple-next-session"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            Próxima sesión
          </label>
          <input
            id="couple-next-session"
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
            Honorario sesión ($)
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
            : "Guardar Sesión de Pareja"}
        </button>
      </div>
    </form>
  );
}
