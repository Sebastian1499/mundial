import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, BarChart2, Medal } from 'lucide-react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'

export default function Ranking() {
  const { user } = useAuth()
  const [ranking, setRanking] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRanking = async () => {
      const snap = await getDocs(collection(db, 'usuarios'))
      const data = snap.docs
        .map(d => d.data())
        .sort((a, b) => (b.puntos || 0) - (a.puntos || 0))
      setRanking(data)
      setLoading(false)
    }
    fetchRanking()
  }, [])

  const medalColor = (i) => ['#f0883e', '#8b949e', '#cd7f32'][i] ?? 'transparent'

  return (
    <div style={styles.container}>
      <header className="page-header-bar" style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><BarChart2 size={20} color="#f0883e" /> Tabla de Posiciones</h1>
      </header>
      <main style={styles.main}>
        {loading ? (
          <p style={styles.msg}>Cargando ranking...</p>
        ) : ranking.length === 0 ? (
          <p style={styles.msg}>Aún no hay participantes registrados.</p>
        ) : (
          <div style={styles.table}>
            <div style={styles.tableHead}>
              <span style={{ width: 40 }}>#</span>
              <span style={{ flex: 1 }}>Jugador</span>
              <span style={{ width: 70, textAlign: 'right' }}>Pts</span>
              <span className="col-exactos" style={{ width: 70, textAlign: 'right' }}>Exactos</span>
            </div>
            {ranking.map((p, i) => (
              <div key={p.uid} style={{ ...styles.row, background: p.uid === user.uid ? '#1f2d1f' : 'transparent' }}>
                <span style={{ width: 40, display: 'flex', alignItems: 'center' }}>
                  {i < 3 ? <Medal size={16} color={medalColor(i)} /> : <span style={{ color: '#8b949e' }}>{i + 1}</span>}
                </span>
                <span style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, overflow: 'hidden' }}>
                  {p.foto && <img src={p.foto} style={{ width: 26, height: 26, borderRadius: '50%', flexShrink: 0 }} alt="" />}
                  <span style={{ color: '#e6edf3', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.nombre}</span>
                  {p.uid === user.uid && <span style={styles.tuBadge}>Tú</span>}
                </span>
                <span style={{ width: 70, textAlign: 'right', color: '#f0883e', fontWeight: 700, flexShrink: 0 }}>{p.puntos ?? 0}</span>
                <span className="col-exactos" style={{ width: 70, textAlign: 'right', color: '#8b949e', flexShrink: 0 }}>{p.exactos ?? 0}</span>
              </div>
            ))}
          </div>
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
  main: { padding: 24 },
  msg: { color: '#8b949e', textAlign: 'center', marginTop: 48 },
  table: { maxWidth: 700, margin: '0 auto', background: '#161b22', border: '1px solid #30363d', borderRadius: 12, overflow: 'hidden' },
  tableHead: {
    display: 'flex', alignItems: 'center', padding: '12px 16px',
    borderBottom: '1px solid #30363d', color: '#8b949e', fontSize: 13, fontWeight: 600,
  },
  row: { display: 'flex', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #21262d' },
  tuBadge: { fontSize: 11, background: '#f0883e22', color: '#f0883e', padding: '2px 6px', borderRadius: 4 },
}
