"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  Save,
  Calendar,
  FileCheck2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { saveClinicalSessionAction } from "@/modules/clinical-records/actions";
import type {
  ClinicalSessionRecord,
  EquilibriumOption,
  LifeAreaKey,
  LifeAreasMap,
  MaslowKey,
  MaslowNeedsMap,
  PaymentStatusOption,
  VsPreviousOption,
} from "@/modules/clinical-records/types";

const LIFE_AREAS_META: { key: LifeAreaKey; label: string }[] = [
  { key: "trabajo", label: "Trabajo" },
  { key: "familia", label: "Familia" },
  { key: "pareja", label: "Pareja" },
  { key: "salud", label: "Salud" },
  { key: "tiempoLibre", label: "Tiempo libre" },
];

const MASLOW_META: { key: MaslowKey; label: string }[] = [
  { key: "autorrealizacion", label: "Autorrealización" },
  { key: "reconocimiento", label: "Reconocimiento" },
  { key: "afiliacion", label: "Afiliación" },
  { key: "seguridad", label: "Seguridad" },
  { key: "fisiologicas", label: "Fisiológicas" },
];

const RISK_OPTIONS = [
  { key: "ideacionSuicida", label: "Ideación suicida" },
  { key: "autolesiones", label: "Autolesiones" },
  { key: "consumoProblematico", label: "Consumo problemático" },
  { key: "violencia", label: "Violencia" },
] as const;

type RiskKey = (typeof RISK_OPTIONS)[number]["key"];

const defaultAreas = (): LifeAreasMap => ({
  trabajo: { status: "ESTABLE", note: "" },
  familia: { status: "ESTABLE", note: "" },
  pareja: { status: "ESTABLE", note: "" },
  salud: { status: "ESTABLE", note: "" },
  tiempoLibre: { status: "ESTABLE", note: "" },
});

const defaultMaslow = (): MaslowNeedsMap => ({
  autorrealizacion: { status: "CUBIERTA", note: "" },
  reconocimiento: { status: "CUBIERTA", note: "" },
  afiliacion: { status: "CUBIERTA", note: "" },
  seguridad: { status: "CUBIERTA", note: "" },
  fisiologicas: { status: "CUBIERTA", note: "" },
});

function todayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface ProgressNoteFormProps {
  patientId: string;
  patientName: string;
  nextSessionNumber: number;
  professionalName: string;
  licenseNumber: string | null;
  selectedSession: ClinicalSessionRecord | null;
  onSaved?: (sessionId: string) => void;
}

