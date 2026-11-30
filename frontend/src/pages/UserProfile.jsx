
import { useEffect, useState } from 'react'

import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography
} from '@mui/material'

import ChangeEmailDialog from '../components/ChangeEmailDialog'

function UserProfile() {

  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    city: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [changingEmail, setChangingEmail] = useState(false)

  // Load profile information
  useEffect(() => {

    const fetchProfile = async () => {

      try {
        const response = await fetch('/api/profile', {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not load profile.')
        }

        setProfile(data)

      } catch (err) {
        setError(err.message)

      } finally {
        setLoading(false)
      }
    }

    fetchProfile()

  }, [])

  // Handle input changes
  const handleChange = (event) => {

    const { name, value } = event.target

    setProfile((previous) => ({
      ...previous,
      [name]: value
    }))

  }

  // Save profile information
  const handleSubmit = async (event) => {

    event.preventDefault()

    setSaving(true)
    setMessage('')
    setError('')

    try {

      const response = await fetch('/api/profile', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          full_name: profile.full_name,
          city: profile.city
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update profile.')
      }

      setEditing(false)
      setMessage('Your profile has been updated successfully.')

      setTimeout(() => {
        setMessage('')
      }, 3000)

    } catch (err) {
      setError(err.message)

    } finally {
      setSaving(false)
    }

  }

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
      >
        <CircularProgress />
      </Box>
    )
  }

  if (error && !profile.email) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    )
  }

  return (

    <Box
      sx={{
        maxWidth: '850px',
        mx: 'auto',
        px: 3,
        py: 5
      }}
    >

      {/* Page heading */}
      <Box sx={{ mb: 4 }}>

        <Typography variant="h4" fontWeight={700}>
          Personal Information
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Manage your account information and location.
        </Typography>

      </Box>

      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 4 },
          border: '1px solid #E8E1C3',
          borderRadius: 3
        }}
      >

        {/* User information */}
        <Stack
          direction="row"
          alignItems="center"
          spacing={2}
          sx={{ mb: 3 }}
        >

          <Avatar
            sx={{
              width: 76,
              height: 76,
              bgcolor: 'primary.main',
              fontSize: 28
            }}
          >
            {profile.full_name?.charAt(0)?.toUpperCase()}
          </Avatar>

          <Box>

            <Typography variant="h6" fontWeight={700}>
              {profile.full_name}
            </Typography>

            <Typography color="text.secondary">
              User Account
            </Typography>

          </Box>

        </Stack>

        <Divider sx={{ mb: 3 }} />

        {/* Success message */}
        {message && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {message}
          </Alert>
        )}

        {/* Error message */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {editing ? (

          /* EDIT PROFILE MODE */
          <Box component="form" onSubmit={handleSubmit}>

            <Stack spacing={3}>

              <Typography variant="h6" fontWeight={600}>
                Account Information
              </Typography>

              <TextField
                label="Full Name"
                name="full_name"
                value={profile.full_name || ''}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="Email Address"
                value={profile.email}
                fullWidth
                disabled
                helperText="Use Change email on your profile to update your email."
              />

              <Divider />

              <Typography variant="h6" fontWeight={600}>
                Location
              </Typography>

              <TextField
                label="City"
                name="city"
                value={profile.city || ''}
                onChange={handleChange}
                fullWidth
                placeholder="Enter your city"
              />

              <Stack
                direction="row"
                spacing={2}
                justifyContent="flex-end"
              >

                <Button
                  variant="outlined"
                  onClick={() => {
                    setEditing(false)
                    setError('')
                  }}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  variant="contained"
                  disabled={saving}
                  sx={{ px: 4 }}
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>

              </Stack>

            </Stack>

          </Box>

        ) : (

          /* PROFILE VIEW MODE */
          <Stack spacing={3}>

            <Typography variant="h6" fontWeight={600}>
              Account Information
            </Typography>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Full Name
              </Typography>
              <Typography fontWeight={500}>
                {profile.full_name || 'Not provided'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Email Address
              </Typography>
              <Typography fontWeight={500}>
                {profile.email || 'Not provided'}
              </Typography>
            </Box>

            <Divider />

            <Typography variant="h6" fontWeight={600}>
              Location
            </Typography>

            <Box>
              <Typography color="text.secondary" variant="body2">
                City
              </Typography>
              <Typography fontWeight={500}>
                {profile.city || 'Not added yet'}
              </Typography>
            </Box>

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, flexWrap: 'wrap' }}>

              <Button
                variant="outlined"
                onClick={() => setChangingEmail(true)}
                sx={{ px: 3, py: 1.2 }}
              >
                Change email
              </Button>

              <Button
                variant="contained"
                onClick={() => setEditing(true)}
                sx={{ px: 4, py: 1.2 }}
              >
                Edit Profile
              </Button>

            </Box>

          </Stack>

        )}

      </Paper>

      <ChangeEmailDialog
        open={changingEmail}
        currentEmail={profile.email}
        onClose={() => setChangingEmail(false)}
        onChanged={(newEmail, successMessage) => {
          setProfile((previous) => ({ ...previous, email: newEmail }))
          setChangingEmail(false)
          setMessage(successMessage)
        }}
      />

    </Box>

  )
}

export default UserProfile
