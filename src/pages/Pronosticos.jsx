import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Lock, CheckCircle, Edit2, XCircle } from 'lucide-react'
import { collection, getDocs, doc, setDoc, query, where, orderBy } from 'firebase/firestore'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'
import { calcularPuntos } from '../utils/scoring'

export default function Pronosticos() {
  const { user } = useAuth()
  const [partidos, setPartidos] = useState([])
  const [pronosticos, setPronosticos] = useState({})
  const [inputs, setInputs] = useState({})
  const [saving, setSaving] = useState({})
  const [savedOk, setSavedOk] = useState({})
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(new Date())

  // Actualizar "now" cada minuto para refrescar el estado del corte
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    async function load() {
      const [mSnap, pSnap] = await Promise.all([
        getDocs(query(collection(db, 'partidos'), orderBy('utcDate', 'asc'))),
        getDocs(query(collection(db, 'pronosticos'), where('uid', '==', user.uid))),
      ])
      setPartidos(mSnap.docs.map(d => ({ id: d.id, ...d.data() })))
      const preds = {}
      pSnap.docs.forEach(d => {
        const data = d.data()
        preds[data.matchId] = data
      })
      setPronosticos(preds)
      setLoading(false)
    }
    load()
  }, [user.uid])

  // Puede predecir si faltan más de 5 minutos para el inicio
  const canPredict = (utcDate) =>
    now < new Date(new Date(utcDate).getTime() - 5 * 60_000)

  const setInput = (matchId, side, val) =>
    setInputs(prev => ({ ...prev, [matchId]: { ...prev[matchId], [side]: val } }))

  const handleSave = async (matchId) => {
    const { home, away } = inputs[matchId] || {}
    if (home === '' || home === undefined || away === '' || away === undefined) return
    const homeScore = parseInt(home, 10)
    const awayScore = parseInt(away, 10)
    if (isNaN(homeScore) || isNaN(awayScore) || homeScore < 0 || homeScore > 30 || awayScore < 0 || awayScore > 30) return
    setSaving(s => ({ ...s, [matchId]: true }))
    try {
      const pred = {
        uid: user.uid, matchId,
        homeScore,
        awayScore,
        puntos: null, calculado: false,
      }
      await setDoc(doc(db, 'pronosticos', `${user.uid}_${matchId}`), pred)
      setPronosticos(p => ({ ...p, [matchId]: pred }))
      setInputs(i => { const n = { ...i }; delete n[matchId]; return n })
      setSavedOk(s => ({ ...s, [matchId]: true }))
      setTimeout(() => setSavedOk(s => ({ ...s, [matchId]: false })), 3000)
    } finally {
      setSaving(s => ({ ...s, [matchId]: false }))
    }
  }

  const handleEdit = (matchId) => {
    const pred = pronosticos[matchId]
    setInputs(i => ({ ...i, [matchId]: { home: pred.homeScore, away: pred.awayScore } }))
    setPronosticos(p => { const n = { ...p }; delete n[matchId]; return n })
  }

  // Agrupar por día
  const byDay = {}
  partidos.forEach(p => {
    const day = new Date(p.utcDate).toLocaleDateString('es-CO', {
      weekday: 'long', day: 'numeric', month: 'long',
    })
    if (!byDay[day]) byDay[day] = []
    byDay[day].push(p)
  })

  if (loading) return (
    <div style={{ color: '#8b949e', padding: 48, textAlign: 'center', background: '#0d1117', minHeight: '100vh' }}>
      Cargando partidos...
    </div>
  )

  return (
    <div style={styles.container}>
      <header className="page-header-bar" style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><CalendarDays size={20} color="#388bfd" /> Mis Pronósticos</h1>
      </header>

      <main style={styles.main}>
        {/* Leyenda */}
        <div style={styles.legend}>
          <span style={styles.legendItem}><b style={{ color: '#3fb950' }}>3 pts</b> resultado exacto</span>
          <span style={styles.legendItem}><b style={{ color: '#8dc99b' }}>2 pts</b> ganador + dif. gol</span>
          <span style={styles.legendItem}><b style={{ color: '#a0b0a0' }}>1 pt</b> solo ganador</span>
        </div>

        {partidos.length === 0 ? (
          <div style={styles.empty}>
            <CalendarDays size={40} color="#30363d" />
            <p>Los partidos se cargarán automáticamente cuando esté disponible el calendario.</p>
          </div>
        ) : (
          Object.entries(byDay).map(([day, matches]) => (
            <section key={day}>
              <h2 style={styles.dayLabel}>{day}</h2>
              {matches.map(m => {
                const pred = pronosticos[m.id]
                const inp = inputs[m.id] || {}
                const open = canPredict(m.utcDate)
                const finished = m.status === 'FINISHED'
                const inPlay = m.status === 'IN_PLAY' || m.status === 'PAUSED'
                const hasPred = !!pred
                const isEditing = !!inputs[m.id] && !hasPred
                const cancelled = m.status === 'CANCELLED'
                const postponed = m.status === 'POSTPONED' || m.status === 'SUSPENDED'

                // Calcular puntos localmente si ya hay resultado
                const localPts = (finished && hasPred && m.homeScore !== null && m.homeScore !== undefined)
                  ? (pred.puntos !== null && pred.puntos !== undefined
                    ? pred.puntos
                    : calcularPuntos(pred.homeScore, pred.awayScore, m.homeScore, m.awayScore))
                  : null

                const badgeColor = localPts >= 3
                  ? { bg: '#0f2b1a', fg: '#3fb950', border: '#238636' }
                  : localPts >= 2
                    ? { bg: '#0f2020', fg: '#8dc99b', border: '#2a5c2a' }
                    : localPts >= 1
                      ? { bg: '#1a2020', fg: '#a0b0a0', border: '#30463d' }
                      : { bg: '#1a1a1a', fg: '#8b949e', border: '#30363d' }

                return (
                  <div key={m.id} style={{
                    ...styles.card,
                    opacity: cancelled ? 0.6 : 1,
                    borderColor: cancelled ? '#f85149' : postponed ? '#d29922' : inPlay ? '#d29922' : (hasPred && !finished) ? '#1f3a1f' : '#30363d',
                  }}>
                    <div style={styles.meta}>
                      <span style={styles.time}>
                        {new Date(m.utcDate).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={styles.fase}>{m.fase || 'Fase de Grupos'}</span>
                      {inPlay && <span style={styles.live}>● EN CURSO</span>}
                      {postponed && <span style={{ ...styles.live, color: '#d29922' }}>POSTERGADO</span>}
                      {cancelled && <span style={{ ...styles.live, color: '#f85149' }}>CANCELADO</span>}
                    </div>

                    <div style={styles.matchRow}>
                      <span style={styles.teamName}>{m.homeTeam}</span>
                      <div style={styles.center}>
                        {finished || inPlay ? (
                          <span style={styles.realScore}>{m.homeScore ?? '?'} - {m.awayScore ?? '?'}</span>
                        ) : (!cancelled && (isEditing || (!hasPred && open))) ? (
                          <div style={styles.inputGroup}>
                            <input type="number" min="0" max="30" style={styles.scoreInput}
                              value={inp.home ?? ''}
                              onChange={e => setInput(m.id, 'home', e.target.value)} />
                            <span style={styles.dash}>-</span>
                            <input type="number" min="0" max="30" style={styles.scoreInput}
                              value={inp.away ?? ''}
                              onChange={e => setInput(m.id, 'away', e.target.value)} />
                          </div>
                        ) : hasPred ? (
                          <span style={styles.predScore}>{pred.homeScore} - {pred.awayScore}</span>
                        ) : (
                          <span style={styles.vs}>vs</span>
                        )}
                      </div>
                      <span style={{ ...styles.teamName, textAlign: 'right' }}>{m.awayTeam}</span>
                    </div>

                    <div style={styles.footer}>
                      {/* Guardar pronóstico */}
                      {!finished && !inPlay && !cancelled && (isEditing || (!hasPred && open)) && (
                        <button style={styles.saveBtn}
                          onClick={() => handleSave(m.id)}
                          disabled={
                            saving[m.id] ||
                            inp.home === '' || inp.home === undefined ||
                            inp.away === '' || inp.away === undefined
                          }>
                          {savedOk[m.id] ? '✓ Guardado' : saving[m.id] ? 'Guardando...' : 'Guardar pronóstico'}
                        </button>
                      )}
                      {/* Guardado, puede editar */}
                      {!finished && !inPlay && !cancelled && hasPred && open && (
                        <div style={styles.savedRow}>
                          <CheckCircle size={14} color="#3fb950" />
                          <span style={{ color: '#3fb950', fontSize: 13 }}>
                            Guardado: {pred.homeScore} - {pred.awayScore}
                          </span>
                          <button style={styles.editBtn} onClick={() => handleEdit(m.id)}>
                            <Edit2 size={12} /> Editar
                          </button>
                        </div>
                      )}
                      {/* Guardado, tiempo cerrado */}
                      {!finished && !inPlay && !cancelled && hasPred && !open && (
                        <div style={styles.savedRow}>
                          <Lock size={13} color="#8b949e" />
                          <span style={{ color: '#8b949e', fontSize: 13 }}>
                            Pronóstico: {pred.homeScore} - {pred.awayScore}
                          </span>
                        </div>
                      )}
                      {/* Sin pronóstico y cerrado */}
                      {!finished && !inPlay && !cancelled && !hasPred && !open && (
                        <span style={styles.locked}><Lock size={12} /> Tiempo cerrado · sin pronóstico</span>
                      )}
                      {/* Partido cancelado */}
                      {cancelled && (
                        <div style={styles.cancelledRow}>
                          <XCircle size={12} color="#f85149" />
                          <span style={{ color: '#f85149', fontSize: 12 }}>
                            Partido cancelado{hasPred ? ` · tu pronóstico era ${pred.homeScore}–${pred.awayScore}` : ''}
                          </span>
                        </div>
                      )}
                      {/* Resultado con pronóstico */}
                      {(finished || inPlay) && (
                        <div style={styles.resultRow}>
                          <span style={styles.predLabel}>
                            {hasPred
                              ? `Tu pronóstico: ${pred.homeScore} - ${pred.awayScore}`
                              : 'Sin pronóstico'}
                          </span>
                          {finished && hasPred && localPts !== null && (
                            <span style={{
                              ...styles.ptsBadge,
                              background: badgeColor.bg,
                              color: badgeColor.fg,
                              border: `1px solid ${badgeColor.border}`,
                            }}>
                              {localPts > 0 ? `+${localPts} pts` : '0 pts'}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </section>
          ))
        )}
      </main>
    </div>
  )
}

const styles = {
  container: { minHeight: '100vh', background: '#0d1117' },
  header: {
    display: 'flex', alignItems: 'center', gap: 16,
    padding: '16px 24px', background: '#161b22', borderBottom: '1px solid #30363d',
  },
  back: { display: 'flex', alignItems: 'center', gap: 6, color: '#8b949e', textDecoration: 'none', fontSize: 14 },
  title: { display: 'flex', alignItems: 'center', gap: 8, color: '#e6edf3', fontSize: 18, fontWeight: 600 },
  main: { padding: '20px 16px', maxWidth: 600, margin: '0 auto' },
  legend: {
    display: 'flex', gap: 16, flexWrap: 'wrap',
    background: '#161b22', border: '1px solid #30363d', borderRadius: 8,
    padding: '10px 14px', marginBottom: 20,
  },
  legendItem: { color: '#8b949e', fontSize: 12 },
  empty: {
    textAlign: 'center', color: '#8b949e', padding: 48,
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
  },
  dayLabel: {
    color: '#8b949e', fontSize: 12, fontWeight: 600, textTransform: 'uppercase',
    letterSpacing: '0.8px', padding: '20px 0 8px',
    borderBottom: '1px solid #21262d', marginBottom: 10,
  },
  card: {
    background: '#161b22', border: '1px solid #30363d', borderRadius: 10,
    padding: '14px 16px', marginBottom: 10, transition: 'border-color 0.2s',
  },
  meta: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 },
  time: { color: '#8b949e', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' },
  fase: { color: '#8b949e', fontSize: 12, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  live: { color: '#f85149', fontSize: 11, fontWeight: 700, letterSpacing: '0.5px', whiteSpace: 'nowrap' },
  matchRow: { display: 'flex', alignItems: 'center', gap: 10 },
  teamName: { color: '#e6edf3', fontSize: 14, fontWeight: 500, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  center: { display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 90, flexShrink: 0 },
  realScore: { color: '#e6edf3', fontSize: 22, fontWeight: 700, letterSpacing: 2 },
  predScore: { color: '#388bfd', fontSize: 20, fontWeight: 700, letterSpacing: 2 },
  vs: { color: '#8b949e', fontSize: 13 },
  inputGroup: { display: 'flex', alignItems: 'center', gap: 6 },
  scoreInput: {
    width: 44, height: 42, textAlign: 'center', fontSize: 20, fontWeight: 700,
    background: '#0d1117', border: '1px solid #388bfd', borderRadius: 6,
    color: '#e6edf3', MozAppearance: 'textfield', outline: 'none',
  },
  dash: { color: '#8b949e', fontSize: 18 },
  footer: { marginTop: 12 },
  saveBtn: {
    width: '100%', padding: '10px 16px', background: '#388bfd', color: '#fff',
    border: 'none', borderRadius: 7, fontSize: 14, fontWeight: 600, cursor: 'pointer',
  },
  savedRow: { display: 'flex', alignItems: 'center', gap: 8 },
  editBtn: {
    display: 'flex', alignItems: 'center', gap: 4, marginLeft: 'auto',
    background: 'transparent', border: '1px solid #30363d', color: '#8b949e',
    borderRadius: 5, padding: '3px 8px', fontSize: 12, cursor: 'pointer',
  },
  locked: { display: 'flex', alignItems: 'center', gap: 6, color: '#8b949e', fontSize: 12 },
  resultRow: { display: 'flex', alignItems: 'center', gap: 8 },
  predLabel: { color: '#8b949e', fontSize: 12, flex: 1 },
  ptsBadge: {
    fontSize: 13, fontWeight: 700, padding: '3px 12px', borderRadius: 20,
    whiteSpace: 'nowrap',
  },
  cancelledRow: { display: 'flex', alignItems: 'center', gap: 6 },
}
