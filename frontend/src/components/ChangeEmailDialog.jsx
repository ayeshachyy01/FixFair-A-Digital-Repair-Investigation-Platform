import { useState } from 'react'

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography
} from '@mui/material'


// dialog for changing the login email
// The current password is required to confirm the account owner.
function ChangeEmailDialog({ open, currentEmail, onClose, onChanged }) {

  const [newEmail, setNewEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')


  // reset the form when closing
  const handleClose = () => {

    if (saving) return

    setNewEmail('')
    setCurrentPassword('')
    setError('')
    onClose()
  }


  // send the new email to the backend
  const handleSubmit = async (event) => {

    event.preventDefault()

    setSaving(true)
    setError('')

    try {

      const response = await fetch('/api/profile/email', {
        method: 'PUT',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          new_email: newEmail,
          current_password: currentPassword
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update your email.')
      }

      setNewEmail('')
      setCurrentPassword('')
      onChanged(data.email, data.message)

    } catch (err) {
      setError(err.message)

    } finally {
      setSaving(false)
    }
  }


  return (
    <Dialog open={open} onClose={handleClose} maxWidth="xs" fullWidth>

      <form onSubmit={handleSubmit}>

        <DialogTitle fontWeight={700}>
          Change email
        </DialogTitle>

        <DialogContent>

          <Typography variant="body2" color="text.secondary" mb={2}>
            Current email: {currentEmail}
          </Typography>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <Stack spacing={2}>

            <TextField
              label="New email address"
              type="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              fullWidth
              required
              autoFocus
            />

            <TextField
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              fullWidth
              required
              helperText="Needed to confirm it's really you."
            />

          </Stack>

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>

          <Button onClick={handleClose} disabled={saving}>
            Cancel
          </Button>

          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Saving...' : 'Update email'}
          </Button>

        </DialogActions>

      </form>

    </Dialog>
  )
}

export default ChangeEmailDialog
