import { Link } from 'react-router-dom'
import { ArrowLeft, ClipboardList } from 'lucide-react'

export default function Pronosticos() {
  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><ClipboardList size={20} color="#f0883e" /> Mis Pronósticos</h1>
      </header>
      <main style={styles.main}>
        <div style={styles.empty}>
          <ClipboardList size={48} color="#30363d" />
          <p style={{ color: '#e6edf3' }}>Los pronósticos estarán disponibles antes de cada jornada.</p>
          <p style={{ color: '#8b949e', fontSize: 13, marginTop: 8 }}>Se habilitarán cuando se carguen los partidos del torneo.</p>
        </div>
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
  empty: { textAlign: 'center', padding: 64, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
}
