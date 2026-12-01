import { Routes, Route } from 'react-router-dom'

import Navbar from './components/Navbar'
import ChatAssistant from './components/ChatAssistant'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import UserDashboard from './pages/UserDashboard'
import RepairerDashboard from './pages/RepairerDashboard'
import UserProfile from './pages/UserProfile'
import RepairerProfile from './pages/RepairerProfile'
import RepairerDirectory from './pages/RepairerDirectory'
import RepairerPublicProfile from './pages/RepairerPublicProfile'
import FAQ from './pages/FAQ'
import Reboot from './pages/Reboot'
import MyDevices from './pages/MyDevices'
import AdminDashboard from './pages/AdminDashboard'
import AdminSettings from './pages/AdminSettings'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import ProtectedRoute from './components/ProtectedRoute'


function App() {

  return (
    <>
      <Navbar />

      <Routes>

        {/* homepage */}
        <Route path="/" element={<Home />} />

        {/* repairer directory */}
        <Route
          path="/repairers"
          element={<RepairerDirectory />}
        />

        {/* FAQ and about */}
        <Route path="/faq" element={<FAQ />} />

        {/* public repairer profile */}
        <Route
          path="/repairers/:id"
          element={<RepairerPublicProfile />}
        />

        {/* Reboot marketplace */}
        <Route
          path="/reboot"
          element={<Reboot />}
        />

        {/* authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* password reset */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* user dashboard */}
        <Route
          path="/user-dashboard"
          element={
            <ProtectedRoute requiredRole="user">
              <UserDashboard />
            </ProtectedRoute>
          }
        />

        {/* user profile */}
        <Route
          path="/user-profile"
          element={
            <ProtectedRoute requiredRole="user">
              <UserProfile />
            </ProtectedRoute>
          }
        />

        {/* user's registered devices and DeviceDNA */}
        <Route
          path="/my-devices"
          element={
            <ProtectedRoute requiredRole="user">
              <MyDevices />
            </ProtectedRoute>
          }
        />

        {/* repairer dashboard */}
        <Route
          path="/repairer-dashboard"
          element={
            <ProtectedRoute requiredRole="repairer">
              <RepairerDashboard />
            </ProtectedRoute>
          }
        />

        {/* repairer profile */}
        <Route
          path="/repairer-profile"
          element={
            <ProtectedRoute requiredRole="repairer">
              <RepairerProfile />
            </ProtectedRoute>
          }
        />

        {/* admin repairer verification */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* admin settings */}
        <Route
          path="/admin-settings"
          element={
            <ProtectedRoute requiredRole="admin">
              <AdminSettings />
            </ProtectedRoute>
          }
        />

      </Routes>

      {/* Fixie chat helper, shown on every page */}
      <ChatAssistant />
    </>
  )
}

export default App
