"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileOutput, Save } from "lucide-react";
import { saveClinicalClosureAction } from "@/modules/clinical-records/actions";
import type { ClinicalClosureRecord } from "@/modules/clinical-records/types";
import { useToast } from "@/components/toast-provider";
import { ConfirmModal } from "@/components/confirm-modal";

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface ClinicalClosureFormProps {
  patientId: string;
  patientName: string;
  record: ClinicalClosureRecord | null;
}

export function ClinicalClosureForm({
  patientId,
  patientName,
  record,
}: ClinicalClosureFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [showConfirm, setShowConfirm] = useState(false);

  const [closureDate, setClosureDate] = useState(
    record?.closureDate ?? todayIsoDate()
  );
  const [epicrisis, setEpicrisis] = useState(record?.epicrisis ?? "");
  const [referredTo, setReferredTo] = useState(record?.referredTo ?? "");
  const [closureReason, setClosureReason] = useState(
    record?.closureReason ?? ""
  );
  const [recommendations, setRecommendations] = useState(
    record?.recommendations ?? ""
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowConfirm(true);
  };

  const handleConfirmSave = () => {
    startTransition(async () => {
      const res = await saveClinicalClosureAction({
        patientId,
        closureDate,
        epicrisis,
        referredTo,
        closureReason,
        recommendations,
      });

      setShowConfirm(false);

      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar el registro de cierre.");
        return;
      }

      toast.success("Registro de Alta / Cierre / Derivación guardado.");
      router.refresh();
    });
  };

  return (
    <>
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="bg-[var(--coapsi-navy)] text-white px-5 py-4 flex items-center gap-2.5">
          <FileOutput className="w-5 h-5 shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
              Alta — Cierre — Derivación · {patientName}
            </h2>
            <p className="text-xs text-white/80">
              Epicrisis clínica, derivación externa e indicaciones al cierre del proceso
            </p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="closure-date"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Fecha
              </label>
              <input
                id="closure-date"
                type="date"
                required
                value={closureDate}
                onChange={(e) => setClosureDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="referred-to"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Derivado a (si corresponde)
              </label>
              <input
                id="referred-to"
                type="text"
                value={referredTo}
                onChange={(e) => setReferredTo(e.target.value)}
                placeholder="Profesional, institución y contacto..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="epicrisis"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1"
            >
              Epicrisis *
            </label>
            <textarea
              id="epicrisis"
              rows={5}
              required
              value={epicrisis}
              onChange={(e) => setEpicrisis(e.target.value)}
              placeholder="Motivo de consulta, lo trabajado durante el proceso, evolución y estado al cierre..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)] resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="closure-reason"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1"
            >
              Motivo de la derivación o del cierre
            </label>
            <textarea
              id="closure-reason"
              rows={2}
              value={closureReason}
              onChange={(e) => setClosureReason(e.target.value)}
              placeholder="Alta terapéutica, finalización por objetivos cumplidos, derivación por especialidad..."
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>

          <div>
            <label
              htmlFor="recommendations"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-1"
            >
              Indicaciones y recomendaciones
            </label>
            <textarea
              id="recommendations"
              rows={3}
              value={recommendations}
              onChange={(e) => setRecommendations(e.target.value)}
              placeholder="Pautas de seguimiento, pautas de alarma, recomendaciones al paciente o profesional receptor..."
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
          {isPending ? "Guardando..." : "Guardar Alta / Cierre"}
        </button>
      </div>
    </form>

    <ConfirmModal
      open={showConfirm}
      title="Confirmar Alta / Cierre / Derivación"
      description={
        <>
          ¿Confirmás registrar el cierre clínico de{" "}
          <strong className="text-slate-900">{patientName}</strong> con fecha{" "}
          <strong className="text-slate-900">{closureDate}</strong>?
        </>
      }
      confirmLabel="Sí, guardar cierre"
      isPending={isPending}
      onConfirm={handleConfirmSave}
      onCancel={() => setShowConfirm(false)}
    />
    </>
  );
}
