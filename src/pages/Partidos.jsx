import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CalendarDays, Clock, Radio, PauseCircle, CheckCircle, CalendarX, Ban, XCircle } from 'lucide-react'
import { collection, getDocs, query, orderBy } from 'firebase/firestore'
import { db } from '../firebase/firebase'

const STATUS_CONFIG = {
  SCHEDULED: { text: 'Por jugar',    Icon: Clock,        color: '#8b949e' },
  TIMED:     { text: 'Por jugar',    Icon: Clock,        color: '#8b949e' },
  IN_PLAY:   { text: 'En curso',     Icon: Radio,        color: '#f85149' },
  PAUSED:    { text: 'Medio tiempo', Icon: PauseCircle,  color: '#d29922' },
  FINISHED:  { text: 'Terminado',    Icon: CheckCircle,  color: '#3fb950' },
  POSTPONED: { text: 'Postergado',   Icon: CalendarX,    color: '#8b949e' },
  SUSPENDED: { text: 'Suspendido',   Icon: Ban,          color: '#d29922' },
  CANCELLED: { text: 'Cancelado',    Icon: XCircle,      color: '#f85149' },
}

export default function Partidos() {
  const [partidos, setPartidos] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDocs(query(collection(db, 'partidos'), orderBy('utcDate', 'asc')))
      .then(snap => {
        setPartidos(snap.docs.map(d => ({ id: d.id, ...d.data() })))
        setLoading(false)
      })
  }, [])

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
        <h1 style={styles.title}><CalendarDays size={20} color="#f0883e" /> Partidos</h1>
      </header>
      <main style={styles.main}>
        {partidos.length === 0 ? (
          <div style={styles.empty}>
            <CalendarDays size={40} color="#30363d" />
            <p>Los partidos del Mundial se cargarán automáticamente.</p>
            <p style={{ fontSize: 13, color: '#8b949e' }}>Disponibles próximamente.</p>
          </div>
        ) : (
          Object.entries(byDay).map(([day, matches]) => (
            <section key={day}>
              <h2 style={styles.dayLabel}>{day}</h2>
              {matches.map(m => {
                const showScore = m.status === 'FINISHED' || m.status === 'IN_PLAY' || m.status === 'PAUSED'
                return (
                  <div key={m.id} style={{
                    ...styles.card,
                    borderColor: m.status === 'IN_PLAY' ? '#d29922' : '#30363d',
                  }}>
                    <div style={styles.meta}>
                      <span style={styles.time}>
                        {new Date(m.utcDate).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span style={styles.fase}>{m.fase || 'Fase de Grupos'}</span>
                      <span style={{ ...styles.statusBadge, color: (STATUS_CONFIG[m.status] || {}).color || '#8b949e', display: 'flex', alignItems: 'center', gap: 4 }}>
                        {(() => { const cfg = STATUS_CONFIG[m.status]; return cfg ? <><cfg.Icon size={11} />{cfg.text}</> : m.status })()}
                      </span>
                    </div>
                    <div style={styles.matchRow}>
                      <span style={styles.teamName}>{m.homeTeam}</span>
                      <span style={showScore ? styles.score : styles.vs}>
                        {showScore ? `${m.homeScore ?? 0} - ${m.awayScore ?? 0}` : 'vs'}
                      </span>
                      <span style={{ ...styles.teamName, textAlign: 'right' }}>{m.awayTeam}</span>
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
    padding: '14px 16px', marginBottom: 10,
  },
  meta: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 },
  time: { color: '#8b949e', fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' },
  fase: { color: '#8b949e', fontSize: 12, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  statusBadge: { fontSize: 12, whiteSpace: 'nowrap' },
  matchRow: { display: 'flex', alignItems: 'center', gap: 10 },
  teamName: { color: '#e6edf3', fontSize: 14, fontWeight: 500, flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  score: { color: '#e6edf3', fontSize: 20, fontWeight: 700, letterSpacing: 2, minWidth: 64, textAlign: 'center', flexShrink: 0 },
  vs: { color: '#8b949e', fontSize: 13, minWidth: 64, textAlign: 'center', flexShrink: 0 },
}
