import { Link } from 'react-router-dom'
import { Trophy, BarChart2, CalendarDays, Star, LogOut, Shield } from 'lucide-react'
import { useAuth } from '../context/useAuth'

const ADMIN_EMAILS = ['buitragos731@gmail.com', 'jhon.fuquene101@gmail.com']

const cards = [
  { to: '/pronosticos', icon: CalendarDays, title: 'Mis Pronósticos',     desc: 'Predice los resultados de cada partido', color: '#388bfd' },
  { to: '/ranking',     icon: BarChart2,    title: 'Tabla de Posiciones', desc: 'Mira cómo vas frente a todos',           color: '#3fb950' },
  { to: '/partidos',    icon: Trophy,       title: 'Partidos',            desc: 'Calendario y resultados del Mundial',    color: '#f0883e' },
  { to: '/bonus',       icon: Star,         title: 'Bonus',               desc: 'Campeón, Subcampeón y Goleador',         color: '#d2a8ff' },
]

export default function Home() {
  const { user, logout } = useAuth()

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div style={styles.logoWrap}>
          <Trophy size={22} color="#f0883e" />
          <span style={styles.logo}>Mundial 2026</span>
        </div>
        <div style={styles.userInfo}>
          <img src={user.photoURL} alt={user.displayName} style={styles.avatar} />
          <span style={styles.userName}>{user.displayName}</span>
          <button style={styles.logoutBtn} onClick={logout} title="Cerrar sesión">
            <LogOut size={15} />
          </button>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.hero}>
          <h2 style={styles.heroTitle}>Hola, {user.displayName.split(' ')[0]} 👋</h2>
          <p style={styles.heroSub}>¿Listo para demostrar que sabes de fútbol?</p>
        </div>
        <div style={styles.grid}>
          {cards.map(({ to, icon: Icon, title, desc, color }) => (
            <Link key={to} to={to} style={styles.card}>
              <div style={{ ...styles.iconWrap, background: color + '18', border: `1px solid ${color}33` }}>
                <Icon size={26} color={color} />
              </div>
              <div>
                <h3 style={styles.cardTitle}>{title}</h3>
                <p style={styles.cardDesc}>{desc}</p>
              </div>
            </Link>
          ))}
        </div>
        {ADMIN_EMAILS.includes(user.email) && (
          <Link to="/admin" style={styles.adminLink}>
            <Shield size={15} /> Panel Admin
          </Link>
        )}
      </main>
    </div>
  )
}

const styles = {
  container: { minHeight: '100vh', background: '#0d1117' },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 24px', background: '#161b22', borderBottom: '1px solid #30363d',
  },
  logoWrap: { display: 'flex', alignItems: 'center', gap: 8 },
  logo: { fontSize: 20, fontWeight: 700, color: '#e6edf3' },
  userInfo: { display: 'flex', alignItems: 'center', gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: '50%', border: '2px solid #30363d' },
  userName: { color: '#e6edf3', fontSize: 14 },
  logoutBtn: {
    background: 'transparent', border: '1px solid #30363d', color: '#8b949e',
    padding: '6px 8px', borderRadius: 6, cursor: 'pointer', display: 'flex', alignItems: 'center',
  },
  main: { padding: '32px 24px', maxWidth: 860, margin: '0 auto' },
  hero: { marginBottom: 32 },
  heroTitle: { color: '#e6edf3', fontSize: 24, fontWeight: 700, marginBottom: 4 },
  heroSub: { color: '#8b949e', fontSize: 14 },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 16,
  },
  adminLink: {
    display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 24,
    color: '#8b949e', fontSize: 13, textDecoration: 'none',
    border: '1px solid #30363d', borderRadius: 8, padding: '8px 14px',
    background: '#161b22',
  },
  card: {
    background: '#161b22', border: '1px solid #30363d', borderRadius: 14,
    padding: '20px 22px', textDecoration: 'none', display: 'flex',
    alignItems: 'center', gap: 18,
  },
  iconWrap: {
    width: 52, height: 52, borderRadius: 12, display: 'flex',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  cardTitle: { color: '#e6edf3', fontSize: 15, fontWeight: 600, marginBottom: 4 },
  cardDesc: { color: '#8b949e', fontSize: 13, lineHeight: 1.4 },
}
