
import { useEffect, useState } from 'react'

import {
  Box,
  Container,
  Typography,
  Paper,
  TextField,
  MenuItem,
  FormControl,
  InputLabel,
  Select,
  OutlinedInput,
  Checkbox,
  ListItemText,
  Button,
  Alert,
  CircularProgress,
  IconButton,
  Link
} from '@mui/material'

import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'


function ProblemForm({ onReportSubmit }) {

  // form values
  const [devices, setDevices] = useState([])
  const [deviceId, setDeviceId] = useState('')
  const [problems, setProblems] = useState([])

  const [category, setCategory] = useState('Both')
  const [selectedProblems, setSelectedProblems] = useState([])
  const [description, setDescription] = useState('')

  // selected photos
  const [photos, setPhotos] = useState([])
  const [photoPreviews, setPhotoPreviews] = useState([])

  // loading and message states
  const [loadingDevices, setLoadingDevices] = useState(true)
  const [loadingProblems, setLoadingProblems] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [message, setMessage] = useState('')
  const [messageType, setMessageType] = useState('warning')


  // create previews for selected photos
  useEffect(() => {

    const previews = photos.map((photo) => ({
      name: photo.name,
      url: URL.createObjectURL(photo)
    }))

    setPhotoPreviews(previews)

    // remove temporary preview URLs when photos change
    return () => {
      previews.forEach((preview) => {
        URL.revokeObjectURL(preview.url)
      })
    }

  }, [photos])


  // handle photo selection
  function handlePhotoChange(event) {

    const selectedFiles = Array.from(event.target.files)

    // allow selecting the same file again later
    event.target.value = ''

    if (photos.length + selectedFiles.length > 4) {
      setMessage('You can upload a maximum of 4 photos.')
      setMessageType('error')
      return
    }

    for (const photo of selectedFiles) {

      if (!['image/jpeg', 'image/png'].includes(photo.type)) {
        setMessage('Only JPG, JPEG and PNG photos are allowed.')
        setMessageType('error')
        return
      }

      if (photo.size > 5 * 1024 * 1024) {
        setMessage('Each photo must be 5 MB or smaller.')
        setMessageType('error')
        return
      }
    }

    setPhotos((previousPhotos) => [
      ...previousPhotos,
      ...selectedFiles
    ])

    setMessage('')
  }


  // remove a selected photo
  function removePhoto(index) {

    setPhotos((previousPhotos) =>
      previousPhotos.filter((photo, photoIndex) => photoIndex !== index)
    )

  }


  // load registered phones
  useEffect(() => {

    async function loadDevices() {

      try {

        const response = await fetch('/api/my-devices', {
          credentials: 'include'
        })

        if (!response.ok) {
          throw new Error()
        }

        const data = await response.json()
        setDevices(data.devices || [])

      } catch (error) {

        setMessage('Could not load your registered phones. Please try again.')
        setMessageType('error')

      } finally {

        setLoadingDevices(false)

      }
    }

    loadDevices()

  }, [])


  // load problems when the category changes
  useEffect(() => {

    async function loadProblems() {

      setLoadingProblems(true)

      try {

        const response = await fetch(
          `/api/problems?category=${encodeURIComponent(category)}`
        )

        if (!response.ok) {
          throw new Error()
        }

        const data = await response.json()

        setProblems(data)
        setSelectedProblems([])

      } catch (error) {

        setMessage('Could not load the problem list.')
        setMessageType('error')

      } finally {

        setLoadingProblems(false)

      }
    }

    loadProblems()

  }, [category])


  // submit the phone problem report
  async function handleSubmit(event) {

    event.preventDefault()

    setMessage('')

    if (!deviceId) {

      setMessage('Please select one of your registered phones.')
      setMessageType('error')
      return

    }

    if (selectedProblems.length === 0 && description.trim() === '') {

      setMessage('Please select a problem or describe your symptoms.')
      setMessageType('error')
      return

    }

    setSubmitting(true)

    try {

      // prepare form data for the Flask backend
      const formData = new FormData()

      formData.append('device_id', Number(deviceId))
      formData.append('category', category)
      formData.append('problems', JSON.stringify(selectedProblems))
      formData.append('description', description.trim())

      // attach selected photos
      photos.forEach((photo) => {
        formData.append('photos', photo)
      })

      const response = await fetch('/api/repair-requests', {

        method: 'POST',

        credentials: 'include',

        body: formData

      })

      const data = await response.json()

      // handle errors
      if (!response.ok) {

        if (response.status === 401) {
          setMessage('Please log in before submitting a repair request.')
        } else if (response.status === 403) {
          setMessage('Only user accounts can submit repair requests.')
        } else {
          setMessage(data.message || 'Could not submit your report.')
        }

        setMessageType('error')
        return

      }

      // show successful submission
      setMessage(
        `Report submitted successfully! Your Report ID is ${data.report.report_id}`
      )

      setMessageType('success')

      // send the saved report to the parent component
      if (onReportSubmit) {
        onReportSubmit(data.report)
      }

      // clear the form
      setDeviceId('')
      setCategory('Both')
      setSelectedProblems([])
      setDescription('')
      setPhotos([])

    } catch (error) {
      setMessage('Unable to connect to the server. Please try again.')
      setMessageType('error')

    } finally {

      setSubmitting(false)

    }
  }


  return (

    <Box
      id="report"
      sx={{
        py: { xs: 8, md: 11 },
        backgroundColor: 'background.default'
      }}
    >

      <Container maxWidth="md">

        {/* Section heading */}
        <Box textAlign="center" mb={5}>

          <Typography
            variant="overline"
            color="primary.main"
            fontWeight={700}
            letterSpacing={2}
          >
            START YOUR INVESTIGATION
          </Typography>

          <Typography
            variant="h2"
            sx={{
              fontSize: { xs: '2rem', md: '2.7rem' },
              color: 'text.primary',
              mt: 1,
              mb: 2
            }}
          >
            What's going on with your phone?
          </Typography>

          <Typography color="text.secondary" lineHeight={1.8}>
            Tell us about your device and the symptoms you're
            experiencing. Let's start by understanding the problem.
          </Typography>

        </Box>


        {/* Problem report form */}
        <Paper
          elevation={0}
          sx={{
            p: { xs: 2.5, sm: 4, md: 5 },
            borderRadius: 4,
            border: '1px solid #E8E1C3',
            backgroundColor: '#FFFFFF'
          }}
        >

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 3
            }}
          >

            {/* Registered phone */}
            <TextField
              select
              fullWidth
              label="Registered phone"
              value={deviceId}
              onChange={(event) => setDeviceId(event.target.value)}
              disabled={loadingDevices || devices.length === 0 || submitting}
            >

              {loadingDevices ? (

                <MenuItem disabled>
                  Loading your registered phones...
                </MenuItem>

              ) : devices.length === 0 ? (

                <MenuItem disabled>
                  No registered phones found
                </MenuItem>

              ) : (

                devices.map((item) => (

                  <MenuItem key={item.id} value={String(item.id)}>
                    {item.nickname
                      ? `${item.nickname} - ${item.brand} ${item.model}`
                      : `${item.brand} ${item.model}`}
                  </MenuItem>

                ))

              )}

            </TextField>


            {!loadingDevices && devices.length === 0 && (

              <Alert severity="info">
                You haven't registered a phone yet. Please go to{' '}
                <Link href="/my-devices" underline="hover">
                  My Devices
                </Link>
                {' '}to register your phone before submitting a repair request.
              </Alert>

            )}


            {/* Problem category */}
            <TextField
              select
              fullWidth
              label="Problem category"
              value={category}
              disabled={submitting}
              onChange={(event) => setCategory(event.target.value)}
            >

              <MenuItem value="Both">
                All problems
              </MenuItem>

              <MenuItem value="Hardware">
                Hardware
              </MenuItem>

              <MenuItem value="Software">
                Software
              </MenuItem>

            </TextField>


            {/* Multiple problem selection */}
            <FormControl fullWidth>

              <InputLabel>
                What problems are you experiencing?
              </InputLabel>

              <Select
                multiple
                value={selectedProblems}
                disabled={loadingProblems || problems.length === 0 || submitting}
                onChange={(event) => {
                  setSelectedProblems(event.target.value)
                }}
                input={
                  <OutlinedInput label="What problems are you experiencing?" />
                }
                renderValue={(selected) =>
                  problems
                    .filter((item) => selected.includes(item.id))
                    .map((item) => item.problem_name)
                    .join(', ')
                }
              >

                {problems.map((item) => (

                  <MenuItem key={item.id} value={item.id}>

                    <Checkbox
                      checked={selectedProblems.includes(item.id)}
                    />

                    <ListItemText primary={item.problem_name} />

                  </MenuItem>

                ))}

              </Select>

              {loadingProblems && (

                <Box mt={1}>
                  <CircularProgress size={18} />
                </Box>

              )}

            </FormControl>


            {/* Additional description */}
            <TextField
              fullWidth
              multiline
              minRows={4}
              label="Additional symptoms or details (optional)"
              placeholder="Describe what happens when you use your phone..."
              value={description}
              disabled={submitting}
              onChange={(event) => setDescription(event.target.value)}
            />


            {/* Optional photo upload */}
            <Box>

              <Typography
                variant="subtitle1"
                fontWeight={600}
                mb={1}
              >
                Photos of your device (optional)
              </Typography>

              <Typography
                variant="body2"
                color="text.secondary"
                mb={2}
              >
                Adding at least one photo is recommended. It can help
                repairers understand the damage more clearly.
              </Typography>

              <Button
                component="label"
                variant="outlined"
                startIcon={<AddPhotoAlternateIcon />}
                disabled={submitting || photos.length >= 4}
                sx={{
                  borderRadius: '25px',
                  textTransform: 'none',
                  px: 3
                }}
              >
                Add photos

                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/jpeg,image/png"
                  onChange={handlePhotoChange}
                />

              </Button>

              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                mt={1}
              >
                JPG or PNG · Maximum 4 photos · 5 MB per photo
              </Typography>


              {/* Photo previews */}
              {photoPreviews.length > 0 && (

                <Box
                  sx={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 2,
                    mt: 2
                  }}
                >

                  {photoPreviews.map((preview, index) => (

                    <Box
                      key={`${preview.name}-${index}`}
                      sx={{
                        position: 'relative',
                        width: 120,
                        height: 120,
                        borderRadius: 2,
                        overflow: 'hidden',
                        border: '1px solid #E8E1C3'
                      }}
                    >

                      <Box
                        component="img"
                        src={preview.url}
                        alt={`Selected device photo ${index + 1}`}
                        sx={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover'
                        }}
                      />

                      <IconButton
                        size="small"
                        onClick={() => removePhoto(index)}
                        disabled={submitting}
                        aria-label="Remove photo"
                        sx={{
                          position: 'absolute',
                          top: 5,
                          right: 5,
                          backgroundColor: 'rgba(255,255,255,0.9)',
                          '&:hover': {
                            backgroundColor: '#FFFFFF'
                          }
                        }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>

                    </Box>

                  ))}

                </Box>

              )}

              <Typography
                variant="caption"
                display="block"
                color="text.secondary"
                mt={1}
              >
                {photos.length} of 4 photos selected
              </Typography>

            </Box>


            {/* Messages */}
            {message && (

              <Alert
                severity={messageType}
                onClose={() => setMessage('')}
              >
                {message}
              </Alert>

            )}


            {/* Submit button */}
            <Button
              type="submit"
              variant="contained"
              size="large"
              endIcon={
                submitting
                  ? <CircularProgress size={20} color="inherit" />
                  : <ArrowForwardIcon />
              }
              disabled={
                submitting ||
                loadingDevices ||
                devices.length === 0 ||
                loadingProblems
              }
              sx={{
                py: 1.6,
                borderRadius: '30px',
                alignSelf: { xs: 'stretch', sm: 'flex-start' },
                px: 4
              }}
            >
              {submitting ? 'Submitting report...' : 'Review my report'}
            </Button>


            <Typography
              variant="caption"
              color="text.secondary"
            >
              FixFair uses your reported information to begin an
              investigation. It is not a confirmed technical diagnosis.
            </Typography>

          </Box>

        </Paper>

      </Container>

    </Box>

  )
}

export default ProblemForm
