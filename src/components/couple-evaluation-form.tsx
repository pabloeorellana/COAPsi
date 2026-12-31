"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BarChart3, Plus, Save } from "lucide-react";
import { saveCoupleEvaluationAction } from "@/modules/clinical-records/actions";
import type {
  CoupleEvaluationRecord,
  CoupleEvaluationScoresMap,
  CoupleIndicatorKey,
} from "@/modules/clinical-records/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/toast-provider";

const INDICATORS: {
  key: CoupleIndicatorKey;
  label: string;
  description: string;
}[] = [
  {
    key: "seguridadVincular",
    label: "Seguridad vincular",
    description:
      "Capacidad de la pareja para volver a la calma tras el conflicto.",
  },
  {
    key: "comunicacion",
    label: "Comunicación",
    description: "Escucha, respeto y expresión emocional sin ataque.",
  },
  {
    key: "empatiaMutua",
    label: "Empatía mutua",
    description: "Reconocimiento del mundo interno del otro.",
  },
  {
    key: "responsabilidadAfectiva",
    label: "Responsabilidad afectiva",
    description: "Asumir el propio impacto en el vínculo.",
  },
  {
    key: "compromisoProceso",
    label: "Compromiso con el proceso",
    description: "Asistencia, tareas, disposición al cambio.",
  },
];

type DraftScoresMap = Record<
  CoupleIndicatorKey,
  { score: number | null; notes: string }
>;

const defaultScores = (): DraftScoresMap => ({
  seguridadVincular: { score: null, notes: "" },
  comunicacion: { score: null, notes: "" },
  empatiaMutua: { score: null, notes: "" },
  responsabilidadAfectiva: { score: null, notes: "" },
  compromisoProceso: { score: null, notes: "" },
});

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

interface CoupleEvaluationFormProps {
  patientId: string;
  patientName: string;
  evaluations: CoupleEvaluationRecord[];
}

