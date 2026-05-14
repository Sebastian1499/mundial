import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Star, Save, Lock, Medal, CircleDot, Edit2, CheckCircle } from 'lucide-react'
import { doc, setDoc, getDoc } from 'firebase/firestore'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'
import { SELECCIONES, GOLEADORES } from '../data/bonusData'

// Cierre: 5 minutos antes del primer partido (11 jun 2026, 2:00 PM COL = 19:00 UTC)
const CIERRE_BONUS = new Date('2026-06-11T18:55:00Z')

export default function Bonus() {
  const { user } = useAuth()
  const [campeon, setCampeon] = useState('')
  const [subcampeon, setSubcampeon] = useState('')
  const [goleador, setGoleador] = useState('')
  const [guardado, setGuardado] = useState(false)
  const [loading, setLoading] = useState(false)
  const [cargando, setCargando] = useState(true)

  const cerrado = new Date() >= CIERRE_BONUS

  useEffect(() => {
    const cargar = async () => {
      try {
        const snap = await getDoc(doc(db, 'bonus', user.uid))
        if (snap.exists()) {
          const d = snap.data()
          setCampeon(d.campeon || '')
          setSubcampeon(d.subcampeon || '')
          setGoleador(d.goleador || '')
          setGuardado(true)
        }
      } finally {
        setCargando(false)
      }
    }
    cargar()
  }, [user.uid])

  const handleGuardar = async () => {
    if (!campeon || !subcampeon || !goleador) return
    if (campeon === subcampeon) return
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
      <header className="page-header-bar" style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><Star size={20} color="#f0883e" /> Bonus</h1>
      </header>
      <main className="page-main-content" style={styles.main}>
        <div style={styles.card}>
          {cerrado ? (
            <div style={{ ...styles.alertCerrado, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={14} /> El bonus está cerrado. Ya no se pueden modificar estas predicciones.
            </div>
          ) : (
            <p style={styles.hint}>Estas predicciones se cierran 5 minutos antes del primer partido del Mundial. Una vez cerradas no se pueden cambiar.</p>
          )}

          {cargando ? (
            <p style={{ color: '#8b949e', textAlign: 'center' }}>Cargando...</p>
          ) : (
            <>
              <Field label={<><Medal size={13} color="#f0883e" style={{ flexShrink: 0 }} /> Campeón (+10 pts)</>} value={campeon} onChange={setCampeon} options={SELECCIONES} disabled={guardado || cerrado} />
              <Field label={<><Medal size={13} color="#8b949e" style={{ flexShrink: 0 }} /> Subcampeón (+5 pts)</>} value={subcampeon} onChange={setSubcampeon} options={SELECCIONES.filter(s => s !== campeon)} disabled={guardado || cerrado} />
              <Field label={<><CircleDot size={13} color="#58a6ff" style={{ flexShrink: 0 }} /> Goleador del torneo (+5 pts)</>} value={goleador} onChange={setGoleador} options={GOLEADORES} disabled={guardado || cerrado} />

              {!cerrado && !guardado && (
                <button style={styles.btn} onClick={handleGuardar} disabled={loading || !campeon || !subcampeon || !goleador}>
                  <Save size={16} /> {loading ? 'Guardando...' : 'Guardar Bonus'}
                </button>
              )}
              {guardado && (
                <p style={{ ...styles.success, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                <CheckCircle size={14} color="#3fb950" /> Bonus guardado{cerrado ? '' : ' — puedes editarlo hasta que empiece el Mundial'}
              </p>
              )}
              {!cerrado && guardado && (
                <button style={{ ...styles.btn, background: '#444', marginTop: 8 }} onClick={() => setGuardado(false)}>
                  <Edit2 size={14} /> Editar
                </button>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  )
}

function Field({ label, value, onChange, options, isText, disabled }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: 6 }}>{label}</label>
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
  main: { padding: '20px 16px' },
  card: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: '22px 18px', maxWidth: 480, margin: '0 auto' },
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
  alertCerrado: { background: '#2d1b1b', border: '1px solid #f85149', borderRadius: 8, padding: '14px 16px', color: '#f85149', fontSize: 14, marginBottom: 20 },
}
