
import { useEffect, useState } from 'react'

import {
    Alert,
    Box,
    Button,
    Chip,
    CircularProgress,
    Container,
    Divider,
    Grid,
    MenuItem,
    Stack,
    Tab,
    Tabs,
    TextField,
    Typography
} from '@mui/material'


function Reboot() {

    const [devices, setDevices] = useState([])
    const [listings, setListings] = useState([])
    const [myListings, setMyListings] = useState([])

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [deviceError, setDeviceError] = useState('')
    const [message, setMessage] = useState('')

    const [canManageListings, setCanManageListings] = useState(false)
    const [canBuy, setCanBuy] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    // errors for the listing form, shown beside Publish Listing
    const [formError, setFormError] = useState('')

    // Listing form fields
    const [deviceId, setDeviceId] = useState('')
    const [listingType, setListingType] = useState('For Sale')
    const [condition, setCondition] = useState('Good')
    const [usageDuration, setUsageDuration] = useState('')
    const [usageUnit, setUsageUnit] = useState('Years')
    const [description, setDescription] = useState('')
    const [price, setPrice] = useState('')
    const [contactPhone, setContactPhone] = useState('')
    const [city, setCity] = useState('')
    const [address, setAddress] = useState('')
    const [photos, setPhotos] = useState([])
    const [photoPreviews, setPhotoPreviews] = useState([])

    // Marketplace filters
    const [filterBrand, setFilterBrand] = useState('')
    const [filterModel, setFilterModel] = useState('')
    const [filterCity, setFilterCity] = useState('')
    const [filterAddress, setFilterAddress] = useState('')
    const [filterCondition, setFilterCondition] = useState('')
    const [filterUsageDuration, setFilterUsageDuration] = useState('')
    const [filterUsageUnit, setFilterUsageUnit] = useState('Years')

    // Interest request form
    const [interestListingId, setInterestListingId] = useState(null)
    const [interestMessage, setInterestMessage] = useState('')
    const [interestPhone, setInterestPhone] = useState('')
    const [sendingInterest, setSendingInterest] = useState(false)

    // Buyer requests and replies
    const [myRequests, setMyRequests] = useState([])
    const [replyText, setReplyText] = useState({})
    const [sendingReplyId, setSendingReplyId] = useState(null)

    // Page tabs and collapsible conversations
    const [activeTab, setActiveTab] = useState('explore')
    const [openThreads, setOpenThreads] = useState({})

    // listing opened from the Explore grid
    const [openListingId, setOpenListingId] = useState(null)


    // Create and clean up photo previews
    useEffect(() => {

        const previews = photos.map(photo =>
            URL.createObjectURL(photo)
        )

        setPhotoPreviews(previews)

        return () => {
            previews.forEach(url => URL.revokeObjectURL(url))
        }

    }, [photos])


    // Load public marketplace listings
    async function loadListings(filters = {}) {

        const params = new URLSearchParams()

        Object.entries(filters).forEach(([key, value]) => {
            if (value !== '') {
                params.append(key, value)
            }
        })

        const queryString = params.toString()

        const response = await fetch(
            `/api/reboot/listings${queryString ? `?${queryString}` : ''}`
        )

        const data = await response.json()

        if (!response.ok) {
            throw new Error(
                data.message || 'Could not load marketplace listings.'
            )
        }

        setListings(data.listings || [])
    }


    // Load all page data
    async function loadData() {

        setError('')
        setDeviceError('')

        try {

            await loadListings({
                brand: filterBrand,
                model: filterModel,
                city: filterCity,
                address: filterAddress,
                condition: filterCondition,
                usage_duration: filterUsageDuration,
                usage_unit: filterUsageDuration ? filterUsageUnit : ''
            })

        } catch (err) {

            setError(err.message)

        }

        // Check whether someone is logged in
        try {

            const userResponse = await fetch('/api/me', {
                credentials: 'include'
            })

            if (!userResponse.ok) {

                setCanManageListings(false)
                setDevices([])
                setMyListings([])
                return

            }

            const userData = await userResponse.json()
            const currentUser = userData.user || userData

            // Only customer accounts can manage listings
            if (currentUser.role !== 'user') {

                setCanManageListings(false)
                setDevices([])
                setMyListings([])

                // Approved repairers can still buy devices
                setCanBuy(false)
                setMyRequests([])

                if (currentUser.role === 'repairer') {

                    const requestResponse = await fetch(
                        '/api/my-reboot-requests',
                        {
                            credentials: 'include'
                        }
                    )

                    // pending repairers are not allowed to buy
                    if (requestResponse.ok) {

                        const requestData = await requestResponse.json()

                        setCanBuy(true)
                        setMyRequests(requestData.requests || [])

                    }

                }

                return

            }

            setCanManageListings(true)
            setCanBuy(true)

            // Load registered devices
            try {

                const deviceResponse = await fetch('/api/my-devices', {
                    credentials: 'include'
                })

                const deviceData = await deviceResponse.json()

                if (!deviceResponse.ok) {
                    throw new Error(
                        deviceData.message ||
                        'Could not load your registered devices.'
                    )
                }

                setDevices(deviceData.devices || [])

            } catch (err) {

                setDeviceError(err.message)

            }

            // Load the user's own listings
            try {

                const myListingResponse = await fetch(
                    '/api/my-reboot-listings',
                    {
                        credentials: 'include'
                    }
                )

                const myData = await myListingResponse.json()

                if (!myListingResponse.ok) {
                    throw new Error(
                        myData.message || 'Could not load your listings.'
                    )
                }

                setMyListings(myData.listings || [])

            } catch (err) {

                setError(err.message)

            }

            // Load requests the user sent as a buyer
            try {

                const requestResponse = await fetch(
                    '/api/my-reboot-requests',
                    {
                        credentials: 'include'
                    }
                )

                const requestData = await requestResponse.json()

                if (!requestResponse.ok) {
                    throw new Error(
                        requestData.message || 'Could not load your requests.'
                    )
                }

                setMyRequests(requestData.requests || [])

            } catch (err) {

                setError(err.message)

            }

        } catch {

            // Visitors can still browse public listings
            setCanManageListings(false)
            setDevices([])
            setMyListings([])

        }
    }


    useEffect(() => {

        async function initialLoad() {

            setLoading(true)
            await loadData()
            setLoading(false)

        }

        initialLoad()

    }, [])


    // Apply marketplace filters
    async function handleSearch(event) {

        event.preventDefault()
        setError('')

        try {

            await loadListings({
                brand: filterBrand,
                model: filterModel,
                city: filterCity,
                address: filterAddress,
                condition: filterCondition,
                usage_duration: filterUsageDuration,
                usage_unit: filterUsageDuration ? filterUsageUnit : ''
            })

        } catch (err) {

            setError(err.message)

        }
    }


    // Clear marketplace filters
    async function handleClearFilters() {

        setFilterBrand('')
        setFilterModel('')
        setFilterCity('')
        setFilterAddress('')
        setFilterCondition('')
        setFilterUsageDuration('')
        setFilterUsageUnit('Years')

        setError('')

        try {

            await loadListings()

        } catch (err) {

            setError(err.message)

        }
    }


    // Select device photos
    function handlePhotoChange(event) {

        const selectedFiles = Array.from(event.target.files || [])

        if (selectedFiles.length > 4) {

            setFormError('You can upload a maximum of 4 photos.')
            setPhotos([])
            event.target.value = ''
            return

        }

        setFormError('')
        setPhotos(selectedFiles)

    }


    // Create a new marketplace listing
    async function handleSubmit(event) {

        event.preventDefault()

        setFormError('')
        setMessage('')

        if (photos.length < 3) {

            setFormError('Please upload at least 3 device photos.')
            return

        }

        if (photos.length > 4) {

            setFormError('You can upload a maximum of 4 device photos.')
            return

        }

        if (usageDuration === '' || Number(usageDuration) < 0) {

            setFormError('Please enter a valid device usage duration.')
            return

        }

        if (listingType === 'For Sale' && price === '') {

            setFormError('Please enter a price for your device.')
            return

        }

        const formData = new FormData()

        formData.append('device_id', deviceId)
        formData.append('listing_type', listingType)
        formData.append('condition', condition)
        formData.append('usage_duration', usageDuration)
        formData.append('usage_unit', usageUnit)
        formData.append('description', description)
        formData.append('price', price)
        formData.append('contact_phone', contactPhone)
        formData.append('city', city)
        formData.append('address', address)

        photos.forEach(photo => {
            formData.append('photos', photo)
        })

        setSubmitting(true)

        try {

            const response = await fetch('/api/reboot/listings', {

                method: 'POST',

                credentials: 'include',

                body: formData

            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not create listing.'
                )
            }

            setMessage('Your device has been listed successfully!')
            setActiveTab('mine')

            // Reset form
            setDeviceId('')
            setListingType('For Sale')
            setCondition('Good')
            setUsageDuration('')
            setUsageUnit('Years')
            setDescription('')
            setPrice('')
            setContactPhone('')
            setCity('')
            setAddress('')
            setPhotos([])

            // Refresh marketplace and personal listings
            await loadData()

        } catch (err) {

            setFormError(err.message)

        } finally {

            setSubmitting(false)

        }
    }


    // Withdraw one of your listings
    async function handleWithdraw(listingId) {

        setError('')
        setMessage('')

        try {

            const response = await fetch(
                `/api/reboot/listings/${listingId}/withdraw`,
                {
                    method: 'PUT',
                    credentials: 'include'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not withdraw listing.'
                )
            }

            setMessage('Listing withdrawn successfully.')

            await loadData()

        } catch (err) {

            setError(err.message)

        }
    }


    // Publish a withdrawn listing again
    async function handlePublishAgain(listingId) {

        setError('')
        setMessage('')

        try {

            const response = await fetch(
                `/api/reboot/listings/${listingId}/republish`,
                {
                    method: 'PUT',
                    credentials: 'include'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not publish listing again.'
                )
            }

            setMessage('Listing published again successfully.')

            await loadData()

        } catch (err) {

            setError(err.message)

        }
    }


    // Sold label based on listing type
    function getSoldLabel(listingType) {

        return listingType === 'Reuse/Donate' ? 'Donated' : 'Sold'

    }


    // Mark one of your listings as sold or donated
    async function handleMarkSold(listing) {

        const label = getSoldLabel(listing.listing_type).toLowerCase()

        if (!window.confirm(`Mark this listing as ${label}? This cannot be undone.`)) {
            return
        }

        setError('')
        setMessage('')

        try {

            const response = await fetch(
                `/api/reboot/listings/${listing.id}/sold`,
                {
                    method: 'PUT',
                    credentials: 'include'
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not update listing.'
                )
            }

            setMessage(data.message)

            await loadData()

        } catch (err) {

            setError(err.message)

        }
    }


    // Open the interest form for a listing
    function openInterestForm(listingId) {

        setError('')
        setMessage('')
        setInterestListingId(listingId)
        setInterestMessage('')
        setInterestPhone('')

    }


    // Send an interest request to the seller
    async function handleSendInterest(event, listingId) {

        event.preventDefault()

        setError('')
        setMessage('')
        setSendingInterest(true)

        try {

            const response = await fetch(
                `/api/reboot/listings/${listingId}/interest`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        message: interestMessage,
                        contact_phone: interestPhone
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not send your request.'
                )
            }

            setMessage(data.message)
            setInterestListingId(null)

            await loadData()

        } catch (err) {

            setError(err.message)

        } finally {

            setSendingInterest(false)

        }
    }


    // Send a reply on an interest request
    async function handleSendReply(event, interestId) {

        event.preventDefault()

        const body = (replyText[interestId] || '').trim()

        if (!body) {
            return
        }

        setError('')
        setMessage('')
        setSendingReplyId(interestId)

        try {

            const response = await fetch(
                `/api/reboot/interests/${interestId}/messages`,
                {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ body })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(
                    data.message || 'Could not send your reply.'
                )
            }

            setReplyText(previous => ({
                ...previous,
                [interestId]: ''
            }))

            await loadData()

        } catch (err) {

            setError(err.message)

        } finally {

            setSendingReplyId(null)

        }
    }


    // Show or hide a buyer conversation
    function toggleThread(interestId) {

        setOpenThreads(previous => ({
            ...previous,
            [interestId]: !previous[interestId]
        }))

    }


    // e.g. 1 year, 6 months
    function formatDuration(value, unit = 'Years') {

        const label = unit.toLowerCase()

        return Number(value) === 1
            ? `${value} ${label.slice(0, -1)}`
            : `${value} ${label}`

    }


    // Explain how long a sold listing stays in Explore
    function getSoldVisibilityText(listing) {

        if (!listing.sold_at) {
            return ''
        }

        const visibleUntil = new Date(listing.sold_at)
        visibleUntil.setDate(visibleUntil.getDate() + 7)

        return visibleUntil > new Date()
            ? ` Visible in Explore until ${visibleUntil.toLocaleDateString()}.`
            : ' No longer shown in Explore.'

    }


    // Display a conversation with a reply box
    // Called as a function so the reply box keeps focus while typing.
    function renderThread(interestId, messages = []) {

        return (

            <Box sx={{ mt: 1 }}>

                <Stack spacing={1}>

                    {messages.map((item) => (

                        <Box
                            key={item.id}
                            sx={{
                                p: 1.5,
                                borderRadius: 2,
                                bgcolor: item.is_mine ? '#F4EFDD' : '#FFFFFF',
                                border: '1px solid #E8E1C3',
                                maxWidth: '75%',
                                alignSelf: item.is_mine ? 'flex-end' : 'flex-start'
                            }}
                        >

                            <Typography variant="caption" color="text.secondary">
                                {item.is_mine ? 'You' : item.sender_name}
                                {item.created_at
                                    ? ` · ${new Date(item.created_at).toLocaleString()}`
                                    : ''}
                            </Typography>

                            <Typography variant="body2">
                                {item.body}
                            </Typography>

                        </Box>

                    ))}

                </Stack>


                <Box
                    component="form"
                    onSubmit={(event) => handleSendReply(event, interestId)}
                    sx={{ display: 'flex', gap: 1, mt: 1.5 }}
                >

                    <TextField
                        size="small"
                        fullWidth
                        placeholder="Write a reply..."
                        value={replyText[interestId] || ''}
                        onChange={(event) =>
                            setReplyText(previous => ({
                                ...previous,
                                [interestId]: event.target.value
                            }))
                        }
                        inputProps={{ maxLength: 1000 }}
                    />

                    <Button
                        type="submit"
                        variant="contained"
                        disabled={
                            sendingReplyId === interestId ||
                            !(replyText[interestId] || '').trim()
                        }
                    >
                        {sendingReplyId === interestId ? 'Sending...' : 'Reply'}
                    </Button>

                </Box>

            </Box>

        )
    }


    // Small coloured dot in front of a status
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


    // Display a listing photo
    function ListingPhotos({ photos = [] }) {

        if (!photos.length) {
            return null
        }

        return (

            <Grid container spacing={1} sx={{ mt: 1, mb: 2 }}>

                {photos.map((photo, index) => (

                    <Grid size={{ xs: 6, sm: 3 }} key={index}>

                        <Box
                            component="img"
                            src={photo}
                            alt={`Device photo ${index + 1}`}
                            sx={{
                                width: '100%',
                                height: 150,
                                objectFit: 'cover',
                                borderRadius: 2
                            }}
                        />

                    </Grid>

                ))}

            </Grid>

        )
    }


    // Display DeviceDNA repair history
    function DeviceHistory({ history = [] }) {

        // Do not show internal Submitted records publicly
        const visibleHistory = history.filter(
            repair =>
                repair.status?.toLowerCase() !== 'submitted'
        )

        return (

            <Box sx={{ mt: 2 }}>

                <Typography fontWeight={700} mb={1}>
                    DeviceDNA - Repair History
                </Typography>

                {visibleHistory.length === 0 ? (

                    <Typography color="text.secondary" variant="body2">
                        No previous repair records are available for this device.
                    </Typography>

                ) : (

                    <Stack divider={<Divider sx={{ borderColor: '#EFE9D6' }} />}>

                        {visibleHistory.map((repair, index) => (

                            <Box
                                key={index}
                                sx={{ py: 1.5 }}
                            >

                                <Stack
                                    direction="row"
                                    justifyContent="space-between"
                                    alignItems="center"
                                    flexWrap="wrap"
                                    gap={1}
                                >

                                    <StatusDot color="#8A7128">
                                        <Typography variant="body2" fontWeight={600} component="span">
                                            {repair.status || 'Repair record'}
                                        </Typography>
                                    </StatusDot>

                                    <Typography
                                        variant="caption"
                                        color="text.secondary"
                                    >
                                        {repair.date
                                            ? new Date(repair.date).toLocaleDateString()
                                            : 'Date unavailable'}
                                    </Typography>

                                </Stack>

                                {repair.category && (

                                    <Typography variant="body2" mt={1}>
                                        Category: {repair.category}
                                    </Typography>

                                )}

                                {repair.problems?.length > 0 && (

                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        mt={0.5}
                                    >
                                        Reported problems: {repair.problems.join(', ')}
                                    </Typography>

                                )}

                            </Box>

                        ))}

                    </Stack>

                )}

            </Box>

        )
    }


    return (

        <Container maxWidth="lg" sx={{ pt: 6, pb: 8 }}>

            <Typography variant="h4" fontWeight={700} mb={1}>
                Reboot Marketplace
            </Typography>

            <Typography color="text.secondary" mb={4}>
                Give your old or damaged phone a second life.
                Sell it, recover useful parts, or pass it on for reuse.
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

                    {/* Page tabs */}

                    <Tabs
                        value={activeTab}
                        onChange={(event, value) => setActiveTab(value)}
                        variant="scrollable"
                        allowScrollButtonsMobile
                        sx={{
                            mb: 4,
                            borderBottom: '1px solid #E8E1C3',
                            '& .MuiTab-root': { textTransform: 'none', fontWeight: 600, minWidth: 0, px: 0, mr: 3 }
                        }}
                    >
                        <Tab value="explore" label="Explore" />
                        {canManageListings && (
                            <Tab value="sell" label="Sell a device" />
                        )}
                        {canManageListings && (
                            <Tab value="mine" label={`My listings (${myListings.length})`} />
                        )}
                        {canBuy && (
                            <Tab value="requests" label={`My requests (${myRequests.length})`} />
                        )}
                    </Tabs>


                    {/* Create listing */}

                    {canManageListings && activeTab === 'sell' && (

                        <Box sx={{ mb: 5 }}>

                            <Typography variant="h5" fontWeight={700} mb={1}>
                                List Your Device
                            </Typography>

                            <Typography color="text.secondary" mb={3}>
                                Choose a registered phone and provide its
                                condition, details and photos.
                            </Typography>


                            {deviceError ? (

                                <Alert severity="error">
                                    {deviceError}
                                </Alert>

                            ) : devices.length === 0 ? (

                                <Alert severity="info">
                                    You haven't registered any phones yet.
                                    Register a device before creating a listing.
                                </Alert>

                            ) : (

                                <Box component="form" onSubmit={handleSubmit} sx={{ maxWidth: 760 }}>

                                    <Stack spacing={2}>

                                        <TextField
                                            select
                                            fullWidth
                                            label="Select your phone"
                                            value={deviceId}
                                            onChange={(event) =>
                                                setDeviceId(event.target.value)
                                            }
                                            required
                                        >

                                            {devices.map((device) => (

                                                <MenuItem
                                                    key={device.id}
                                                    value={device.id}
                                                >
                                                    {device.brand} {device.model}
                                                    {device.nickname
                                                        ? ` (${device.nickname})`
                                                        : ''}
                                                </MenuItem>

                                            ))}

                                        </TextField>


                                        <TextField
                                            select
                                            fullWidth
                                            label="Listing type"
                                            value={listingType}
                                            onChange={(event) => {
                                                setListingType(event.target.value)
                                                setPrice('')
                                            }}
                                            required
                                        >

                                            <MenuItem value="For Sale">
                                                For Sale
                                            </MenuItem>

                                            <MenuItem value="For Parts">
                                                For Parts
                                            </MenuItem>

                                            <MenuItem value="Reuse/Donate">
                                                Reuse / Donate
                                            </MenuItem>

                                        </TextField>


                                        <TextField
                                            select
                                            fullWidth
                                            label="Device condition"
                                            value={condition}
                                            onChange={(event) =>
                                                setCondition(event.target.value)
                                            }
                                            required
                                        >

                                            <MenuItem value="Like New">
                                                Like New
                                            </MenuItem>

                                            <MenuItem value="Good">
                                                Good
                                            </MenuItem>

                                            <MenuItem value="Fair">
                                                Fair
                                            </MenuItem>

                                            <MenuItem value="Poor">
                                                Poor
                                            </MenuItem>

                                        </TextField>


                                        <Grid container spacing={2}>

                                            <Grid size={{ xs: 12, sm: 7 }}>

                                                <TextField
                                                    fullWidth
                                                    label="Usage duration"
                                                    type="number"
                                                    value={usageDuration}
                                                    onChange={(event) =>
                                                        setUsageDuration(event.target.value)
                                                    }
                                                    inputProps={{
                                                        min: 0,
                                                        max: 9999999,
                                                        step: 0.1
                                                    }}
                                                    placeholder="e.g. 6"
                                                    required
                                                />

                                            </Grid>

                                            <Grid size={{ xs: 12, sm: 5 }}>

                                                <TextField
                                                    select
                                                    fullWidth
                                                    label="Duration unit"
                                                    value={usageUnit}
                                                    onChange={(event) =>
                                                        setUsageUnit(event.target.value)
                                                    }
                                                    required
                                                >

                                                    <MenuItem value="Days">
                                                        Days
                                                    </MenuItem>

                                                    <MenuItem value="Months">
                                                        Months
                                                    </MenuItem>

                                                    <MenuItem value="Years">
                                                        Years
                                                    </MenuItem>

                                                </TextField>

                                            </Grid>

                                        </Grid>


                                        <TextField
                                            label="Description"
                                            multiline
                                            rows={4}
                                            placeholder="Describe the phone's condition, defects, repair history or available parts..."
                                            value={description}
                                            onChange={(event) =>
                                                setDescription(event.target.value)
                                            }
                                            required
                                        />


                                        {(listingType === 'For Sale' ||
                                            listingType === 'For Parts') && (

                                            <TextField
                                                label="Price (৳)"
                                                type="number"
                                                value={price}
                                                onChange={(event) =>
                                                    setPrice(event.target.value)
                                                }
                                                required={listingType === 'For Sale'}
                                                inputProps={{ min: 0, step: 0.01 }}
                                                placeholder="Enter your asking price"
                                            />

                                        )}


                                        <Divider />


                                        <Typography fontWeight={700}>
                                            Pickup Location
                                        </Typography>


                                        <Grid container spacing={2}>

                                            <Grid size={{ xs: 12, sm: 4 }}>

                                                <TextField
                                                    fullWidth
                                                    label="City"
                                                    value={city}
                                                    onChange={(event) =>
                                                        setCity(event.target.value)
                                                    }
                                                    placeholder="e.g. Dhaka"
                                                    required
                                                />

                                            </Grid>

                                            <Grid size={{ xs: 12, sm: 8 }}>

                                                <TextField
                                                    fullWidth
                                                    label="Full pickup address"
                                                    value={address}
                                                    onChange={(event) =>
                                                        setAddress(event.target.value)
                                                    }
                                                    placeholder="Enter the area and full pickup address"
                                                    required
                                                />

                                            </Grid>

                                        </Grid>


                                        <TextField
                                            label="Private contact phone number"
                                            value={contactPhone}
                                            onChange={(event) =>
                                                setContactPhone(event.target.value)
                                            }
                                            placeholder="e.g. 01XXXXXXXXX"
                                            helperText="This number is stored privately and is not shown on public listings."
                                            required
                                        />


                                        <Divider />


                                        <Box>

                                            <Typography fontWeight={700} mb={1}>
                                                Device Photos
                                            </Typography>

                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                mb={2}
                                            >
                                                Upload 3–4 clear photos of your phone.
                                                JPG, PNG or WEBP. Maximum 5 MB each.
                                            </Typography>


                                            <Button
                                                variant="outlined"
                                                component="label"
                                            >
                                                Choose Photos

                                                <input
                                                    hidden
                                                    type="file"
                                                    accept="image/jpeg,image/png,image/webp"
                                                    multiple
                                                    onChange={handlePhotoChange}
                                                />

                                            </Button>


                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                mt={1}
                                            >
                                                {photos.length} of 4 photos selected
                                            </Typography>


                                            {photoPreviews.length > 0 && (

                                                <Grid container spacing={1} mt={1}>

                                                    {photoPreviews.map((preview, index) => (

                                                        <Grid
                                                            size={{ xs: 6, sm: 3 }}
                                                            key={index}
                                                        >

                                                            <Box
                                                                component="img"
                                                                src={preview}
                                                                alt={`Selected photo ${index + 1}`}
                                                                sx={{
                                                                    width: '100%',
                                                                    height: 130,
                                                                    objectFit: 'cover',
                                                                    borderRadius: 2,
                                                                    border: '1px solid #E8E1C3'
                                                                }}
                                                            />

                                                        </Grid>

                                                    ))}

                                                </Grid>

                                            )}

                                        </Box>


                                        {formError && (

                                            <Alert
                                                severity="error"
                                                onClose={() => setFormError('')}
                                            >
                                                {formError}
                                            </Alert>

                                        )}


                                        <Box>

                                            <Button
                                                type="submit"
                                                variant="contained"
                                                disabled={submitting}
                                            >
                                                {submitting
                                                    ? 'Publishing...'
                                                    : 'Publish Listing'}
                                            </Button>

                                        </Box>

                                    </Stack>

                                </Box>

                            )}

                        </Box>

                    )}


                    {/* Public marketplace listings */}

                    {activeTab === 'explore' && (

                    <>


                    {openListingId === null && (

                    <>

                    {/* Search and filters */}

                    <Box
                        component="form"
                        onSubmit={handleSearch}
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            gap: 1.5,
                            mb: 3,
                            '& .MuiTextField-root': { flex: '1 1 140px' }
                        }}
                    >

                        <TextField
                            size="small"
                            label="Brand"
                            value={filterBrand}
                            onChange={(event) =>
                                setFilterBrand(event.target.value)
                            }
                            placeholder="e.g. Samsung"
                        />

                        <TextField
                            size="small"
                            label="Model"
                            value={filterModel}
                            onChange={(event) =>
                                setFilterModel(event.target.value)
                            }
                            placeholder="e.g. Galaxy A13"
                        />

                        <TextField
                            size="small"
                            label="City"
                            value={filterCity}
                            onChange={(event) =>
                                setFilterCity(event.target.value)
                            }
                            placeholder="e.g. Dhaka"
                        />

                        <TextField
                            size="small"
                            label="Address"
                            value={filterAddress}
                            onChange={(event) =>
                                setFilterAddress(event.target.value)
                            }
                            placeholder="Search by area or address"
                        />

                        <TextField
                            select
                            size="small"
                            label="Condition"
                            value={filterCondition}
                            onChange={(event) =>
                                setFilterCondition(event.target.value)
                            }
                        >

                            <MenuItem value="">All conditions</MenuItem>
                            <MenuItem value="Like New">Like New</MenuItem>
                            <MenuItem value="Good">Good</MenuItem>
                            <MenuItem value="Fair">Fair</MenuItem>
                            <MenuItem value="Poor">Poor</MenuItem>

                        </TextField>

                        <TextField
                            size="small"
                            label="Exact usage duration"
                            type="number"
                            value={filterUsageDuration}
                            onChange={(event) =>
                                setFilterUsageDuration(event.target.value)
                            }
                            inputProps={{ min: 0, step: 0.1 }}
                            placeholder="e.g. 6"
                        />

                        <TextField
                            select
                            size="small"
                            label="Duration unit"
                            value={filterUsageUnit}
                            onChange={(event) =>
                                setFilterUsageUnit(event.target.value)
                            }
                        >

                            <MenuItem value="Days">Days</MenuItem>
                            <MenuItem value="Months">Months</MenuItem>
                            <MenuItem value="Years">Years</MenuItem>

                        </TextField>

                        <Button type="submit" variant="contained">
                            Search
                        </Button>

                        <Button
                            type="button"
                            onClick={handleClearFilters}
                        >
                            Clear Filters
                        </Button>

                    </Box>


                    {listings.length === 0 ? (

                        <Box sx={{ py: 6, borderTop: '1px solid #E8E1C3' }}>

                            <Typography fontWeight={600} mb={1}>
                                No listings available
                            </Typography>

                            <Typography color="text.secondary">
                                Try changing your filters or be the first
                                to give a device a second life.
                            </Typography>

                        </Box>

                    ) : (

                        <Grid container columnSpacing={3} rowSpacing={4}>

                            {listings.map((listing) => (

                                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={listing.id}>

                                    <Box
                                        onClick={() => setOpenListingId(listing.id)}
                                        sx={{
                                            cursor: 'pointer',
                                            '&:hover img': { opacity: 0.9 }
                                        }}
                                    >

                                        {/* main photo */}
                                        <Box
                                            sx={{
                                                position: 'relative',
                                                height: 220,
                                                borderRadius: 2,
                                                overflow: 'hidden',
                                                bgcolor: '#F1ECD9'
                                            }}
                                        >

                                            {listing.photos?.length > 0 && (

                                                <Box
                                                    component="img"
                                                    src={listing.photos[0]}
                                                    alt={`${listing.brand} ${listing.model}`}
                                                    sx={{
                                                        width: '100%',
                                                        height: '100%',
                                                        objectFit: 'cover',
                                                        display: 'block'
                                                    }}
                                                />

                                            )}

                                            {listing.status === 'Sold' && (

                                                <Chip
                                                    label={getSoldLabel(listing.listing_type).toUpperCase()}
                                                    color="success"
                                                    size="small"
                                                    sx={{ position: 'absolute', top: 10, left: 10 }}
                                                />

                                            )}

                                            {listing.photos?.length > 1 && (

                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        position: 'absolute',
                                                        bottom: 10,
                                                        right: 10,
                                                        px: 1,
                                                        borderRadius: 1,
                                                        color: '#FFFFFF',
                                                        bgcolor: 'rgba(0, 0, 0, 0.55)'
                                                    }}
                                                >
                                                    {listing.photos.length} photos
                                                </Typography>

                                            )}

                                        </Box>


                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="baseline"
                                            gap={1}
                                            mt={1.5}
                                        >

                                            <Typography fontWeight={700}>
                                                {listing.brand} {listing.model}
                                            </Typography>

                                            {listing.price !== null && (

                                                <Typography fontWeight={700} color="primary.main" sx={{ whiteSpace: 'nowrap' }}>
                                                    ৳{Number(listing.price).toLocaleString()}
                                                </Typography>

                                            )}

                                        </Stack>


                                        <Typography variant="body2" color="text.secondary">
                                            {listing.condition}
                                            {' · '}
                                            {formatDuration(listing.usage_duration ?? listing.years_used, listing.usage_unit || 'Years')} used
                                            {' · '}
                                            {listing.city}
                                        </Typography>


                                        <Stack
                                            direction="row"
                                            justifyContent="space-between"
                                            alignItems="center"
                                            gap={1}
                                            mt={1}
                                        >

                                            <Typography variant="caption" fontWeight={600} color="secondary.main">
                                                {listing.listing_type}
                                            </Typography>

                                            <Typography variant="caption" color="text.secondary">
                                                {listing.device_history?.length
                                                    ? `${listing.device_history.length} repair${listing.device_history.length === 1 ? '' : 's'} on record`
                                                    : 'No repairs on record'}
                                            </Typography>

                                        </Stack>

                                    </Box>

                                </Grid>

                            ))}

                        </Grid>

                    )}

                    </>

                    )}


                    {/* Opened listing */}

                    {openListingId !== null && listings
                        .filter((listing) => listing.id === openListingId)
                        .map((listing) => (

                            <Box key={listing.id}>

                                <Button
                                    onClick={() => setOpenListingId(null)}
                                    sx={{ mb: 2, px: 0 }}
                                >
                                    ← Back to listings
                                </Button>


                                <Grid container spacing={4}>

                                    <Grid size={{ xs: 12, md: 7 }}>

                                        <ListingPhotos photos={listing.photos} />

                                    </Grid>


                                    <Grid size={{ xs: 12, md: 5 }}>

                                        <Stack direction="row" spacing={1} mt={1} mb={1}>

                                            {listing.status === 'Sold' && (

                                                <Chip
                                                    label={getSoldLabel(listing.listing_type).toUpperCase()}
                                                    color="success"
                                                    size="small"
                                                />

                                            )}

                                            <Typography variant="body2" fontWeight={600} color="secondary.main">
                                                {listing.listing_type}
                                            </Typography>

                                        </Stack>


                                        <Typography variant="h5" fontWeight={700}>
                                            {listing.brand} {listing.model}
                                        </Typography>


                                        {listing.price !== null && (

                                            <Typography variant="h6" fontWeight={700} color="primary.main" mt={0.5}>
                                                Price: ৳{Number(listing.price).toLocaleString()}
                                            </Typography>

                                        )}


                                        <Typography color="text.secondary" mt={1}>
                                            Condition: {listing.condition}
                                            {' · '}
                                            {formatDuration(listing.usage_duration ?? listing.years_used, listing.usage_unit || 'Years')} used
                                        </Typography>


                                        <Typography color="text.secondary" mt={2}>
                                            Seller: {listing.seller}
                                        </Typography>

                                        <Typography color="text.secondary" variant="body2">
                                            Location: {listing.city}, {listing.address}
                                        </Typography>


                                        <Typography mt={2}>
                                            {listing.description}
                                        </Typography>


                                        {/* Contact the seller */}

                                        {listing.status === 'Sold' ? (

                                            <Typography variant="body2" color="text.secondary" mt={2}>
                                                This device has been {getSoldLabel(listing.listing_type).toLowerCase()}
                                                {listing.sold_at
                                                    ? ` on ${new Date(listing.sold_at).toLocaleDateString()}`
                                                    : ''}.
                                            </Typography>

                                        ) : !canBuy ? (

                                            <Typography variant="body2" color="text.secondary" mt={2}>
                                                Log in with a customer or approved repairer account to contact the seller.
                                            </Typography>

                                        ) : listing.is_owner ? (

                                            <Chip
                                                label="Your listing"
                                                size="small"
                                                variant="outlined"
                                                sx={{ mt: 2 }}
                                            />

                                        ) : listing.interest_sent ? (

                                            <Chip
                                                label="Request sent to seller"
                                                color="success"
                                                size="small"
                                                sx={{ mt: 2 }}
                                            />

                                        ) : interestListingId === listing.id ? (

                                            <Box
                                                component="form"
                                                onSubmit={(event) =>
                                                    handleSendInterest(event, listing.id)
                                                }
                                                sx={{ mt: 2 }}
                                            >

                                                <Stack spacing={2}>

                                                    <TextField
                                                        label="Message to the seller"
                                                        multiline
                                                        rows={3}
                                                        value={interestMessage}
                                                        onChange={(event) =>
                                                            setInterestMessage(event.target.value)
                                                        }
                                                        inputProps={{ maxLength: 1000 }}
                                                        placeholder="e.g. Is the phone still available? When can I pick it up?"
                                                        required
                                                    />

                                                    <TextField
                                                        label="Your contact number"
                                                        value={interestPhone}
                                                        onChange={(event) =>
                                                            setInterestPhone(event.target.value)
                                                        }
                                                        inputProps={{ maxLength: 30 }}
                                                        placeholder="e.g. 01XXXXXXXXX"
                                                        helperText="Only the seller will see this number."
                                                        required
                                                    />

                                                    <Stack direction="row" spacing={1}>

                                                        <Button
                                                            type="submit"
                                                            variant="contained"
                                                            disabled={sendingInterest}
                                                        >
                                                            {sendingInterest
                                                                ? 'Sending...'
                                                                : 'Send Request'}
                                                        </Button>

                                                        <Button
                                                            type="button"
                                                            variant="outlined"
                                                            onClick={() =>
                                                                setInterestListingId(null)
                                                            }
                                                        >
                                                            Cancel
                                                        </Button>

                                                    </Stack>

                                                </Stack>

                                            </Box>

                                        ) : (

                                            <Button
                                                variant="contained"
                                                sx={{ mt: 2 }}
                                                onClick={() =>
                                                    openInterestForm(listing.id)
                                                }
                                            >
                                                I'm Interested
                                            </Button>

                                        )}

                                    </Grid>

                                </Grid>


                                <Divider sx={{ my: 3, borderColor: '#E8E1C3' }} />


                                <DeviceHistory
                                    history={listing.device_history}
                                />

                            </Box>

                        ))}

                    </>

                    )}


                    {/* My Listings */}

                    {canManageListings && activeTab === 'mine' && (

                        <>

                            <Typography
                                fontWeight={700}
                                mt={0}
                                mb={1}
                            >
                                My Listings
                            </Typography>


                            {myListings.length === 0 ? (

                                <Typography color="text.secondary">
                                    You haven't created any listings yet.
                                </Typography>

                            ) : (

                                <Stack
                                    divider={<Divider sx={{ borderColor: '#E8E1C3' }} />}
                                    sx={{ borderTop: '1px solid #E8E1C3' }}
                                >

                                    {myListings.map((listing) => (

                                        <Box
                                            key={listing.id}
                                            sx={{ py: 3 }}
                                        >

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                flexWrap="wrap"
                                                gap={1}
                                            >

                                                <Typography variant="h6" fontWeight={700}>
                                                    {listing.brand} {listing.model}
                                                </Typography>

                                                <StatusDot
                                                    color={listing.status === 'Active'
                                                        ? '#2E7D32'
                                                        : listing.status === 'Sold'
                                                            ? '#3A78A8'
                                                            : '#9E9E9E'}
                                                >
                                                    <Typography variant="body2" fontWeight={600} component="span">
                                                        {listing.status === 'Sold'
                                                            ? getSoldLabel(listing.listing_type)
                                                            : listing.status}
                                                    </Typography>
                                                </StatusDot>

                                            </Stack>


                                            <Typography variant="body2" color="text.secondary" mt={0.5}>
                                                {listing.listing_type} · {listing.condition}
                                            </Typography>


                                            <ListingPhotos photos={listing.photos} />



                                            <Typography color="text.secondary">
                                                {listing.description}
                                            </Typography>


                                            <Typography variant="body2" mt={1}>
                                                Used for: {formatDuration(listing.usage_duration ?? listing.years_used, listing.usage_unit || 'Years')}
                                            </Typography>

                                            <Typography variant="body2">
                                                Location: {listing.city}, {listing.address}
                                            </Typography>


                                            {listing.price !== null && (

                                                <Typography fontWeight={600} mt={1}>
                                                    Price: ৳{Number(listing.price).toLocaleString()}
                                                </Typography>

                                            )}


                                            <Typography variant="body2" color="text.secondary" mt={1}>
                                                Private contact: {listing.contact_phone}
                                            </Typography>


                                            {/* Interested buyers */}

                                            <Box sx={{ mt: 2 }}>

                                                <Typography fontWeight={700} mb={1}>
                                                    Interested Buyers ({listing.interests?.length || 0})
                                                </Typography>

                                                {!listing.interests?.length ? (

                                                    <Typography variant="body2" color="text.secondary">
                                                        No requests yet.
                                                    </Typography>

                                                ) : (

                                                    <Stack divider={<Divider sx={{ borderColor: '#EFE9D6' }} />}>

                                                        {listing.interests.map((interest) => (

                                                            <Box
                                                                key={interest.id}
                                                                sx={{ py: 1.5 }}
                                                            >

                                                                <Typography fontWeight={600}>
                                                                    {interest.buyer_name}
                                                                    {interest.buyer_role === 'repairer' && (
                                                                        <Chip
                                                                            label="Repairer"
                                                                            size="small"
                                                                            color="primary"
                                                                            variant="outlined"
                                                                            sx={{ ml: 1 }}
                                                                        />
                                                                    )}
                                                                </Typography>

                                                                <Typography variant="body2" color="text.secondary">
                                                                    Contact: {interest.contact_phone}
                                                                    {interest.created_at
                                                                        ? ` · ${new Date(interest.created_at).toLocaleDateString()}`
                                                                        : ''}
                                                                </Typography>

                                                                <Button
                                                                    size="small"
                                                                    sx={{ mt: 1, px: 0 }}
                                                                    onClick={() =>
                                                                        toggleThread(interest.id)
                                                                    }
                                                                >
                                                                    {openThreads[interest.id]
                                                                        ? 'Hide conversation'
                                                                        : `Show conversation (${interest.messages?.length || 0} messages)`}
                                                                </Button>

                                                                {openThreads[interest.id] &&
                                                                    renderThread(interest.id, interest.messages)}

                                                            </Box>

                                                        ))}

                                                    </Stack>

                                                )}

                                            </Box>


                                            {listing.status === 'Active' && (

                                                <Button
                                                    variant="outlined"
                                                    color="error"
                                                    sx={{ mt: 2 }}
                                                    onClick={() =>
                                                        handleWithdraw(listing.id)
                                                    }
                                                >
                                                    Withdraw Listing
                                                </Button>

                                            )}


                                            {listing.status === 'Active' && (

                                                <Button
                                                    variant="contained"
                                                    color="success"
                                                    sx={{ mt: 2, ml: 1 }}
                                                    onClick={() =>
                                                        handleMarkSold(listing)
                                                    }
                                                >
                                                    Mark as {getSoldLabel(listing.listing_type)}
                                                </Button>

                                            )}


                                            {listing.status === 'Sold' && (

                                                <Typography variant="body2" color="text.secondary" mt={2}>
                                                    {getSoldLabel(listing.listing_type)}
                                                    {listing.sold_at
                                                        ? ` on ${new Date(listing.sold_at).toLocaleDateString()}`
                                                        : ''}
                                                    .{getSoldVisibilityText(listing)}
                                                </Typography>

                                            )}


                                            {listing.status === 'Withdrawn' && (

                                                <Box sx={{ mt: 2 }}>

                                                    <Typography variant="body2" color="text.secondary" mb={1}>
                                                        {listing.days_left !== null
                                                            ? `This listing will be deleted in ${listing.days_left} day${listing.days_left === 1 ? '' : 's'} unless you publish it again.`
                                                            : 'This listing has been withdrawn.'}
                                                    </Typography>

                                                    <Button
                                                        variant="contained"
                                                        onClick={() =>
                                                            handlePublishAgain(listing.id)
                                                        }
                                                    >
                                                        Publish Again
                                                    </Button>

                                                </Box>

                                            )}

                                        </Box>

                                    ))}

                                </Stack>

                            )}

                        </>

                    )}


                    {/* My Requests (as a buyer) */}

                    {canBuy && activeTab === 'requests' && (

                        <>

                            <Typography
                                fontWeight={700}
                                mt={0}
                                mb={1}
                            >
                                My Requests
                            </Typography>


                            {myRequests.length === 0 ? (

                                <Typography color="text.secondary">
                                    You haven't contacted any sellers yet.
                                </Typography>

                            ) : (

                                <Stack
                                    divider={<Divider sx={{ borderColor: '#E8E1C3' }} />}
                                    sx={{ borderTop: '1px solid #E8E1C3' }}
                                >

                                    {myRequests.map((item) => (

                                        <Box
                                            key={item.id}
                                            sx={{ py: 3 }}
                                        >

                                            <Stack
                                                direction="row"
                                                justifyContent="space-between"
                                                alignItems="center"
                                                flexWrap="wrap"
                                                gap={1}
                                            >

                                                <Typography variant="h6" fontWeight={700}>
                                                    {item.brand} {item.model}
                                                </Typography>

                                                <StatusDot
                                                    color={item.listing_status === 'Active'
                                                        ? '#8A7128'
                                                        : item.listing_status === 'Sold'
                                                            ? '#2E7D32'
                                                            : '#9E9E9E'}
                                                >
                                                    <Typography variant="body2" fontWeight={600} component="span">
                                                        {item.listing_status === 'Active'
                                                            ? item.listing_type
                                                            : item.listing_status === 'Sold'
                                                                ? getSoldLabel(item.listing_type)
                                                                : 'No longer available'}
                                                    </Typography>
                                                </StatusDot>

                                            </Stack>


                                            <Typography color="text.secondary" variant="body2" mt={1}>
                                                Seller: {item.seller} · {item.city}
                                                {item.price !== null
                                                    ? ` · ৳${Number(item.price).toLocaleString()}`
                                                    : ''}
                                            </Typography>


                                            {renderThread(item.id, item.messages)}

                                        </Box>

                                    ))}

                                </Stack>

                            )}

                        </>

                    )}

                </>

            )}

        </Container>

    )

}

export default Reboot
