import { z } from "zod";

export type LifeAreaKey = "trabajo" | "familia" | "pareja" | "salud" | "tiempoLibre";
export type LifeAreaStatus = "ESTABLE" | "AFECTADA" | "CRISIS";
export type EquilibriumOption = "HOMEOSTASIS" | "PARTIAL" | "CHAOS";
export type VsPreviousOption = "BETTER" | "SAME" | "WORSE" | "FIRST_FOLLOWUP";
export type PaymentStatusOption = "PENDING" | "PAID";
export type MaslowKey =
  | "autorrealizacion"
  | "reconocimiento"
  | "afiliacion"
  | "seguridad"
  | "fisiologicas";
export type MaslowStatus = "CUBIERTA" | "INSATISFECHA";

export interface AreaEntry {
  status: LifeAreaStatus;
  note: string;
}

export interface MaslowEntry {
  status: MaslowStatus;
  note: string;
}

export type LifeAreasMap = Record<LifeAreaKey, AreaEntry>;
export type MaslowNeedsMap = Record<MaslowKey, MaslowEntry>;

export interface RiskIndicatorsMap {
  ideacionSuicida: boolean;
  autolesiones: boolean;
  consumoProblematico: boolean;
  violencia: boolean;
  sinIndicadores: boolean;
}

export interface ClinicalSessionRecord {
  id: string;
  patientId: string;
  sessionNumber: number;
  sessionDate: string; // YYYY-MM-DD
  discomfortScore: number;
  vsPrevious: VsPreviousOption;
  lifeAreas: LifeAreasMap;
  affectedAreasCount: number;
  equilibriumState: EquilibriumOption;
  maslowNeeds: MaslowNeedsMap;
  priorityNeed: string;
  riskIndicators: RiskIndicatorsMap;
  hasRiskAlert: boolean;
  soapSubjective: string;
  soapObjective: string;
  soapAnalysis: string;
  soapPlan: string;
  nextSessionDate: string; // YYYY-MM-DD or ""
  referralNote: string;
  paymentStatus: PaymentStatusOption;
}

const areaEntrySchema = z.object({
  status: z.enum(["ESTABLE", "AFECTADA", "CRISIS"]),
  note: z.string().max(300),
});

const maslowEntrySchema = z.object({
  status: z.enum(["CUBIERTA", "INSATISFECHA"]),
  note: z.string().max(300),
});

export const clinicalSessionSchema = z.object({
  sessionId: z.string().uuid().optional(),
  patientId: z.string().uuid("Paciente inválido."),
  sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de sesión inválida."),
  discomfortScore: z.number().int().min(0).max(10),
  vsPrevious: z.enum(["BETTER", "SAME", "WORSE", "FIRST_FOLLOWUP"]),
  lifeAreas: z.object({
    trabajo: areaEntrySchema,
    familia: areaEntrySchema,
    pareja: areaEntrySchema,
    salud: areaEntrySchema,
    tiempoLibre: areaEntrySchema,
  }),
  equilibriumState: z.enum(["HOMEOSTASIS", "PARTIAL", "CHAOS"]),
  maslowNeeds: z.object({
    autorrealizacion: maslowEntrySchema,
    reconocimiento: maslowEntrySchema,
    afiliacion: maslowEntrySchema,
    seguridad: maslowEntrySchema,
    fisiologicas: maslowEntrySchema,
  }),
  priorityNeed: z.string().max(400),
  riskIndicators: z.object({
    ideacionSuicida: z.boolean(),
    autolesiones: z.boolean(),
    consumoProblematico: z.boolean(),
    violencia: z.boolean(),
    sinIndicadores: z.boolean(),
  }),
  soapSubjective: z.string().max(5000),
  soapObjective: z.string().max(5000),
  soapAnalysis: z.string().max(5000),
  soapPlan: z.string().max(5000),
  nextSessionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .or(z.literal("")),
  referralNote: z.string().max(500),
  paymentStatus: z.enum(["PENDING", "PAID"]),
});

export type ClinicalSessionInput = z.infer<typeof clinicalSessionSchema>;
