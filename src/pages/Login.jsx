import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Login() {
  const { user, loginWithGoogle } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (user) navigate('/', { replace: true })
  }, [user, navigate])

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.title}>🏆 Polla Mundialista</h1>
        <p style={styles.subtitle}>Mundial 2026 · USA · México · Canadá</p>
        <button style={styles.button} onClick={loginWithGoogle}>
          <img
            src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
            alt="Google"
            style={{ width: 20, marginRight: 10 }}
          />
          Entrar con Google
        </button>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #0d1117 0%, #1a2a1a 100%)',
  },
  card: {
    background: '#161b22',
    borderRadius: 16,
    padding: '48px 40px',
    textAlign: 'center',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
    maxWidth: 400,
    width: '90%',
  },
  title: {
    fontSize: 32,
    fontWeight: 700,
    marginBottom: 8,
    color: '#e6edf3',
  },
  subtitle: {
    color: '#8b949e',
    marginBottom: 32,
    fontSize: 14,
  },
  button: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    padding: '12px 24px',
    background: '#fff',
    color: '#1a1a1a',
    border: 'none',
    borderRadius: 8,
    fontSize: 15,
    fontWeight: 600,
    cursor: 'pointer',
  },
}
