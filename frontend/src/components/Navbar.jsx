
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Box,
  Container,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  ListItemIcon,
  ListItemText
} from '@mui/material'

import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined'
import ListAltOutlinedIcon from '@mui/icons-material/ListAltOutlined'
import GridViewOutlinedIcon from '@mui/icons-material/GridViewOutlined'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'
import SmartphoneOutlinedIcon from '@mui/icons-material/SmartphoneOutlined'
import PersonOutlineIcon from '@mui/icons-material/PersonOutline'
import MailOutlineIcon from '@mui/icons-material/MailOutline'
import LockOutlinedIcon from '@mui/icons-material/LockOutlined'
import LogoutIcon from '@mui/icons-material/Logout'


// FixFair logo mark: a phone with a mended heart and a little nut
function LogoMark({ size = 30 }) {

  return (
    <Box
      component="svg"
      viewBox="-6 -4 36 40"
      aria-hidden="true"
      sx={{ width: size * 0.9, height: size, flexShrink: 0, overflow: 'visible' }}
    >
      {/* phone outline */}
      <rect x="2" y="2" width="20" height="28" rx="6" fill="#FBF9F3" stroke="#8A7128" strokeWidth="2.2" />

      {/* heart */}
      <path
        d="M12 22.5s-6.6-4-6.6-8.3a3.4 3.4 0 0 1 6.6-1.5 3.4 3.4 0 0 1 6.6 1.5c0 4.3-6.6 8.3-6.6 8.3z"
        fill="#E7A39B"
      />

      {/* plaster over the heart */}
      <g transform="rotate(-35 12 15)">
        <rect x="7.6" y="13.4" width="8.8" height="3.4" rx="1.7" fill="#F1DDB4" stroke="#8A7128" strokeWidth="0.9" />
        <rect x="10.8" y="13.4" width="2.4" height="3.4" fill="#E8CFA0" stroke="#8A7128" strokeWidth="0.6" />
      </g>

      {/* hex nut on the corner */}
      <g transform="translate(20.5 26)">
        <polygon
          points="0,-5.6 4.85,-2.8 4.85,2.8 0,5.6 -4.85,2.8 -4.85,-2.8"
          fill="#8A7128"
          stroke="#FBF9F3"
          strokeWidth="1.4"
        />
        <circle r="2" fill="#FBF9F3" />
      </g>
    </Box>
  )
}


// FixFair name: serif font, gold "Fair", a spark as the dot of the i
function LogoWord({ size = '1.6rem' }) {

  return (
    <Box
      component="span"
      sx={{
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: size,
        fontWeight: 400,
        letterSpacing: 0,
        color: 'text.primary',
        lineHeight: 1
      }}
    >
      F
      <Box component="span" sx={{ position: 'relative', display: 'inline-block' }}>
        ı
        <Box
          component="svg"
          viewBox="0 0 12 12"
          aria-hidden="true"
          sx={{ position: 'absolute', left: '-1px', top: '-3px', width: 11, height: 11 }}
        >
          <path
            d="M6 0.5v3.5M6 8v3.5M0.5 6h3.5M8 6h3.5"
            stroke="#8A7128"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </Box>
      </Box>
      x
      <Box component="i" sx={{ color: 'primary.main' }}>Fair</Box>
    </Box>
  )
}


