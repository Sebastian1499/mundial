/**
 * Tests de lógica — sin framework externo, solo Node.js
 * Ejecutar: node scripts/test-logica.js
 */

// ── Copiar calcularPuntos aquí para no necesitar transpilación ──────────────
function calcularPuntos(predHome, predAway, realHome, realAway) {
  if (predHome === realHome && predAway === realAway) return 3
  const predDiff = predHome - predAway
  const realDiff = realHome - realAway
  if (Math.sign(predDiff) !== Math.sign(realDiff)) return 0
  if (predDiff === realDiff) return 2
  return 1
}

// ── Utilidad de aserción ────────────────────────────────────────────────────
let passed = 0, failed = 0
function expect(desc, actual, expected) {
  if (actual === expected) {
    console.log(`  ✅  ${desc}`)
    passed++
  } else {
    console.error(`  ❌  ${desc}  →  esperado ${expected}, obtenido ${actual}`)
    failed++
  }
}

// ══════════════════════════════════════════════════════════════════════════════
console.log('\n╔══════════════════════════════════════════╗')
console.log('║       calcularPuntos — 3 puntos          ║')
console.log('╚══════════════════════════════════════════╝')
expect('Exacto: 1-0 vs 1-0',   calcularPuntos(1,0,1,0),   3)
expect('Exacto: 0-0 vs 0-0',   calcularPuntos(0,0,0,0),   3)
expect('Exacto: 2-1 vs 2-1',   calcularPuntos(2,1,2,1),   3)
expect('Exacto: 0-3 vs 0-3',   calcularPuntos(0,3,0,3),   3)
expect('Exacto: 5-5 vs 5-5',   calcularPuntos(5,5,5,5),   3)

console.log('\n╔══════════════════════════════════════════╗')
console.log('║       calcularPuntos — 2 puntos          ║')
console.log('╚══════════════════════════════════════════╝')
expect('Empate distintos (1-1 vs 0-0)',  calcularPuntos(1,1,0,0),  2)
expect('Empate distintos (2-2 vs 1-1)',  calcularPuntos(2,2,1,1),  2)
expect('Empate distintos (3-3 vs 0-0)',  calcularPuntos(3,3,0,0),  2)
expect('Mismo ganador + misma diff (2-1 vs 1-0)',  calcularPuntos(2,1,1,0),  2)
expect('Mismo ganador + misma diff (3-0 vs 2-(-1)?→ no válido)',  calcularPuntos(4,1,3,0),  2) // diff=3 en ambos
// 0-2 → diff=-2, 0-3 → diff=-3: mismo ganador (visitante) pero distinta diferencia → 1pt
expect('Solo ganador visitante, diffs distintas (0-2 vs 0-3)', calcularPuntos(0,2,0,3), 1)
// 1-3 → diff=-2, 0-2 → diff=-2: mismo ganador + misma diferencia → 2pts
expect('Mismo ganador + misma diff (1-3 vs 0-2)',  calcularPuntos(1,3,0,2),  2)

console.log('\n╔══════════════════════════════════════════╗')
console.log('║       calcularPuntos — 1 punto           ║')
console.log('╚══════════════════════════════════════════╝')
expect('Solo ganador local (3-0 vs 1-0)',  calcularPuntos(3,0,1,0),  1)
expect('Solo ganador local (2-0 vs 1-0)',  calcularPuntos(2,0,1,0),  1)
expect('Solo ganador visitante (0-2 vs 0-3)', calcularPuntos(0,2,0,3), 1)
expect('Solo ganador visitante (0-1 vs 0-4)', calcularPuntos(0,1,0,4), 1)

console.log('\n╔══════════════════════════════════════════╗')
console.log('║       calcularPuntos — 0 puntos          ║')
console.log('╚══════════════════════════════════════════╝')
expect('Ganadores opuestos (1-0 vs 0-1)',  calcularPuntos(1,0,0,1),  0)
expect('Empate vs victoria (1-1 vs 2-1)',  calcularPuntos(1,1,2,1),  0)
expect('Victoria vs empate (2-1 vs 1-1)',  calcularPuntos(2,1,1,1),  0)
expect('Empate vs derrota (0-0 vs 0-1)',   calcularPuntos(0,0,0,1),  0)
expect('Local vs visitante (3-0 vs 0-3)',  calcularPuntos(3,0,0,3),  0)
expect('Pred empate, gana local (1-1 vs 2-0)', calcularPuntos(1,1,2,0), 0)

