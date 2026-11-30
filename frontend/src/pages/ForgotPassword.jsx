import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert
} from '@mui/material'


function ForgotPassword() {

  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)


  const handleSubmit = async (event) => {

    event.preventDefault()

    setMessage('')
    setLoading(true)

    try {

      const response = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(true)
        setMessage(data.message)
        return
      }

      setError(false)
      setMessage(data.message)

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
            Forgot Password
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Enter your account email and we'll send you a link
            to reset your password.
          </Typography>

        </Box>


        <Box component="form" onSubmit={handleSubmit}>

          <TextField
            fullWidth
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
          />

          {message && (
            <Alert severity={error ? 'error' : 'success'} sx={{ mt: 2 }}>
              {message}
            </Alert>
          )}

          <Button
            fullWidth
            type="submit"
            variant="contained"
            size="large"
            disabled={loading}
            sx={{ mt: 3, py: 1.4, borderRadius: 3 }}
          >
            {loading ? 'Sending...' : 'Send Reset Link'}
          </Button>

        </Box>


        <Typography textAlign="center" mt={3}>
          Remembered it?{' '}

          <Box
            component={Link}
            to="/login"
            sx={{
              color: 'primary.main',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            Back to Login
          </Box>
        </Typography>

      </Paper>

    </Container>
  )
}

export default ForgotPassword