export function ProgressNoteForm({
  patientId,
  patientName,
  nextSessionNumber,
  professionalName,
  licenseNumber,
  selectedSession,
  onSaved,
}: ProgressNoteFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [sessionDate, setSessionDate] = useState(
    selectedSession?.sessionDate ?? todayIsoDate()
  );
  const [discomfortScore, setDiscomfortScore] = useState<number>(
    selectedSession?.discomfortScore ?? 4
  );
  const [vsPrevious, setVsPrevious] = useState<VsPreviousOption>(
    selectedSession?.vsPrevious ?? (nextSessionNumber === 1 ? "FIRST_FOLLOWUP" : "BETTER")
  );
  const [lifeAreas, setLifeAreas] = useState<LifeAreasMap>(
    selectedSession?.lifeAreas ?? defaultAreas()
  );
  const [equilibrium, setEquilibrium] = useState<EquilibriumOption>(
    selectedSession?.equilibriumState ?? "HOMEOSTASIS"
  );
  const [maslow, setMaslow] = useState<MaslowNeedsMap>(
    selectedSession?.maslowNeeds ?? defaultMaslow()
  );
  const [priorityNeed, setPriorityNeed] = useState(
    selectedSession?.priorityNeed ?? ""
  );

  const [risks, setRisks] = useState<Record<RiskKey, boolean>>({
    ideacionSuicida: selectedSession?.riskIndicators.ideacionSuicida ?? false,
    autolesiones: selectedSession?.riskIndicators.autolesiones ?? false,
    consumoProblematico:
      selectedSession?.riskIndicators.consumoProblematico ?? false,
    violencia: selectedSession?.riskIndicators.violencia ?? false,
  });
  const [noRiskIndicators, setNoRiskIndicators] = useState(
    selectedSession ? !selectedSession.hasRiskAlert : true
  );

  const [soapS, setSoapS] = useState(selectedSession?.soapSubjective ?? "");
  const [soapO, setSoapO] = useState(selectedSession?.soapObjective ?? "");
  const [soapA, setSoapA] = useState(selectedSession?.soapAnalysis ?? "");
  const [soapP, setSoapP] = useState(selectedSession?.soapPlan ?? "");
  const [nextSessionDate, setNextSessionDate] = useState(
    selectedSession?.nextSessionDate ?? ""
  );
  const [referralNote, setReferralNote] = useState(
    selectedSession?.referralNote ?? ""
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatusOption>(
    selectedSession?.paymentStatus ?? "PENDING"
  );

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const affectedCount = useMemo(() => {
    return Object.values(lifeAreas).filter(
      (a) => a.status === "AFECTADA" || a.status === "CRISIS"
    ).length;
  }, [lifeAreas]);

  const hasAnyRisk = useMemo(() => {
    return Object.values(risks).some(Boolean);
  }, [risks]);

  const handleToggleRisk = (key: RiskKey) => {
    setRisks((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      const anyActive = Object.values(next).some(Boolean);
      setNoRiskIndicators(!anyActive);
      return next;
    });
  };

  const handleSelectNoRisk = () => {
    setRisks({
      ideacionSuicida: false,
      autolesiones: false,
      consumoProblematico: false,
      violencia: false,
    });
    setNoRiskIndicators(true);
  };

  const handleReset = () => {
    setSessionDate(todayIsoDate());
    setDiscomfortScore(4);
    setVsPrevious(nextSessionNumber === 1 ? "FIRST_FOLLOWUP" : "BETTER");
    setLifeAreas(defaultAreas());
    setEquilibrium("HOMEOSTASIS");
    setMaslow(defaultMaslow());
    setPriorityNeed("");
    handleSelectNoRisk();
    setSoapS("");
    setSoapO("");
    setSoapA("");
    setSoapP("");
    setNextSessionDate("");
    setReferralNote("");
    setPaymentStatus("PENDING");
    setFeedback(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const res = await saveClinicalSessionAction({
        sessionId: selectedSession?.id,
        patientId,
        sessionDate,
        discomfortScore,
        vsPrevious,
        lifeAreas,
        equilibriumState: equilibrium,
        maslowNeeds: maslow,
        priorityNeed,
        riskIndicators: {
          ...risks,
          sinIndicadores: !hasAnyRisk,
        },
        soapSubjective: soapS,
        soapObjective: soapO,
        soapAnalysis: soapA,
        soapPlan: soapP,
        nextSessionDate,
        referralNote,
        paymentStatus,
      });

      if (!res.ok) {
        setFeedback({
          type: "error",
          text: res.error ?? "No se pudo guardar la sesión.",
        });
        return;
      }

      setFeedback({
        type: "success",
        text: selectedSession
          ? `Sesión N° ${res.sessionNumber} actualizada correctamente.`
          : `Sesión N° ${res.sessionNumber} guardada en la historia clínica.`,
      });

      router.refresh();
      if (res.sessionId && onSaved) {
        onSaved(res.sessionId);
      }
    });
  };

  const activeSessionNumber = selectedSession
    ? selectedSession.sessionNumber
    : nextSessionNumber;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Cabecera de la planilla */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="bg-[var(--coapsi-navy)] text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase">
              Nota de Progreso — Terapia Individual
            </h2>
            <p className="text-xs text-white/80">
              {selectedSession
                ? `Editando registro histórico · Sesión N° ${activeSessionNumber}`
                : "Nueva nota · Completar durante la sesión o en menos de 5 minutos"}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full self-start sm:self-auto">
            <FileCheck2 className="w-3.5 h-3.5" />
            Sesión N° {activeSessionNumber}
          </span>
        </div>

        <div className="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50/70 border-b border-slate-200">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Paciente
            </label>
            <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-semibold text-slate-800 truncate">
              {patientName}
            </div>
          </div>
          <div>
            <label
              htmlFor="session-date"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1"
            >
              Fecha
            </label>
            <input
              id="session-date"
              type="date"
              required
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Profesional
            </label>
            <div className="px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm font-medium text-slate-700 truncate">
              {professionalName}
              {licenseNumber ? ` (${licenseNumber})` : ""}
            </div>
          </div>
        </div>

        {/* Malestar hoy (0-10) y comparación */}
        <div className="p-4 sm:p-5 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)]">
                Malestar hoy (0–10)
              </span>
              <span className="text-xs font-semibold text-slate-600">
                Seleccionado:{" "}
                <strong className="text-[var(--coapsi-navy)]">
                  {discomfortScore}/10
                </strong>
              </span>
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-11 gap-1.5">
              {Array.from({ length: 11 }, (_, n) => {
                const isSelected = discomfortScore === n;
                const tone =
                  n <= 3
                    ? "border-[var(--coapsi-green)] bg-[var(--coapsi-green)] text-white"
                    : n <= 6
                    ? "border-[var(--coapsi-orange)] bg-[var(--coapsi-orange)] text-white"
                    : "border-[var(--coapsi-red)] bg-[var(--coapsi-red)] text-white";
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setDiscomfortScore(n)}
                    className={cn(
                      "h-10 rounded-lg border text-sm font-bold transition-all cursor-pointer",
                      isSelected
                        ? `${tone} shadow-xs scale-[1.02]`
                        : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    )}
                  >
                    {n}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <span className="block text-xs font-bold uppercase tracking-wider text-[var(--coapsi-navy)] mb-2">
              Respecto a la sesión anterior
            </span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  {
                    id: "BETTER",
                    label: "Mejor",
                    activeClass:
                      "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white",
                  },
                  {
                    id: "SAME",
                    label: "Igual",
                    activeClass:
                      "bg-[var(--coapsi-orange)] border-[var(--coapsi-orange)] text-white",
                  },
                  {
                    id: "WORSE",
                    label: "Peor",
                    activeClass:
                      "bg-[var(--coapsi-red)] border-[var(--coapsi-red)] text-white",
                  },
                  {
                    id: "FIRST_FOLLOWUP",
                    label: "Primera sesión de seguimiento",
                    activeClass:
                      "bg-[var(--coapsi-navy)] border-[var(--coapsi-navy)] text-white",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVsPrevious(opt.id)}
                  className={cn(
                    "px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                    vsPrevious === opt.id
                      ? opt.activeClass
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Áreas de la Vida + Pirámide de Maslow */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Áreas de la vida */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="bg-[var(--coapsi-navy)] text-white px-4 py-3 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide">
              Áreas de la Vida — Equilibrio
            </h3>
            <span className="text-xs font-bold bg-white/15 px-2.5 py-0.5 rounded-full">
              Afectadas: {affectedCount}/5
            </span>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {LIFE_AREAS_META.map(({ key, label }) => {
              const entry = lifeAreas[key];
              return (
                <div key={key} className="p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {label}
                    </span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          {
                            val: "ESTABLE",
                            text: "Estable",
                            cls: "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white",
                          },
                          {
                            val: "AFECTADA",
                            text: "Afectada",
                            cls: "bg-[var(--coapsi-orange)] border-[var(--coapsi-orange)] text-white",
                          },
                          {
                            val: "CRISIS",
                            text: "Crisis",
                            cls: "bg-[var(--coapsi-red)] border-[var(--coapsi-red)] text-white",
                          },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.val}
                          type="button"
                          onClick={() =>
                            setLifeAreas((prev) => ({
                              ...prev,
                              [key]: { ...prev[key], status: b.val },
                            }))
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer",
                            entry.status === b.val
                              ? b.cls
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          {b.text}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Nota breve..."
                    value={entry.note}
                    onChange={(e) =>
                      setLifeAreas((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], note: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
              );
            })}
          </div>

          <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase text-slate-600">
              Equilibrio general:
            </span>
            <div className="flex gap-1.5">
              {(
                [
                  {
                    id: "HOMEOSTASIS",
                    label: "Homeostasis",
                    cls: "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white",
                  },
                  {
                    id: "PARTIAL",
                    label: "Parcial",
                    cls: "bg-[var(--coapsi-orange)] border-[var(--coapsi-orange)] text-white",
                  },
                  {
                    id: "CHAOS",
                    label: "Caos",
                    cls: "bg-[var(--coapsi-red)] border-[var(--coapsi-red)] text-white",
                  },
                ] as const
              ).map((eq) => (
                <button
                  key={eq.id}
                  type="button"
                  onClick={() => setEquilibrium(eq.id)}
                  className={cn(
                    "px-2.5 py-1 rounded-md border text-xs font-semibold cursor-pointer",
                    equilibrium === eq.id
                      ? eq.cls
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {eq.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pirámide de Maslow */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col">
          <div className="bg-[var(--coapsi-navy)] text-white px-4 py-3">
            <h3 className="text-sm font-bold uppercase tracking-wide">
              Pirámide de Maslow — Necesidades
            </h3>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {MASLOW_META.map(({ key, label }) => {
              const entry = maslow[key];
              return (
                <div key={key} className="p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-800">
                      {label}
                    </span>
                    <div className="flex gap-1.5">
                      {(
                        [
                          {
                            val: "CUBIERTA",
                            text: "Cubierta",
                            cls: "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white",
                          },
                          {
                            val: "INSATISFECHA",
                            text: "Insatisfecha",
                            cls: "bg-[var(--coapsi-orange)] border-[var(--coapsi-orange)] text-white",
                          },
                        ] as const
                      ).map((b) => (
                        <button
                          key={b.val}
                          type="button"
                          onClick={() =>
                            setMaslow((prev) => ({
                              ...prev,
                              [key]: { ...prev[key], status: b.val },
                            }))
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer",
                            entry.status === b.val
                              ? b.cls
                              : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          {b.text}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    placeholder="Nota breve..."
                    value={entry.note}
                    onChange={(e) =>
                      setMaslow((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], note: e.target.value },
                      }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs rounded-md border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
                  />
                </div>
              );
            })}
          </div>

          <div className="p-3.5 bg-slate-50 border-t border-slate-200">
            <label
              htmlFor="priority-need"
              className="block text-xs font-bold uppercase text-slate-600 mb-1"
            >
              Necesidad prioritaria hoy
            </label>
            <input
              id="priority-need"
              type="text"
              placeholder="Ej.: Regulación del descanso, contención familiar..."
              value={priorityNeed}
              onChange={(e) => setPriorityNeed(e.target.value)}
              className="w-full px-3 py-1.5 text-sm rounded-md border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
            />
          </div>
        </div>
      </div>

      {/* Indicadores de riesgo */}
      <div
        className={cn(
          "border rounded-xl p-4 sm:p-5 transition-colors",
          hasAnyRisk
            ? "bg-red-50 border-[var(--coapsi-red)]"
            : "bg-white border-slate-200"
        )}
      >
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <span
            className={cn(
              "text-xs font-bold uppercase tracking-wider flex items-center gap-1.5",
              hasAnyRisk ? "text-[var(--coapsi-red)]" : "text-[var(--coapsi-navy)]"
            )}
          >
            {hasAnyRisk && <AlertTriangle className="w-4 h-4" />}
            Indicadores de riesgo
          </span>
          {hasAnyRisk && (
            <span className="text-xs font-bold text-white bg-[var(--coapsi-red)] px-2.5 py-0.5 rounded-full">
              Alerta clínica activa
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {RISK_OPTIONS.map((item) => {
            const active = risks[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleToggleRisk(item.key)}
                className={cn(
                  "px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[var(--coapsi-red)] border-[var(--coapsi-red)] text-white"
                    : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
                )}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleSelectNoRisk}
            className={cn(
              "px-3.5 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
              noRiskIndicators
                ? "bg-[var(--coapsi-green)] border-[var(--coapsi-green)] text-white"
                : "bg-white border-slate-300 text-slate-700 hover:bg-slate-100"
            )}
          >
            Sin indicadores
          </button>
        </div>
      </div>

      {/* Bloque SOAP */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden divide-y divide-slate-200">
        {(
          [
            {
              letter: "S",
              title:
                "SUBJETIVO — tema de la sesión, síntomas y lo que refiere el paciente",
              value: soapS,
              setter: setSoapS,
              placeholder: "Motivo o relato del paciente durante el encuentro...",
            },
            {
              letter: "O",
              title:
                "OBJETIVO — observación clínica y cambios respecto a la sesión anterior",
              value: soapO,
              setter: setSoapO,
              placeholder: "Estado afectivo, lenguaje, conducta observada...",
            },
            {
              letter: "A",
              title: "ANÁLISIS — hipótesis y respuesta al proceso",
              value: soapA,
              setter: setSoapA,
              placeholder:
                "Interpretación clínica, evolución y factores intervinientes...",
            },
            {
              letter: "P",
              title:
                "PLAN — intervención realizada, tarea o acuerdo y foco de la próxima sesión",
              value: soapP,
              setter: setSoapP,
              placeholder:
                "Intervenciones aplicadas, acuerdos y próximos objetivos...",
            },
          ] as const
        ).map((block) => (
          <div key={block.letter} className="flex flex-col sm:flex-row">
            <div className="sm:w-14 bg-[var(--coapsi-navy)] text-white font-bold text-lg flex items-center justify-center py-2 sm:py-0 shrink-0">
              {block.letter}
            </div>
            <div className="flex-1 p-3.5 sm:p-4">
              <label className="block text-xs font-bold uppercase tracking-wide text-[var(--coapsi-navy)] mb-1.5">
                {block.title}
              </label>
              <textarea
                rows={3}
                value={block.value}
                onChange={(e) => block.setter(e.target.value)}
                placeholder={block.placeholder}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-slate-50/40 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)] resize-y"
              />
            </div>
          </div>
        ))}
      </div>

      {/* Pie de la nota */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="next-session"
            className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1 flex items-center gap-1.5"
          >
            <Calendar className="w-3.5 h-3.5" />
            Próxima sesión (fecha)
          </label>
          <input
            id="next-session"
            type="date"
            value={nextSessionDate}
            onChange={(e) => setNextSessionDate(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <label
            htmlFor="referral"
            className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
          >
            Derivación / interconsulta
          </label>
          <input
            id="referral"
            type="text"
            value={referralNote}
            onChange={(e) => setReferralNote(e.target.value)}
            placeholder="Ej.: Psiquiatría, sin derivación..."
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--coapsi-purple)]"
          />
        </div>
        <div>
          <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Estado de pago
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPaymentStatus("PENDING")}
              className={cn(
                "px-2.5 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer",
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
                "px-2.5 py-2 rounded-lg border text-xs font-bold transition-colors cursor-pointer",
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

      {/* Feedback real de guardado */}
      {feedback && (
        <div
          className={cn(
            "flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-medium border",
            feedback.type === "success"
              ? "bg-emerald-50 border-[var(--coapsi-green)] text-emerald-900"
              : "bg-red-50 border-[var(--coapsi-red)] text-[var(--coapsi-red)]"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-[var(--coapsi-green)] shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Barra de acciones */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-1">
        {!selectedSession && (
          <button
            type="button"
            onClick={handleReset}
            disabled={isPending}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Limpiar formulario
          </button>
        )}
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
            : "Guardar Nota de Progreso"}
        </button>
      </div>
    </form>
  );
}
