
import { Fragment, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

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
  DialogContentText,
  DialogActions,
  Rating,
  TextField,
  Stepper,
  Step,
  StepLabel,
  Tabs,
  Tab,
  Table,
  TableHead,
  TableBody,
  TableRow,
  TableCell
} from '@mui/material'


// repair progress stages
const repairStages = [
  'Accepted',
  'Device Received',
  'Diagnosis',
  'Repairing',
  'Repair Completed',
  'Device Returned'
]


function RepairProgress({ status }) {

  const currentStage = repairStages.indexOf(status)

  if (currentStage === -1) return null

  // mark all stages completed when the device is returned
  const activeStep = status === 'Device Returned'
    ? repairStages.length
    : currentStage

  return (
    <Box mt={3}>

      <Typography variant="h6" fontWeight={700} mb={1}>
        Repair Progress
      </Typography>

      <Typography color="text.secondary" mb={3}>
        Your device is currently at: <strong>{status}</strong>
      </Typography>

      <Box sx={{ overflowX: 'auto', pb: 1 }}>

        <Stepper
          activeStep={activeStep}
          alternativeLabel
          sx={{
            minWidth: { xs: 620, sm: '100%' },

            '& .MuiStepLabel-label': {
              fontSize: '0.75rem'
            },

            '& .MuiStepIcon-root.Mui-completed': {
              color: '#8A7128'
            },

            '& .MuiStepIcon-root.Mui-active': {
              color: '#8A7128'
            },

            '& .MuiStepConnector-line': {
              borderColor: '#E8E1C3'
            }
          }}
        >

          {repairStages.map((stage, index) => (

            <Step
              key={stage}
              completed={index < activeStep}
            >
              <StepLabel>
                {stage}
              </StepLabel>
            </Step>

          ))}

        </Stepper>

      </Box>

      <Typography
        variant="caption"
        color="text.secondary"
        display="block"
        mt={1}
      >
        Your repairer will update these stages as your device moves through the repair process.
      </Typography>

    </Box>
  )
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


// friendly status text and colour for each report
function getStatusDisplay(status) {

  if (status === 'Submitted') {
    return { text: 'Waiting for proposals', color: '#3A78A8' }
  }

  if (status === 'Device Returned') {
    return { text: 'Done: device returned', color: '#2E7D32' }
  }

  return { text: `In repair: ${status}`, color: '#8A7128' }
}


function UserDashboard() {

  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedReport, setSelectedReport] = useState(null)
  const [selectedPhoto, setSelectedPhoto] = useState(null)
  const [deleting, setDeleting] = useState(false)

  // proposal states
  const [selectedProposalReport, setSelectedProposalReport] = useState(null)
  const [proposals, setProposals] = useState([])
  const [proposalsLoading, setProposalsLoading] = useState(false)
  const [proposalsError, setProposalsError] = useState('')

  // accept proposal states
  const [proposalToAccept, setProposalToAccept] = useState(null)
  const [acceptingProposal, setAcceptingProposal] = useState(false)
  const [acceptError, setAcceptError] = useState('')
  const [acceptSuccess, setAcceptSuccess] = useState('')

  // tabs and the report that is opened under its row
  const [tab, setTab] = useState('all')
  const [openReportId, setOpenReportId] = useState(null)

  // leave a review
  const [reviewReport, setReviewReport] = useState(null)
  const [reviewRating, setReviewRating] = useState(0)
  const [reviewComment, setReviewComment] = useState('')
  const [savingReview, setSavingReview] = useState(false)
  const [reviewError, setReviewError] = useState('')
  const [removingReviewId, setRemovingReviewId] = useState(null)


  // summary numbers for the dashboard
  const waitingCount = reports.filter(
    (report) => report.status === 'Submitted'
  ).length

  const inProgressCount = reports.filter(
    (report) =>
      report.status !== 'Submitted' &&
      report.status !== 'Device Returned'
  ).length

  const completedCount = reports.filter(
    (report) => report.status === 'Device Returned'
  ).length


  // one-line summary under the heading
  const summaryParts = []

  if (waitingCount > 0) {
    summaryParts.push(
      `${waitingCount} report${waitingCount !== 1 ? 's are' : ' is'} waiting for proposals`
    )
  }

  if (inProgressCount > 0) {
    summaryParts.push(
      `${inProgressCount} repair${inProgressCount !== 1 ? 's are' : ' is'} in progress`
    )
  }

  const summaryText = summaryParts.length > 0
    ? summaryParts.join(' and ') + '.'
    : 'View your submitted reports and keep track of your device repairs.'


  // reports shown in the selected tab
  const visibleReports = reports.filter((report) => {

    if (tab === 'waiting') return report.status === 'Submitted'

    if (tab === 'repair') {
      return report.status !== 'Submitted' && report.status !== 'Device Returned'
    }

    if (tab === 'done') return report.status === 'Device Returned'

    return true
  })


  // get the logged-in user's reports
  const fetchReports = async () => {

    try {
      const response = await fetch('/api/my-reports', {
        credentials: 'include'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load reports.')
      }

      setReports(data.reports)
      setError('')

    } catch (error) {
      setError(error.message)

    } finally {
      setLoading(false)
    }
  }


  useEffect(() => {
    fetchReports()
  }, [])


  // delete the selected report
  const handleDeleteReport = async () => {

    if (!selectedReport) return

    setDeleting(true)

    try {
      const response = await fetch(
        `/api/my-reports/${selectedReport.report_id}`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not delete report.')
      }

      setReports((previousReports) =>
        previousReports.filter(
          (report) => report.report_id !== selectedReport.report_id
        )
      )

      setSelectedReport(null)

    } catch (error) {
      setError(error.message)

    } finally {
      setDeleting(false)
    }
  }


  // get proposals for a selected repair report
  const handleViewProposals = async (report) => {

    setSelectedProposalReport(report)
    setProposals([])
    setProposalsError('')
    setAcceptError('')
    setAcceptSuccess('')
    setProposalsLoading(true)

    try {

      const response = await fetch(
        `/api/my-reports/${report.report_id}/proposals`,
        {
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not load proposals.')
      }

      setProposals(data.proposals)

    } catch (error) {
      setProposalsError(error.message)

    } finally {
      setProposalsLoading(false)
    }
  }


  // accept the selected proposal
  const handleAcceptProposal = async () => {

    if (!selectedProposalReport || !proposalToAccept) return

    setAcceptingProposal(true)
    setAcceptError('')
    setAcceptSuccess('')

    try {

      const response = await fetch(
        `/api/my-reports/${selectedProposalReport.report_id}/proposals/${proposalToAccept.id}/accept`,
        {
          method: 'POST',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not accept proposal.')
      }

      // update proposal statuses on the page
      setProposals((previousProposals) =>
        previousProposals.map((proposal) => ({
          ...proposal,
          status: proposal.id === proposalToAccept.id
            ? 'Accepted'
            : 'Rejected'
        }))
      )

      // update report status on the dashboard
      setReports((previousReports) =>
        previousReports.map((report) =>
          report.report_id === selectedProposalReport.report_id
            ? { ...report, status: 'Accepted' }
            : report
        )
      )

      // update the selected report inside the proposal dialog
      setSelectedProposalReport((previous) => ({
        ...previous,
        status: 'Accepted'
      }))

      setAcceptSuccess(data.message)
      setProposalToAccept(null)

    } catch (error) {
      setAcceptError(error.message)

    } finally {
      setAcceptingProposal(false)
    }
  }


  // open the review form for a finished repair
  const openReviewDialog = (report) => {
    setReviewReport(report)
    setReviewRating(0)
    setReviewComment('')
    setReviewError('')
  }


  // send the review
  const handleSubmitReview = async () => {

    if (!reviewRating) {
      setReviewError('Please choose a star rating.')
      return
    }

    setSavingReview(true)
    setReviewError('')

    try {

      const response = await fetch(
        `/api/my-reports/${reviewReport.report_id}/review`,
        {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            rating: reviewRating,
            comment: reviewComment
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not post your review.')
      }

      setReports((previousReports) =>
        previousReports.map((report) =>
          report.report_id === reviewReport.report_id
            ? { ...report, review: data.review, can_review: false }
            : report
        )
      )

      setReviewReport(null)

    } catch (err) {
      setReviewError(err.message)

    } finally {
      setSavingReview(false)
    }
  }


  // remove a review so it can be written again
  const handleRemoveReview = async (report) => {

    if (!window.confirm('Remove your review? You can write a new one afterwards.')) {
      return
    }

    setRemovingReviewId(report.report_id)

    try {

      const response = await fetch(
        `/api/my-reports/${report.report_id}/review`,
        {
          method: 'DELETE',
          credentials: 'include'
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Could not remove your review.')
      }

      setReports((previousReports) =>
        previousReports.map((item) =>
          item.report_id === report.report_id
            ? { ...item, review: null, can_review: true }
            : item
        )
      )

    } catch (err) {
      // shown as a popup so the table stays visible
      window.alert(err.message)

    } finally {
      setRemovingReviewId(null)
    }
  }


  // close proposal dialog
  const closeProposalDialog = () => {
    if (acceptingProposal) return

    setSelectedProposalReport(null)
    setProposals([])
    setProposalsError('')
    setAcceptError('')
    setAcceptSuccess('')
    setProposalToAccept(null)
  }


  return (
    <Container maxWidth="lg" sx={{ pt: 6, pb: 8 }}>

      {/* dashboard heading */}
      <Box
        mb={4}
        display="flex"
        justifyContent="space-between"
        alignItems="flex-end"
        flexWrap="wrap"
        gap={2}
      >
        <Box>
          <Typography variant="h4" fontWeight={700}>
            My repairs
          </Typography>

          <Typography color="text.secondary" mt={0.5}>
            {loading ? 'Loading your reports...' : summaryText}
          </Typography>
        </Box>

        <Button
          component={Link}
          to="/#report"
          variant="contained"
        >
          Report a problem
        </Button>
      </Box>


      {loading && (
        <Box display="flex" justifyContent="center" py={5}>
          <CircularProgress />
        </Box>
      )}


      {!loading && error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}


      {!loading && !error && reports.length === 0 && (
        <Box sx={{ py: 6, textAlign: 'center', borderTop: '1px solid #E8E1C3' }}>
          <Typography variant="h6" fontWeight={600}>
            No reports yet
          </Typography>

          <Typography color="text.secondary" mt={1}>
            You haven't submitted any repair requests.
          </Typography>
        </Box>
      )}


      {!loading && !error && reports.length > 0 && (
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
            <Tab value="all" label={`All (${reports.length})`} />
            <Tab value="waiting" label={`Waiting (${waitingCount})`} />
            <Tab value="repair" label={`In repair (${inProgressCount})`} />
            <Tab value="done" label={`Done (${completedCount})`} />
          </Tabs>


          {visibleReports.length === 0 && (
            <Typography color="text.secondary" sx={{ py: 4 }}>
              No reports here.
            </Typography>
          )}


          {visibleReports.length > 0 && (
            <Box sx={{ overflowX: 'auto' }}>

              <Table sx={{ minWidth: 760, '& td, & th': { borderColor: '#EFE9D6' } }}>

                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: 'text.secondary', pl: 0 }}>Phone</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Problem</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Status</TableCell>
                    <TableCell sx={{ color: 'text.secondary' }}>Submitted</TableCell>
                    <TableCell sx={{ pr: 0 }} />
                  </TableRow>
                </TableHead>

                <TableBody>

                  {visibleReports.map((report) => {

                    const statusDisplay = getStatusDisplay(report.status)
                    const isOpen = openReportId === report.report_id

                    return (
                      <Fragment key={report.report_id}>

                        <TableRow>

                          <TableCell sx={{ pl: 0 }}>
                            <Typography fontWeight={600}>
                              {report.brand} {report.model}
                            </Typography>

                            <Typography variant="body2" color="text.secondary">
                              {report.report_id}
                            </Typography>
                          </TableCell>

                          <TableCell>
                            {report.problems.length > 0
                              ? report.problems.join(', ')
                              : report.description || report.category}
                          </TableCell>

                          <TableCell>
                            <StatusDot color={statusDisplay.color}>
                              {statusDisplay.text}
                            </StatusDot>
                          </TableCell>

                          <TableCell sx={{ color: 'text.secondary' }}>
                            {new Date(report.created_at).toLocaleDateString()}
                          </TableCell>

                          <TableCell align="right" sx={{ pr: 0, whiteSpace: 'nowrap' }}>

                            <Button
                              size="small"
                              onClick={() => handleViewProposals(report)}
                            >
                              View proposals
                            </Button>

                            <Button
                              size="small"
                              color="inherit"
                              onClick={() => setOpenReportId(isOpen ? null : report.report_id)}
                            >
                              {isOpen
                                ? 'Hide'
                                : report.status === 'Submitted' ? 'Details' : 'Track'}
                            </Button>

                            {report.status === 'Submitted' && (
                              <Button
                                size="small"
                                color="error"
                                onClick={() => setSelectedReport(report)}
                              >
                                Delete
                              </Button>
                            )}

                            {report.can_review && (
                              <Button
                                size="small"
                                variant="contained"
                                onClick={() => openReviewDialog(report)}
                                sx={{ ml: 1 }}
                              >
                                Leave a review
                              </Button>
                            )}

                            {report.review && (
                              <>
                                <Typography
                                  component="span"
                                  variant="body2"
                                  color="text.secondary"
                                  sx={{ ml: 1 }}
                                >
                                  You rated ★ {report.review.rating}
                                </Typography>

                                <Button
                                  size="small"
                                  color="error"
                                  disabled={removingReviewId === report.report_id}
                                  onClick={() => handleRemoveReview(report)}
                                >
                                  {removingReviewId === report.report_id ? 'Removing...' : 'Remove'}
                                </Button>
                              </>
                            )}

                          </TableCell>

                        </TableRow>


                        {/* details and progress under the row */}
                        {isOpen && (
                          <TableRow>

                            <TableCell colSpan={5} sx={{ px: 0, pt: 0 }}>

                              <Box
                                sx={{
                                  backgroundColor: '#F7F3E6',
                                  borderRadius: 2,
                                  p: { xs: 2, sm: 3 }
                                }}
                              >

                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>

                                  <Chip
                                    label={report.category}
                                    size="small"
                                    color="secondary"
                                    variant="outlined"
                                  />

                                  {report.problems.map((problem) => (
                                    <Chip
                                      key={problem}
                                      label={problem}
                                      size="small"
                                      sx={{ backgroundColor: '#FFFFFF', color: '#5E4F33' }}
                                    />
                                  ))}

                                </Stack>

                                {report.description && (
                                  <Box mt={2}>
                                    <Typography color="text.secondary" variant="body2">
                                      {report.description}
                                    </Typography>
                                  </Box>
                                )}


                                {/* uploaded device photos */}
                                {report.photos?.length > 0 && (
                                  <Box mt={2}>
                                    <Typography fontWeight={600} mb={1}>
                                      Uploaded Photos ({report.photos.length})
                                    </Typography>

                                    <Stack
                                      direction="row"
                                      spacing={2}
                                      flexWrap="wrap"
                                      useFlexGap
                                    >
                                      {report.photos.map((photo) => (
                                        <Box
                                          key={photo.id}
                                          component="img"
                                          src={photo.url}
                                          alt="Uploaded device"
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
                                  Submitted: {new Date(report.created_at).toLocaleString()}
                                </Typography>


                                {/* repair progress tracker */}
                                <RepairProgress status={report.status} />

                                {report.status === 'Submitted' && (
                                  <Alert severity="info" sx={{ mt: 2 }}>
                                    Waiting for repairers to send proposals. Open
                                    View proposals to compare them.
                                  </Alert>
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


      {/* proposal comparison dialog */}
      <Dialog
        open={Boolean(selectedProposalReport)}
        onClose={closeProposalDialog}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle fontWeight={700}>
          Repair Proposals
        </DialogTitle>

        <DialogContent>

          {selectedProposalReport && (
            <Typography color="text.secondary" mb={2}>
              {selectedProposalReport.brand} {selectedProposalReport.model}
              {' '}· {selectedProposalReport.report_id}
            </Typography>
          )}

          {proposalsLoading && (
            <Box display="flex" justifyContent="center" py={5}>
              <CircularProgress />
            </Box>
          )}

          {proposalsError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {proposalsError}
            </Alert>
          )}

          {acceptSuccess && (
            <Alert severity="success" sx={{ mb: 2 }}>
              {acceptSuccess}
            </Alert>
          )}

          {acceptError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {acceptError}
            </Alert>
          )}

          {!proposalsLoading && !proposalsError && proposals.length === 0 && (
            <Paper
              elevation={0}
              sx={{
                p: 3,
                textAlign: 'center',
                border: '1px solid #E8E1C3',
                borderRadius: 3
              }}
            >
              <Typography fontWeight={600}>
                No proposals yet
              </Typography>

              <Typography color="text.secondary" mt={1}>
                Repairer proposals will appear here when they respond
                to your request.
              </Typography>
            </Paper>
          )}

          {!proposalsLoading && proposals.length > 0 && (
            <Stack spacing={2}>

              <Typography color="text.secondary">
                {proposals.length} proposal{proposals.length !== 1 ? 's' : ''}
                {' '}received. Compare the offers below.
              </Typography>

              {proposals.map((proposal) => (

                <Paper
                  key={proposal.id}
                  elevation={0}
                  sx={{
                    p: 3,
                    border: proposal.status === 'Accepted'
                      ? '2px solid #4CAF50'
                      : '1px solid #E8E1C3',
                    borderRadius: 3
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
                        {proposal.repairer.business_name ||
                          proposal.repairer.name}
                      </Typography>

                      <Typography color="text.secondary">
                        {proposal.repairer.business_name
                          ? `Repairer: ${proposal.repairer.name}`
                          : 'Repairer'}
                      </Typography>
                    </Box>

                    <Chip
                      label={proposal.status}
                      color={
                        proposal.status === 'Accepted'
                          ? 'success'
                          : proposal.status === 'Rejected'
                            ? 'default'
                            : 'info'
                      }
                      variant="outlined"
                    />
                  </Box>

                  <Divider sx={{ my: 2 }} />

                  <Typography
                    variant="h5"
                    fontWeight={700}
                    color="primary.dark"
                  >
                    ৳{Number(proposal.estimated_cost).toLocaleString()}
                  </Typography>

                  <Typography color="text.secondary" mt={0.5}>
                    Estimated repair time: {proposal.estimated_days} days
                  </Typography>

                  <Box mt={2}>
                    <Typography fontWeight={600}>
                      Proposed Solution
                    </Typography>

                    <Typography color="text.secondary">
                      {proposal.proposed_solution}
                    </Typography>
                  </Box>

                  {proposal.additional_notes && (
                    <Box mt={2}>
                      <Typography fontWeight={600}>
                        Additional Notes
                      </Typography>

                      <Typography color="text.secondary">
                        {proposal.additional_notes}
                      </Typography>
                    </Box>
                  )}

                  <Divider sx={{ my: 2 }} />

                  <Typography fontWeight={600}>
                    Repairer Information
                  </Typography>

                  {proposal.repairer.phone_number && (
                    <Typography color="text.secondary" mt={1}>
                      Phone: {proposal.repairer.phone_number}
                    </Typography>
                  )}

                  {proposal.repairer.city && (
                    <Typography color="text.secondary" mt={0.5}>
                      City: {proposal.repairer.city}
                    </Typography>
                  )}

                  {proposal.repairer.shop_address && (
                    <Typography color="text.secondary" mt={0.5}>
                      Shop address: {proposal.repairer.shop_address}
                    </Typography>
                  )}

                  {proposal.repairer.years_of_experience !== null &&
                    proposal.repairer.years_of_experience !== undefined && (
                      <Typography color="text.secondary" mt={0.5}>
                        Experience: {proposal.repairer.years_of_experience} years
                      </Typography>
                    )}

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    display="block"
                    mt={2}
                  >
                    Submitted: {new Date(proposal.created_at).toLocaleString()}
                  </Typography>

                  {proposal.status === 'Pending' &&
                    selectedProposalReport?.status === 'Submitted' && (
                      <Button
                        variant="contained"
                        color="success"
                        sx={{ mt: 2 }}
                        onClick={() => {
                          setAcceptError('')
                          setProposalToAccept(proposal)
                        }}
                      >
                        Accept Proposal
                      </Button>
                    )}

                </Paper>

              ))}

            </Stack>
          )}

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeProposalDialog}>
            Close
          </Button>
        </DialogActions>
      </Dialog>


      {/* accept proposal confirmation dialog */}
      <Dialog
        open={Boolean(proposalToAccept)}
        onClose={() => {
          if (!acceptingProposal) setProposalToAccept(null)
        }}
      >
        <DialogTitle>Accept this proposal?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Are you sure you want to accept this repair proposal?
            Once accepted, all other proposals for this report will be rejected.
          </DialogContentText>

          {proposalToAccept && (
            <Typography fontWeight={700} mt={2}>
              {proposalToAccept.repairer.business_name ||
                proposalToAccept.repairer.name}
              {' '}· ৳{Number(proposalToAccept.estimated_cost).toLocaleString()}
            </Typography>
          )}

        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setProposalToAccept(null)}
            disabled={acceptingProposal}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="success"
            onClick={handleAcceptProposal}
            disabled={acceptingProposal}
          >
            {acceptingProposal ? 'Accepting...' : 'Confirm Acceptance'}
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
              alt="Full-size device"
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


      {/* delete confirmation dialog */}
      <Dialog
        open={Boolean(selectedReport)}
        onClose={() => {
          if (!deleting) setSelectedReport(null)
        }}
      >
        <DialogTitle>Delete this report?</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete this repair report?
            This action cannot be undone.
          </DialogContentText>
        </DialogContent>

        <DialogActions>
          <Button
            onClick={() => setSelectedReport(null)}
            disabled={deleting}
          >
            Cancel
          </Button>

          <Button
            color="error"
            variant="contained"
            onClick={handleDeleteReport}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>


      {/* review dialog */}
      <Dialog
        open={Boolean(reviewReport)}
        onClose={() => {
          if (!savingReview) setReviewReport(null)
        }}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle fontWeight={700}>
          Review your repairer
        </DialogTitle>

        <DialogContent>

          <DialogContentText mb={2}>
            How was the repair of your {reviewReport?.brand} {reviewReport?.model}?
            Your first name and review will be shown on the repairer's profile.
          </DialogContentText>

          {reviewError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {reviewError}
            </Alert>
          )}

          <Rating
            value={reviewRating}
            onChange={(event, value) => setReviewRating(value || 0)}
            size="large"
            sx={{ mb: 2 }}
          />

          <TextField
            label="Your review (optional)"
            placeholder="e.g. Fixed my screen in two days, fair price."
            value={reviewComment}
            onChange={(event) => setReviewComment(event.target.value)}
            multiline
            rows={4}
            fullWidth
            inputProps={{ maxLength: 1000 }}
          />

        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setReviewReport(null)}
            disabled={savingReview}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            onClick={handleSubmitReview}
            disabled={savingReview}
          >
            {savingReview ? 'Posting...' : 'Post review'}
          </Button>
        </DialogActions>
      </Dialog>

    </Container>
  )
}

export default UserDashboard
