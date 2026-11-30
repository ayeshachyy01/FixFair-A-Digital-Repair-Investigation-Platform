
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
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  IconButton
} from '@mui/material'

import CloseIcon from '@mui/icons-material/Close'

function Register() {
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('user')

  const [message, setMessage] = useState('')
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleRegister = async (event) => {
    event.preventDefault()

    setMessage('')
    setLoading(true)

    try {
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
          role
        })
      })

      const data = await response.json()

      if (!response.ok) {
        setError(true)
        setMessage(data.message)
        return
      }

      setError(false)
      setMessage(data.message)

      // clear the form after successful registration
      setFullName('')
      setEmail('')
      setPassword('')
      setRole('user')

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
        {/* close registration panel */}
        <IconButton
          onClick={() => navigate('/')}
          aria-label="Close registration"
          sx={{
            position: 'absolute',
            top: 12,
            right: 12,
            color: 'text.secondary'
          }}
        >
          <CloseIcon />
        </IconButton>

        <Box textAlign="center" mb={4}>
          <Typography
            variant="h4"
            fontWeight={800}
            color="primary.dark"
          >
            Join FixFair
          </Typography>

          <Typography color="text.secondary" mt={1}>
            Create your FixFair account
          </Typography>
        </Box>

        <Box component="form" onSubmit={handleRegister}>
          <TextField
            fullWidth
            label="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            margin="normal"
            required
          />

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
            inputProps={{ minLength: 8 }}
            helperText="Password must be at least 8 characters."
          />

          <FormControl fullWidth margin="normal">
            <InputLabel>Account Type</InputLabel>

            <Select
              value={role}
              label="Account Type"
              onChange={(e) => setRole(e.target.value)}
            >
              <MenuItem value="user">Customer </MenuItem>
              <MenuItem value="repairer">Repairer </MenuItem>
            </Select>
          </FormControl>

          {role === 'repairer' && (
            <Alert severity="info" sx={{ mt: 1 }}>
              Repairer accounts are reviewed by an admin. You can see
              customer requests once your account is approved.
            </Alert>
          )}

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
            sx={{
              mt: 3,
              py: 1.4,
              borderRadius: 3
            }}
          >
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
        </Box>

        <Typography textAlign="center" mt={3}>
          Already have an account?{' '}
          <Box
            component={Link}
            to="/login"
            sx={{
              color: 'primary.main',
              fontWeight: 600,
              textDecoration: 'none'
            }}
          >
            Login
          </Box>
        </Typography>
      </Paper>
    </Container>
  )
}

export default Register
