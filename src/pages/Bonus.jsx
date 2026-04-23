import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Star, Save } from 'lucide-react'
import { doc, setDoc } from 'firebase/firestore'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'
import { SELECCIONES, GOLEADORES } from '../data/bonusData'


export default function Bonus() {
  const { user } = useAuth()
  const [campeon, setCampeon] = useState('')
  const [subcampeon, setSubcampeon] = useState('')
  const [goleador, setGoleador] = useState('')
  const [guardado, setGuardado] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleGuardar = async () => {
    if (!campeon || !subcampeon || !goleador) return
    setLoading(true)
    try {
      await setDoc(doc(db, 'bonus', user.uid), { campeon, subcampeon, goleador, uid: user.uid, nombre: user.displayName })
      setGuardado(true)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><Star size={20} color="#f0883e" /> Bonus</h1>
      </header>
      <main style={styles.main}>
        <div style={styles.card}>
          <p style={styles.hint}>Estas predicciones son fijas desde el inicio del torneo y no se pueden cambiar una vez que empiece el Mundial.</p>

          <Field label="🥇 Campeón (+10 pts)" value={campeon} onChange={setCampeon} options={SELECCIONES} disabled={guardado} />
          <Field label="🥈 Subcampeón (+5 pts)" value={subcampeon} onChange={setSubcampeon} options={SELECCIONES.filter(s => s !== campeon)} disabled={guardado} />
          <Field label="⚽ Goleador del torneo (+5 pts)" value={goleador} onChange={setGoleador} options={GOLEADORES} disabled={guardado} />

          {!guardado ? (
            <button style={styles.btn} onClick={handleGuardar} disabled={loading || !campeon || !subcampeon || !goleador}>
              <Save size={16} /> {loading ? 'Guardando...' : 'Guardar Bonus'}
            </button>
          ) : (
            <p style={styles.success}>✅ Bonus guardado correctamente</p>
          )}
        </div>
      </main>
    </div>
  )
}

function Field({ label, value, onChange, options, isText, disabled }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={styles.label}>{label}</label>
      {isText ? (
        <input
          style={styles.input}
          placeholder="Nombre del goleador"
          value={value}
          onChange={e => onChange(e.target.value)}
          disabled={disabled}
        />
      ) : (
        <select style={styles.input} value={value} onChange={e => onChange(e.target.value)} disabled={disabled}>
          <option value="">Seleccionar...</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      )}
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
  card: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: 28, maxWidth: 480, margin: '0 auto' },
  hint: { color: '#8b949e', fontSize: 13, marginBottom: 24, lineHeight: 1.6 },
  label: { display: 'block', color: '#e6edf3', fontSize: 14, fontWeight: 600, marginBottom: 6 },
  input: {
    width: '100%', padding: '10px 12px', background: '#0d1117', border: '1px solid #30363d',
    borderRadius: 8, color: '#e6edf3', fontSize: 14, boxSizing: 'border-box',
  },
  btn: {
    display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center',
    width: '100%', padding: '12px', background: '#f0883e', color: '#0d1117',
    border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 8,
  },
  success: { color: '#3fb950', textAlign: 'center', fontWeight: 600, marginTop: 12 },
}