console.log('\n╔══════════════════════════════════════════════════════╗')
console.log('║       Lógica de corte — canPredict(utcDate)          ║')
console.log('╚══════════════════════════════════════════════════════╝')

// Simula exactamente la función de Pronosticos.jsx
function canPredict(utcDate, nowMs) {
  const now = new Date(nowMs)
  return now < new Date(new Date(utcDate).getTime() - 5 * 60_000)
}

const MATCH_UTC = '2026-06-11T19:00:00.000Z'  // 2:00 PM COL
const matchMs   = new Date(MATCH_UTC).getTime()

expect('Puede predecir 1h antes del partido',    canPredict(MATCH_UTC, matchMs - 60*60*1000), true)
expect('Puede predecir 6 min antes del partido', canPredict(MATCH_UTC, matchMs - 6*60*1000),  true)
expect('NO puede predecir 5 min antes exactos',  canPredict(MATCH_UTC, matchMs - 5*60*1000),  false)
expect('NO puede predecir 4 min antes',          canPredict(MATCH_UTC, matchMs - 4*60*1000),  false)
expect('NO puede predecir cuando empieza',       canPredict(MATCH_UTC, matchMs),               false)
expect('NO puede predecir 1h después',           canPredict(MATCH_UTC, matchMs + 60*60*1000), false)

console.log('\n╔══════════════════════════════════════════════════════╗')
console.log('║       Cierre Bonus                                   ║')
console.log('╚══════════════════════════════════════════════════════╝')

const CIERRE_BONUS = new Date('2026-06-11T18:55:00Z')  // 5 min antes del primer partido
function bonusCerrado(nowMs) {
  return new Date(nowMs) >= CIERRE_BONUS
}

const cierreMs = CIERRE_BONUS.getTime()
expect('Bonus abierto 1h antes del cierre',   bonusCerrado(cierreMs - 60*60*1000), false)
expect('Bonus abierto 1 min antes del cierre', bonusCerrado(cierreMs - 60*1000),   false)
expect('Bonus cerrado exactamente al cierre',  bonusCerrado(cierreMs),              true)
expect('Bonus cerrado 1 min después del cierre', bonusCerrado(cierreMs + 60*1000), true)

console.log('\n╔══════════════════════════════════════════════════════╗')
console.log('║       utcToCol — conversión de fechas                ║')
console.log('╚══════════════════════════════════════════════════════╝')

function utcToCol(utcDate) {
  const d = new Date(utcDate)
  return {
    fecha: d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }),
    hora:  d.toLocaleTimeString('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit' }),
  }
}

const col1 = utcToCol('2026-06-11T19:00:00Z')  // 2 PM COL
expect('19:00 UTC → fecha 2026-06-11',  col1.fecha, '2026-06-11')
expect('19:00 UTC → hora 14:00 COL',    col1.hora,  '14:00')

const col2 = utcToCol('2026-06-11T22:30:00Z')  // 5:30 PM COL
expect('22:30 UTC → hora 17:30 COL',    col2.hora,  '17:30')

const col3 = utcToCol('2026-06-12T02:00:00Z')  // 9 PM COL del día anterior
expect('02:00 UTC jun 12 → fecha 2026-06-11 (noche COL)', col3.fecha, '2026-06-11')
expect('02:00 UTC jun 12 → hora 21:00 COL',               col3.hora,  '21:00')

console.log('\n╔══════════════════════════════════════════════════════╗')
console.log('║       Resumen                                        ║')
console.log('╚══════════════════════════════════════════════════════╝')
const total = passed + failed
console.log(`\n  Resultado: ${passed}/${total} tests pasaron\n`)
if (failed > 0) {
  console.error(`  ⚠  ${failed} test(s) fallaron\n`)
  process.exit(1)
} else {
  console.log('  Todo correcto ✅\n')
}
