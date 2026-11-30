
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import {
    Alert,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Divider,
    Paper,
    Stack,
    Typography
} from '@mui/material'

import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import WorkHistoryOutlinedIcon from '@mui/icons-material/WorkHistoryOutlined'
import VerifiedIcon from '@mui/icons-material/Verified'


// days in display order
const WEEK_DAYS = [
    'Saturday',
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
]


function RepairerPublicProfile() {

    const { id } = useParams()

    const [repairer, setRepairer] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')


    // load the repairer's public profile
    useEffect(() => {

        async function loadRepairer() {

            try {

                const response = await fetch(`/api/repairers/${id}`)

                const data = await response.json()

                if (!response.ok) {
                    throw new Error(data.message || 'Could not load this repairer.')
                }

                setRepairer(data)

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }
        }

        loadRepairer()

    }, [id])


    if (loading) {

        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}>
                <CircularProgress />
            </Box>
        )

    }


    const displayName = repairer?.business_name || repairer?.full_name

    const whatsappNumber = repairer?.phone_number
        ?.replace(/\D/g, '')
        .replace(/^0/, '880')

    const hasWorkingHours = WEEK_DAYS.some(
        (day) => repairer?.working_hours?.[day]
    )


    return (

        <Container maxWidth="md" sx={{ pt: 5, pb: 8 }}>

            <Button
                component={Link}
                to="/repairers"
                startIcon={<ArrowBackIcon />}
                sx={{ mb: 3, px: 0 }}
            >
                All repairers
            </Button>


            {error ? (

                <Alert severity="error">
                    {error}
                </Alert>

            ) : (

                <Paper
                    elevation={0}
                    sx={{
                        p: { xs: 3, sm: 4 },
                        border: '1px solid #E8E1C3',
                        borderRadius: 3
                    }}
                >

                    {/* heading */}
                    <Stack direction="row" spacing={2} alignItems="center">

                        <Avatar
                            sx={{
                                width: 72,
                                height: 72,
                                fontSize: 28,
                                fontWeight: 700,
                                bgcolor: 'primary.light',
                                color: 'primary.dark'
                            }}
                        >
                            {(displayName || '?').charAt(0).toUpperCase()}
                        </Avatar>

                        <Box>

                            <Typography variant="h4" fontWeight={700}>
                                {displayName}
                            </Typography>

                            {repairer.business_name && (
                                <Typography color="text.secondary">
                                    Run by {repairer.full_name}
                                </Typography>
                            )}

                            <Stack direction="row" spacing={0.5} alignItems="center" mt={0.5}>
                                <VerifiedIcon sx={{ fontSize: 18, color: 'secondary.main' }} />
                                <Typography variant="body2" color="secondary.main" fontWeight={600}>
                                    Verified by FixFair
                                </Typography>
                            </Stack>

                        </Box>

                    </Stack>


                    {/* contact buttons */}
                    <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap mt={3}>

                        {repairer.phone_number && (
                            <>
                                <Button
                                    variant="contained"
                                    component="a"
                                    href={`https://wa.me/${whatsappNumber}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    WhatsApp
                                </Button>

                                <Button
                                    variant="outlined"
                                    component="a"
                                    href={`tel:${repairer.phone_number}`}
                                >
                                    Call
                                </Button>
                            </>
                        )}

                        {repairer.business_email && (
                            <Button
                                variant="outlined"
                                component="a"
                                href={`mailto:${repairer.business_email}`}
                            >
                                Email
                            </Button>
                        )}

                    </Stack>


                    <Divider sx={{ my: 3 }} />


                    {/* details */}
                    <Stack spacing={1.5}>

                        <Stack direction="row" spacing={1.5} alignItems="flex-start">
                            <LocationOnOutlinedIcon color="action" />
                            <Typography color="text.secondary">
                                {[repairer.shop_address, repairer.city]
                                    .filter(Boolean)
                                    .join(', ') || 'Location not provided'}
                            </Typography>
                        </Stack>

                        <Stack direction="row" spacing={1.5} alignItems="center">
                            <PhoneOutlinedIcon color="action" />
                            <Typography color="text.secondary">
                                {repairer.phone_number || 'Phone not provided'}
                            </Typography>
                        </Stack>

                        {repairer.business_email && (
                            <Stack direction="row" spacing={1.5} alignItems="center">
                                <EmailOutlinedIcon color="action" />
                                <Typography color="text.secondary">
                                    {repairer.business_email}
                                </Typography>
                            </Stack>
                        )}

                        <Stack direction="row" spacing={1.5} alignItems="center">
                            <WorkHistoryOutlinedIcon color="action" />
                            <Typography color="text.secondary">
                                {repairer.years_of_experience != null
                                    ? `${repairer.years_of_experience} year${Number(repairer.years_of_experience) === 1 ? '' : 's'} of experience`
                                    : 'Experience not specified'}
                            </Typography>
                        </Stack>

                    </Stack>


                    {/* specializations */}
                    <Typography variant="h6" fontWeight={700} mt={4} mb={1.5}>
                        Specializations
                    </Typography>

                    {repairer.specializations?.length > 0 ? (

                        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                            {repairer.specializations.map((item) => (
                                <Chip
                                    key={item}
                                    label={item}
                                    sx={{ backgroundColor: '#F4EFDD', color: '#5E4F33' }}
                                />
                            ))}
                        </Stack>

                    ) : (

                        <Typography color="text.secondary">
                            Not specified.
                        </Typography>

                    )}


                    {/* working hours */}
                    <Typography variant="h6" fontWeight={700} mt={4} mb={1.5}>
                        Working hours
                    </Typography>

                    {hasWorkingHours ? (

                        <Box
                            sx={{
                                border: '1px solid #E8E1C3',
                                borderRadius: 2,
                                overflow: 'hidden'
                            }}
                        >
                            {WEEK_DAYS.map((day, index) => (
                                <Box
                                    key={day}
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        px: 2,
                                        py: 1.2,
                                        backgroundColor: index % 2 === 0 ? '#FFFFFF' : '#FBF9F3'
                                    }}
                                >
                                    <Typography fontWeight={500}>
                                        {day}
                                    </Typography>

                                    <Typography color="text.secondary">
                                        {repairer.working_hours[day] || 'Not specified'}
                                    </Typography>
                                </Box>
                            ))}
                        </Box>

                    ) : (

                        <Typography color="text.secondary">
                            Working hours not added yet.
                        </Typography>

                    )}

                </Paper>

            )}

        </Container>

    )
}

export default RepairerPublicProfile
