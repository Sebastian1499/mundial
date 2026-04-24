/**
 * Calcula puntos según las reglas de la polla:
 * - Ganador + resultado exacto → 3 pts
 * - Ganador + diferencia de gol → 2 pts
 * - Ganador únicamente → 1 pt
 * - Nada → 0 pts
 */
export function calcularPuntos(predHome, predAway, realHome, realAway) {
  // Resultado exacto
  if (predHome === realHome && predAway === realAway) return 3

  const predDiff = predHome - predAway
  const realDiff = realHome - realAway

  // Ganador distinto (o uno acertó empate y otro no)
  if (Math.sign(predDiff) !== Math.sign(realDiff)) return 0

  // Mismo ganador + misma diferencia de gol (pero no exacto)
  if (predDiff === realDiff) return 2

  // Solo el ganador
  return 1
}
