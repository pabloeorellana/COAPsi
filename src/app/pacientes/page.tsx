import React, { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import {
  PatientsManager,
  type PatientListItem,
} from "@/components/patients-manager";
import { requirePsychologist } from "@/lib/auth";
import { db } from "@/lib/db";

async function PacientesContent() {
  const user = await requirePsychologist();

  const rows = await db.patient.findMany({
    where: { psychologistId: user.id },
    orderBy: [{ isArchived: "asc" }, { fullName: "asc" }],
    include: {
      clinicalSessions: {
        select: {
          paymentStatus: true,
        },
      },
    },
  });

  const patients: PatientListItem[] = rows.map((r) => ({
    id: r.id,
    patientType: r.patientType,
    fullName: r.fullName,
    dni: r.dni,
    phone: r.phone,
    email: r.email,
    healthInsurance: r.healthInsurance,
    emergencyContact: r.emergencyContact,
    initialNotes: r.initialNotes,
    isArchived: r.isArchived,
    sessionCount: r.clinicalSessions.length,
    pendingPaymentCount: r.clinicalSessions.filter(
      (s) => s.paymentStatus === "PENDING"
    ).length,
  }));

  return (
    <AppShell user={user}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <PatientsManager patients={patients} />
      </div>
    </AppShell>
  );
}

export default function PacientesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
          Cargando pacientes...
        </div>
      }
    >
      <PacientesContent />
    </Suspense>
  );
}
