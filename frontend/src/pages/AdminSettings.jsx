
import { Children, cloneElement, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  TextField,
  Typography
} from '@mui/material'

import ChangeEmailDialog from '../components/ChangeEmailDialog'

// ---------- settings layout ----------

// one section on a settings page (Profile, Account, Password)
function SettingsSection({ id, title, subtitle, first, children }) {

  return (
    <Box
      id={id}
      component="section"
      sx={{
        scrollMarginTop: '90px',
        pt: first ? 0 : 5,
        pb: 5,
        borderTop: first ? 'none' : '1px solid #E8E1C3'
      }}
    >

      <Typography variant="h5" fontWeight={700}>
        {title}
      </Typography>

      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 0.5 }}>
          {subtitle}
        </Typography>
      )}

      <Box sx={{ mt: 3 }}>
        {children}
      </Box>

    </Box>
  )
}


// settings page layout: menu on the left, sections on the right
function SettingsLayout({ sections, children }) {

  const navigate = useNavigate()

  const [searchParams, setSearchParams] = useSearchParams()

  // section chosen in this menu or in the navbar dropdown
  const requested = searchParams.get('section')

  const active = sections.some((section) => section.id === requested)
    ? requested
    : sections[0]?.id


  // show one section at a time
  const goTo = (sectionId) => {

    setSearchParams({ section: sectionId })

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }


  // log out
  const handleLogout = async () => {

    try {

      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include'
      })

      if (response.ok) {
        navigate('/')
      }

    } catch (error) {
      console.error('Logout failed:', error)
    }
  }


  // menu item look
  const itemSx = (isActive) => ({
    justifyContent: 'flex-start',
    px: 1.5,
    py: 1,
    borderRadius: '8px',
    fontWeight: isActive ? 700 : 500,
    color: isActive ? 'text.primary' : 'text.secondary',
    backgroundColor: isActive ? '#F1ECD9' : 'transparent',
    '&:hover': { backgroundColor: '#F4EFDD' }
  })


  return (
    <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '220px 1fr' },
          gap: { xs: 3, md: 6 },
          alignItems: 'start'
        }}
      >

        {/* Settings menu */}
        <Box
          component="nav"
          aria-label="Settings"
          sx={{
            position: { md: 'sticky' },
            top: { md: 100 },
            display: 'flex',
            flexDirection: { xs: 'row', md: 'column' },
            flexWrap: 'wrap',
            gap: 0.5
          }}
        >

          <Typography
            variant="h4"
            fontWeight={700}
            sx={{ width: '100%', mb: 2, px: { md: 1.5 } }}
          >
            Settings
          </Typography>

          {sections.map((section) => (
            <Button
              key={section.id}
              onClick={() => goTo(section.id)}
              sx={itemSx(active === section.id)}
            >
              {section.label}
            </Button>
          ))}

          <Button
            onClick={handleLogout}
            sx={{ ...itemSx(false), mt: { md: 2 } }}
          >
            Log out
          </Button>

        </Box>


        {/* Sections */}
        <Box sx={{ maxWidth: '720px', minWidth: 0 }}>
          {Children.toArray(children)
            .filter((child) => child.props.id === active)
            .map((child) => cloneElement(child, { first: true }))}
        </Box>

      </Box>

    </Container>
  )
}


// ---------- account email ----------

// shows the login email with a Change email button
function AccountEmail({ email, label = 'Email', note, buttonText = 'Change email', onChanged }) {

  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')

  return (
    <>

      {message && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage('')}>
          {message}
        </Alert>
      )}

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
          flexWrap: 'wrap'
        }}
      >

        <Box>

          <Typography variant="body2" color="text.secondary">
            {label}
          </Typography>

          <Typography fontWeight={500}>
            {email}
          </Typography>

          {note && (
            <Typography variant="caption" color="text.secondary">
              {note}
            </Typography>
          )}

        </Box>

        <Button variant="outlined" onClick={() => setOpen(true)}>
          {buttonText}
        </Button>

      </Box>

      <ChangeEmailDialog
        open={open}
        currentEmail={email}
        onClose={() => setOpen(false)}
        onChanged={(newEmail, successMessage) => {
          setOpen(false)
          setMessage(successMessage)

          if (onChanged) {
            onChanged(newEmail)
          }
        }}
      />

    </>
  )
}


// ---------- change password ----------

// change password with the current password
function ChangePasswordForm() {

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')


  const handleSubmit = async (event) => {

    event.preventDefault()

    setMessage('')
    setError('')

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('The new passwords do not match.')
      return
    }

    setSaving(true)

    try {

      const response = await fetch('/api/profile/password', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update your password.')
      }

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setMessage(data.message)

    } catch (err) {
      setError(err.message)

    } finally {
      setSaving(false)
    }
  }


  return (
    <Box component="form" onSubmit={handleSubmit}>

      {message && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setMessage('')}>
          {message}
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
          gap: 2.5
        }}
      >

        <TextField
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
          fullWidth
          autoComplete="current-password"
          sx={{ gridColumn: { sm: '1 / -1' } }}
        />

        <TextField
          label="New password"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
          fullWidth
          autoComplete="new-password"
        />

        <TextField
          label="Confirm new password"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
          fullWidth
          autoComplete="new-password"
        />

      </Box>

      <Button
        type="submit"
        variant="contained"
        disabled={saving}
        sx={{ mt: 3, px: 3 }}
      >
        {saving ? 'Updating...' : 'Update password'}
      </Button>

    </Box>
  )
}


// ---------- page ----------

const SECTIONS = [
  { id: 'account', label: 'Account' },
  { id: 'password', label: 'Password' }
]

// admin settings: change email and password
function AdminSettings() {

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // load the admin's email
  useEffect(() => {

    const fetchAccount = async () => {

      try {
        const response = await fetch('/api/me', {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not load your account.')
        }

        setEmail(data.user.email)

      } catch (err) {
        setError(err.message)

      } finally {
        setLoading(false)
      }
    }

    fetchAccount()

  }, [])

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

  if (error) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    )
  }

  return (

    <SettingsLayout sections={SECTIONS}>

      <SettingsSection
        id="account"
        title="Account"
        subtitle="Changing your email needs your current password."
        first
      >

        <AccountEmail
          email={email}
          onChanged={(newEmail) => setEmail(newEmail)}
        />

      </SettingsSection>

      <SettingsSection
        id="password"
        title="Password"
        subtitle="Use at least 8 characters."
      >

        <ChangePasswordForm />

      </SettingsSection>

    </SettingsLayout>

  )
}

export default AdminSettings
