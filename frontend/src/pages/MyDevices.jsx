
import { Fragment, useEffect, useState } from 'react'

import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Grid,
  MenuItem,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'

import PhoneAndroidIcon from '@mui/icons-material/PhoneAndroid'
import ReportProblemIcon from '@mui/icons-material/ReportProblem'
import HandshakeIcon from '@mui/icons-material/Handshake'
import BuildIcon from '@mui/icons-material/Build'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import RecyclingIcon from '@mui/icons-material/Recycling'
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline'


// icon and colour for each DeviceDNA event
const EVENT_STYLES = {
  registered: { icon: PhoneAndroidIcon, color: '#607D8B' },
  reported: { icon: ReportProblemIcon, color: '#ED6C02' },
  accepted: { icon: HandshakeIcon, color: '#1976D2' },
  status: { icon: BuildIcon, color: '#0288D1' },
  completed: { icon: CheckCircleIcon, color: '#2E7D32' },
  listed: { icon: RecyclingIcon, color: '#7B1FA2' },
  sold: { icon: CheckCircleIcon, color: '#7B1FA2' },
  withdrawn: { icon: RemoveCircleOutlineIcon, color: '#9E9E9E' }
}


// small coloured dot in front of a status
function StatusDot({ color, children }) {

  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 1 }}>
      <Box
        component="span"
        sx={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          backgroundColor: color,
          flexShrink: 0
        }}
      />
      {children}
    </Box>
  )
}


