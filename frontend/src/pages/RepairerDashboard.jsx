
import { useEffect, useState } from 'react'

import {
  Box,
  Container,
  Paper,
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
  TextField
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


// small summary number card
function StatCard({ label, value, color }) {

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2.5,
        border: '1px solid #E8E1C3',
        borderRadius: 3,
        backgroundColor: '#FFFFFF'
      }}
    >
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>

      <Typography
        variant="h4"
        fontWeight={700}
        sx={{ color: color || 'text.primary', mt: 0.5 }}
      >
        {value}
      </Typography>
    </Paper>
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


  // summary numbers for the dashboard
  const openCount = requests.filter(
    (request) => request.status === 'Submitted' && !request.my_proposal
  ).length

  const pendingCount = requests.filter(
    (request) => request.my_proposal?.status === 'Pending'
  ).length

  const activeCount = requests.filter(
    (request) =>
      request.my_proposal?.status === 'Accepted' &&
      request.status !== 'Device Returned'
  ).length

  const completedCount = requests.filter(
    (request) =>
      request.my_proposal?.status === 'Accepted' &&
      request.status === 'Device Returned'
  ).length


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

      } catch (error) {
        setError(error.message)

      } finally {
        setLoading(false)
      }
    }

    fetchRequests()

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
        <Typography
          variant="h4"
          fontWeight={700}
          color="primary.dark"
        >
          Repairer Dashboard
        </Typography>

        <Typography color="text.secondary" mt={1}>
          View and manage incoming repair requests.
        </Typography>
      </Box>


      {/* summary numbers */}
      {!loading && !error && (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr 1fr',
              md: 'repeat(4, 1fr)'
            },
            gap: 2,
            mb: 5
          }}
        >
          <StatCard
            label="Open requests"
            value={openCount}
            color="secondary.main"
          />
          <StatCard label="My pending proposals" value={pendingCount} />
          <StatCard
            label="Active repairs"
            value={activeCount}
            color="primary.main"
          />
          <StatCard
            label="Completed repairs"
            value={completedCount}
            color="success.main"
          />
        </Box>
      )}


      {/* incoming requests */}
      <Box mb={3}>
        <Typography variant="h5" fontWeight={700}>
          Incoming Repair Requests
        </Typography>

        <Typography color="text.secondary" mt={0.5}>
          Repair requests submitted by FixFair users.
        </Typography>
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
        <Paper
          elevation={0}
          sx={{
            p: 4,
            textAlign: 'center',
            border: '1px solid #E8E1C3',
            borderRadius: 4
          }}
        >
          <Typography variant="h6" fontWeight={600}>
            No incoming requests yet
          </Typography>

          <Typography color="text.secondary" mt={1}>
            New customer repair requests will appear here.
          </Typography>
        </Paper>
      )}


      {/* display incoming requests */}
      {!loading && !error && requests.length > 0 && (

        <Stack spacing={2}>

          {requests.map((request) => (

            <Paper
              key={request.report_id}
              elevation={0}
              sx={{
                p: 3,
                border: '1px solid #E8E1C3',
                borderRadius: 4
              }}
            >

              <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                flexWrap="wrap"
                gap={2}
              >

                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    {request.brand} {request.model}
                  </Typography>

                  <Typography variant="body2" color="text.secondary">
                    Report ID: {request.report_id}
                  </Typography>
                </Box>

                <Chip
                  label={
                    request.status !== 'Submitted' &&
                    request.my_proposal?.status !== 'Accepted'
                      ? 'Not selected'
                      : request.status
                  }
                  color={
                    request.status !== 'Submitted' &&
                    request.my_proposal?.status !== 'Accepted'
                      ? 'default'
                      : 'info'
                  }
                  variant="outlined"
                />

              </Box>

              <Divider sx={{ my: 2 }} />

              <Typography fontWeight={600}>
                Customer: {request.customer_name}
              </Typography>

              <Typography mt={1} fontWeight={600}>
                Problem category: {request.category}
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

            </Paper>

          ))}

        </Stack>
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
