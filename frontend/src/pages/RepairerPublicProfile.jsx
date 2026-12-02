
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
    Grid,
    Rating,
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

    // today's day, shown in bold in the working hours
    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' })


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

                <>

                    {/* heading */}
                    <Stack
                        direction={{ xs: 'column', sm: 'row' }}
                        spacing={3}
                        alignItems={{ xs: 'flex-start', sm: 'center' }}
                        sx={{ pb: 4, borderBottom: '1px solid #E8E1C3' }}
                    >

                        <Avatar
                            src={repairer.profile_picture
                                ? `/api/profile-photos/${repairer.profile_picture}`
                                : undefined}
                            sx={{
                                width: 112,
                                height: 112,
                                fontSize: 40,
                                fontWeight: 700,
                                bgcolor: 'primary.light',
                                color: 'primary.dark'
                            }}
                        >
                            {(displayName || '?').charAt(0).toUpperCase()}
                        </Avatar>

                        <Box sx={{ flexGrow: 1 }}>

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

                            {/* rating */}
                            <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                                {repairer.review_count > 0 ? (
                                    <>
                                        <Rating value={repairer.average_rating} precision={0.1} size="small" readOnly />
                                        <Typography variant="body2">
                                            <strong>{repairer.average_rating}</strong>
                                            <Box component="span" sx={{ color: 'text.secondary' }}>
                                                {' '}({repairer.review_count} review{repairer.review_count === 1 ? '' : 's'})
                                            </Box>
                                        </Typography>
                                    </>
                                ) : (
                                    <Typography variant="body2" color="text.secondary">
                                        No reviews yet
                                    </Typography>
                                )}
                            </Stack>

                        </Box>


                        {/* contact buttons */}
                        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>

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

                    </Stack>


                    <Grid container columnSpacing={7} rowSpacing={4} sx={{ pt: 4 }}>

                        <Grid size={{ xs: 12, md: 6 }}>

                            {/* details */}
                            <Typography variant="h6" fontWeight={700} mb={0.5}>
                                Details
                            </Typography>

                            <Stack
                                sx={{
                                    '& > *': { py: 1.5, borderBottom: '1px solid #EFE9D6' }
                                }}
                            >

                                <Stack direction="row" spacing={1.5} alignItems="flex-start">
                                    <LocationOnOutlinedIcon color="primary" />
                                    <Typography color="text.secondary">
                                        {[repairer.shop_address, repairer.city]
                                            .filter(Boolean)
                                            .join(', ') || 'Location not provided'}
                                    </Typography>
                                </Stack>

                                <Stack direction="row" spacing={1.5} alignItems="center">
                                    <PhoneOutlinedIcon color="primary" />
                                    <Typography color="text.secondary">
                                        {repairer.phone_number || 'Phone not provided'}
                                    </Typography>
                                </Stack>

                                {repairer.business_email && (
                                    <Stack direction="row" spacing={1.5} alignItems="center">
                                        <EmailOutlinedIcon color="primary" />
                                        <Typography color="text.secondary">
                                            {repairer.business_email}
                                        </Typography>
                                    </Stack>
                                )}

                                <Stack direction="row" spacing={1.5} alignItems="center">
                                    <WorkHistoryOutlinedIcon color="primary" />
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

                        </Grid>


                        <Grid size={{ xs: 12, md: 6 }}>

                            {/* working hours */}
                            <Typography variant="h6" fontWeight={700} mb={0.5}>
                                Working hours
                            </Typography>

                            {hasWorkingHours ? (

                                <Box>
                                    {WEEK_DAYS.map((day) => (
                                        <Box
                                            key={day}
                                            sx={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                py: 1.2,
                                                borderBottom: '1px solid #EFE9D6'
                                            }}
                                        >
                                            <Typography fontWeight={day === today ? 700 : 500}>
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

                        </Grid>

                    </Grid>


                    {/* reviews */}
                    <Box sx={{ mt: 6, pt: 4, borderTop: '1px solid #E8E1C3' }}>

                        <Typography variant="h6" fontWeight={700} mb={1}>
                            Reviews
                            {repairer.review_count > 0 && (
                                <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                                    {' '}({repairer.review_count})
                                </Box>
                            )}
                        </Typography>

                        {repairer.reviews?.length > 0 ? (

                            <Box>
                                {repairer.reviews.map((review) => (
                                    <Box
                                        key={review.id}
                                        sx={{ py: 2, borderBottom: '1px solid #EFE9D6' }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={1.5}
                                            alignItems="center"
                                            flexWrap="wrap"
                                            useFlexGap
                                        >
                                            <Avatar
                                                src={review.customer_photo
                                                    ? `/api/profile-photos/${review.customer_photo}`
                                                    : undefined}
                                                sx={{
                                                    width: 34,
                                                    height: 34,
                                                    fontSize: 14,
                                                    fontWeight: 700,
                                                    bgcolor: '#E8E1C3',
                                                    color: '#7B6743'
                                                }}
                                            >
                                                {(review.customer_name || '?').charAt(0).toUpperCase()}
                                            </Avatar>

                                            <Typography fontWeight={600}>
                                                {review.customer_name}
                                            </Typography>

                                            <Rating value={review.rating} size="small" readOnly />

                                            {review.created_at && (
                                                <Typography variant="body2" color="text.secondary">
                                                    {new Date(review.created_at).toLocaleDateString()}
                                                </Typography>
                                            )}
                                        </Stack>

                                        {review.comment && (
                                            <Typography color="text.secondary" mt={0.8}>
                                                {review.comment}
                                            </Typography>
                                        )}
                                    </Box>
                                ))}
                            </Box>

                        ) : (

                            <Typography color="text.secondary">
                                No reviews yet. Reviews are left by customers after a finished repair.
                            </Typography>

                        )}

                    </Box>

                </>

            )}

        </Container>

    )
}

export default RepairerPublicProfile
