"use client"

/**
 * Detect celebration intent from free text.
 * Returns one of: 'birthday' | 'congrats' | 'anniversary' | null
 */
export function detectCelebrationKind(text = "") {
  if (!text || typeof text !== "string") return null
  const t = text.toLowerCase()

  const birthdayRe = /(happy\s*b(i|y|')?r(th)?day|hbd|b\s*day|birthday|many\s+happy\s+returns)/i
  const congratsRe = /(congrats|congratulations|congra\b|kudos|well\s+done|way\s+to\s+go|proud\s+of\s+you)/i
  const anniversaryRe = /(anniv(ersary)?|happy\s+anniv(ersary)?|work\s+anniv(ersary)?|wedding\s+anniv(ersary)?)/i

  if (birthdayRe.test(t)) return 'birthday'
  if (anniversaryRe.test(t)) return 'anniversary'
  if (congratsRe.test(t)) return 'congrats'
  return null
}
