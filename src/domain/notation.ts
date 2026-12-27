const GERMAN: Record<string, string> = { K: 'K', Q: 'D', R: 'T', B: 'L', N: 'S' }

/** Übersetzt Standard-SAN in deutsche Notation. Nur für die Anzeige verwenden. */
export function toGermanSan(san: string): string {
  return san.replace(/[KQRBN]/g, (letter) => GERMAN[letter] ?? letter)
}
