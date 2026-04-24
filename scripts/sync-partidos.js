// sync-partidos.js — se ejecuta cada 5 minutos via GitHub Actions
// Node.js 20+: fetch nativo disponible, no necesita node-fetch

const admin = require('firebase-admin')

// ─── Mapeo de nombres de equipos EN → ES ────────────────────────────────────
const TEAMS_ES = {
  // CONMEBOL
  'Argentina': 'Argentina',
  'Brazil': 'Brasil',
  'Colombia': 'Colombia',
  'Ecuador': 'Ecuador',
  'Paraguay': 'Paraguay',
  'Uruguay': 'Uruguay',
  'Bolivia': 'Bolivia',
  'Peru': 'Perú',
  'Chile': 'Chile',
  'Venezuela': 'Venezuela',
  // CONCACAF
  'Mexico': 'México',
  'United States': 'Estados Unidos',
  'Canada': 'Canadá',
  'Costa Rica': 'Costa Rica',
  'Panama': 'Panamá',
  'Honduras': 'Honduras',
  'Jamaica': 'Jamaica',
  'El Salvador': 'El Salvador',
  'Haiti': 'Haití',
  'Curaçao': 'Curaçao',
  'Trinidad and Tobago': 'Trinidad y Tobago',
  'Guatemala': 'Guatemala',
  // UEFA
  'Germany': 'Alemania',
  'Spain': 'España',
  'France': 'Francia',
  'England': 'Inglaterra',
  'Portugal': 'Portugal',
  'Netherlands': 'Países Bajos',
  'Belgium': 'Bélgica',
  'Italy': 'Italia',
  'Switzerland': 'Suiza',
  'Austria': 'Austria',
  'Croatia': 'Croacia',
  'Denmark': 'Dinamarca',
  'Sweden': 'Suecia',
  'Norway': 'Noruega',
  'Scotland': 'Escocia',
  'Poland': 'Polonia',
  'Czech Republic': 'Rep. Checa',
  'Czechia': 'Rep. Checa',
  'Serbia': 'Serbia',
  'Romania': 'Rumania',
  'Slovakia': 'Eslovaquia',
  'Slovenia': 'Eslovenia',
  'Hungary': 'Hungría',
  'Turkey': 'Turquía',
  'Türkiye': 'Turquía',
  'Bosnia and Herzegovina': 'Bosnia y Herzegovina',
  'Ukraine': 'Ucrania',
  'Greece': 'Grecia',
  // CAF
  'Morocco': 'Marruecos',
  'Senegal': 'Senegal',
  'Egypt': 'Egipto',
  'Nigeria': 'Nigeria',
  'Cameroon': 'Camerún',
  'Ghana': 'Ghana',
  'Ivory Coast': "Costa de Marfil",
  "Côte d'Ivoire": "Costa de Marfil",
  'South Africa': 'Sudáfrica',
  'Tunisia': 'Túnez',
  'Algeria': 'Argelia',
  'DR Congo': 'RD Congo',
  'Congo DR': 'RD Congo',
  'Democratic Republic of Congo': 'RD Congo',
  'Mali': 'Mali',
  'Cape Verde': 'Cabo Verde',
  'Equatorial Guinea': 'Guinea Ecuatorial',
  'Tanzania': 'Tanzania',
  'Uganda': 'Uganda',
  'Comoros': 'Comoras',
  // AFC
  'Japan': 'Japón',
  'South Korea': 'Corea del Sur',
  'Korea Republic': 'Corea del Sur',
  'Australia': 'Australia',
  'Saudi Arabia': 'Arabia Saudita',
  'Iran': 'Irán',
  'IR Iran': 'Irán',
  'Qatar': 'Catar',
  'Jordan': 'Jordania',
  'Uzbekistan': 'Uzbekistán',
  'Iraq': 'Iraq',
  'China PR': 'China',
  'China': 'China',
  'Oman': 'Omán',
  'Bahrain': 'Baréin',
  'United Arab Emirates': 'Emiratos Árabes',
  // OFC
  'New Zealand': 'Nueva Zelanda',
  // Hosts USA
  'USA': 'Estados Unidos',
}

const toEs = (name) => TEAMS_ES[name] || name

// ─── Mapeo de etapas EN → ES ─────────────────────────────────────────────────
const STAGE_ES = {
  GROUP_STAGE: 'Fase de Grupos',
  LAST_16: 'Octavos de Final',
  LAST_32: 'Ronda 32',
  QUARTER_FINALS: 'Cuartos de Final',
  SEMI_FINALS: 'Semifinales',
  THIRD_PLACE: '3er Puesto',
  FINAL: 'Final',
}

// ─── Función de puntuación ───────────────────────────────────────────────────
function calcularPuntos(predHome, predAway, realHome, realAway) {
  if (predHome === realHome && predAway === realAway) return 3
  const predDiff = predHome - predAway
  const realDiff = realHome - realAway
  if (Math.sign(predDiff) !== Math.sign(realDiff)) return 0
  if (predDiff === realDiff) return 2
  return 1
}

