"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Save } from "lucide-react";
import { saveInitialInterviewAction } from "@/modules/clinical-records/actions";
import type {
  InitialInterviewData,
  InitialInterviewRecord,
} from "@/modules/clinical-records/types";
import { useToast } from "@/components/toast-provider";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface InitialInterviewFormProps {
  patientId: string;
  patientName: string;
  record: InitialInterviewRecord | null;
}

export function InitialInterviewForm({
  patientId,
  patientName,
  record,
}: InitialInterviewFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();

  const [interviewDate, setInterviewDate] = useState(
    record?.interviewDate ?? todayIsoDate()
  );
  const [data, setData] = useState<InitialInterviewData>({
    reasonForConsultation: record?.data.reasonForConsultation ?? "",
    howArrived: record?.data.howArrived ?? "",
    howArrivedDetail: record?.data.howArrivedDetail ?? "",
    personalHistory: record?.data.personalHistory ?? "",
    familyHistory: record?.data.familyHistory ?? "",
    currentSituation: record?.data.currentSituation ?? "",
    householdAndSupport: record?.data.householdAndSupport ?? "",
    initialImpression: record?.data.initialImpression ?? "",
    therapeuticGoals: record?.data.therapeuticGoals ?? "",
    agreedFramework: record?.data.agreedFramework ?? "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      const res = await saveInitialInterviewAction({
        patientId,
        interviewDate,
        data,
      });

      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar la primera entrevista.");
        return;
      }

      toast.success("Primera Entrevista guardada correctamente.");
      router.refresh();
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="bg-[var(--coapsi-navy)] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ClipboardList className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
                Primera Entrevista — {patientName}
              </h2>
              <p className="text-xs text-white/80">
                Admisión, antecedentes, impresión inicial y encuadre acordado
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="interview-date"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Fecha
              </label>
              <input
                id="interview-date"
                type="date"
                required
                value={interviewDate}
                onChange={(e) => setInterviewDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="how-arrived-detail"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                ¿Cómo llega?
              </label>
              <input
                id="how-arrived-detail"
                type="text"
                value={data.howArrivedDetail}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    howArrivedDetail: e.target.value,
                  }))
                }
                placeholder="Detalle (quién deriva o cómo llegó)..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Motivo de consulta
            </label>
            <textarea
              rows={3}
              value={data.reasonForConsultation}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  reasonForConsultation: e.target.value,
                }))
              }
              placeholder="Demanda inicial y motivo principal por el que consulta..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Antecedentes personales
            </label>
            <textarea
              rows={3}
              value={data.personalHistory}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  personalHistory: e.target.value,
                }))
              }
              placeholder="Salud · Tratamientos previos · Medicación · Consumo..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Antecedentes familiares
            </label>
            <textarea
              rows={3}
              value={data.familyHistory}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  familyHistory: e.target.value,
                }))
              }
              placeholder="Antecedentes de salud mental · Eventos relevantes en la familia..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Situación actual
            </label>
            <textarea
              rows={3}
              value={data.currentSituation}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  currentSituation: e.target.value,
                }))
              }
              placeholder="Qué está pasando hoy · Síntomas · Vínculos · Trabajo · Rutina..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Núcleo familiar conviviente
            </label>
            <textarea
              rows={3}
              value={data.householdAndSupport}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  householdAndSupport: e.target.value,
                }))
              }
              placeholder="Con quién vive · Red de apoyo disponible..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Impresión inicial
            </label>
            <textarea
              rows={3}
              value={data.initialImpression}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  initialImpression: e.target.value,
                }))
              }
              placeholder="Hipótesis diagnóstica (dx) · Nivel de riesgo..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Objetivos terapéuticos
            </label>
            <textarea
              rows={3}
              value={data.therapeuticGoals}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  therapeuticGoals: e.target.value,
                }))
              }
              placeholder="¿Qué se propone trabajar en el proceso?"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1">
              Encuadre acordado
            </label>
            <textarea
              rows={2}
              value={data.agreedFramework}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  agreedFramework: e.target.value,
                }))
              }
              placeholder="Frecuencia, horarios, honorarios, pautas de cancelación y consentimiento informado..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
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
          {isPending ? "Guardando..." : "Guardar Primera Entrevista"}
        </button>
      </div>
    </form>
  );
}