export function CoupleEvaluationForm({
  patientId,
  patientName,
  evaluations,
}: CoupleEvaluationFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isPending, startTransition] = useTransition();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const selected = evaluations.find((e) => e.id === selectedId) ?? null;

  const [evaluationDate, setEvaluationDate] = useState(
    selected?.evaluationDate ?? todayIsoDate()
  );
  const [sessionRefText, setSessionRefText] = useState(
    selected?.sessionReference ? String(selected.sessionReference) : ""
  );
  const [scores, setScores] = useState<DraftScoresMap>(
    selected?.scores ?? defaultScores()
  );
  const [qualitativeNotes, setQualitativeNotes] = useState(
    selected?.qualitativeNotes ?? ""
  );

  const loadEvaluation = (ev: CoupleEvaluationRecord | null) => {
    setSelectedId(ev?.id ?? null);
    setEvaluationDate(ev?.evaluationDate ?? todayIsoDate());
    setSessionRefText(ev?.sessionReference ? String(ev.sessionReference) : "");
    setScores(ev?.scores ?? defaultScores());
    setQualitativeNotes(ev?.qualitativeNotes ?? "");
  };

  const totalScore = useMemo(() => {
    return (
      (scores.seguridadVincular.score ?? 0) +
      (scores.comunicacion.score ?? 0) +
      (scores.empatiaMutua.score ?? 0) +
      (scores.responsabilidadAfectiva.score ?? 0) +
      (scores.compromisoProceso.score ?? 0)
    );
  }, [scores]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const missing = INDICATORS.some((ind) => scores[ind.key].score === null);
    if (missing) {
      toast.error(
        "Seleccioná un puntaje (1 a 5) para todos los indicadores antes de guardar."
      );
      return;
    }

    const concreteScores: CoupleEvaluationScoresMap = {
      seguridadVincular: {
        score: scores.seguridadVincular.score as number,
        notes: scores.seguridadVincular.notes,
      },
      comunicacion: {
        score: scores.comunicacion.score as number,
        notes: scores.comunicacion.notes,
      },
      empatiaMutua: {
        score: scores.empatiaMutua.score as number,
        notes: scores.empatiaMutua.notes,
      },
      responsabilidadAfectiva: {
        score: scores.responsabilidadAfectiva.score as number,
        notes: scores.responsabilidadAfectiva.notes,
      },
      compromisoProceso: {
        score: scores.compromisoProceso.score as number,
        notes: scores.compromisoProceso.notes,
      },
    };

    const parsedRef =
      sessionRefText.trim() === "" ? null : Math.max(1, Number(sessionRefText));

    startTransition(async () => {
      const res = await saveCoupleEvaluationAction({
        evaluationId: selected?.id,
        patientId,
        evaluationDate,
        sessionReference: Number.isFinite(parsedRef as number)
          ? parsedRef
          : null,
        scores: concreteScores,
        qualitativeNotes,
      });

      if (!res.ok) {
        toast.error(res.error ?? "No se pudo guardar la evaluación.");
        return;
      }

      toast.success(
        `Evaluación guardada correctamente (Puntaje obtenido: ${totalScore}/25).`
      );
      if (res.evaluationId) {
        setSelectedId(res.evaluationId);
      }
      router.refresh();
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Historial de evaluaciones */}
      <aside className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[var(--coapsi-navy)] flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4" />
            Evaluaciones
          </h3>
          <span className="text-xs font-semibold text-slate-500">
            {evaluations.length}
          </span>
        </div>

        <button
          type="button"
          onClick={() => loadEvaluation(null)}
          className={cn(
            "w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer",
            selectedId === null
              ? "border-[var(--coapsi-purple)] bg-purple-50/70 text-[var(--coapsi-purple)]"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          )}
        >
          <Plus className="w-4 h-4" />
          Nueva Evaluación
        </button>

        <div className="space-y-2 max-h-[420px] overflow-y-auto">
          {evaluations.map((ev) => (
            <button
              key={ev.id}
              type="button"
              onClick={() => loadEvaluation(ev)}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-colors cursor-pointer",
                selectedId === ev.id
                  ? "border-2 border-[var(--coapsi-navy)] bg-blue-50/40"
                  : "border-slate-200 bg-slate-50/60 hover:bg-slate-100"
              )}
            >
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span>
                  {ev.sessionReference
                    ? `Sesión ref. N° ${ev.sessionReference}`
                    : "Evaluación periódica"}
                </span>
                <span className="text-slate-500 font-medium">
                  {ev.evaluationDate.split("-").reverse().join("/")}
                </span>
              </div>
              <div className="mt-1.5">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[var(--coapsi-navy)]/10 text-[var(--coapsi-navy)]">
                  Puntaje: {ev.totalScore} / 25
                </span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Formulario de evaluación */}
      <form onSubmit={handleSubmit} className="lg:col-span-8 xl:col-span-9 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="bg-[var(--coapsi-navy)] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
                Planilla de Evaluación del Terapeuta — {patientName}
              </h2>
              <p className="text-xs text-white/80">
                Uso sugerido: cada 4 sesiones · Puntuar de 1 (muy bajo) a 5 (muy alto)
              </p>
            </div>
            <span className="text-sm font-bold bg-white/15 px-3.5 py-1.5 rounded-full self-start sm:self-auto">
              Puntaje obtenido: {totalScore} / 25
            </span>
          </div>

          <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/70 border-b border-slate-200">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Fecha de evaluación
              </label>
              <input
                type="date"
                required
                value={evaluationDate}
                onChange={(e) => setEvaluationDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Sesión de referencia (opcional, ej. 4, 8, 12)
              </label>
              <input
                type="number"
                min={1}
                value={sessionRefText}
                onChange={(e) => setSessionRefText(e.target.value)}
                placeholder="Ej.: 4"
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {INDICATORS.map((ind) => {
              const entry = scores[ind.key];
              return (
                <div
                  key={ind.key}
                  className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-5">
                    <div className="text-sm font-bold text-slate-800">
                      {ind.label}
                    </div>
                    <div className="text-xs text-slate-500">
                      {ind.description}
                    </div>
                  </div>

                  <div className="md:col-span-3 flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() =>
                          setScores((prev) => ({
                            ...prev,
                            [ind.key]: { ...prev[ind.key], score: n },
                          }))
                        }
                        className={cn(
                          "w-9 h-9 rounded-lg border text-xs font-bold transition-colors cursor-pointer",
                          entry.score === n
                            ? "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white"
                            : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                        )}
                      >
                        {n}
                      </button>
                    ))}
                  </div>

                  <div className="md:col-span-4">
                    <input
                      type="text"
                      placeholder="Observaciones..."
                      value={entry.notes}
                      onChange={(e) =>
                        setScores((prev) => ({
                          ...prev,
                          [ind.key]: { ...prev[ind.key], notes: e.target.value },
                        }))
                      }
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 sm:p-5 bg-slate-50 border-t border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[var(--coapsi-navy)]">
                Puntaje total obtenido
              </span>
              <span className="text-lg font-extrabold text-[var(--coapsi-navy)]">
                {totalScore} / 25
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                Observaciones cualitativas
              </label>
              <textarea
                rows={3}
                value={qualitativeNotes}
                onChange={(e) => setQualitativeNotes(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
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
            {isPending ? "Guardando..." : "Guardar Evaluación"}
          </button>
        </div>
      </form>
    </div>
  );
}
