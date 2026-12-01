
import { useEffect, useState } from 'react'

import {
    Alert,
    Avatar,
    Box,
    Button,
    CircularProgress,
    Container,
    Stack,
    Tab,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableRow,
    Tabs,
    Typography
} from '@mui/material'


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


    // Choose a dot colour for each status
    function getStatusColor(status) {

        if (status === 'Approved') {
            return '#2E7D32'
        }

        if (status === 'Rejected') {
            return '#C62828'
        }

        return '#ED6C02'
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

                    <Typography mt={-3} mb={4}>
                        <strong>
                            {counts.Pending} repairer{counts.Pending === 1 ? '' : 's'}
                        </strong>
                        {counts.Pending === 1 ? ' is' : ' are'} waiting for review
                        {' · '}{counts.Approved} approved
                        {' · '}{counts.Rejected} rejected
                    </Typography>


                    {/* Status filter */}

                    <Tabs
                        value={statusFilter}
                        onChange={(event, value) =>
                            setStatusFilter(value)
                        }
                        variant="scrollable"
                        allowScrollButtonsMobile
                        sx={{
                            borderBottom: '1px solid #E8E1C3',
                            '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minWidth: 0, px: 0, mr: 3 }
                        }}
                    >
                        <Tab value="Pending" label={`Pending (${counts.Pending})`} />
                        <Tab value="Approved" label={`Approved (${counts.Approved})`} />
                        <Tab value="Rejected" label={`Rejected (${counts.Rejected})`} />
                        <Tab value="All" label={`All (${repairers.length})`} />
                    </Tabs>


                    {visibleRepairers.length === 0 ? (

                        <Typography color="text.secondary" sx={{ py: 4 }}>
                            No repairers to show.
                        </Typography>

                    ) : (

                        <Box sx={{ overflowX: 'auto' }}>

                            <Table sx={{ minWidth: 900, '& td, & th': { borderColor: '#EFE9D6' } }}>

                                <TableHead>
                                    <TableRow>
                                        <TableCell sx={{ color: 'text.secondary', pl: 0 }}>Repairer</TableCell>
                                        <TableCell sx={{ color: 'text.secondary' }}>Location</TableCell>
                                        <TableCell sx={{ color: 'text.secondary' }}>Experience</TableCell>
                                        <TableCell sx={{ color: 'text.secondary' }}>Specializations</TableCell>
                                        <TableCell sx={{ color: 'text.secondary' }}>Registered</TableCell>
                                        <TableCell sx={{ color: 'text.secondary' }}>Status</TableCell>
                                        <TableCell sx={{ pr: 0 }} />
                                    </TableRow>
                                </TableHead>

                                <TableBody>

                                    {visibleRepairers.map((repairer) => (

                                        <TableRow key={repairer.id}>

                                            <TableCell sx={{ pl: 0 }}>

                                                <Stack direction="row" spacing={1.5} alignItems="center">

                                                    <Avatar
                                                        sx={{
                                                            width: 40,
                                                            height: 40,
                                                            fontSize: 15,
                                                            fontWeight: 700,
                                                            bgcolor: 'primary.light',
                                                            color: 'primary.dark'
                                                        }}
                                                    >
                                                        {(repairer.business_name || repairer.full_name || '?')
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </Avatar>

                                                    <Box>

                                                        <Typography fontWeight={700}>
                                                            {repairer.business_name || repairer.full_name}
                                                        </Typography>

                                                        <Typography variant="body2" color="text.secondary">
                                                            Run by {repairer.full_name} · {repairer.email}
                                                        </Typography>

                                                        <Typography variant="body2" color="text.secondary">
                                                            Phone: {repairer.phone_number || 'Not provided'}
                                                        </Typography>

                                                    </Box>

                                                </Stack>

                                            </TableCell>

                                            <TableCell sx={{ color: 'text.secondary' }}>
                                                {[repairer.city, repairer.shop_address]
                                                    .filter(Boolean)
                                                    .join(', ') || 'Not provided'}
                                            </TableCell>

                                            <TableCell sx={{ color: 'text.secondary' }}>
                                                {repairer.years_of_experience ?? 'Not provided'}
                                                {repairer.years_of_experience != null ? ' years' : ''}
                                            </TableCell>

                                            <TableCell>
                                                {Array.isArray(repairer.specializations) &&
                                                    repairer.specializations.length > 0
                                                    ? repairer.specializations.join(', ')
                                                    : '—'}
                                            </TableCell>

                                            <TableCell sx={{ color: 'text.secondary' }}>
                                                {repairer.created_at
                                                    ? new Date(repairer.created_at).toLocaleDateString()
                                                    : 'Unknown'}
                                            </TableCell>

                                            <TableCell>
                                                <StatusDot color={getStatusColor(repairer.verification_status)}>
                                                    {repairer.verification_status}
                                                </StatusDot>
                                            </TableCell>

                                            <TableCell align="right" sx={{ pr: 0, whiteSpace: 'nowrap' }}>

                                                <Stack direction="row" spacing={1} justifyContent="flex-end">

                                                    {repairer.verification_status !== 'Approved' && (

                                                        <Button
                                                            variant="contained"
                                                            color="success"
                                                            size="small"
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
                                                            color="error"
                                                            size="small"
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

                                            </TableCell>

                                        </TableRow>

                                    ))}

                                </TableBody>

                            </Table>

                        </Box>

                    )}

                </>

            )}

        </Container>

    )
}

export default AdminDashboard
