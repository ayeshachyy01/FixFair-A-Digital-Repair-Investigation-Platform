import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
  Alert,
  IconButton
} from '@mui/material'

import CloseIcon from '@mui/icons-material/Close'


function Login() {

  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)


  const handleLogin = async (event) => {

    event.preventDefault()

    setMessage('')
    setLoading(true)

    try {

      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(true)
        setMessage(data.message)
        return
      }

      setError(false)

 // redirect to the shared homepage after login
navigate('/')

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
          borderRadius: 4,
          position: 'relative'
        }}
      >

        {/* close button */}
        <IconButton
          onClick={() => navigate('/')}
          sx={{
            position: 'absolute',
            top: 12,
            right: 12
          }}
          aria-label="Close login"
        >
          <CloseIcon />
        </IconButton>


        <Box textAlign="center" mb={4}>

          <Typography variant="h4" fontWeight={800} color="primary.dark">
            Welcome Back
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Log in to your FixFair account
          </Typography>

        </Box>


        <Box component="form" onSubmit={handleLogin}>

          <TextField
            fullWidth
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            margin="normal"
            required
          />

          <TextField
            fullWidth
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            required
          />

          {/* forgot password link */}
          <Box textAlign="right" mt={0.5}>

            <Box
              component={Link}
              to="/forgot-password"
              sx={{
                color: 'primary.main',
                fontWeight: 600,
                fontSize: '0.9rem',
                textDecoration: 'none'
              }}
            >
              Forgot password?
            </Box>

          </Box>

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
            {loading ? 'Logging in...' : 'Login'}
          </Button>

        </Box>


        <Typography textAlign="center" mt={3}>
          Don't have an account?{' '}

          <Box
            component={Link}
            to="/register"
            sx={{
              color: 'primary.main',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            Register
          </Box>
        </Typography>

      </Paper>

    </Container>
  )
}

export default Login
