export interface PatientMember {
  lastName: string;
  firstName: string;
  dni?: string;
  phone?: string;
  email?: string;
}

export function formatMemberFullName(member: PatientMember): string {
  const last = member.lastName.trim();
  const first = member.firstName.trim();
  if (last && first) return `${last}, ${first}`;
  return last || first;
}

export function parsePatientMembers(raw: unknown): PatientMember[] {
  if (!Array.isArray(raw)) return [];
  const result: PatientMember[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    let lastName = typeof obj.lastName === "string" ? obj.lastName.trim() : "";
    let firstName =
      typeof obj.firstName === "string" ? obj.firstName.trim() : "";

    // Compatibilidad con registros previos guardados con fullName
    if (!lastName && !firstName && typeof obj.fullName === "string") {
      const parts = obj.fullName.trim().split(/\s+/);
      if (parts.length > 1) {
        lastName = parts[0] ?? "";
        firstName = parts.slice(1).join(" ");
      } else {
        firstName = parts[0] ?? "";
      }
    }

    const dni = typeof obj.dni === "string" ? obj.dni.trim() : "";
    const phone = typeof obj.phone === "string" ? obj.phone.trim() : "";
    const email = typeof obj.email === "string" ? obj.email.trim() : "";
    if (!lastName && !firstName && !dni && !phone && !email) continue;

    result.push({
      lastName,
      firstName,
      ...(dni ? { dni } : {}),
      ...(phone ? { phone } : {}),
      ...(email ? { email } : {}),
    });
  }
  return result;
}
