import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'

import {
  Box,
  CircularProgress,
  Typography
} from '@mui/material'


function ProtectedRoute({ children, requiredRole }) {

  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {

    const checkLogin = async () => {

      try {
        const response = await fetch('/api/me', {
          credentials: 'include'
        })

        if (!response.ok) {
          setUser(null)
          return
        }

        const data = await response.json()
        setUser(data.user)

      } catch (error) {
        setUser(null)

      } finally {
        setLoading(false)
      }
    }

    checkLogin()

  }, [])


  // show loading while checking the session
  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          gap: 2
        }}
      >
        <CircularProgress />
        <Typography color="text.secondary">
          Checking your account...
        </Typography>
      </Box>
    )
  }


  // redirect if nobody is logged in
  if (!user) {
    return <Navigate to="/login" replace />
  }


  // redirect if the account has the wrong role
  if (user.role !== requiredRole) {

    if (user.role === 'repairer') {
      return <Navigate to="/repairer-dashboard" replace />
    }

    if (user.role === 'admin') {
      return <Navigate to="/admin" replace />
    }

    return <Navigate to="/user-dashboard" replace />
  }


  // show the dashboard if access is allowed
  return children
}


export default ProtectedRoute