function MyDevices() {

  const [brands, setBrands] = useState([])
  const [models, setModels] = useState([])
  const [devices, setDevices] = useState([])
  const [selectedDevice, setSelectedDevice] = useState(null)
  const [deviceHistory, setDeviceHistory] = useState([])
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [timeline, setTimeline] = useState([])
  const [summary, setSummary] = useState(null)

  const [brandId, setBrandId] = useState('')
  const [modelId, setModelId] = useState('')
  const [nickname, setNickname] = useState('')

  const [loading, setLoading] = useState(true)
  const [loadingModels, setLoadingModels] = useState(false)
  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // delete errors shown under the phone they belong to
  const [deleteErrors, setDeleteErrors] = useState({})


  // load brands and registered devices
  useEffect(() => {

    async function loadData() {

      try {

        const [brandResponse, deviceResponse] = await Promise.all([
          fetch('/api/brands', {
            credentials: 'include'
          }),

          fetch('/api/my-devices?include_sold=1', {
            credentials: 'include'
          })
        ])

        if (!brandResponse.ok || !deviceResponse.ok) {
          throw new Error('Could not load your devices.')
        }

        const brandData = await brandResponse.json()
        const deviceData = await deviceResponse.json()

        setBrands(brandData)
        setDevices(deviceData.devices)

      } catch (err) {

        setError(err.message)

      } finally {

        setLoading(false)

      }
    }

    loadData()

  }, [])


  // load models when a brand is selected
  useEffect(() => {

    if (!brandId) {
      setModels([])
      setModelId('')
      return
    }

    async function loadModels() {

      setLoadingModels(true)
      setModelId('')

      try {

        const response = await fetch(`/api/models/${brandId}`, {
          credentials: 'include'
        })

        if (!response.ok) {
          throw new Error('Could not load phone models.')
        }

        const data = await response.json()
        setModels(data)

      } catch (err) {

        setError(err.message)

      } finally {

        setLoadingModels(false)

      }
    }

    loadModels()

  }, [brandId])


  // register a new phone
  async function handleRegister(event) {

    event.preventDefault()

    setError('')
    setMessage('')
    setSaving(true)

    try {

      const response = await fetch('/api/my-devices', {

        method: 'POST',

        headers: {
          'Content-Type': 'application/json'
        },

        credentials: 'include',

        body: JSON.stringify({
          brand_id: brandId,
          model_id: modelId,
          nickname: nickname
        })

      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not register your phone.')
      }

      setDevices(previous => [
        data.device,
        ...previous
      ])

      setBrandId('')
      setModelId('')
      setNickname('')

      setMessage('Your phone has been registered successfully.')

    } catch (err) {

      setError(err.message)

    } finally {

      setSaving(false)

    }
  }


  // delete a registered phone
  async function handleDelete(deviceId) {

    setError('')
    setMessage('')
    setDeleteErrors(previous => ({ ...previous, [deviceId]: '' }))

    if (!window.confirm('Are you sure you want to delete this phone?')) {
      return
    }

    try {

      const response = await fetch(`/api/my-devices/${deviceId}`, {

        method: 'DELETE',

        credentials: 'include'

      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete this phone.')
      }

      setDevices(previous =>
        previous.filter(device => device.id !== deviceId)
      )

      setMessage('Phone deleted successfully.')

    } catch (err) {

      setDeleteErrors(previous => ({ ...previous, [deviceId]: err.message }))

    }
  }

  // load DeviceDNA history for a selected phone
  async function handleViewHistory(device) {

    setDeviceHistory([])
    setError('')
    setLoadingHistory(true)

    try {

      const response = await fetch(
        `/api/my-devices/${device.id}/history`,
        {
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load device history.')
      }

      setDeviceHistory(data.repair_history || [])
      setTimeline(data.timeline || [])
      setSummary(data.summary || null)
      setSelectedDevice(data.device)

    } catch (err) {

      setError(err.message)

    } finally {

      setLoadingHistory(false)

    }
  }


  if (loading) {

    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
        <CircularProgress />
      </Box>
    )

  }


  return (

    <Container maxWidth="md" sx={{ py: 5 }}>

      <Typography variant="h4" fontWeight={700} mb={1}>
        My Devices
      </Typography>

      <Typography color="text.secondary" mb={4}>
        Register your phones once and keep their repair history connected
        to your account.
      </Typography>


      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {message && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {message}
        </Alert>
      )}


      {/* register a phone */}
      <Typography fontWeight={700} mb={2}>
        Register a new phone
      </Typography>

      <Box component="form" onSubmit={handleRegister} sx={{ mb: 5 }}>

        <Grid container spacing={2} alignItems="flex-start">

          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              label="Phone Brand"
              value={brandId}
              onChange={(event) => setBrandId(event.target.value)}
              required
              fullWidth
            >

              {brands.map((brand) => (
                <MenuItem key={brand.id} value={brand.id}>
                  {brand.name}
                </MenuItem>
              ))}

            </TextField>
          </Grid>


          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <TextField
              select
              label="Phone Model"
              value={modelId}
              onChange={(event) => setModelId(event.target.value)}
              disabled={!brandId || loadingModels}
              required
              fullWidth
              helperText={
                loadingModels
                  ? 'Loading models...'
                  : !brandId
                    ? 'Select a brand first'
                    : ''
              }
            >

              {models.map((model) => (
                <MenuItem key={model.id} value={model.id}>
                  {model.model_name}
                </MenuItem>
              ))}

            </TextField>
          </Grid>


          <Grid size={{ xs: 12, sm: 8, md: 4 }}>
            <TextField
              label="Nickname (Optional)"
              placeholder="e.g. My personal phone"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              fullWidth
            />
          </Grid>


          <Grid size={{ xs: 12, sm: 4, md: 2 }}>
            <Button
              type="submit"
              variant="contained"
              fullWidth
              disabled={!brandId || !modelId || saving}
              sx={{ height: 56 }}
            >
              {saving ? 'Registering...' : 'Register Phone'}
            </Button>
          </Grid>

        </Grid>

      </Box>


      {/* registered phones */}
      <Typography fontWeight={700} mb={1}>
        Registered Phones ({devices.length})
      </Typography>


      {devices.length === 0 ? (

        <Box sx={{ py: 4, borderTop: '1px solid #E8E1C3' }}>

          <Typography fontWeight={600} mb={1}>
            No phones registered yet
          </Typography>

          <Typography color="text.secondary">
            Register your first phone above to get started.
          </Typography>

        </Box>

      ) : (

        <Box sx={{ overflowX: 'auto' }}>

          <Table sx={{ minWidth: 640, '& td, & th': { borderColor: '#EFE9D6' } }}>

            <TableHead>
              <TableRow>
                <TableCell sx={{ color: 'text.secondary', pl: 0 }}>Phone</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>Registered</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>Status</TableCell>
                <TableCell sx={{ pr: 0 }} />
              </TableRow>
            </TableHead>

            <TableBody>

              {devices.map((device) => {

                const isOpen = selectedDevice && selectedDevice.id === device.id

                return (
                  <Fragment key={device.id}>

                    <TableRow>

                      <TableCell sx={{ pl: 0 }}>
                        <Typography fontWeight={600}>
                          {device.brand} {device.model}
                        </Typography>

                        {device.nickname && (
                          <Typography color="text.secondary" variant="body2">
                            {device.nickname}
                          </Typography>
                        )}
                      </TableCell>

                      <TableCell sx={{ color: 'text.secondary' }}>
                        {device.created_at
                          ? new Date(device.created_at).toLocaleDateString()
                          : '—'}
                      </TableCell>

                      <TableCell>
                        {device.is_sold ? (
                          <StatusDot color="#6B6250">
                            {device.sold_label}
                          </StatusDot>
                        ) : (
                          <StatusDot color="#2E7D32">
                            In use
                          </StatusDot>
                        )}
                      </TableCell>

                      <TableCell align="right" sx={{ pr: 0, whiteSpace: 'nowrap' }}>

                        <Stack direction="row" spacing={1} justifyContent="flex-end">

                          <Button
                            variant="outlined"
                            size="small"
                            onClick={() => {
                              if (isOpen) {
                                setSelectedDevice(null)
                                setDeviceHistory([])
                                setTimeline([])
                                setSummary(null)
                              } else {
                                handleViewHistory(device)
                              }
                            }}
                          >
                            {isOpen ? 'Hide DeviceDNA' : 'View DeviceDNA'}
                          </Button>

                          {!device.is_sold && (
                            <Button
                              color="error"
                              size="small"
                              onClick={() => handleDelete(device.id)}
                            >
                              Delete
                            </Button>
                          )}

                        </Stack>

                      </TableCell>

                    </TableRow>


                    {deleteErrors[device.id] && (
                      <TableRow>
                        <TableCell colSpan={4} sx={{ px: 0 }}>
                          <Alert
                            severity="error"
                            onClose={() =>
                              setDeleteErrors(previous => ({ ...previous, [device.id]: '' }))
                            }
                          >
                            {deleteErrors[device.id]}
                          </Alert>
                        </TableCell>
                      </TableRow>
                    )}


                    {/* DeviceDNA history */}
                    {isOpen && (
                      <TableRow>
                        <TableCell colSpan={4} sx={{ px: 0, pt: 0 }}>

                          <Box
                            sx={{
                              backgroundColor: '#F7F3E6',
                              borderRadius: 2,
                              p: { xs: 2, sm: 3 }
                            }}
                          >

                            <Typography fontWeight={700} mb={0.5}>
                              DeviceDNA
                            </Typography>

                            <Typography variant="body2" color="text.secondary" mb={3}>
                              Lifecycle history for {selectedDevice.brand} {selectedDevice.model}
                              {' · '}Nickname: {selectedDevice.nickname || 'Not set'}
                              {' · '}Registered:{' '}
                              {selectedDevice.registered_at
                                ? new Date(selectedDevice.registered_at).toLocaleDateString()
                                : 'Unavailable'}
                            </Typography>


                            {/* DeviceDNA summary */}

                            {summary && (

                              <Grid container spacing={2} sx={{ mb: 3 }}>

                                {[
                                  ['Repairs', summary.total_repairs],
                                  ['Completed', summary.completed_repairs],
                                  ['Total repair cost', `৳${Number(summary.total_repair_cost).toLocaleString()}`],
                                  ['Last repair', summary.last_repair_date
                                    ? new Date(summary.last_repair_date).toLocaleDateString()
                                    : 'None']
                                ].map(([label, value]) => (

                                  <Grid size={{ xs: 6, md: 3 }} key={label}>
                                    <Typography variant="h6" fontWeight={700}>
                                      {value}
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary">
                                      {label}
                                    </Typography>
                                  </Grid>

                                ))}

                              </Grid>

                            )}


                            {/* DeviceDNA timeline */}

                            {loadingHistory ? (

                              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                                <CircularProgress />
                              </Box>

                            ) : (

                              <Box>

                                {timeline.map((event, index) => {

                                  const style = EVENT_STYLES[event.type] || EVENT_STYLES.status
                                  const Icon = style.icon
                                  const isLast = index === timeline.length - 1

                                  return (

                                    <Box key={index} sx={{ display: 'flex', gap: 2 }}>

                                      {/* icon and connecting line */}
                                      <Box
                                        sx={{
                                          display: 'flex',
                                          flexDirection: 'column',
                                          alignItems: 'center'
                                        }}
                                      >

                                        <Box
                                          sx={{
                                            width: 36,
                                            height: 36,
                                            borderRadius: '50%',
                                            bgcolor: style.color,
                                            color: '#FFFFFF',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            flexShrink: 0
                                          }}
                                        >
                                          <Icon fontSize="small" />
                                        </Box>

                                        {!isLast && (
                                          <Box
                                            sx={{
                                              width: 2,
                                              flexGrow: 1,
                                              minHeight: 24,
                                              bgcolor: '#E8E1C3'
                                            }}
                                          />
                                        )}

                                      </Box>

                                      {/* event details */}
                                      <Box sx={{ pb: isLast ? 0 : 3, pt: 0.5 }}>

                                        <Typography fontWeight={600}>
                                          {event.title}
                                        </Typography>

                                        <Typography variant="caption" color="text.secondary">
                                          {event.date
                                            ? new Date(event.date).toLocaleString()
                                            : 'Date not recorded'}
                                        </Typography>

                                        {event.details.map((detail, detailIndex) => (
                                          <Typography
                                            key={detailIndex}
                                            variant="body2"
                                            color="text.secondary"
                                          >
                                            {detail}
                                          </Typography>
                                        ))}

                                      </Box>

                                    </Box>

                                  )
                                })}

                                {deviceHistory.length === 0 && (

                                  <Typography color="text.secondary" mt={2}>
                                    No repairs recorded for this phone yet.
                                  </Typography>

                                )}

                              </Box>

                            )}

                          </Box>

                        </TableCell>
                      </TableRow>
                    )}

                  </Fragment>
                )
              })}

            </TableBody>

          </Table>

        </Box>

      )}

    </Container>

  )

}

export default MyDevices
