import { z } from "zod";

export type LifeAreaKey = "trabajo" | "familia" | "pareja" | "salud" | "tiempoLibre";
export type LifeAreaStatus = "ESTABLE" | "AFECTADA" | "CRISIS";
export type EquilibriumOption = "HOMEOSTASIS" | "PARTIAL" | "CHAOS";
export type VsPreviousOption = "BETTER" | "SAME" | "WORSE" | "FIRST_FOLLOWUP";
export type PaymentStatusOption = "PENDING" | "PAID";

export interface AreaEntry {
  status: LifeAreaStatus;
  note: string;
}

export type LifeAreasMap = Record<LifeAreaKey, AreaEntry>;

export interface RiskIndicatorsMap {
  ideacionSuicida: boolean;
  autolesiones: boolean;
  consumoProblematico: boolean;
  violencia: boolean;
  exposicionSituacionesRiesgo?: boolean;
  sinIndicadores: boolean;
}

export interface GroupSessionData {
  deviceName: string;
  deviceType: "GRUPO_TERAPEUTICO" | "TALLER_PSICOEDUCATIVO" | "";
  workshopSubtype: "DEPA" | "RADAR" | "LUPA" | "";
  expectedParticipants: string;
  presentParticipants: string;
  duration: string;
  modality: "PRESENCIAL" | "VIRTUAL" | "";
  topicAxis: string;
  clinicalChecks: string[];
  otherCheckText: string;
  evolutionReading: string;
  significantEmergents: string;
  professionalValuation: string;
  goalsToSustain: string;
  aspectsNextMeetings: string;
  plannedStrategies: string;
  complementaryInterventions: string[];
  complementaryOther: string;
  complementaryRationale: string;
}

export interface CoupleSessionData {
  consultationReason: string;
  securityThreatLevel: string;
  keyInteractions: string;
  connectionSignals: string;
  workedSituation: string;
  interventionsMade: string;
  rehearsedStrategies: string;
  attachmentHypothesis: string;
  therapistObservations: string;
  nextSessionPlan: string;
}

export type CoupleIndicatorKey =
  | "seguridadVincular"
  | "comunicacion"
  | "empatiaMutua"
  | "responsabilidadAfectiva"
  | "compromisoProceso";

export interface CoupleEvaluationScoreEntry {
  score: number; // 1..5
  notes: string;
}

export type CoupleEvaluationScoresMap = Record<
  CoupleIndicatorKey,
  CoupleEvaluationScoreEntry
>;

export interface CoupleEvaluationRecord {
  id: string;
  patientId: string;
  evaluationDate: string; // YYYY-MM-DD
  sessionReference: number | null;
  scores: CoupleEvaluationScoresMap;
  totalScore: number; // 5..25
  qualitativeNotes: string;
}

export interface ClinicalSessionRecord {
  id: string;
  patientId: string;
  sessionNumber: number;
  sessionDate: string; // YYYY-MM-DD
  discomfortScore: number;
  dominantEmotions: string;
  vsPrevious: VsPreviousOption;
  lifeAreas: LifeAreasMap;
  affectedAreasCount: number;
  equilibriumState: EquilibriumOption;
  priorityNeed: string;
  riskIndicators: RiskIndicatorsMap;
  hasRiskAlert: boolean;
  soapSubjective: string;
  soapObjective: string;
  soapAnalysis: string;
  soapPlan: string;
  legalNote: string;
  structuredData: GroupSessionData | CoupleSessionData | null;
  nextSessionDate: string; // YYYY-MM-DD or ""
  referralNote: string;
  paymentStatus: PaymentStatusOption;
  sessionFee: number | null;
}

export interface InitialInterviewData {
  reasonForConsultation: string;
  howArrived: "DERIVACION" | "BUSQUEDA_PROPIA" | "";
  howArrivedDetail: string;
  personalHistory: string;
  familyHistory: string;
  currentSituation: string;
  householdAndSupport: string;
  initialImpression: string;
  therapeuticGoals: string;
  agreedFramework: string;
}

export interface InitialInterviewRecord {
  id: string;
  patientId: string;
  interviewDate: string; // YYYY-MM-DD
  data: InitialInterviewData;
}

export interface ClinicalClosureRecord {
  id: string;
  patientId: string;
  closureDate: string; // YYYY-MM-DD
  epicrisis: string;
  referredTo: string;
  closureReason: string;
  recommendations: string;
}

const areaEntrySchema = z.object({
  status: z.enum(["ESTABLE", "AFECTADA", "CRISIS"]),
  note: z.string().max(300),
});

