export const goalTypes = ["Gennemføre praktik", "Komme i arbejde", "Starte uddannelse", "Mindske angst", "Mindske smerter", "Mere energi", "Bedre struktur", "Øge selvstændighed"] as const;
export const contactTypes = ["Sagsbehandler", "Jobkonsulent", "Mentor", "Praktikvejleder", "Pårørende", "Anden kontaktperson"] as const;

export function goalPayload(type: unknown, custom: unknown) {
  if (typeof type !== "string" || typeof custom !== "string") return null;
  if (type === "custom") {
    const title = custom.trim();
    return title.length > 0 && title.length <= 300 ? { goal_type: "custom", custom_goal: title, active: true } : null;
  }
  if (!goalTypes.some((item) => item === type)) return null;
  return { goal_type: type, custom_goal: null, active: true };
}

export function contactPayload(input: Record<string, unknown>) {
  const { contact_type, name, phone, email, notes } = input;
  if (typeof contact_type !== "string" || !contactTypes.some((item) => item === contact_type) || typeof name !== "string" || typeof phone !== "string" || typeof email !== "string" || typeof notes !== "string") return null;
  const n = name.trim(), p = phone.trim(), e = email.trim(), t = notes.trim();
  if (!n || n.length > 160 || p.length > 60 || e.length > 254 || t.length > 4000) return null;
  if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return null;
  return { contact_type, name: n, phone: p || null, email: e || null, notes: t || null };
}
