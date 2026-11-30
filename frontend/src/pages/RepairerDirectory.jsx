
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
    Alert,
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    InputAdornment,
    Paper,
    Stack,
    TextField,
    Typography
} from '@mui/material'

import SearchIcon from '@mui/icons-material/Search'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import WorkHistoryOutlinedIcon from '@mui/icons-material/WorkHistoryOutlined'
import VerifiedIcon from '@mui/icons-material/Verified'


function RepairerDirectory() {

    const [repairers, setRepairers] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [search, setSearch] = useState('')

    const navigate = useNavigate()


    // load approved repairers
    useEffect(() => {

        async function loadRepairers() {

            try {

                const response = await fetch('/api/repairers')

                if (!response.ok) {
                    throw new Error('Could not load repairers.')
                }

                const data = await response.json()

                setRepairers(data)

            } catch (err) {

                setError(err.message)

            } finally {

                setLoading(false)

            }
        }

        loadRepairers()

    }, [])


    // filter repairers by business name, repairer name, city and shop address
    const filteredRepairers = repairers.filter((repairer) => {

        const searchText = search.toLowerCase()

        return (
            (repairer.business_name || '').toLowerCase().includes(searchText) ||
            (repairer.full_name || '').toLowerCase().includes(searchText) ||
            (repairer.city || '').toLowerCase().includes(searchText) ||
            (repairer.shop_address || '').toLowerCase().includes(searchText)
        )
    })


    return (

        <Container maxWidth="lg" sx={{ pt: 6, pb: 8 }}>

            <Typography variant="h4" fontWeight={700} mb={1}>
                Find a Repairer
            </Typography>

            <Typography color="text.secondary" mb={4}>
                Browse verified repairers and find the right help for your phone.
            </Typography>

            <TextField
                fullWidth
                placeholder="Search by business name, repairer name, city or address..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                sx={{ mb: 4, maxWidth: 640 }}
                slotProps={{
                    input: {
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon color="action" />
                            </InputAdornment>
                        )
                    }
                }}
            />


            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}


            {loading ? (

                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                    <CircularProgress />
                </Box>

            ) : repairers.length === 0 ? (

                <Paper sx={{ p: 4, textAlign: 'center' }}>

                    <Typography fontWeight={600} mb={1}>
                        No repairers available yet
                    </Typography>

                    <Typography color="text.secondary">
                        Approved repairers will appear here.
                    </Typography>

                </Paper>

            ) : (

                <>

                    {filteredRepairers.length === 0 && (
                        <Paper sx={{ p: 4, textAlign: 'center' }}>
                            <Typography fontWeight={600} mb={1}>
                                No repairers found
                            </Typography>

                            <Typography color="text.secondary">
                                Try searching with another name, city or address.
                            </Typography>
                        </Paper>
                    )}

                    <Box
                        sx={{
                            display: 'grid',
                            gridTemplateColumns: {
                                xs: '1fr',
                                sm: '1fr 1fr',
                                md: 'repeat(3, 1fr)'
                            },
                            gap: 3
                        }}
                    >

                    {filteredRepairers.map((repairer) => (

                        <Paper
                            key={repairer.id}
                            elevation={0}
                            onClick={() => navigate(`/repairers/${repairer.id}`)}
                            sx={{
                                p: 3,
                                border: '1px solid #E8E1C3',
                                borderRadius: 3,
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'box-shadow 0.2s ease',
                                '&:hover': {
                                    boxShadow: '0 10px 24px rgba(123, 103, 67, 0.12)'
                                }
                            }}
                        >

                            {/* name and verified badge */}
                            <Stack direction="row" spacing={1.5} alignItems="center">

                                <Avatar sx={{ bgcolor: 'primary.light', color: 'primary.dark', fontWeight: 700 }}>
                                    {(repairer.business_name || repairer.full_name || '?')
                                        .charAt(0)
                                        .toUpperCase()}
                                </Avatar>

                                <Box sx={{ minWidth: 0 }}>

                                    <Typography variant="h6" fontWeight={700} noWrap>
                                        {repairer.business_name || repairer.full_name}
                                    </Typography>

                                    <Stack direction="row" spacing={0.5} alignItems="center">
                                        <VerifiedIcon sx={{ fontSize: 16, color: 'secondary.main' }} />
                                        <Typography variant="caption" color="secondary.main" fontWeight={600}>
                                            Verified repairer
                                        </Typography>
                                    </Stack>

                                </Box>

                            </Stack>


                            {/* details */}
                            <Stack spacing={1} mt={2.5}>

                                <Stack direction="row" spacing={1} alignItems="flex-start">
                                    <LocationOnOutlinedIcon fontSize="small" color="action" />
                                    <Typography variant="body2" color="text.secondary">
                                        {[repairer.shop_address, repairer.city]
                                            .filter(Boolean)
                                            .join(', ') || 'Location not provided'}
                                    </Typography>
                                </Stack>

                                <Stack direction="row" spacing={1} alignItems="center">
                                    <PhoneOutlinedIcon fontSize="small" color="action" />
                                    <Typography variant="body2" color="text.secondary">
                                        {repairer.phone_number || 'Not provided'}
                                    </Typography>
                                </Stack>

                                <Stack direction="row" spacing={1} alignItems="center">
                                    <WorkHistoryOutlinedIcon fontSize="small" color="action" />
                                    <Typography variant="body2" color="text.secondary">
                                        {repairer.years_of_experience != null
                                            ? `${repairer.years_of_experience} year${Number(repairer.years_of_experience) === 1 ? '' : 's'} of experience`
                                            : 'Experience not specified'}
                                    </Typography>
                                </Stack>

                            </Stack>


                            {/* specializations */}
                            {repairer.specializations?.length > 0 && (

                                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap mt={2}>
                                    {repairer.specializations.map((item) => (
                                        <Chip
                                            key={item}
                                            label={item}
                                            size="small"
                                            sx={{ backgroundColor: '#F4EFDD', color: '#5E4F33' }}
                                        />
                                    ))}
                                </Stack>

                            )}

                            <Stack direction="row" spacing={1.5} sx={{ mt: 'auto', pt: 3 }}>

                                {repairer.phone_number && (
                                    <>
                                        <Button
                                            variant="contained"
                                            component="a"
                                            href={`https://wa.me/${repairer.phone_number.replace(/\D/g, '').replace(/^0/, '880')}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            WhatsApp
                                        </Button>

                                        <Button
                                            variant="outlined"
                                            component="a"
                                            href={`tel:${repairer.phone_number}`}
                                            onClick={(event) => event.stopPropagation()}
                                        >
                                            Call
                                        </Button>
                                    </>
                                )}

                            </Stack>

                        </Paper>

                    ))}

                    </Box>

                </>

            )}

        </Container>

    )
}

export default RepairerDirectory
