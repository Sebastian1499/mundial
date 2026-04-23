import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import PrivateRoute from './components/PrivateRoute'
import Login from './pages/Login'
import Home from './pages/Home'
import Partidos from './pages/Partidos'
import Pronosticos from './pages/Pronosticos'
import Ranking from './pages/Ranking'
import Bonus from './pages/Bonus'
import Admin from './pages/Admin'

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/"            element={<PrivateRoute><Home /></PrivateRoute>} />
        <Route path="/partidos"    element={<PrivateRoute><Partidos /></PrivateRoute>} />
        <Route path="/pronosticos" element={<PrivateRoute><Pronosticos /></PrivateRoute>} />
        <Route path="/ranking"     element={<PrivateRoute><Ranking /></PrivateRoute>} />
        <Route path="/bonus"       element={<PrivateRoute><Bonus /></PrivateRoute>} />
        <Route path="/admin"       element={<PrivateRoute><Admin /></PrivateRoute>} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}

export default App
