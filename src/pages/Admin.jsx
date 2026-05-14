import { useState, useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Shield, Trophy, CheckCircle, AlertCircle, Medal, Globe, Plus, RefreshCw, AlertTriangle, Zap, CircleDot, Pencil } from 'lucide-react'
import {
  doc, getDoc, setDoc, getDocs, collection, updateDoc, increment,
  writeBatch, deleteDoc, query, where,
} from 'firebase/firestore'
import { calcularPuntos } from '../utils/scoring'
import { db } from '../firebase/firebase'
import { useAuth } from '../context/useAuth'
import { SELECCIONES, GOLEADORES } from '../data/bonusData'
import { PARTIDOS_MUNDIAL } from '../data/partidosMundial'

const ADMIN_EMAILS = ['buitragos731@gmail.com', 'jhon.fuquene101@gmail.com']

// Convierte una fecha UTC a fecha y hora en hora Colombia (UTC-5)
const utcToCol = (utcDate) => {
  const d = new Date(utcDate)
  return {
    fecha: d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' }),
    hora: d.toLocaleTimeString('en-GB', { timeZone: 'America/Bogota', hour: '2-digit', minute: '2-digit' }),
  }
}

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

  const [realStatus, setRealStatus] = useState(null)
  const [resetStatus, setResetStatus] = useState(null)
  const [nuevoPartido, setNuevoPartido] = useState({ homeTeam: '', awayTeam: '', fecha: '', hora: '', fase: '' })
  const [agregandoPartido, setAgregandoPartido] = useState(false)
  const [partidosPrueba, setPartidosPrueba] = useState([])
  const [cargandoPartidos, setCargandoPartidos] = useState(false)
  const [simInputs, setSimInputs] = useState({})
  const [simulando, setSimulando] = useState({})
  const [simMsg, setSimMsg] = useState({})
  const [editingMatchId, setEditingMatchId] = useState(null)
  const [editFields, setEditFields] = useState({ fecha: '', hora: '', status: '' })

  const cargarListaPartidos = async () => {
    setCargandoPartidos(true)
    const snap = await getDocs(collection(db, 'partidos'))
    setPartidosPrueba(
      snap.docs.map(d => ({ id: d.id, ...d.data() }))
        .sort((a, b) => a.utcDate.localeCompare(b.utcDate))
    )
    setCargandoPartidos(false)
  }

  useEffect(() => {
    if (isAdmin) cargarListaPartidos()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin])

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
    setMensaje({ tipo: 'ok', texto: 'Resultados guardados correctamente.' })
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
      setMensaje({ tipo: 'ok', texto: `Puntos sumados. ${actualizados} participante(s) acertaron al menos uno.` })
    } catch (e) {
      setMensaje({ tipo: 'error', texto: 'Error: ' + e.message })
    } finally {
      setCalculando(false)
    }
  }

  const handleCargarReales = async () => {
    if (!window.confirm(`¿Cargar los ${PARTIDOS_MUNDIAL.length} partidos de fase de grupos? Si ya existen se sobreescriben.`)) return
    setRealStatus({ tipo: 'loading', texto: 'Cargando partidos reales...' })
    try {
      // Firestore batch solo soporta 500 ops, dividimos en chunks
      const CHUNK = 490
      for (let i = 0; i < PARTIDOS_MUNDIAL.length; i += CHUNK) {
        const chunk = PARTIDOS_MUNDIAL.slice(i, i + CHUNK)
        const batch = writeBatch(db)
        chunk.forEach(p => batch.set(doc(db, 'partidos', p.id), p))
        await batch.commit()
      }
      setRealStatus({ tipo: 'ok', texto: `${PARTIDOS_MUNDIAL.length} partidos cargados.` })
      cargarListaPartidos()
    } catch (e) {
      setRealStatus({ tipo: 'error', texto: 'Error: ' + e.message })
    }
  }

  const handleBorrarReales = async () => {
    if (!window.confirm('¿Borrar TODOS los partidos reales (wc_*)? Los pronósticos no se borran pero quedarán huérfanos.')) return
    setRealStatus({ tipo: 'loading', texto: 'Borrando...' })
    try {
      const batch = writeBatch(db)
      partidosPrueba
        .filter(p => p.id.startsWith('wc_'))
        .forEach(p => batch.delete(doc(db, 'partidos', p.id)))
      await batch.commit()
      setRealStatus({ tipo: 'ok', texto: 'Partidos reales eliminados.' })
      cargarListaPartidos()
    } catch (e) {
      setRealStatus({ tipo: 'error', texto: 'Error: ' + e.message })
    }
  }

  const handleResetPuntos = async () => {
    if (!window.confirm('¿Resetear puntos y exactos de TODOS los usuarios a 0? Esto también borra todos los pronósticos. Irreversible.')) return
    setResetStatus({ tipo: 'loading', texto: 'Reseteando...' })
    try {
      const usersSnap = await getDocs(collection(db, 'usuarios'))
      const batchU = writeBatch(db)
      usersSnap.docs.forEach(d => batchU.update(d.ref, { puntos: 0, exactos: 0 }))
      await batchU.commit()

      const predsSnap = await getDocs(collection(db, 'pronosticos'))
      for (let i = 0; i < predsSnap.docs.length; i += 490) {
        const batch = writeBatch(db)
        predsSnap.docs.slice(i, i + 490).forEach(d => batch.delete(d.ref))
        await batch.commit()
      }
      setResetStatus({ tipo: 'ok', texto: `${usersSnap.docs.length} usuario(s) reseteados y ${predsSnap.docs.length} pronóstico(s) eliminados.` })
    } catch (e) {
      setResetStatus({ tipo: 'error', texto: 'Error: ' + e.message })
    }
  }

  const handleAgregarPartido = async () => {
    const { homeTeam, awayTeam, fecha, hora, fase } = nuevoPartido
    if (!homeTeam.trim() || !awayTeam.trim() || !fecha || !hora || !fase.trim()) {
      alert('Completa todos los campos.')
      return
    }
    // fecha = 'YYYY-MM-DD', hora = 'HH:MM' en hora colombiana (UTC-5)
    const utcDate = new Date(`${fecha}T${hora}:00-05:00`).toISOString()
    const id = `elim_${Date.now()}`
    setAgregandoPartido(true)
    try {
      await setDoc(doc(db, 'partidos', id), {
        id, matchId: id, homeTeam: homeTeam.trim(), awayTeam: awayTeam.trim(),
        utcDate, fase: fase.trim(), status: 'SCHEDULED',
        homeScore: null, awayScore: null, puntosCalculados: false,
      })
      setNuevoPartido({ homeTeam: '', awayTeam: '', fecha: '', hora: '', fase: '' })
      cargarListaPartidos()
    } catch (e) {
      alert('Error: ' + e.message)
    } finally {
      setAgregandoPartido(false)
    }
  }

  const handleSimular = async (matchId) => {
    const inp = simInputs[matchId] || {}
    const homeScore = parseInt(inp.home, 10)
    const awayScore = parseInt(inp.away, 10)
    if (isNaN(homeScore) || isNaN(awayScore)) return
    if (!window.confirm(`¿Finalizar partido ${matchId} con resultado ${homeScore}-${awayScore}? Esto calcula puntos a todos los que pronosticaron.`)) return

    setSimulando(s => ({ ...s, [matchId]: true }))
    setSimMsg(s => ({ ...s, [matchId]: null }))
    try {
      // 1. Marcar partido como FINISHED
      await updateDoc(doc(db, 'partidos', matchId), {
        status: 'FINISHED', homeScore, awayScore,
      })

      // 2. Buscar pronósticos de este partido (un solo filtro para evitar índice compuesto)
      const predsSnap = await getDocs(
        query(collection(db, 'pronosticos'), where('matchId', '==', matchId))
      )
      const pendientes = predsSnap.docs.filter(d => !d.data().calculado)

      if (pendientes.length > 0) {
        const batch = writeBatch(db)
        pendientes.forEach(predDoc => {
          const pred = predDoc.data()
          const puntos = calcularPuntos(pred.homeScore, pred.awayScore, homeScore, awayScore)
          batch.update(predDoc.ref, { puntos, calculado: true })
          const userRef = doc(db, 'usuarios', pred.uid)
          const userUpdate = { puntos: increment(puntos) }
          if (puntos === 3) userUpdate.exactos = increment(1)
          batch.set(userRef, userUpdate, { merge: true })
        })
        await batch.commit()
        setSimMsg(s => ({ ...s, [matchId]: { tipo: 'ok', texto: `${pendientes.length} pronóstico(s) calculados.` } }))
      } else {
        setSimMsg(s => ({ ...s, [matchId]: { tipo: 'ok', texto: 'Finalizado. No había pronósticos pendientes.' } }))
      }

      // 3. Marcar puntosCalculados
      await updateDoc(doc(db, 'partidos', matchId), { puntosCalculados: true })
      cargarListaPartidos()
    } catch (e) {
      setSimMsg(s => ({ ...s, [matchId]: { tipo: 'error', texto: e.message } }))
    } finally {
      setSimulando(s => ({ ...s, [matchId]: false }))
    }
  }

  const handleGuardarEdicion = async (matchId) => {
    const { fecha, hora, status } = editFields
    if (!fecha || !hora || !status) return
    const utcDate = new Date(`${fecha}T${hora}:00-05:00`).toISOString()
    try {
      await updateDoc(doc(db, 'partidos', matchId), { utcDate, status })
      setEditingMatchId(null)
      cargarListaPartidos()
    } catch (e) {
      alert('Error al guardar: ' + e.message)
    }
  }

  return (
    <div style={styles.container}>
      <header className="page-header-bar" style={styles.header}>
        <Link to="/" style={styles.back}><ArrowLeft size={18} /> Volver</Link>
        <h1 style={styles.title}><Shield size={20} color="#58a6ff" /> Panel Admin</h1>
      </header>

      <main className="page-main-content" style={styles.main}>
        {/* Resultados reales */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}><Trophy size={18} color="#f0883e" /> Resultados reales del torneo</h2>
          <p style={styles.hint}>Ingresa los resultados finales para calcular los puntos bonus.</p>

          <div style={styles.field}>
            <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: 6 }}><Medal size={14} color="#f0883e" /> Campeón del mundo</label>
            <select style={styles.input} value={campeon} onChange={e => setCampeon(e.target.value)} disabled={yaCalculado}>
              <option value="">Seleccionar...</option>
              {SELECCIONES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={styles.field}>
            <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: 6 }}><Medal size={14} color="#8b949e" /> Subcampeón</label>
            <select style={styles.input} value={subcampeon} onChange={e => setSubcampeon(e.target.value)} disabled={yaCalculado}>
              <option value="">Seleccionar...</option>
              {SELECCIONES.filter(s => s !== campeon).map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>

          <div style={styles.field}>
            <label style={{ ...styles.label, display: 'flex', alignItems: 'center', gap: 6 }}><CircleDot size={14} color="#58a6ff" /> Goleador del torneo</label>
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
              <div style={{ ...styles.alertOk, display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle size={14} /> Los puntos bonus ya fueron calculados y sumados al ranking.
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
                  {calculando ? 'Calculando...' : <><Zap size={14} /> Calcular y sumar puntos bonus</>}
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

        {/* ── PARTIDOS REALES FASE DE GRUPOS ── */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}><Globe size={18} color="#3fb950" /> Partidos reales · Fase de grupos</h2>
          <p style={styles.hint}>Carga los 72 partidos del Mundial con sus fechas y horas reales. Solo se hace una vez.</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button style={styles.btnSeed} onClick={handleCargarReales}>
              Cargar 72 partidos reales
            </button>
            <button style={styles.btnBorrar} onClick={handleBorrarReales}
              disabled={!partidosPrueba.some(p => p.id.startsWith('wc_'))}>
              Borrar reales
            </button>
            <button style={styles.btnRefresh} onClick={cargarListaPartidos} disabled={cargandoPartidos}><RefreshCw size={14} /></button>
          </div>
          {realStatus && (
            <div style={{ ...(realStatus.tipo === 'ok' ? styles.alertOk : realStatus.tipo === 'error' ? styles.alertError : styles.alertInfo), marginTop: 12 }}>
              {realStatus.texto}
            </div>
          )}
        </div>

        {/* ── AGREGAR PARTIDO FASE ELIMINATORIA ── */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}><Plus size={18} color="#58a6ff" /> Agregar partido eliminatorio</h2>
          <p style={styles.hint}>Úsalo para octavos, cuartos, semis y final cuando se conozcan los cruces.</p>
          <div style={styles.field}>
            <label style={styles.label}>Local</label>
            <input style={styles.input} placeholder="Ej: Brasil" value={nuevoPartido.homeTeam}
              onChange={e => setNuevoPartido(p => ({ ...p, homeTeam: e.target.value }))} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Visitante</label>
            <input style={styles.input} placeholder="Ej: Argentina" value={nuevoPartido.awayTeam}
              onChange={e => setNuevoPartido(p => ({ ...p, awayTeam: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Fecha</label>
              <input type="date" style={styles.input} value={nuevoPartido.fecha}
                onChange={e => setNuevoPartido(p => ({ ...p, fecha: e.target.value }))} />
            </div>
            <div style={{ ...styles.field, flex: 1 }}>
              <label style={styles.label}>Hora (COL)</label>
              <input type="time" style={styles.input} value={nuevoPartido.hora}
                onChange={e => setNuevoPartido(p => ({ ...p, hora: e.target.value }))} />
            </div>
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Fase</label>
            <select style={styles.input} value={nuevoPartido.fase}
              onChange={e => setNuevoPartido(p => ({ ...p, fase: e.target.value }))}>
              <option value="">Seleccionar...</option>
              <option value="Octavos de Final">Octavos de Final</option>
              <option value="Cuartos de Final">Cuartos de Final</option>
              <option value="Semifinal">Semifinal</option>
              <option value="Tercer puesto">Tercer puesto</option>
              <option value="Final">Final</option>
            </select>
          </div>
          <button style={styles.btnGuardar} onClick={handleAgregarPartido} disabled={agregandoPartido}>
            {agregandoPartido ? 'Guardando...' : 'Agregar partido'}
          </button>
        </div>

        {/* ── RESET PUNTOS ── */}
        <div style={styles.card}>
          <h2 style={styles.cardTitle}><RefreshCw size={18} color="#f85149" /> Reset de puntos y pronósticos</h2>
          <p style={styles.hint}>Pone todos los puntos a 0 y borra los pronósticos. Úsalo solo para reiniciar antes del torneo real.</p>
          <button style={{ ...styles.btnBorrar, width: '100%', padding: 12, fontSize: 14 }} onClick={handleResetPuntos}>
            <AlertTriangle size={14} /> Resetear todo
          </button>
          {resetStatus && (
            <div style={{ ...(resetStatus.tipo === 'ok' ? styles.alertOk : resetStatus.tipo === 'error' ? styles.alertError : styles.alertInfo), marginTop: 12 }}>
              {resetStatus.texto}
            </div>
          )}
        </div>

        {/* ── SECCIÓN SIMULAR RESULTADOS ── */}
        {partidosPrueba.length > 0 && (
          <div style={styles.card}>
            <h2 style={styles.cardTitle}><CircleDot size={18} color="#3fb950" /> Simular resultados</h2>
            <p style={styles.hint}>Pon el marcador final de un partido y calcula puntos automáticamente.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {partidosPrueba
                .filter(p => p.status !== 'FINISHED' || !p.puntosCalculados)
                .map(p => {
                  const inp = simInputs[p.id] || {}
                  const msg = simMsg[p.id]
                  const done = p.status === 'FINISHED' && p.puntosCalculados
                  return (
                    <div key={p.id} style={styles.matchSimRow}>
                      <div style={styles.matchSimTeams}>
                        <span style={styles.matchSimName}>{p.homeTeam}</span>
                        <span style={{ color: '#8b949e', fontSize: 12 }}>vs</span>
                        <span style={styles.matchSimName}>{p.awayTeam}</span>
                      </div>
                      <div style={styles.matchSimMeta}>
                        <span style={{ color: '#8b949e', fontSize: 11 }}>{p.fase}</span>
                        <span style={{
                          fontSize: 11, fontWeight: 700,
                          color: p.status === 'FINISHED' ? '#3fb950' : p.status === 'CANCELLED' ? '#f85149' : p.status === 'IN_PLAY' ? '#f85149' : '#d29922'
                        }}>{p.status}</span>
                        <button style={styles.btnEditMatch} title="Editar fecha / estado"
                          onClick={() => {
                            const col = utcToCol(p.utcDate)
                            setEditFields({ fecha: col.fecha, hora: col.hora, status: p.status })
                            setEditingMatchId(editingMatchId === p.id ? null : p.id)
                          }}>
                          <Pencil size={11} />
                        </button>
                      </div>
                      {editingMatchId === p.id && (
                        <div style={styles.editMatchForm}>
                          <p style={{ color: '#8b949e', fontSize: 12, margin: '0 0 8px' }}>Corregir fecha/hora (hora Colombia) o estado del partido:</p>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                            <input type="date" style={{ ...styles.input, flex: 1, minWidth: 130, padding: '6px 8px' }}
                              value={editFields.fecha}
                              onChange={e => setEditFields(f => ({ ...f, fecha: e.target.value }))} />
                            <input type="time" style={{ ...styles.input, width: 100, padding: '6px 8px' }}
                              value={editFields.hora}
                              onChange={e => setEditFields(f => ({ ...f, hora: e.target.value }))} />
                            <select style={{ ...styles.input, flex: 1, minWidth: 130, padding: '6px 8px' }}
                              value={editFields.status}
                              onChange={e => setEditFields(f => ({ ...f, status: e.target.value }))}>
                              <option value="SCHEDULED">Programado (normal)</option>
                              <option value="POSTPONED">Postergado</option>
                              <option value="CANCELLED">Cancelado</option>
                            </select>
                          </div>
                          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                            <button style={styles.btnFinalizar} onClick={() => handleGuardarEdicion(p.id)}>Guardar</button>
                            <button style={{ ...styles.btnFinalizar, background: '#21262d', color: '#8b949e' }} onClick={() => setEditingMatchId(null)}>Cancelar</button>
                          </div>
                        </div>
                      )}
                      {done ? (
                        <div style={{ ...styles.alertOk, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle size={13} /> Calculado: {p.homeScore}-{p.awayScore}</div>
                      ) : (
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input type="number" min="0" max="20" placeholder="Local" style={styles.simInput}
                            value={inp.home ?? ''}
                            onChange={e => setSimInputs(s => ({ ...s, [p.id]: { ...s[p.id], home: e.target.value } }))} />
                          <span style={{ color: '#8b949e' }}>-</span>
                          <input type="number" min="0" max="20" placeholder="Visita" style={styles.simInput}
                            value={inp.away ?? ''}
                            onChange={e => setSimInputs(s => ({ ...s, [p.id]: { ...s[p.id], away: e.target.value } }))} />
                          <button style={styles.btnFinalizar}
                            onClick={() => handleSimular(p.id)}
                            disabled={simulando[p.id] || inp.home === undefined || inp.home === '' || inp.away === undefined || inp.away === ''}>
                            {simulando[p.id] ? '...' : 'Finalizar'}
                          </button>
                        </div>
                      )}
                      {msg && (
                        <div style={msg.tipo === 'ok' ? styles.alertOk : styles.alertError}>
                          {msg.texto}
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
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
  main: { padding: '20px 16px', display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 520, margin: '0 auto' },
  card: { background: '#161b22', border: '1px solid #30363d', borderRadius: 12, padding: '20px 16px' },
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
  alertInfo: { background: '#1a2533', border: '1px solid #388bfd', borderRadius: 8, padding: '14px 16px', color: '#8dc4ff', fontSize: 14 },
  btnSeed: {
    flex: 1, padding: '10px 12px', background: '#388bfd', color: '#fff',
    border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
  },
  btnBorrar: {
    padding: '10px 14px', background: '#2d1b1b', color: '#f85149',
    border: '1px solid #f85149', borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer',
  },
  btnRefresh: {
    padding: '10px 12px', background: '#21262d', color: '#e6edf3',
    border: '1px solid #30363d', borderRadius: 8, fontSize: 16, cursor: 'pointer',
  },
  matchSimRow: {
    background: '#0d1117', borderRadius: 8, padding: '12px 14px',
    display: 'flex', flexDirection: 'column', gap: 8,
  },
  matchSimTeams: { display: 'flex', alignItems: 'center', gap: 8 },
  matchSimName: { color: '#e6edf3', fontSize: 14, fontWeight: 500, flex: 1 },
  matchSimMeta: { display: 'flex', gap: 12 },
  simInput: {
    width: 60, padding: '7px 8px', textAlign: 'center', fontSize: 15, fontWeight: 700,
    background: '#161b22', border: '1px solid #388bfd', borderRadius: 6, color: '#e6edf3',
  },
  btnFinalizar: {
    padding: '7px 16px', background: '#238636', color: '#fff',
    border: 'none', borderRadius: 6, fontSize: 13, fontWeight: 700, cursor: 'pointer',
  },
  btnEditMatch: {
    background: 'none', border: 'none', color: '#484f58', cursor: 'pointer',
    padding: '2px 4px', display: 'flex', alignItems: 'center', marginLeft: 'auto',
    borderRadius: 4,
  },
  editMatchForm: {
    background: '#0d1117', border: '1px solid #388bfd44', borderRadius: 8,
    padding: '12px 14px',
  },
}