// ─── Principal ───────────────────────────────────────────────────────────────
async function main() {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT

  if (!apiKey || !serviceAccountJson) {
    console.error('Faltan variables de entorno: FOOTBALL_DATA_API_KEY y/o FIREBASE_SERVICE_ACCOUNT')
    process.exit(1)
  }

  // Inicializar Firebase Admin
  const serviceAccount = JSON.parse(serviceAccountJson)
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) })
  const db = admin.firestore()

  // Obtener partidos de football-data.org
  console.log('Fetching matches from football-data.org...')
  const res = await fetch('https://api.football-data.org/v4/competitions/WC/matches', {
    headers: { 'X-Auth-Token': apiKey },
  })

  if (!res.ok) {
    const body = await res.text()
    console.error(`Error API football-data.org: ${res.status} — ${body}`)
    process.exit(1)
  }

  const data = await res.json()
  const matches = data.matches || []
  console.log(`Fetched ${matches.length} matches`)

  // Leer todos los partidos existentes en Firestore (para detectar cambios)
  const existingSnap = await db.collection('partidos').get()
  const existing = {}
  existingSnap.docs.forEach(d => { existing[d.id] = d.data() })

  let updated = 0
  let pointsCalculated = 0

  for (const match of matches) {
    const matchId = String(match.id)
    const homeTeam = toEs(match.homeTeam.name)
    const awayTeam = toEs(match.awayTeam.name)
    const homeScore = match.score.fullTime.home ?? null
    const awayScore = match.score.fullTime.away ?? null
    const status = match.status

    // Construir etiqueta legible de fase
    const stageLabel = STAGE_ES[match.stage] || match.stage
    const fase = match.group
      ? `${stageLabel} · ${match.group} · J${match.matchday}`
      : stageLabel

    const cur = existing[matchId]

    // Solo escribir en Firestore si algo cambió
    const hasChanged = !cur
      || cur.status !== status
      || cur.homeScore !== homeScore
      || cur.awayScore !== awayScore
      || cur.homeTeam !== homeTeam
      || cur.awayTeam !== awayTeam

    if (hasChanged) {
      await db.collection('partidos').doc(matchId).set({
        matchId,
        homeTeam,
        awayTeam,
        utcDate: match.utcDate,
        status,
        homeScore,
        awayScore,
        fase,
        stage: match.stage,
        matchday: match.matchday || null,
        puntosCalculados: cur?.puntosCalculados || false,
      }, { merge: true })
      updated++
      console.log(`  Updated: ${homeTeam} vs ${awayTeam} [${status}]`)
    }

    // Calcular puntos si el partido terminó y aún no se calcularon
    const puntosCalculados = cur?.puntosCalculados || false
    if (status === 'FINISHED' && !puntosCalculados && homeScore !== null && awayScore !== null) {
      const count = await calcularPuntosPartido(db, matchId, homeScore, awayScore)
      pointsCalculated += count
    }
  }

  console.log(`\nSync completado: ${updated} partidos actualizados, puntos calculados para ${pointsCalculated} pronósticos.`)
}

// ─── Calcular puntos de todos los pronósticos de un partido ─────────────────
async function calcularPuntosPartido(db, matchId, homeScore, awayScore) {
  console.log(`  Calculando puntos: partido ${matchId} (${homeScore}-${awayScore})`)

  const predsSnap = await db.collection('pronosticos')
    .where('matchId', '==', matchId)
    .where('calculado', '==', false)
    .get()

  if (predsSnap.empty) {
    await db.collection('partidos').doc(matchId).update({ puntosCalculados: true })
    return 0
  }

  // Procesar en lotes de 400 (límite batch Firestore = 500)
  const BATCH_SIZE = 400
  const docs = predsSnap.docs

  for (let i = 0; i < docs.length; i += BATCH_SIZE) {
    const batch = db.batch()
    const chunk = docs.slice(i, i + BATCH_SIZE)

    for (const predDoc of chunk) {
      const pred = predDoc.data()
      const puntos = calcularPuntos(pred.homeScore, pred.awayScore, homeScore, awayScore)

      // Actualizar pronóstico
      batch.update(predDoc.ref, { puntos, calculado: true })

      // Actualizar totales del usuario
      const userRef = db.collection('usuarios').doc(pred.uid)
      const userUpdate = { puntos: admin.firestore.FieldValue.increment(puntos) }
      if (puntos === 3) {
        userUpdate.exactos = admin.firestore.FieldValue.increment(1)
      }
      batch.set(userRef, userUpdate, { merge: true })
    }

    await batch.commit()
  }

  // Marcar partido como calculado
  await db.collection('partidos').doc(matchId).update({ puntosCalculados: true })
  console.log(`    → ${docs.length} pronósticos procesados`)
  return docs.length
}

main().catch(err => {
  console.error('Error fatal en sync:', err)
  process.exit(1)
})