function Navbar() {

  const [user, setUser] = useState(null)

  const [accountAnchor, setAccountAnchor] = useState(null)

  const location = useLocation()
  const navigate = useNavigate()


  // open and close the account dropdown
  const openAccount = (event) => {
    setAccountAnchor(event.currentTarget)
  }

  const closeAccount = () => {
    setAccountAnchor(null)
  }


  // navigate to a homepage section
  const goToSection = (sectionId) => {

    if (location.pathname !== '/') {

      navigate('/')

      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        })
      }, 300)

    } else {

      document.getElementById(sectionId)?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })

    }
  }


  // go to the top of the Home page
  const goToTop = () => {

    if (location.pathname === '/') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else {
      window.scrollTo(0, 0)
    }
  }


  // check whether someone is logged in
  useEffect(() => {

    const checkLogin = async () => {

      try {

        const response = await fetch('/api/me', {
          credentials: 'include'
        })

        if (response.ok) {
          const data = await response.json()
          setUser(data.user)
        } else {
          setUser(null)
        }

      } catch (error) {
        setUser(null)
      }
    }

    checkLogin()

  }, [location.pathname])


  // log out only when logout is clicked
  const handleLogout = async () => {

    try {

      const response = await fetch('/api/logout', {
        method: 'POST',
        credentials: 'include'
      })

      if (response.ok) {
        setUser(null)
        closeAccount()
        navigate('/')
      }

    } catch (error) {
      console.error('Logout failed:', error)
    }
  }


  // choose dashboard based on account type
  const dashboardPath = user?.role === 'repairer'
    ? '/repairer-dashboard'
    : user?.role === 'admin'
      ? '/admin'
      : '/user-dashboard'


  // which Home page section is in view
  const [activeSection, setActiveSection] = useState('home')

  useEffect(() => {

    if (location.pathname !== '/') return

    const sectionIds = ['home', 'workflow', 'report', 'features']

    const handleScroll = () => {

      let current = 'home'

      sectionIds.forEach((id) => {
        const section = document.getElementById(id)

        if (section && section.getBoundingClientRect().top <= 120) {
          current = id
        }
      })

      setActiveSection(current)
    }

    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => window.removeEventListener('scroll', handleScroll)

  }, [location.pathname])

  const onHome = location.pathname === '/'


  // highlight the link for the current page
  const navLinkSx = (active) => ({
    px: 1.5,
    py: 0.8,
    borderRadius: '8px',
    fontWeight: active ? 700 : 500,
    color: active ? 'text.primary' : 'text.secondary',
    backgroundColor: active ? '#F1ECD9' : 'transparent',
    '& .MuiButton-startIcon': { mr: 0.8 },
    '&:hover': { backgroundColor: '#F4EFDD', color: 'text.primary' }
  })

  const profileActive = [
    '/user-profile',
    '/repairer-profile',
    '/admin-settings'
  ].includes(location.pathname)


  // choose profile based on account type
  const profilePath = user?.role === 'repairer'
    ? '/repairer-profile'
    : user?.role === 'admin'
      ? '/admin-settings'
      : '/user-profile'


  // name and initials for the account button
  const displayName = (user?.full_name || user?.email || '').trim()
  const firstName = displayName.split(' ')[0]
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')


  return (

    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        backgroundColor: 'rgba(251, 249, 243, 0.92)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid #E8E1C3',
        color: 'text.primary'
      }}
    >

      <Container maxWidth="lg">

        <Toolbar
          disableGutters
          sx={{
            minHeight: '68px',
            display: { xs: 'flex', md: 'grid' },
            gridTemplateColumns: { md: '1fr auto 1fr' },
            alignItems: 'center',
            gap: { xs: 1.5, md: 3 },
            flexWrap: 'wrap',
            py: { xs: 1, md: 0 }
          }}
        >

          {/* FixFair logo */}

          <Typography
            component={Link}
            to="/"
            onClick={goToTop}
            aria-label="FixFair home"
            sx={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              justifySelf: 'start'
            }}
          >
            <LogoMark />

            <LogoWord />
          </Typography>


          {/* Navigation links */}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              gap: 0.5,
              order: { xs: 3, md: 0 },
              width: { xs: '100%', md: 'auto' }
            }}
          >

            <Button
              component={Link}
              to="/"
              onClick={goToTop}
              startIcon={<HomeOutlinedIcon fontSize="small" />}
              sx={navLinkSx(onHome && activeSection === 'home')}
            >
              Home
            </Button>


            {/* admins keep the How it works link */}

            {user?.role === 'admin' && (

              <Button
                onClick={() => goToSection('workflow')}
                startIcon={<ListAltOutlinedIcon fontSize="small" />}
                sx={navLinkSx(onHome && activeSection === 'workflow')}
              >
                How it works
              </Button>

            )}


            {user && (

              <Button
                component={Link}
                to={dashboardPath}
                startIcon={<GridViewOutlinedIcon fontSize="small" />}
                sx={navLinkSx(location.pathname === dashboardPath)}
              >
                Dashboard
              </Button>

            )}


            {/* Find a Repairer (not for admins or repairers) */}

            {user?.role !== 'admin' && user?.role !== 'repairer' && (

              <Button
                component={Link}
                to="/repairers"
                startIcon={<BuildOutlinedIcon fontSize="small" />}
                sx={navLinkSx(location.pathname === '/repairers')}
              >
                Repairers
              </Button>

            )}


            {/* Reboot Marketplace (not for admins) */}

            {user?.role !== 'admin' && (

              <Button
                component={Link}
                to="/reboot"
                startIcon={<AutorenewOutlinedIcon fontSize="small" />}
                sx={navLinkSx(location.pathname === '/reboot')}
              >
                Reboot
              </Button>

            )}


            {/* Separate My Devices page for customers */}

            {user?.role === 'user' && (

              <Button
                component={Link}
                to="/my-devices"
                startIcon={<SmartphoneOutlinedIcon fontSize="small" />}
                sx={navLinkSx(location.pathname === '/my-devices')}
              >
                My devices
              </Button>

            )}

          </Box>


          {/* Account dropdown */}

          <Box sx={{ justifySelf: 'end', ml: { xs: 'auto', md: 0 } }}>

          {user ? (

            <>

              <Button
                color="inherit"
                onClick={openAccount}
                endIcon={<KeyboardArrowDownIcon />}
                sx={{
                  px: 1,
                  borderRadius: '30px',
                  fontWeight: 600,
                  color: profileActive ? 'primary.dark' : 'text.primary'
                }}
              >

                <Avatar
                  src={user.profile_picture ? `/api/profile-photos/${user.profile_picture}` : undefined}
                  sx={{
                    width: 34,
                    height: 34,
                    mr: 1,
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    backgroundColor: '#E8E1C3',
                    color: '#7B6743'
                  }}
                >
                  {initials}
                </Avatar>

                {firstName}

              </Button>

              <Menu
                anchorEl={accountAnchor}
                open={Boolean(accountAnchor)}
                onClose={closeAccount}
                slotProps={{
                  paper: {
                    sx: {
                      mt: 1,
                      minWidth: 250,
                      borderRadius: '14px',
                      border: '1px solid #E8E1C3',
                      boxShadow: '0 12px 30px rgba(90, 70, 30, 0.14)',
                      '& .MuiListItemText-secondary': { fontSize: 12 }
                    }
                  }
                }}
                anchorOrigin={{
                  vertical: 'bottom',
                  horizontal: 'right'
                }}
                transformOrigin={{
                  vertical: 'top',
                  horizontal: 'right'
                }}
              >

                {/* who is logged in */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 2, pt: 1, pb: 1.5 }}>

                  <Avatar
                    src={user.profile_picture ? `/api/profile-photos/${user.profile_picture}` : undefined}
                    sx={{
                      width: 38,
                      height: 38,
                      fontSize: '0.85rem',
                      fontWeight: 700,
                      backgroundColor: '#E8E1C3',
                      color: '#7B6743'
                    }}
                  >
                    {initials}
                  </Avatar>

                  <Box>
                    <Typography fontWeight={700} fontSize={14}>
                      {displayName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {user.role === 'repairer'
                        ? 'Repairer'
                        : user.role === 'admin'
                          ? 'Admin'
                          : 'Customer'}
                    </Typography>
                  </Box>

                </Box>

                <Divider sx={{ borderColor: '#EFE9D6' }} />


                {/* admins have no profile section */}
                {user.role !== 'admin' && (
                  <MenuItem
                    component={Link}
                    to={`${profilePath}?section=profile`}
                    onClick={closeAccount}
                  >
                    <ListItemIcon sx={{ color: 'primary.main' }}>
                      <PersonOutlineIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={user.role === 'repairer' ? 'Business profile' : 'Profile'}
                      secondary={user.role === 'repairer' ? 'Shop details, hours, photo' : 'Name, city, photo'}
                    />
                  </MenuItem>
                )}


                <MenuItem
                  component={Link}
                  to={`${profilePath}?section=account`}
                  onClick={closeAccount}
                >
                  <ListItemIcon sx={{ color: 'primary.main' }}>
                    <MailOutlineIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Account" secondary="Login email" />
                </MenuItem>


                <MenuItem
                  component={Link}
                  to={`${profilePath}?section=password`}
                  onClick={closeAccount}
                >
                  <ListItemIcon sx={{ color: 'primary.main' }}>
                    <LockOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <ListItemText primary="Password" secondary="Change password" />
                </MenuItem>

                <Divider sx={{ borderColor: '#EFE9D6' }} />


                <MenuItem
                  onClick={handleLogout}
                  sx={{ color: 'error.main' }}
                >
                  <ListItemIcon sx={{ color: 'error.main' }}>
                    <LogoutIcon fontSize="small" />
                  </ListItemIcon>
                  Log out
                </MenuItem>

              </Menu>

            </>

          ) : (

            <Box sx={{ display: 'flex', alignItems: 'center' }}>

              <Button
                component={Link}
                to="/login"
                sx={navLinkSx(location.pathname === '/login')}
              >
                Login
              </Button>

              <Button
                component={Link}
                to="/register"
                variant="contained"
                color="primary"
                sx={{
                  borderRadius: '25px',
                  px: 2.5,
                  ml: 1
                }}
              >
                Get started
              </Button>

            </Box>

          )}

          </Box>

        </Toolbar>

      </Container>

    </AppBar>

  )
}

// the logo is also used in the footer
export { LogoMark, LogoWord }

export default Navbar