export const clinicalSessionSchema = z.object({
  sessionId: z.string().uuid().optional(),
  patientId: z.string().uuid("Paciente inválido."),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de sesión inválida."),
  discomfortScore: z.number().int().min(0).max(10),
  dominantEmotions: z.string().max(300),
  vsPrevious: z.enum(["BETTER", "SAME", "WORSE", "FIRST_FOLLOWUP"]),
  lifeAreas: z.object({
    trabajo: areaEntrySchema,
    familia: areaEntrySchema,
    pareja: areaEntrySchema,
    salud: areaEntrySchema,
    tiempoLibre: areaEntrySchema,
  }),
  equilibriumState: z.enum(["HOMEOSTASIS", "PARTIAL", "CHAOS"]),
  riskIndicators: z.object({
    ideacionSuicida: z.boolean(),
    autolesiones: z.boolean(),
    consumoProblematico: z.boolean(),
    violencia: z.boolean(),
    exposicionSituacionesRiesgo: z.boolean(),
    sinIndicadores: z.boolean(),
  }),
  soapSubjective: z.string().max(5000),
  soapObjective: z.string().max(5000),
  soapAnalysis: z.string().max(5000),
  soapPlan: z.string().max(5000),
  legalNote: z.string().max(5000),
  nextSessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  referralNote: z.string().max(500),
  paymentStatus: z.enum(["PENDING", "PAID"]),
  sessionFee: z.number().int().min(0).nullable().optional(),
});

export const structuredSessionSchema = z.object({
  sessionId: z.string().uuid().optional(),
  patientId: z.string().uuid("Paciente inválido."),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de sesión inválida."),
  nextSessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  structuredData: z.record(z.string(), z.unknown()),
  paymentStatus: z.enum(["PENDING", "PAID"]),
  sessionFee: z.number().int().min(0).nullable().optional(),
});

const scoreEntrySchema = z.object({
  score: z.number().int().min(1).max(5),
  notes: z.string().max(500),
});

export const coupleEvaluationSchema = z.object({
  evaluationId: z.string().uuid().optional(),
  patientId: z.string().uuid("Paciente inválido."),
  evaluationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  sessionReference: z.number().int().min(1).nullable().optional(),
  scores: z.object({
    seguridadVincular: scoreEntrySchema,
    comunicacion: scoreEntrySchema,
    empatiaMutua: scoreEntrySchema,
    responsabilidadAfectiva: scoreEntrySchema,
    compromisoProceso: scoreEntrySchema,
  }),
  qualitativeNotes: z.string().max(3000),
});

export const initialInterviewSchema = z.object({
  patientId: z.string().uuid("Paciente inválido."),
  interviewDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  data: z.object({
    reasonForConsultation: z.string().max(3000),
    howArrived: z.enum(["DERIVACION", "BUSQUEDA_PROPIA", ""]),
    howArrivedDetail: z.string().max(1000),
    personalHistory: z.string().max(3000),
    familyHistory: z.string().max(3000),
    currentSituation: z.string().max(3000),
    householdAndSupport: z.string().max(2000),
    initialImpression: z.string().max(3000),
    therapeuticGoals: z.string().max(3000),
    agreedFramework: z.string().max(3000),
  }),
});

export const clinicalClosureSchema = z.object({
  patientId: z.string().uuid("Paciente inválido."),
  closureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida."),
  epicrisis: z.string().trim().min(3, "Completá el campo de epicrisis."),
  referredTo: z.string().max(1000),
  closureReason: z.string().max(1500),
  recommendations: z.string().max(3000),
});

export type ClinicalSessionInput = z.infer<typeof clinicalSessionSchema>;
export type StructuredSessionInput = z.infer<typeof structuredSessionSchema>;
export type CoupleEvaluationInput = z.infer<typeof coupleEvaluationSchema>;
export type InitialInterviewInput = z.infer<typeof initialInterviewSchema>;
export type ClinicalClosureInput = z.infer<typeof clinicalClosureSchema>;

export function calculateNextSessionDate(
  baseIsoDate: string,
  sessionFrequency?: string | null
): string {
  if (!baseIsoDate || !sessionFrequency || sessionFrequency === "A_DEMANDA") {
    return "";
  }
  const [y, m, d] = baseIsoDate.split("-").map(Number);
  if (!y || !m || !d) return "";
  const date = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(date.getTime())) return "";

  if (sessionFrequency === "SEMANAL") {
    date.setUTCDate(date.getUTCDate() + 7);
  } else if (sessionFrequency === "QUINCENAL") {
    date.setUTCDate(date.getUTCDate() + 14);
  } else if (sessionFrequency === "MENSUAL") {
    const origDay = date.getUTCDate();
    date.setUTCMonth(date.getUTCMonth() + 1);
    if (date.getUTCDate() !== origDay) {
      date.setUTCDate(0);
    }
  } else {
    return "";
  }

  const ry = date.getUTCFullYear();
  const rm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const rd = String(date.getUTCDate()).padStart(2, "0");
  return `${ry}-${rm}-${rd}`;
}
