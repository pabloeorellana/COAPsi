import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Coapsi2026!", 12);

  // Limpiar usuarios ficticios anteriores si existen
  const oldEmails = ["dra.martinez@coapsi.com.ar", "lic.gomez@coapsi.com.ar"];
  const oldUsers = await prisma.psychologist.findMany({
    where: { email: { in: oldEmails } },
    select: { id: true },
  });

  if (oldUsers.length > 0) {
    const oldIds = oldUsers.map((u) => u.id);
    await prisma.clinicalSession.deleteMany({ where: { psychologistId: { in: oldIds } } });
    await prisma.patient.deleteMany({ where: { psychologistId: { in: oldIds } } });
    await prisma.auditLog.deleteMany({ where: { actorId: { in: oldIds } } });
    await prisma.psychologist.deleteMany({ where: { id: { in: oldIds } } });
  }

  const diego = await prisma.psychologist.upsert({
    where: { email: "diego.paliza@coapsi.com.ar" },
    update: {
      titlePrefix: "Lic.",
      firstName: "Diego",
      lastName: "Paliza",
      fullName: "Lic. Diego Paliza",
      role: "ADMIN",
    },
    create: {
      email: "diego.paliza@coapsi.com.ar",
      passwordHash,
      titlePrefix: "Lic.",
      firstName: "Diego",
      lastName: "Paliza",
      fullName: "Lic. Diego Paliza",
      licenseNumber: "MP-0001",
      role: "ADMIN",
    },
  });

  const isabel = await prisma.psychologist.upsert({
    where: { email: "isabel.brizuela@coapsi.com.ar" },
    update: {
      titlePrefix: "Lic.",
      firstName: "Isabel",
      lastName: "Brizuela",
      fullName: "Lic. Isabel Brizuela",
      role: "PSYCHOLOGIST",
    },
    create: {
      email: "isabel.brizuela@coapsi.com.ar",
      passwordHash,
      titlePrefix: "Lic.",
      firstName: "Isabel",
      lastName: "Brizuela",
      fullName: "Lic. Isabel Brizuela",
      licenseNumber: "MP-0002",
      role: "PSYCHOLOGIST",
    },
  });

  const existingPatient = await prisma.patient.findFirst({
    where: { psychologistId: diego.id, fullName: "Paciente Prueba" },
  });

  if (!existingPatient) {
    const pacientePrueba = await prisma.patient.create({
      data: {
        psychologistId: diego.id,
        patientType: "INDIVIDUAL",
        fullName: "Paciente Prueba",
        dni: "00000000",
        phone: "3810000000",
        healthInsurance: "Particular",
        emergencyContact: "Contacto de prueba - 3810000001",
        sessionFrequency: "SEMANAL",
        appointmentDay: "Jueves",
        appointmentTime: "10:00",
        agreedFee: 45000,
        initialNotes: "Paciente de prueba inicial para validación del sistema.",
      },
    });

    await prisma.clinicalSession.create({
      data: {
        patientId: pacientePrueba.id,
        psychologistId: diego.id,
        sessionNumber: 1,
        sessionDate: new Date("2026-12-18T10:00:00-03:00"),
        sessionFee: 45000,
        paymentStatus: "PENDING",
        discomfortScore: 5,
        vsPrevious: "FIRST_FOLLOWUP",
        lifeAreas: {
          trabajo: { status: "AFECTADA", note: "Carga laboral alta" },
          familia: { status: "ESTABLE", note: "" },
          pareja: { status: "ESTABLE", note: "" },
          salud: { status: "ESTABLE", note: "" },
          tiempoLibre: { status: "AFECTADA", note: "Poco descanso" },
        },
        affectedAreasCount: 2,
        equilibriumState: "PARTIAL",
        maslowNeeds: {
          autorrealizacion: { status: "CUBIERTA", note: "" },
          reconocimiento: { status: "CUBIERTA", note: "" },
          afiliacion: { status: "CUBIERTA", note: "" },
          seguridad: { status: "CUBIERTA", note: "" },
          fisiologicas: { status: "INSATISFECHA", note: "Descanso irregular" },
        },
        priorityNeed: "Organización de tiempos de descanso",
        riskIndicators: {
          ideacionSuicida: false,
          autolesiones: false,
          consumoProblematico: false,
          violencia: false,
          sinIndicadores: true,
        },
        hasRiskAlert: false,
        soapSubjective: "Nota de ejemplo inicial para validación de la planilla digital.",
        soapObjective: "Sesión de prueba registrada correctamente.",
        soapAnalysis: "Evaluación inicial de referencia.",
        soapPlan: "Continuar seguimiento en próxima sesión.",
        nextSessionDate: new Date("2026-12-25T10:00:00-03:00"),
        referralNote: "Sin derivación.",
      },
    });
  }

  console.log("Seed actualizado:", {
    usuarios: [diego.email, isabel.email],
    pacientePrueba: "Paciente Prueba",
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
