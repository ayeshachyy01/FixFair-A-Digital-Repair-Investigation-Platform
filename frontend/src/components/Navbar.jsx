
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
  MenuItem
} from '@mui/material'

import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'


// FixFair logo mark: a phone with a "repaired" check badge
function LogoMark() {

  return (
    <Box
      component="svg"
      viewBox="0 0 36 36"
      aria-hidden="true"
      sx={{ width: 36, height: 36, flexShrink: 0 }}
    >
      {/* gold tile */}
      <rect x="0" y="0" width="36" height="36" rx="9" fill="#8A7128" />

      {/* phone outline */}
      <rect x="11" y="6" width="13" height="23" rx="3" fill="none" stroke="#FBF9F3" strokeWidth="2" />
      <line x1="15.5" y1="9.5" x2="19.5" y2="9.5" stroke="#FBF9F3" strokeWidth="2" strokeLinecap="round" />
      <circle cx="17.5" cy="25" r="1.3" fill="#FBF9F3" />

      {/* repaired badge */}
      <circle cx="26" cy="26" r="7" fill="#F4EFDD" stroke="#8A7128" strokeWidth="1.5" />
      <path d="M22.8 26.2 L25.1 28.4 L29.2 23.8" fill="none" stroke="#7B6743" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </Box>
  )
}


function Navbar() {

  const [user, setUser] = useState(null)

  const [discoverAnchor, setDiscoverAnchor] = useState(null)
  const [accountAnchor, setAccountAnchor] = useState(null)

  const location = useLocation()
  const navigate = useNavigate()


  // open and close dropdowns
  const openDiscover = (event) => {
    setDiscoverAnchor(event.currentTarget)
  }

  const closeDiscover = () => {
    setDiscoverAnchor(null)
  }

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


  // underline the link for the current page
  const navLinkSx = (active) => ({
    borderRadius: 0,
    borderBottom: '2px solid',
    borderColor: active ? 'primary.main' : 'transparent',
    color: active ? 'primary.dark' : 'inherit'
  })

  const discoverActive = ['/repairers', '/reboot'].includes(location.pathname)

  const accountActive = [
    '/user-dashboard',
    '/repairer-dashboard',
    '/user-profile',
    '/repairer-profile',
    '/my-devices',
    '/admin'
  ].includes(location.pathname)


  // choose profile based on account type
  const profilePath = user?.role === 'repairer'
    ? '/repairer-profile'
    : '/user-profile'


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
            minHeight: '76px',
            display: 'flex',
            justifyContent: 'space-between'
          }}
        >

          {/* FixFair logo */}

          <Typography
            component={Link}
            to="/"
            onClick={goToTop}
            variant="h5"
            sx={{
              fontWeight: 800,
              letterSpacing: '-1px',
              color: 'primary.dark',
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 1.2
            }}
          >
            <LogoMark />

            <span>
              FixFair<span style={{ color: '#A08430' }}>.</span>
            </span>
          </Typography>


          {/* Navigation links */}

          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 0.5, sm: 1 }
            }}
          >

            <Button
              component={Link}
              to="/"
              onClick={goToTop}
              color="inherit"
              sx={navLinkSx(onHome && activeSection === 'home')}
            >
              Home
            </Button>


            <Button
              onClick={() => goToSection('workflow')}
              sx={navLinkSx(onHome && activeSection === 'workflow')}
              color="inherit"
            >
              How it works
            </Button>


            {/* only visitors and customers see the report link */}

            {(!user || user.role === 'user') && (

              <Button
                onClick={() => goToSection('report')}
                sx={navLinkSx(onHome && activeSection === 'report')}
                color="inherit"
              >
                Report a problem
              </Button>

            )}


            {/* Discover dropdown (not for admins) */}

            {user?.role !== 'admin' && (
            <>

            <Button
              color="inherit"
              sx={navLinkSx(discoverActive)}
              onClick={openDiscover}
              endIcon={<KeyboardArrowDownIcon />}
            >
              Discover
            </Button>

            <Menu
              anchorEl={discoverAnchor}
              open={Boolean(discoverAnchor)}
              onClose={closeDiscover}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right'
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right'
              }}
            >

              {user?.role !== 'repairer' && (

                <MenuItem
                  component={Link}
                  to="/repairers"
                  onClick={closeDiscover}
                >
                  Find a Repairer
                </MenuItem>

              )}

              <MenuItem
                component={Link}
                to="/reboot"
                onClick={closeDiscover}
              >
                Reboot Marketplace
              </MenuItem>

            </Menu>

            </>
            )}


            {/* My Profile dropdown */}

            {user ? (

              <>

                <Button
                  color="inherit"
                  sx={navLinkSx(accountActive)}
                  onClick={openAccount}
                  endIcon={<KeyboardArrowDownIcon />}
                >
                  My Profile
                </Button>

                <Menu
                  anchorEl={accountAnchor}
                  open={Boolean(accountAnchor)}
                  onClose={closeAccount}
                  anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'right'
                  }}
                  transformOrigin={{
                    vertical: 'top',
                    horizontal: 'right'
                  }}
                >

                  <MenuItem
                    component={Link}
                    to={dashboardPath}
                    onClick={closeAccount}
                  >
                    Dashboard
                  </MenuItem>


                  {/* admins do not have a profile page */}

                  {user.role !== 'admin' && (

                    <MenuItem
                      component={Link}
                      to={profilePath}
                      onClick={closeAccount}
                    >
                      Personal Information
                    </MenuItem>

                  )}


                  {/* Separate My Devices page for customers */}

                  {user.role === 'user' && (

                    <MenuItem
                      component={Link}
                      to="/my-devices"
                      onClick={closeAccount}
                    >
                      My Devices
                    </MenuItem>

                  )}


                  <MenuItem
                    onClick={handleLogout}
                    sx={{ color: 'error.main' }}
                  >
                    Logout
                  </MenuItem>

                </Menu>

              </>

            ) : (

              <>

                <Button
                  component={Link}
                  to="/login"
                  color="inherit"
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

              </>

            )}

          </Box>

        </Toolbar>

      </Container>

    </AppBar>

  )
}

export default Navbar
