
import { Children, cloneElement, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  TextField,
  MenuItem,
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


// ---------- profile photo ----------

// profile photo with upload and remove buttons
function ProfilePhoto({ photo, initials, onChange }) {

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')


  // upload a new photo
  const handleUpload = async (event) => {

    const file = event.target.files[0]

    // allow choosing the same file again later
    event.target.value = ''

    if (!file) return

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setError('Only JPG and PNG photos are allowed.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Your photo must be 2 MB or smaller.')
      return
    }

    setBusy(true)
    setError('')

    try {

      const formData = new FormData()
      formData.append('photo', file)

      const response = await fetch('/api/profile/photo', {
        method: 'POST',
        credentials: 'include',
        body: formData
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not upload your photo.')
      }

      onChange(data.profile_picture)

    } catch (err) {
      setError(err.message)

    } finally {
      setBusy(false)
    }
  }


  // remove the photo
  const handleRemove = async () => {

    setBusy(true)
    setError('')

    try {

      const response = await fetch('/api/profile/photo', {
        method: 'DELETE',
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not remove your photo.')
      }

      onChange(null)

    } catch (err) {
      setError(err.message)

    } finally {
      setBusy(false)
    }
  }


  return (
    <Box sx={{ mb: 3 }}>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2.5,
          flexWrap: 'wrap'
        }}
      >

        <Avatar
          src={photo ? `/api/profile-photos/${photo}` : undefined}
          alt="Profile photo"
          sx={{
            width: 84,
            height: 84,
            fontSize: '1.6rem',
            fontWeight: 700,
            bgcolor: '#E8E1C3',
            color: '#7B6743'
          }}
        >
          {initials}
        </Avatar>

        <Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>

            <Button
              component="label"
              variant="outlined"
              disabled={busy}
            >
              {busy ? 'Please wait...' : 'Upload photo'}

              <input
                type="file"
                hidden
                accept="image/jpeg,image/png"
                onChange={handleUpload}
              />
            </Button>

            {photo && (
              <Button
                onClick={handleRemove}
                disabled={busy}
                sx={{ color: 'text.secondary' }}
              >
                Remove
              </Button>
            )}

          </Box>

          <Typography
            variant="caption"
            color="text.secondary"
            display="block"
            mt={0.8}
          >
            JPG or PNG, up to 2 MB.
          </Typography>

        </Box>

      </Box>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

    </Box>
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

// cities to choose from (the 8 divisions)
const CITIES = [
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh'
]

const SECTIONS = [
  { id: 'profile', label: 'Business profile' },
  { id: 'account', label: 'Account' },
  { id: 'password', label: 'Password' }
]

const DAYS = [
  { day: 'Monday', placeholder: 'e.g. 10 AM - 8 PM' },
  { day: 'Tuesday', placeholder: 'e.g. 10 AM - 8 PM' },
  { day: 'Wednesday', placeholder: 'e.g. 10 AM - 8 PM' },
  { day: 'Thursday', placeholder: 'e.g. 10 AM - 8 PM' },
  { day: 'Friday', placeholder: 'e.g. Closed or 2 PM - 8 PM' },
  { day: 'Saturday', placeholder: 'e.g. 10 AM - 8 PM' },
  { day: 'Sunday', placeholder: 'e.g. 10 AM - 8 PM' }
]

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
    business_email: '',
    profile_picture: null
  })

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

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

  // initials for the photo
  const initials = (profile.business_name || profile.full_name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')

  return (

    <SettingsLayout sections={SECTIONS}>

      {/* Business profile */}
      <SettingsSection
        id="profile"
        title="Business profile"
        subtitle="Manage your repair business information and services."
        first
      >

        <Chip
          size="small"
          label={profile.verification_status || 'Pending'}
          color={
            profile.verification_status === 'Approved'
              ? 'success'
              : 'warning'
          }
          sx={{ mb: 2 }}
        />

        {profile.verification_status !== 'Approved' && (
          <Alert severity="warning" sx={{ mb: 3 }}>
            {profile.verification_status === 'Rejected'
              ? 'Your repairer account was not approved. Contact the FixFair admin for more information.'
              : 'Your account is awaiting admin approval. You can see customer repair requests once it is approved.'}
          </Alert>
        )}

        <ProfilePhoto
          photo={profile.profile_picture}
          initials={initials}
          onChange={(photo) => setProfile((previous) => ({
            ...previous,
            profile_picture: photo
          }))}
        />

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

        <Box component="form" onSubmit={handleSubmit}>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2.5
            }}
          >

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
              label="Business Phone Number"
              name="phone_number"
              value={profile.phone_number || ''}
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
            />

            <TextField
              select
              label="City"
              name="city"
              value={profile.city || ''}
              onChange={handleChange}
              fullWidth
              required
              helperText="You see repair requests from this city first."
            >
              {/* keep an older typed city visible until it is changed */}
              {profile.city && !CITIES.includes(profile.city) && (
                <MenuItem value={profile.city}>{profile.city}</MenuItem>
              )}

              {CITIES.map((item) => (
                <MenuItem key={item} value={item}>
                  {item}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Years of Experience"
              name="years_of_experience"
              type="number"
              value={profile.years_of_experience}
              onChange={handleChange}
              fullWidth
              inputProps={{ min: 0 }}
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
              sx={{ gridColumn: { sm: '1 / -1' } }}
            />

          </Box>

          <Typography variant="caption" color="text.secondary" display="block" mt={1}>
            Your business email is shown on your public profile so customers can
            email you. Your login email stays private.
          </Typography>


          {/* Specializations */}
          <Typography variant="h6" fontWeight={600} sx={{ mt: 4, mb: 2 }}>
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


          {/* Working hours */}
          <Typography variant="h6" fontWeight={600} sx={{ mt: 4, mb: 2 }}>
            Working Hours
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
              gap: 2
            }}
          >

            {DAYS.map(({ day, placeholder }) => (
              <TextField
                key={day}
                label={day}
                name={day}
                value={profile.working_hours[day] || ''}
                onChange={handleWorkingHoursChange}
                fullWidth
                placeholder={placeholder}
              />
            ))}

          </Box>

          <Button
            type="submit"
            variant="contained"
            disabled={saving}
            sx={{ mt: 3, px: 3 }}
          >
            {saving ? 'Saving...' : 'Save changes'}
          </Button>

        </Box>

      </SettingsSection>


      {/* Account */}
      <SettingsSection
        id="account"
        title="Account"
        subtitle="Changing your login email needs your current password."
      >

        <AccountEmail
          email={profile.email}
          label="Login email (private)"
          buttonText="Change login email"
          onChanged={(newEmail) => setProfile((previous) => ({
            ...previous,
            email: newEmail
          }))}
        />

      </SettingsSection>


      {/* Password */}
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

export default RepairerProfile
