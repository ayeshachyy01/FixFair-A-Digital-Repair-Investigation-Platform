
import { useEffect, useState } from 'react'

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Paper,
    Stack,
    TextField,
    MenuItem,
    Typography
} from '@mui/material'


function AdminDashboard() {

    const [repairers, setRepairers] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    const [statusFilter, setStatusFilter] = useState('Pending')
    const [updatingId, setUpdatingId] = useState(null)


    // Load all repairer accounts
    async function loadRepairers() {

        setError('')

        try {

            const response = await fetch('/api/admin/repairers', {
                credentials: 'include'
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not load repairers.'
                )
            }

            setRepairers(data.repairers || [])

        } catch (err) {

            setError(err.message)

        }
    }


    useEffect(() => {

        async function initialLoad() {

            setLoading(true)
            await loadRepairers()
            setLoading(false)

        }

        initialLoad()

    }, [])


    // Approve or reject a repairer
    async function handleDecision(repairerId, status) {

        setError('')
        setMessage('')
        setUpdatingId(repairerId)

        try {

            const response = await fetch(
                `/api/admin/repairers/${repairerId}/verification`,
                {
                    method: 'PUT',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ status })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not update repairer.'
                )
            }

            setMessage(data.message)

            await loadRepairers()

        } catch (err) {

            setError(err.message)

        } finally {

            setUpdatingId(null)

        }
    }


    // Choose a chip colour for each status
    function getStatusColor(status) {

        if (status === 'Approved') {
            return 'success'
        }

        if (status === 'Rejected') {
            return 'error'
        }

        return 'warning'
    }


    // Count repairers by status
    const counts = {
        Pending: repairers.filter(r => r.verification_status === 'Pending').length,
        Approved: repairers.filter(r => r.verification_status === 'Approved').length,
        Rejected: repairers.filter(r => r.verification_status === 'Rejected').length
    }


    const visibleRepairers = statusFilter === 'All'
        ? repairers
        : repairers.filter(
            repairer => repairer.verification_status === statusFilter
        )


    return (

        <Container maxWidth="lg" sx={{ py: 5 }}>

            <Typography variant="h4" fontWeight={700} mb={1}>
                Admin Dashboard
            </Typography>

            <Typography color="text.secondary" mb={4}>
                Review repairer accounts. Only approved repairers can
                view customer repair requests and appear in the
                repairer directory.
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


            {loading ? (

                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>

            ) : (

                <>

                    {/* Status summary */}

                    <Stack direction="row" spacing={1} mb={3} flexWrap="wrap">

                        <Chip label={`Pending: ${counts.Pending}`} color="warning" />
                        <Chip label={`Approved: ${counts.Approved}`} color="success" />
                        <Chip label={`Rejected: ${counts.Rejected}`} color="error" />

                    </Stack>


                    {/* Status filter */}

                    <TextField
                        select
                        label="Show"
                        value={statusFilter}
                        onChange={(event) =>
                            setStatusFilter(event.target.value)
                        }
                        sx={{ minWidth: 220, mb: 3 }}
                    >
                        <MenuItem value="Pending">Pending</MenuItem>
                        <MenuItem value="Approved">Approved</MenuItem>
                        <MenuItem value="Rejected">Rejected</MenuItem>
                        <MenuItem value="All">All repairers</MenuItem>
                    </TextField>


                    {visibleRepairers.length === 0 ? (

                        <Paper
                            elevation={0}
                            sx={{
                                p: 4,
                                textAlign: 'center',
                                border: '1px solid #E8E1C3',
                                borderRadius: 3
                            }}
                        >

                            <Typography color="text.secondary">
                                No repairers to show.
                            </Typography>

                        </Paper>

                    ) : (

                        <Stack spacing={2}>

                            {visibleRepairers.map((repairer) => (

                                <Paper
                                    key={repairer.id}
                                    elevation={0}
                                    sx={{
                                        p: 3,
                                        border: '1px solid #E8E1C3',
                                        borderRadius: 3
                                    }}
                                >

                                    <Stack
                                        direction="row"
                                        justifyContent="space-between"
                                        alignItems="center"
                                        flexWrap="wrap"
                                        gap={1}
                                    >

                                        <Typography variant="h6" fontWeight={700}>
                                            {repairer.business_name || repairer.full_name}
                                        </Typography>

                                        <Chip
                                            label={repairer.verification_status}
                                            color={getStatusColor(repairer.verification_status)}
                                        />

                                    </Stack>


                                    <Typography color="text.secondary" mt={1}>
                                        Repairer: {repairer.full_name} ({repairer.email})
                                    </Typography>

                                    <Typography variant="body2" color="text.secondary">
                                        Phone: {repairer.phone_number || 'Not provided'}
                                    </Typography>

                                    <Typography variant="body2" color="text.secondary">
                                        Location: {[repairer.city, repairer.shop_address]
                                            .filter(Boolean)
                                            .join(', ') || 'Not provided'}
                                    </Typography>

                                    <Typography variant="body2" color="text.secondary">
                                        Experience: {repairer.years_of_experience ?? 'Not provided'}
                                        {repairer.years_of_experience != null ? ' years' : ''}
                                    </Typography>

                                    {Array.isArray(repairer.specializations) &&
                                        repairer.specializations.length > 0 && (

                                        <Stack direction="row" spacing={1} mt={1} flexWrap="wrap">

                                            {repairer.specializations.map((item, index) => (

                                                <Chip
                                                    key={index}
                                                    label={item}
                                                    size="small"
                                                    variant="outlined"
                                                />

                                            ))}

                                        </Stack>

                                    )}

                                    <Typography variant="caption" color="text.secondary" display="block" mt={1}>
                                        Registered: {repairer.created_at
                                            ? new Date(repairer.created_at).toLocaleDateString()
                                            : 'Unknown'}
                                    </Typography>


                                    <Stack direction="row" spacing={1} mt={2}>

                                        {repairer.verification_status !== 'Approved' && (

                                            <Button
                                                variant="contained"
                                                color="success"
                                                disabled={updatingId === repairer.id}
                                                onClick={() =>
                                                    handleDecision(repairer.id, 'Approved')
                                                }
                                            >
                                                Approve
                                            </Button>

                                        )}

                                        {repairer.verification_status !== 'Rejected' && (

                                            <Button
                                                variant="outlined"
                                                color="error"
                                                disabled={updatingId === repairer.id}
                                                onClick={() =>
                                                    handleDecision(repairer.id, 'Rejected')
                                                }
                                            >
                                                {repairer.verification_status === 'Approved'
                                                    ? 'Revoke Approval'
                                                    : 'Reject'}
                                            </Button>

                                        )}

                                    </Stack>

                                </Paper>

                            ))}

                        </Stack>

                    )}

                </>

            )}

        </Container>

    )
}

export default AdminDashboard
