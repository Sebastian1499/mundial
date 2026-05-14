import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { sendPasswordResetEmail } from 'firebase/auth'
import { auth } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'

export default function Login() {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resetMsg, setResetMsg] = useState(null)

  const handleReset = async () => {
    if (!email) { setError('Ingresa tu email primero.'); return }
    try {
      await sendPasswordResetEmail(auth, email)
      setResetMsg('Te enviamos un correo para restablecer tu contraseña.')
      setError('')
    } catch {
      setError('No encontramos una cuenta con ese email.')
    }
  }

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (mode === 'register' && nombre.trim().length < 2) {
      setError('Ingresá tu nombre (mínimo 2 caracteres).')
      return
    }
    setLoading(true)
    try {
      if (mode === 'login') {
        await login(email, password)
      } else {
        await register(email, password, nombre.trim())
      }
    } catch (err) {
      const msgs = {
        'auth/invalid-credential': 'Email o contraseña incorrectos.',
        'auth/user-not-found': 'No existe una cuenta con ese email.',
        'auth/wrong-password': 'Contraseña incorrecta.',
        'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
        'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
        'auth/invalid-email': 'El email no es válido.',
      }
      setError(msgs[err.code] || 'Ocurrió un error. Intentá de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  const toggle = () => { setMode(m => m === 'login' ? 'register' : 'login'); setError('') }

  return (
    <div style={styles.container}>
      <div className="login-card" style={styles.card}>
        <h1 style={styles.title}>🏆 Polla Mundialista</h1>
        <p style={styles.subtitle}>Mundial 2026 · USA · México · Canadá</p>

        {/* Tabs */}
        <div style={styles.tabs}>
          <button style={{ ...styles.tab, ...(mode === 'login' ? styles.tabActive : {}) }}
            onClick={() => { setMode('login'); setError('') }}>
            Ingresar
          </button>
          <button style={{ ...styles.tab, ...(mode === 'register' ? styles.tabActive : {}) }}
            onClick={() => { setMode('register'); setError('') }}>
            Registrarse
          </button>
        </div>

        <form onSubmit={handleSubmit} style={styles.form}>
          {mode === 'register' && (
            <input
              style={styles.input}
              type="text"
              placeholder="Tu nombre"
              value={nombre}
              onChange={e => setNombre(e.target.value)}
              required
              autoComplete="name"
            />
          )}
          <input
            style={styles.input}
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <input
            style={styles.input}
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            minLength={6}
          />

          {error && <p style={styles.error}>{error}</p>}
          {resetMsg && <p style={styles.resetOk}>{resetMsg}</p>}

          <button style={styles.button} type="submit" disabled={loading}>
            {loading ? 'Cargando...' : mode === 'login' ? 'Ingresar' : 'Crear cuenta'}
          </button>

          {mode === 'login' && (
            <button type="button" style={styles.forgotBtn} onClick={handleReset}>
              ¿Olvidaste tu contraseña?
            </button>
          )}
        </form>


      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(135deg, #0d1117 0%, #1a2a1a 100%)',
  },
  card: {
    background: '#161b22', borderRadius: 16, padding: '48px 40px',
    textAlign: 'center', boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    maxWidth: 400, width: '90%',
  },
  title: { fontSize: 32, fontWeight: 700, marginBottom: 8, color: '#e6edf3' },
  subtitle: { color: '#8b949e', marginBottom: 28, fontSize: 14 },
  tabs: {
    display: 'flex', background: '#0d1117', borderRadius: 8,
    padding: 4, marginBottom: 24, gap: 4,
  },
  tab: {
    flex: 1, padding: '8px 0', border: 'none', borderRadius: 6,
    background: 'transparent', color: '#8b949e', fontSize: 14,
    fontWeight: 500, cursor: 'pointer',
  },
  tabActive: { background: '#21262d', color: '#e6edf3', fontWeight: 600 },
  form: { display: 'flex', flexDirection: 'column', gap: 12, textAlign: 'left' },
  input: {
    padding: '11px 14px', background: '#0d1117', border: '1px solid #30363d',
    borderRadius: 8, color: '#e6edf3', fontSize: 14, outline: 'none',
  },
  error: { color: '#f85149', fontSize: 13, margin: '4px 0 0' },
  resetOk: { color: '#3fb950', fontSize: 13, margin: '4px 0 0' },
  button: {
    padding: '12px 24px', background: '#238636', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 600,
    cursor: 'pointer', marginTop: 4,
  },
  forgotBtn: {
    background: 'none', border: 'none', color: '#8b949e', fontSize: 12,
    cursor: 'pointer', textAlign: 'center', textDecoration: 'underline', padding: 0,
  },
  toggleText: { color: '#8b949e', fontSize: 13, marginTop: 20 },
  link: { color: '#388bfd', cursor: 'pointer', textDecoration: 'underline' },
}
