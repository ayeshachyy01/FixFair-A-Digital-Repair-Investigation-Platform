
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
  Typography,
  Chip
} from '@mui/material'

import ChangeEmailDialog from '../components/ChangeEmailDialog'

function RepairerProfile() {

  const [profile, setProfile] = useState({
    full_name: '',
    email: '',
    business_name: '',
    phone_number: '',
    city: '',
    shop_address: '',
    years_of_experience: '',
    specializations: [],
    working_hours: {},
    verification_status: 'Pending',
    business_email: ''
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [changingEmail, setChangingEmail] = useState(false)

  // Load repairer profile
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

        setProfile({
          ...data,
          years_of_experience: data.years_of_experience ?? '',
          specializations: data.specializations || [],
          working_hours: data.working_hours || {}
        })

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

  // Handle specializations
  const handleSpecializationsChange = (event) => {

    const values = event.target.value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item !== '')

    setProfile((previous) => ({
      ...previous,
      specializations: values
    }))

  }

  // Handle working hours
  const handleWorkingHoursChange = (event) => {

    const { name, value } = event.target

    setProfile((previous) => ({
      ...previous,
      working_hours: {
        ...previous.working_hours,
        [name]: value
      }
    }))

  }

  // Save profile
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
          business_email: profile.business_email,
          business_name: profile.business_name,
          phone_number: profile.phone_number,
          city: profile.city,
          shop_address: profile.shop_address,
          years_of_experience: profile.years_of_experience === ''
            ? null
            : Number(profile.years_of_experience),
          specializations: profile.specializations,
          working_hours: profile.working_hours
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update profile.')
      }

      setEditing(false)
      setMessage('Your business profile has been updated successfully.')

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

  if (error && !profile.full_name) {
    return (
      <Box sx={{ p: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    )
  }

  return (

    <Box
      sx={{
        maxWidth: '900px',
        mx: 'auto',
        px: 3,
        py: 5
      }}
    >

      {/* Page heading */}
      <Box sx={{ mb: 4 }}>

        <Typography variant="h4" fontWeight={700}>
          Business Profile
        </Typography>

        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Manage your repair business information and services.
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

        {/* Repairer information */}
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
            {profile.business_name?.charAt(0)?.toUpperCase()
              || profile.full_name?.charAt(0)?.toUpperCase()}
          </Avatar>

          <Box>

            <Typography variant="h6" fontWeight={700}>
              {profile.business_name || 'Your Business Name'}
            </Typography>

            <Typography color="text.secondary">
              {profile.full_name}
            </Typography>

            <Chip
              size="small"
              label={profile.verification_status || 'Pending'}
              color={
                profile.verification_status === 'Approved'
                  ? 'success'
                  : 'warning'
              }
              sx={{ mt: 1 }}
            />

          </Box>

        </Stack>

        <Divider sx={{ mb: 3 }} />

        {profile.verification_status !== 'Approved' && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            {profile.verification_status === 'Rejected'
              ? 'Your repairer account was not approved. Contact the FixFair admin for more information.'
              : 'Your account is awaiting admin approval. You can see customer repair requests once it is approved.'}
          </Alert>
        )}

        {message && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {message}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {editing ? (

          /* EDIT MODE */
          <Box component="form" onSubmit={handleSubmit}>

            <Stack spacing={3}>

              <Typography variant="h6" fontWeight={600}>
                Business Information
              </Typography>

              <TextField
                label="Your Name"
                name="full_name"
                value={profile.full_name || ''}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="Business Name"
                name="business_name"
                value={profile.business_name || ''}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="Business Email (optional)"
                name="business_email"
                type="email"
                value={profile.business_email || ''}
                onChange={handleChange}
                fullWidth
                helperText="Shown on your public profile so customers can email you. Your login email stays private."
              />

              <TextField
                label="Business Phone Number"
                name="phone_number"
                value={profile.phone_number || ''}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="City"
                name="city"
                value={profile.city || ''}
                onChange={handleChange}
                fullWidth
                required
              />

              <TextField
                label="Shop Address"
                name="shop_address"
                value={profile.shop_address || ''}
                onChange={handleChange}
                fullWidth
                multiline
                rows={2}
                required
              />

              <TextField
                label="Years of Experience"
                name="years_of_experience"
                type="number"
                value={profile.years_of_experience}
                onChange={handleChange}
                fullWidth
                inputProps={{ min: 0 }}
              />

              <Divider />

              <Typography variant="h6" fontWeight={600}>
                Services and Specializations
              </Typography>

              <TextField
                label="Specializations"
                value={profile.specializations.join(', ')}
                onChange={handleSpecializationsChange}
                fullWidth
                multiline
                helperText="Separate specializations with commas. Example: Screen Repair, Battery Replacement"
              />

              <Divider />

              <Typography variant="h6" fontWeight={600}>
                Working Hours
              </Typography>

              <Box
                sx={{
                  display: 'grid',
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                  gap: 2
                }}
              >

                <TextField
                  label="Monday"
                  name="Monday"
                  value={profile.working_hours.Monday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

                <TextField
                  label="Tuesday"
                  name="Tuesday"
                  value={profile.working_hours.Tuesday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

                <TextField
                  label="Wednesday"
                  name="Wednesday"
                  value={profile.working_hours.Wednesday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

                <TextField
                  label="Thursday"
                  name="Thursday"
                  value={profile.working_hours.Thursday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

                <TextField
                  label="Friday"
                  name="Friday"
                  value={profile.working_hours.Friday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. Closed or 2 PM - 8 PM"
                />

                <TextField
                  label="Saturday"
                  name="Saturday"
                  value={profile.working_hours.Saturday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

                <TextField
                  label="Sunday"
                  name="Sunday"
                  value={profile.working_hours.Sunday || ''}
                  onChange={handleWorkingHoursChange}
                  fullWidth
                  placeholder="e.g. 10 AM - 8 PM"
                />

              </Box>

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
              Business Information
            </Typography>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Business Name
              </Typography>
              <Typography fontWeight={500}>
                {profile.business_name || 'Not added yet'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Repairer Name
              </Typography>
              <Typography fontWeight={500}>
                {profile.full_name || 'Not provided'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Business Email (public)
              </Typography>
              <Typography fontWeight={500}>
                {profile.business_email || 'Not added yet'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Login Email (private)
              </Typography>
              <Typography fontWeight={500}>
                {profile.email}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Business Phone
              </Typography>
              <Typography fontWeight={500}>
                {profile.phone_number || 'Not added yet'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                City
              </Typography>
              <Typography fontWeight={500}>
                {profile.city || 'Not added yet'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Shop Address
              </Typography>
              <Typography fontWeight={500}>
                {profile.shop_address || 'Not added yet'}
              </Typography>
            </Box>

            <Box>
              <Typography color="text.secondary" variant="body2">
                Years of Experience
              </Typography>
              <Typography fontWeight={500}>
                {profile.years_of_experience ?? 'Not added yet'}
              </Typography>
            </Box>

            <Divider />

            <Typography variant="h6" fontWeight={600}>
              Specializations
            </Typography>

            {profile.specializations.length > 0 ? (
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                {profile.specializations.map((item, index) => (
                  <Chip key={index} label={item} />
                ))}
              </Stack>
            ) : (
              <Typography color="text.secondary">
                No specializations added yet.
              </Typography>
            )}

            <Divider />

            <Typography variant="h6" fontWeight={600}>
              Working Hours
            </Typography>

            {Object.keys(profile.working_hours).length > 0 ? (

              <Stack spacing={1}>

                {Object.entries(profile.working_hours).map(([day, hours]) => (
                  <Box
                    key={day}
                    display="flex"
                    justifyContent="space-between"
                    gap={2}
                  >
                    <Typography fontWeight={500}>
                      {day}
                    </Typography>

                    <Typography color="text.secondary">
                      {hours || 'Not specified'}
                    </Typography>
                  </Box>
                ))}

              </Stack>

            ) : (

              <Typography color="text.secondary">
                No working hours added yet.
              </Typography>

            )}

            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1.5, flexWrap: 'wrap' }}>

              <Button
                variant="outlined"
                onClick={() => setChangingEmail(true)}
                sx={{ px: 3, py: 1.2 }}
              >
                Change login email
              </Button>

              <Button
                variant="contained"
                onClick={() => setEditing(true)}
                sx={{ px: 4, py: 1.2 }}
              >
                Edit Business Profile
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

export default RepairerProfile
