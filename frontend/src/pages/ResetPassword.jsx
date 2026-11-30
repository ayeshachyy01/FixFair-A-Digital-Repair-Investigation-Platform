import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert
} from '@mui/material'


function ResetPassword() {

  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)


  const handleSubmit = async (event) => {

    event.preventDefault()

    setMessage('')

    if (password.length < 8) {
      setError(true)
      setMessage('Password must be at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError(true)
      setMessage('Passwords do not match.')
      return
    }

    setLoading(true)

    try {

      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ token, password })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(true)
        setMessage(data.message)
        return
      }

      setError(false)
      setMessage(data.message)
      setDone(true)

    } catch (err) {

      setError(true)
      setMessage('Unable to connect to the server.')

    } finally {

      setLoading(false)

    }
  }


  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>

      <Paper
        elevation={3}
        sx={{
          p: { xs: 3, sm: 5 },
          borderRadius: 4
        }}
      >

        <Box textAlign="center" mb={4}>

          <Typography variant="h4" fontWeight={800} color="primary.dark">
            Reset Password
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Choose a new password for your FixFair account.
          </Typography>

        </Box>


        {!token ? (

          <Alert severity="error">
            This password reset link is invalid. Please request a new one.
          </Alert>

        ) : (

          <Box component="form" onSubmit={handleSubmit}>

            <TextField
              fullWidth
              label="New Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              margin="normal"
              disabled={done}
              required
            />

            <TextField
              fullWidth
              label="Confirm New Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              margin="normal"
              disabled={done}
              required
            />

            {message && (
              <Alert severity={error ? 'error' : 'success'} sx={{ mt: 2 }}>
                {message}
              </Alert>
            )}

            {!done && (

              <Button
                fullWidth
                type="submit"
                variant="contained"
                size="large"
                disabled={loading}
                sx={{ mt: 3, py: 1.4, borderRadius: 3 }}
              >
                {loading ? 'Saving...' : 'Reset Password'}
              </Button>

            )}

          </Box>

        )}


        <Typography textAlign="center" mt={3}>

          <Box
            component={Link}
            to={done ? '/login' : '/forgot-password'}
            sx={{
              color: 'primary.main',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            {done ? 'Go to Login' : 'Request a new link'}
          </Box>

        </Typography>

      </Paper>

    </Container>
  )
}

export default ResetPassword
