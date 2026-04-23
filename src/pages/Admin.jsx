import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Shield, Trophy, CheckCircle, AlertCircle } from 'lucide-react'
import {
  doc, getDoc, setDoc, getDocs, collection, updateDoc, increment
} from 'firebase/firestore'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'
import { SELECCIONES, GOLEADORES } from '../data/bonusData'

const ADMIN_EMAILS = ['buitragos731@gmail.com', 'jhon.fuquene101@gmail.com']

export default function Admin() {
  const { user } = useAuth()
  const [campeon, setCampeon] = useState('')
  const [subcampeon, setSubcampeon] = useState('')
  const [goleador, setGoleador] = useState('')
  const [resultadoGuardado, setResultadoGuardado] = useState(false)
  const [calculando, setCalculando] = useState(false)
  const [mensaje, setMensaje] = useState(null)
  const [yaCalculado, setYaCalculado] = useState(false)
  const isAdmin = user && ADMIN_EMAILS.includes(user.email)

  useEffect(() => {
    if (!isAdmin) return
    // Cargar resultados guardados
    getDoc(doc(db, 'config', 'resultados_bonus')).then(snap => {
      if (snap.exists()) {
        const data = snap.data()
        setCampeon(data.campeon || '')
        setSubcampeon(data.subcampeon || '')
        setGoleador(data.goleador || '')
        setResultadoGuardado(true)
        setYaCalculado(data.puntosCalculados || false)
      }
    })
  }, [isAdmin])

  // Redirigir si no es admin (después de los hooks)
  if (!isAdmin) return <Navigate to="/" replace />

  const handleGuardarResultados = async () => {
    if (!campeon || !subcampeon || !goleador) return
    await setDoc(doc(db, 'config', 'resultados_bonus'), {
      campeon, subcampeon, goleador, puntosCalculados: false
    })
    setResultadoGuardado(true)
    setMensaje({ tipo: 'ok', texto: '✅ Resultados guardados correctamente.' })
    setTimeout(() => setMensaje(null), 3000)
  }

  const handleCalcularPuntos = async () => {
    if (!campeon || !subcampeon || !goleador) return
    if (!window.confirm('¿Confirmas calcular y sumar puntos bonus a todos los participantes? Esta acción no se puede deshacer.')) return

    setCalculando(true)
    setMensaje(null)
    try {
      const bonusSnap = await getDocs(collection(db, 'bonus'))
      let actualizados = 0

      for (const bonusDoc of bonusSnap.docs) {
        const b = bonusDoc.data()
        let puntosBonus = 0
        if (b.campeon === campeon) puntosBonus += 10
        if (b.subcampeon === subcampeon) puntosBonus += 5
        if (b.goleador === goleador) puntosBonus += 5

        if (puntosBonus > 0) {
          const userRef = doc(db, 'usuarios', b.uid)
          const userSnap = await getDoc(userRef)
          if (userSnap.exists()) {
            await updateDoc(userRef, {
              puntos: increment(puntosBonus),
              puntosBonus: puntosBonus,
            })
            actualizados++
          }
        }
      }

      // Marcar como calculado para no repetir
      await setDoc(doc(db, 'config', 'resultados_bonus'), {
        campeon, subcampeon, goleador, puntosCalculados: true
      })
      setYaCalculado(true)
      setMensaje({ tipo: 'ok', texto: `✅ Puntos sumados. ${actualizados} participante(s) acertaron al menos uno.` })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: '❌ Error: ' + e.message })
    } finally {
      setCalculando(false)
    }
  }

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><Shield size={20} color="#58a6ff" /> Panel Admin</h1>
      </header>

      <main style={styles.main}>
        {/* Resultados reales */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}><Trophy size={18} color="#f0883e" /> Resultados reales del torneo</h2>
          <p style={styles.hint}>Ingresa los resultados finales para calcular los puntos bonus.</p>

          <div style={styles.field}>
            <label style={styles.label}>🥇 Campeón del mundo</label>
            <select style={styles.input} value={campeon} onChange={e => setCampeon(e.target.value)} disabled={yaCalculado}>
              <option value="">Seleccionar...</option>
              {SELECCIONES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>🥈 Subcampeón</label>
            <select style={styles.input} value={subcampeon} onChange={e => setSubcampeon(e.target.value)} disabled={yaCalculado}>
              <option value="">Seleccionar...</option>
              {SELECCIONES.filter(s => s !== campeon).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={styles.field}>
            <label style={styles.label}>⚽ Goleador del torneo</label>
            <select style={styles.input} value={goleador} onChange={e => setGoleador(e.target.value)} disabled={yaCalculado}>
              <option value="">Seleccionar...</option>
              {GOLEADORES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>

          {!yaCalculado && (
            <button
              style={styles.btnGuardar}
              onClick={handleGuardarResultados}
              disabled={!campeon || !subcampeon || !goleador}
            >
              Guardar resultados
            </button>
          )}
        </div>

        {/* Calcular puntos */}
        {resultadoGuardado && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}><CheckCircle size={18} color="#3fb950" /> Calcular puntos bonus</h2>

            {yaCalculado ? (
              <div style={styles.alertOk}>
                ✅ Los puntos bonus ya fueron calculados y sumados al ranking.
              </div>
            ) : (
              <>
                <div style={styles.resumenBox}>
                  <p style={styles.resumenItem}><strong>Campeón:</strong> {campeon}</p>
                  <p style={styles.resumenItem}><strong>Subcampeón:</strong> {subcampeon}</p>
                  <p style={styles.resumenItem}><strong>Goleador:</strong> {goleador}</p>
                </div>
                <p style={styles.hintWarning}>
                  <AlertCircle size={14} /> Esta acción es irreversible. Solo hacer una vez al final del torneo.
                </p>
                <button
                  style={styles.btnCalcular}
                  onClick={handleCalcularPuntos}
                  disabled={calculando}
                >
                  {calculando ? 'Calculando...' : '⚡ Calcular y sumar puntos bonus'}
                </button>
              </>
            )}
          </div>
        )}

        {/* Mensaje de feedback */}
        {mensaje && (
          <div style={mensaje.tipo === 'ok' ? styles.alertOk : styles.alertError}>
            {mensaje.texto}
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
  main: { padding: 24, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 520, margin: '0 auto' },
  card: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: 28 },
  cardTitle: { display: 'flex', alignItems: 'center', gap: 8, color: '#e6edf3', fontSize: 16, fontWeight: 600, marginBottom: 12 },
  hint: { color: '#8b949e', fontSize: 13, marginBottom: 20 },
  hintWarning: { display: 'flex', alignItems: 'center', gap: 6, color: '#d29922', fontSize: 13, marginBottom: 16 },
  field: { marginBottom: 18 },
  label: { display: 'block', color: '#e6edf3', fontSize: 14, fontWeight: 600, marginBottom: 6 },
  input: {
    width: '100%', padding: '10px 12px', background: '#0d1117', border: '1px solid #30363d',
    borderRadius: 8, color: '#e6edf3', fontSize: 14, boxSizing: 'border-box',
  },
  btnGuardar: {
    width: '100%', padding: 12, background: '#238636', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer', marginTop: 4,
  },
  btnCalcular: {
    width: '100%', padding: 12, background: '#f0883e', color: '#0d1117',
    border: 'none', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer',
  },
  resumenBox: { background: '#0d1117', borderRadius: 8, padding: '14px 16px', marginBottom: 16 },
  resumenItem: { color: '#e6edf3', fontSize: 14, margin: '4px 0' },
  alertOk: { background: '#0f2b1a', border: '1px solid #238636', borderRadius: 8, padding: '14px 16px', color: '#3fb950', fontSize: 14 },
  alertError: { background: '#2d1b1b', border: '1px solid #f85149', borderRadius: 8, padding: '14px 16px', color: '#f85149', fontSize: 14 },
}
