
import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Tabs,
  Tab,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell,
  Switch,
  FormControlLabel
} from '@mui/material'


// repair progress stages
const statusFlow = {
  'Accepted': 'Device Received',
  'Device Received': 'Diagnosis',
  'Diagnosis': 'Repairing',
  'Repairing': 'Repair Completed',
  'Repair Completed': 'Device Returned'
}


// previous repair stages
const previousStatus = {
  'Device Received': 'Accepted',
  'Diagnosis': 'Device Received',
  'Repairing': 'Diagnosis',
  'Repair Completed': 'Repairing',
  'Device Returned': 'Repair Completed'
}


// coloured dot with the status text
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


function RepairerDashboard() {

  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedPhoto, setSelectedPhoto] = useState(null)

  // remember which requests had a withdrawn proposal
  const [withdrawnRequests, setWithdrawnRequests] = useState({})

  // proposal form states
  const [selectedRequest, setSelectedRequest] = useState(null)
  const [editingProposal, setEditingProposal] = useState(false)
  const [withdrawingProposal, setWithdrawingProposal] = useState(false)
  const [estimatedCost, setEstimatedCost] = useState('')
  const [estimatedDays, setEstimatedDays] = useState('')
  const [proposedSolution, setProposedSolution] = useState('')
  const [additionalNotes, setAdditionalNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [proposalError, setProposalError] = useState('')
  const [proposalSuccess, setProposalSuccess] = useState('')

  // repair progress states
  const [updatingRequestId, setUpdatingRequestId] = useState(null)
  const [progressMessages, setProgressMessages] = useState({})
  const [selectedUndoRequest, setSelectedUndoRequest] = useState(null)

  // tabs and the request that is opened under its row
  const [tab, setTab] = useState('all')
  const [openRequestId, setOpenRequestId] = useState(null)

  // this repairer's own rating from customer reviews
  const [rating, setRating] = useState(null)

  // requests from the repairer's own city are shown first
  const [repairerCity, setRepairerCity] = useState(null)
  const [showAllCities, setShowAllCities] = useState(false)


  // whether a request is in this repairer's city
  // (your own jobs and older requests without a city are always shown)
  const isInMyCity = (request) =>
    !repairerCity ||
    !request.city ||
    Boolean(request.my_proposal) ||
    request.city.trim().toLowerCase() === repairerCity.trim().toLowerCase()

  const areaRequests = showAllCities
    ? requests
    : requests.filter(isInMyCity)


  // summary numbers for the dashboard
  const openCount = areaRequests.filter(
    (request) => request.status === 'Submitted' && !request.my_proposal
  ).length

  const pendingCount = areaRequests.filter(
    (request) => request.my_proposal?.status === 'Pending'
  ).length

  const activeCount = areaRequests.filter(
    (request) =>
      request.my_proposal?.status === 'Accepted' &&
      request.status !== 'Device Returned'
  ).length

  const completedCount = areaRequests.filter(
    (request) =>
      request.my_proposal?.status === 'Accepted' &&
      request.status === 'Device Returned'
  ).length


  // one-line summary under the heading
  const summaryParts = []

  if (openCount > 0) {
    summaryParts.push(
      `${openCount} new request${openCount !== 1 ? 's are' : ' is'} waiting for a quote`
    )
  }

  if (activeCount > 0) {
    summaryParts.push(
      `${activeCount} repair${activeCount !== 1 ? 's are' : ' is'} in progress`
    )
  }

  const summaryText = summaryParts.length > 0
    ? summaryParts.join(' and ') + '.'
    : 'View and manage incoming repair requests.'


  // requests shown in the selected tab
  const visibleRequests = areaRequests.filter((request) => {

    if (tab === 'open') {
      return request.status === 'Submitted' && !request.my_proposal
    }

    if (tab === 'mine') return request.my_proposal?.status === 'Pending'

    if (tab === 'repair') {
      return (
        request.my_proposal?.status === 'Accepted' &&
        request.status !== 'Device Returned'
      )
    }

    if (tab === 'done') {
      return (
        request.my_proposal?.status === 'Accepted' &&
        request.status === 'Device Returned'
      )
    }

    return true
  })


  // status text and colour for each request
  const getRequestStatus = (request) => {

    if (
      request.status !== 'Submitted' &&
      request.my_proposal?.status !== 'Accepted'
    ) {
      return { text: 'Not selected', color: '#8C8571' }
    }

    if (request.status === 'Submitted') {

      if (!request.my_proposal) {
        return {
          text: withdrawnRequests[request.id]
            ? 'Your proposal was withdrawn'
            : 'Open, no proposal yet',
          color: '#3A78A8'
        }
      }

      if (request.my_proposal.status === 'Pending') {
        return {
          text: `Your proposal: ৳${Number(request.my_proposal.estimated_cost).toLocaleString()} · ${request.my_proposal.estimated_days} days`,
          color: '#B7791F'
        }
      }

      return { text: `Proposal ${request.my_proposal.status}`, color: '#8C8571' }
    }

    if (request.status === 'Device Returned') {
      return { text: 'Done: device returned', color: '#2E7D32' }
    }

    return { text: `In repair: ${request.status}`, color: '#8A7128' }
  }


  // get incoming repair requests
  useEffect(() => {

    const fetchRequests = async () => {

      try {
        const response = await fetch('/api/repairer/requests', {
          credentials: 'include'
        })

        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.message || 'Could not load repair requests.')
        }

        setRequests(data.requests)
        setRepairerCity(data.repairer_city || null)

      } catch (error) {
        setError(error.message)

      } finally {
        setLoading(false)
      }
    }

    fetchRequests()

  }, [])


  // get this repairer's rating from their public profile
  useEffect(() => {

    const fetchRating = async () => {

      try {
        const meResponse = await fetch('/api/me', {
          credentials: 'include'
        })

        if (!meResponse.ok) return

        const meData = await meResponse.json()
        const me = meData.user || meData

        const response = await fetch(`/api/repairers/${me.id}`)

        // pending repairers have no public profile yet
        if (!response.ok) return

        const data = await response.json()

        setRating({
          repairerId: me.id,
          average: data.average_rating,
          count: data.review_count || 0
        })

      } catch (error) {
        // the rating is optional, the dashboard still works without it
      }
    }

    fetchRating()

  }, [])


  // open proposal form for a new proposal
  const openProposalForm = (request) => {

    setSelectedRequest(request)
    setEditingProposal(false)
    setWithdrawingProposal(false)
    setEstimatedCost('')
    setEstimatedDays('')
    setProposedSolution('')
    setAdditionalNotes('')
    setProposalError('')
    setProposalSuccess('')
  }


  // open proposal form for editing
  const openEditProposal = (request) => {

    setSelectedRequest(request)
    setEditingProposal(true)
    setWithdrawingProposal(false)

    setEstimatedCost(request.my_proposal.estimated_cost)
    setEstimatedDays(request.my_proposal.estimated_days)
    setProposedSolution(request.my_proposal.proposed_solution)
    setAdditionalNotes(request.my_proposal.additional_notes || '')

    setProposalError('')
    setProposalSuccess('')
  }


  // close proposal form
  const closeProposalForm = () => {

    if (submitting) return

    setSelectedRequest(null)
    setEditingProposal(false)
    setWithdrawingProposal(false)
    setProposalError('')
    setProposalSuccess('')
  }


  // submit or update repair proposal
  const handleSubmitProposal = async () => {

    setProposalError('')
    setProposalSuccess('')

    if (
      !estimatedCost ||
      !estimatedDays ||
      !proposedSolution.trim()
    ) {
      setProposalError('Please fill in all required fields.')
      return
    }

    if (
      Number(estimatedCost) <= 0 ||
      Number(estimatedDays) <= 0 ||
      !Number.isInteger(Number(estimatedDays))
    ) {
      setProposalError('Enter a valid cost and a whole number of repair days.')
      return
    }

    try {

      setSubmitting(true)

      const url = editingProposal
        ? `/api/repairer/proposals/${selectedRequest.my_proposal.id}`
        : `/api/repairer/requests/${selectedRequest.id}/proposals`

      const response = await fetch(url, {
        method: editingProposal ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          estimated_cost: estimatedCost,
          estimated_days: estimatedDays,
          proposed_solution: proposedSolution.trim(),
          additional_notes: additionalNotes.trim()
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Could not save repair proposal.'
        )
      }

      // refresh requests to get the latest proposal details
      const refreshResponse = await fetch('/api/repairer/requests', {
        credentials: 'include'
      })

      const refreshData = await refreshResponse.json()

      if (!refreshResponse.ok) {
        throw new Error('Proposal saved, but could not refresh requests.')
      }

      setRequests(refreshData.requests)

      // remove the withdrawn message after a new proposal is submitted
      if (!editingProposal) {
        setWithdrawnRequests((previous) => ({
          ...previous,
          [selectedRequest.id]: false
        }))
      }

      setProposalSuccess(
        editingProposal
          ? 'Your repair proposal was updated successfully!'
          : 'Your repair proposal was submitted successfully!'
      )

    } catch (error) {
      setProposalError(error.message)

    } finally {
      setSubmitting(false)
    }
  }


  // withdraw repair proposal
  const handleWithdrawProposal = async () => {

    if (!selectedRequest?.my_proposal) return

    try {

      setSubmitting(true)
      setProposalError('')

      const response = await fetch(
        `/api/repairer/proposals/${selectedRequest.my_proposal.id}/withdraw`,
        {
          method: 'PUT',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not withdraw proposal.')
      }

      // immediately remove the withdrawn proposal from the active request
      setRequests((previous) =>
        previous.map((item) =>
          item.id === selectedRequest.id
            ? {
                ...item,
                my_proposal: null
              }
            : item
        )
      )

      // remember that this request had a withdrawn proposal
      setWithdrawnRequests((previous) => ({
        ...previous,
        [selectedRequest.id]: true
      }))

      setSelectedRequest(null)
      setWithdrawingProposal(false)
      setProposalError('')

    } catch (error) {
      setProposalError(error.message)

    } finally {
      setSubmitting(false)
    }
  }


  // update repair progress
  const handleUpdateProgress = async (request) => {

    const nextStatus = statusFlow[request.status]

    if (!nextStatus) return

    setProgressMessages((previous) => ({
      ...previous,
      [request.id]: null
    }))

    try {

      setUpdatingRequestId(request.id)

      const response = await fetch(
        `/api/repairer/requests/${request.id}/status`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          credentials: 'include',
          body: JSON.stringify({
            status: nextStatus
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not update repair progress.')
      }

      setRequests((previous) =>
        previous.map((item) =>
          item.id === request.id
            ? { ...item, status: data.status }
            : item
        )
      )

      setProgressMessages((previous) => ({
        ...previous,
        [request.id]: {
          type: 'success',
          message: `Repair progress updated to ${data.status}.`
        }
      }))

    } catch (error) {

      setProgressMessages((previous) => ({
        ...previous,
        [request.id]: {
          type: 'error',
          message: error.message
        }
      }))

    } finally {
      setUpdatingRequestId(null)
    }
  }


  // open undo confirmation
  const openUndoConfirmation = (request) => {
    setSelectedUndoRequest(request)
  }


  // close undo confirmation
  const closeUndoConfirmation = () => {

    if (updatingRequestId !== null) return

    setSelectedUndoRequest(null)
  }


  // move repair progress back by one stage
  const handleUndoProgress = async () => {

    if (!selectedUndoRequest) return

    const request = selectedUndoRequest

    setProgressMessages((previous) => ({
      ...previous,
      [request.id]: null
    }))

    try {

      setUpdatingRequestId(request.id)

      const response = await fetch(
        `/api/repairer/requests/${request.id}/undo-status`,
        {
          method: 'PUT',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not reverse repair progress.')
      }

      setRequests((previous) =>
        previous.map((item) =>
          item.id === request.id
            ? { ...item, status: data.status }
            : item
        )
      )

      setProgressMessages((previous) => ({
        ...previous,
        [request.id]: {
          type: 'success',
          message: `Repair progress moved back to ${data.status}.`
        }
      }))

      setSelectedUndoRequest(null)

    } catch (error) {

      setProgressMessages((previous) => ({
        ...previous,
        [request.id]: {
          type: 'error',
          message: error.message
        }
      }))

    } finally {
      setUpdatingRequestId(null)
    }
  }


  return (
    <Container maxWidth="lg" sx={{ pt: 6, pb: 8 }}>

      {/* dashboard heading */}
      <Box mb={4}>
        <Typography variant="h4" fontWeight={700}>
          Repair requests
        </Typography>

        <Typography color="text.secondary" mt={0.5}>
          {loading ? 'Loading repair requests...' : summaryText}
        </Typography>

        {/* your rating from customers */}
        {rating && (
          <Typography variant="body2" mt={1}>
            {rating.count > 0 ? (
              <>
                <Box component="span" sx={{ color: '#E0A800' }}>★</Box>
                {' '}<strong>{rating.average}</strong>
                <Box component="span" sx={{ color: 'text.secondary' }}>
                  {' '}from {rating.count} review{rating.count === 1 ? '' : 's'} ·{' '}
                </Box>
              </>
            ) : (
              <Box component="span" sx={{ color: 'text.secondary' }}>
                No reviews yet ·{' '}
              </Box>
            )}

            <Box
              component={Link}
              to={`/repairers/${rating.repairerId}`}
              sx={{ color: 'primary.dark', fontWeight: 600 }}
            >
              See your public profile
            </Box>
          </Typography>
        )}
      </Box>


      {/* loading */}
      {loading && (
        <Box display="flex" justifyContent="center" py={5}>
          <CircularProgress />
        </Box>
      )}


      {/* error */}
      {!loading && error && (
        <Alert severity="error">
          {error}
        </Alert>
      )}


      {/* no requests */}
      {!loading && !error && requests.length === 0 && (
        <Box sx={{ py: 6, textAlign: 'center', borderTop: '1px solid #E8E1C3' }}>
          <Typography variant="h6" fontWeight={600}>
            No incoming requests yet
          </Typography>

          <Typography color="text.secondary" mt={1}>
            New customer repair requests will appear here.
          </Typography>
        </Box>
      )}


      {/* display incoming requests */}
      {!loading && !error && requests.length > 0 && (
        <>

          {/* filter tabs */}
          <Tabs
            value={tab}
            onChange={(event, value) => setTab(value)}
            variant="scrollable"
            allowScrollButtonsMobile
            sx={{
              borderBottom: '1px solid #E8E1C3',
              '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minWidth: 0, px: 0, mr: 3 }
            }}
          >
            <Tab value="all" label={`All (${areaRequests.length})`} />
            <Tab value="open" label={`Open (${openCount})`} />
            <Tab value="mine" label={`My proposals (${pendingCount})`} />
            <Tab value="repair" label={`In repair (${activeCount})`} />
            <Tab value="done" label={`Done (${completedCount})`} />
          </Tabs>


          {/* city filter */}
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 1,
              py: 1.5,
              borderBottom: '1px solid #EFE9D6'
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {!repairerCity
                ? 'Add your city in your business profile to see requests from your area first.'
                : showAllCities
                  ? 'Showing requests from all cities.'
                  : `Showing requests in ${repairerCity}.`}
            </Typography>

            {repairerCity && (
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={showAllCities}
                    onChange={(event) => setShowAllCities(event.target.checked)}
                  />
                }
                label={<Typography variant="body2">Show all cities</Typography>}
                sx={{ mr: 0 }}
              />
            )}
          </Box>


          {visibleRequests.length === 0 && (
            <Typography color="text.secondary" sx={{ py: 4 }}>
              No requests here.
            </Typography>
          )}


          {visibleRequests.length > 0 && (
            <Box sx={{ overflowX: 'auto' }}>

              <Table sx={{ minWidth: 940, '& td, & th': { borderColor: '#EFE9D6' } }}>

                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: 'text.secondary', pl: 0 }}>Phone</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Problem</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Customer</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>City</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Status</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Submitted</TableCell>
                    <TableCell sx={{ pr: 0 }} />
                  </TableRow>
                </TableHead>

                <TableBody>

                  {visibleRequests.map((request) => {

                    const statusDisplay = getRequestStatus(request)
                    const isOpen = openRequestId === request.id

                    const inRepair =
                      request.my_proposal?.status === 'Accepted' &&
                      request.status !== 'Device Returned'

                    return (
                      <Fragment key={request.report_id}>

                        <TableRow>

                          <TableCell sx={{ pl: 0 }}>
                            <Typography fontWeight={600}>
                              {request.brand} {request.model}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                              {request.report_id}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {request.problems.length > 0
                              ? request.problems.join(', ')
                              : request.description || 'No predefined problems selected'}
                          </TableCell>

                          <TableCell sx={{ color: 'text.secondary' }}>
                            {request.customer_name}
                          </TableCell>

                          <TableCell sx={{ color: 'text.secondary' }}>
                            {request.city || '—'}
                          </TableCell>

                          <TableCell>
                            <StatusDot color={statusDisplay.color}>
                              {statusDisplay.text}
                            </StatusDot>
                          </TableCell>

                          <TableCell sx={{ color: 'text.secondary' }}>
                            {new Date(request.created_at).toLocaleDateString()}
                          </TableCell>

                          <TableCell align="right" sx={{ pr: 0, whiteSpace: 'nowrap' }}>

                            {request.status === 'Submitted' && !request.my_proposal && (
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() => openProposalForm(request)}
                                sx={{ mr: 1 }}
                              >
                                {withdrawnRequests[request.id]
                                  ? 'Send new proposal'
                                  : 'Send proposal'}
                              </Button>
                            )}

                            {request.status === 'Submitted' &&
                              request.my_proposal?.status === 'Pending' && (
                              <Button
                                size="small"
                                onClick={() => openEditProposal(request)}
                              >
                                Edit proposal
                              </Button>
                            )}

                            <Button
                              size="small"
                              color="inherit"
                              onClick={() => setOpenRequestId(isOpen ? null : request.id)}
                            >
                              {isOpen
                                ? 'Hide'
                                : inRepair ? 'Update stage' : 'Details'}
                            </Button>

                          </TableCell>

                        </TableRow>


                        {/* details, proposal and progress under the row */}
                        {isOpen && (
                          <TableRow>

                            <TableCell colSpan={7} sx={{ px: 0, pt: 0 }}>

                              <Box
                                sx={{
                                  backgroundColor: '#F7F3E6',
                                  borderRadius: 2,
                                  p: { xs: 2, sm: 3 }
                                }}
                              >

                                <Typography fontWeight={600}>
                                  Customer: {request.customer_name}
                                </Typography>

                                <Typography mt={1} fontWeight={600}>
                                  Problem category: {request.category}
                                </Typography>

                                <Typography mt={1} fontWeight={600}>
                                  City: {request.city || 'Not given'}
                                </Typography>

                                <Typography mt={1} fontWeight={600}>
                                  Reported problems:
                                </Typography>

                                <Typography color="text.secondary">
                                  {request.problems.length > 0
                                    ? request.problems.join(', ')
                                    : 'No predefined problems selected'}
                                </Typography>

                                {request.description && (
                                  <Box mt={2}>
                                    <Typography fontWeight={600}>
                                      Customer description:
                                    </Typography>

                                    <Typography color="text.secondary">
                                      {request.description}
                                    </Typography>
                                  </Box>
                                )}


                                {/* customer device photos */}
                                {request.photos?.length > 0 && (
                                  <Box mt={2}>
                                    <Typography fontWeight={600} mb={1}>
                                      Device Photos ({request.photos.length})
                                    </Typography>

                                    <Stack
                                      direction="row"
                                      spacing={2}
                                      flexWrap="wrap"
                                      useFlexGap
                                    >
                                      {request.photos.map((photo) => (
                                        <Box
                                          key={photo.id}
                                          component="img"
                                          src={photo.url}
                                          alt="Customer device"
                                          onClick={() => setSelectedPhoto(photo.url)}
                                          sx={{
                                            width: 88,
                                            height: 88,
                                            objectFit: 'cover',
                                            borderRadius: 2,
                                            border: '1px solid #E8E1C3',
                                            cursor: 'pointer',
                                            '&:hover': {
                                              opacity: 0.8
                                            }
                                          }}
                                        />
                                      ))}
                                    </Stack>

                                    <Typography
                                      variant="caption"
                                      color="text.secondary"
                                      display="block"
                                      mt={1}
                                    >
                                      Click a photo to view it in full size.
                                    </Typography>
                                  </Box>
                                )}


                                <Typography
                                  variant="caption"
                                  color="text.secondary"
                                  display="block"
                                  mt={2}
                                >
                                  Submitted: {new Date(request.created_at).toLocaleString()}
                                </Typography>


                                <Divider sx={{ my: 2 }} />


                              {/* proposal management buttons */}
                              {request.status === 'Submitted' && (

                                <Box>

                                  {!request.my_proposal && (

                                    <Box>

                                      {withdrawnRequests[request.id] && (
                                        <Alert severity="info" sx={{ mb: 2 }}>
                                          Your previous proposal was withdrawn. Would you like to submit another?
                                        </Alert>
                                      )}

                                      <Button
                                        variant="contained"
                                        onClick={() => openProposalForm(request)}
                                      >
                                        {withdrawnRequests[request.id]
                                          ? 'Submit a New Proposal'
                                          : 'Submit Proposal'}
                                      </Button>

                                    </Box>
                                  )}

                                  {request.my_proposal?.status === 'Pending' && (
                                    <Stack direction="row" spacing={1} flexWrap="wrap">

                                      <Button
                                        variant="contained"
                                        onClick={() => openEditProposal(request)}
                                      >
                                        Edit Proposal
                                      </Button>

                                      <Button
                                        variant="outlined"
                                        color="error"
                                        onClick={() => {
                                          setSelectedRequest(request)
                                          setWithdrawingProposal(true)
                                          setProposalError('')
                                        }}
                                      >
                                        Withdraw Proposal
                                      </Button>

                                    </Stack>
                                  )}

                                  {request.my_proposal?.status === 'Rejected' && (
                                    <Chip
                                      label="Proposal Rejected"
                                      color="error"
                                      variant="outlined"
                                    />
                                  )}

                                  {request.my_proposal?.status === 'Accepted' && (
                                    <Chip
                                      label="Proposal Accepted"
                                      color="success"
                                      variant="outlined"
                                    />
                                  )}

                                </Box>
                              )}


                              {/* another repairer was selected */}
                              {request.status !== 'Submitted' &&
                                request.my_proposal?.status !== 'Accepted' && (
                                <Alert severity="info">
                                  This phone is already being repaired by another repairer.
                                  The customer did not select your proposal.
                                </Alert>
                              )}


                              {/* repair progress controls */}
                              {statusFlow[request.status] &&
                                request.my_proposal?.status === 'Accepted' && (
                                <Box>

                                  <Typography fontWeight={600} mb={1}>
                                    Repair Progress
                                  </Typography>

                                  <Typography color="text.secondary" mb={2}>
                                    Current stage: {request.status}
                                  </Typography>

                                  {progressMessages[request.id] && (
                                    <Alert
                                      severity={progressMessages[request.id].type}
                                      sx={{ mb: 2 }}
                                    >
                                      {progressMessages[request.id].message}
                                    </Alert>
                                  )}

                                  <Stack
                                    direction="row"
                                    spacing={1}
                                    flexWrap="wrap"
                                    useFlexGap
                                  >

                                    <Button
                                      variant="contained"
                                      onClick={() => handleUpdateProgress(request)}
                                      disabled={updatingRequestId !== null}
                                    >
                                      {updatingRequestId === request.id
                                        ? 'Updating...'
                                        : `Move to ${statusFlow[request.status]}`}
                                    </Button>

                                    {previousStatus[request.status] && (
                                      <Button
                                        variant="outlined"
                                        color="inherit"
                                        onClick={() => openUndoConfirmation(request)}
                                        disabled={updatingRequestId !== null}
                                      >
                                        Go Back One Stage
                                      </Button>
                                    )}

                                  </Stack>

                                </Box>
                              )}


                              {/* completed repair */}
                              {request.status === 'Device Returned' &&
                                request.my_proposal?.status === 'Accepted' && (
                                <Box>
                                  {progressMessages[request.id] && (
                                    <Alert severity={progressMessages[request.id].type} sx={{ mb: 2 }}>
                                      {progressMessages[request.id].message}
                                    </Alert>
                                  )}

                                  <Alert severity="success" sx={{ mb: 2 }}>
                                    This repair has been completed and the device has been returned.
                                  </Alert>

                                  <Button
                                    variant="outlined"
                                    color="inherit"
                                    onClick={() => openUndoConfirmation(request)}
                                    disabled={updatingRequestId !== null}
                                  >
                                    Go Back One Stage
                                  </Button>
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

        </>
      )}


      {/* proposal form dialog */}
      <Dialog
        open={Boolean(selectedRequest) && !withdrawingProposal}
        onClose={closeProposalForm}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle fontWeight={700}>
          {editingProposal ? 'Edit Repair Proposal' : 'Submit Repair Proposal'}
        </DialogTitle>

        <DialogContent>

          {selectedRequest && (
            <Typography color="text.secondary" mb={2}>
              {selectedRequest.brand} {selectedRequest.model}
              {' '}· {selectedRequest.report_id}
            </Typography>
          )}

          {proposalError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {proposalError}
            </Alert>
          )}

          {proposalSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {proposalSuccess}
            </Alert>
          )}

          <Stack spacing={2} mt={1}>

            <TextField
              label="Estimated Cost (৳)"
              type="number"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              fullWidth
              required
              disabled={submitting || Boolean(proposalSuccess)}
              inputProps={{ min: 1 }}
            />

            <TextField
              label="Estimated Repair Time (Days)"
              type="number"
              value={estimatedDays}
              onChange={(e) => setEstimatedDays(e.target.value)}
              fullWidth
              required
              disabled={submitting || Boolean(proposalSuccess)}
              inputProps={{ min: 1, step: 1 }}
            />

            <TextField
              label="Proposed Solution"
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              fullWidth
              required
              multiline
              rows={3}
              disabled={submitting || Boolean(proposalSuccess)}
              placeholder="Explain how you plan to repair the device."
            />

            <TextField
              label="Additional Notes (Optional)"
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              fullWidth
              multiline
              rows={2}
              disabled={submitting || Boolean(proposalSuccess)}
              placeholder="Mention any additional information for the customer."
            />

          </Stack>

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>

          {proposalSuccess ? (

            <Button
              variant="contained"
              onClick={closeProposalForm}
            >
              Done
            </Button>

          ) : (
            <>
              <Button
                onClick={closeProposalForm}
                disabled={submitting}
              >
                Cancel
              </Button>

              <Button
                variant="contained"
                onClick={handleSubmitProposal}
                disabled={submitting}
              >
                {submitting
                  ? 'Saving...'
                  : editingProposal
                    ? 'Save Changes'
                    : 'Submit Proposal'}
              </Button>
            </>
          )}

        </DialogActions>
      </Dialog>


      {/* withdraw proposal confirmation dialog */}
      <Dialog
        open={withdrawingProposal && Boolean(selectedRequest)}
        onClose={() => {
          if (submitting) return
          setWithdrawingProposal(false)
          setSelectedRequest(null)
          setProposalError('')
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle fontWeight={700}>
          Withdraw Proposal?
        </DialogTitle>

        <DialogContent>

          <Typography color="text.secondary">
            Are you sure you want to withdraw your proposal for this repair request?
          </Typography>

          <Alert severity="warning" sx={{ mt: 2 }}>
            Once withdrawn, this proposal cannot be edited or accepted.
          </Alert>

          {proposalError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {proposalError}
            </Alert>
          )}

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>

          <Button
            onClick={() => {
              setWithdrawingProposal(false)
              setSelectedRequest(null)
              setProposalError('')
            }}
            disabled={submitting}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="error"
            onClick={handleWithdrawProposal}
            disabled={submitting}
          >
            {submitting ? 'Withdrawing...' : 'Confirm Withdrawal'}
          </Button>

        </DialogActions>
      </Dialog>


      {/* undo confirmation dialog */}
      <Dialog
        open={Boolean(selectedUndoRequest)}
        onClose={closeUndoConfirmation}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle fontWeight={700}>
          Move Repair Back?
        </DialogTitle>

        <DialogContent>

          {selectedUndoRequest && (
            <>
              <Typography color="text.secondary" mb={2}>
                Are you sure you want to move this repair back by one stage?
              </Typography>

              <Typography fontWeight={600}>
                Current stage: {selectedUndoRequest.status}
              </Typography>

              <Typography color="text.secondary">
                Previous stage: {previousStatus[selectedUndoRequest.status]}
              </Typography>

              <Alert severity="warning" sx={{ mt: 2 }}>
                The customer's repair progress will also be updated.
              </Alert>
            </>
          )}

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>

          <Button
            onClick={closeUndoConfirmation}
            disabled={updatingRequestId !== null}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="warning"
            onClick={handleUndoProgress}
            disabled={updatingRequestId !== null}
          >
            {updatingRequestId !== null ? 'Updating...' : 'Confirm'}
          </Button>

        </DialogActions>
      </Dialog>


      {/* full-size photo dialog */}
      <Dialog
        open={Boolean(selectedPhoto)}
        onClose={() => setSelectedPhoto(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogContent sx={{ p: 1, textAlign: 'center' }}>
          {selectedPhoto && (
            <Box
              component="img"
              src={selectedPhoto}
              alt="Full-size customer device"
              sx={{
                maxWidth: '100%',
                maxHeight: '75vh',
                objectFit: 'contain'
              }}
            />
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setSelectedPhoto(null)}>
            Close
          </Button>
        </DialogActions>
      </Dialog>

    </Container>
  )
}

export default RepairerDashboard
