
import { Link as RouterLink } from 'react-router-dom'

import {
  Box,
  Button,
  Container,
  Link,
  Typography
} from '@mui/material'

// example repair ticket stages: done, current or not yet
const TICKET_STAGES = [
  { label: 'Reported', state: 'done' },
  { label: 'Proposal accepted', state: 'done' },
  { label: 'Repairing', state: 'current' },
  { label: 'Returned', state: 'todo' }
]

// small corner marks, like on a repair mat
const MAT_CORNERS = [
  { top: { xs: 24, md: 40 }, left: { xs: 16, md: 40 }, borderTop: true, borderLeft: true },
  { top: { xs: 24, md: 40 }, right: { xs: 16, md: 40 }, borderTop: true, borderRight: true },
  { bottom: { xs: 24, md: 32 }, left: { xs: 16, md: 40 }, borderBottom: true, borderLeft: true },
  { bottom: { xs: 24, md: 32 }, right: { xs: 16, md: 40 }, borderBottom: true, borderRight: true }
]


function Hero({ userRole }) {

  // only visitors and customers can report a problem
  const canReport = !userRole || userRole === 'user'

  // repairers and admins do not browse the repairer directory
  const canBrowseRepairers = userRole !== 'repairer' && userRole !== 'admin'

  // dashboard for repairers and admins
  const dashboardPath = userRole === 'repairer' ? '/repairer-dashboard' : '/admin'

  return (
    <Box
      id="home"
      sx={{
        backgroundColor: 'background.default',
        pt: { xs: 8, md: 12 },
        pb: { xs: 8, md: 11 },
        position: 'relative',
        overflow: 'hidden'
      }}
    >

      {/* repair mat grid, fading out behind the text */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(#EFE9D6 1px, transparent 1px), linear-gradient(90deg, #EFE9D6 1px, transparent 1px)',
          backgroundSize: '40px 40px',
          maskImage: 'radial-gradient(ellipse at center, transparent 30%, #000 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, transparent 30%, #000 78%)',
          pointerEvents: 'none'
        }}
      />

      {/* ruler marks along the bottom */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 14,
          backgroundImage:
            'repeating-linear-gradient(90deg, #C9B98A 0 1px, transparent 1px 200px), repeating-linear-gradient(90deg, #C9B98A 0 1px, transparent 1px 40px)',
          backgroundSize: '100% 14px, 100% 7px',
          backgroundPosition: 'bottom, bottom',
          backgroundRepeat: 'no-repeat',
          pointerEvents: 'none'
        }}
      />

      {/* corner marks */}
      {MAT_CORNERS.map(({ borderTop, borderRight, borderBottom, borderLeft, ...position }, index) => (
        <Box
          key={index}
          aria-hidden="true"
          sx={{
            position: 'absolute',
            ...position,
            width: 22,
            height: 22,
            borderTop: borderTop ? '1.5px solid #C9B98A' : 'none',
            borderRight: borderRight ? '1.5px solid #C9B98A' : 'none',
            borderBottom: borderBottom ? '1.5px solid #C9B98A' : 'none',
            borderLeft: borderLeft ? '1.5px solid #C9B98A' : 'none',
            pointerEvents: 'none'
          }}
        />
      ))}

      <Container maxWidth="lg" sx={{ position: 'relative' }}>
        <Box sx={{ textAlign: 'center' }}>

          <Typography
            variant="h1"
            sx={{
              fontSize: { xs: '2.4rem', md: '3.4rem' },
              lineHeight: 1.1,
              letterSpacing: '-1.5px',
              fontWeight: 700,
              color: 'text.primary',
              maxWidth: '760px',
              mx: 'auto',
              mb: 3
            }}
          >
            Get your{' '}
            <Box component="span" color="primary.main">
              phone fixed
            </Box>
            {' '}by a repairer you can check first.
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: 'text.secondary',
              fontSize: '1.15rem',
              lineHeight: 1.6,
              maxWidth: '560px',
              mx: 'auto',
              mb: 4
            }}
          >
            Tell us what's wrong, get quotes from verified repairers, and
            keep a record of every repair your phone has had.
          </Typography>

          <Box
            sx={{
              display: 'flex',
              gap: 3,
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {canReport ? (
              <Button
                variant="contained"
                size="large"
                href="#report"
                sx={{ px: 3, py: 1.4 }}
              >
                Report a problem
              </Button>
            ) : (
              <Button
                variant="contained"
                size="large"
                component={RouterLink}
                to={dashboardPath}
                sx={{ px: 3, py: 1.4 }}
              >
                Go to dashboard
              </Button>
            )}

            {canBrowseRepairers && (
              <Link
                component={RouterLink}
                to="/repairers"
                underline="always"
                sx={{
                  fontWeight: 600,
                  fontSize: '1rem',
                  color: 'primary.dark'
                }}
              >
                Browse repairers
              </Link>
            )}
          </Box>


          {/* example repair ticket: a peek at how FixFair works */}
          <Box
            aria-label="Example repair ticket"
            sx={{
              maxWidth: 560,
              mx: 'auto',
              mt: { xs: 6, md: 7 },
              transform: 'rotate(-1.2deg)',
              backgroundColor: '#FFFFFF',
              border: '1px solid #E8E1C3',
              borderRadius: '12px',
              boxShadow: '0 10px 30px rgba(90, 70, 30, 0.10)',
              textAlign: 'left'
            }}
          >

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 2,
                px: { xs: 2, sm: 2.5 },
                py: 1.8,
                borderBottom: '1.5px dashed #E8E1C3'
              }}
            >

              <Box>
                <Typography
                  sx={{ fontSize: 11, letterSpacing: '0.08em', fontWeight: 700, color: '#A99E86' }}
                >
                  REPAIR TICKET · EXAMPLE
                </Typography>

                <Typography fontWeight={700} mt={0.3}>
                  Galaxy A13 · cracked screen
                </Typography>
              </Box>

              <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                <Typography variant="body2" color="text.secondary">
                  3 proposals
                </Typography>

                <Typography fontWeight={700} color="primary.main">
                  ৳2,800 – ৳3,500
                </Typography>
              </Box>

            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 1.5,
                px: { xs: 2, sm: 2.5 },
                py: 1.8
              }}
            >
              {TICKET_STAGES.map((stage) => (
                <Box
                  key={stage.label}
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.8,
                    fontSize: 13,
                    color: stage.state === 'todo' ? '#A99E86' : 'text.secondary'
                  }}
                >
                  <Box
                    component="span"
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      flexShrink: 0,
                      backgroundColor: stage.state === 'done'
                        ? '#2E7D32'
                        : stage.state === 'current' ? '#8A7128' : 'transparent',
                      border: stage.state === 'todo' ? '1.5px solid #C9B98A' : 'none'
                    }}
                  />
                  {stage.label}
                </Box>
              ))}
            </Box>

          </Box>

        </Box>
      </Container>
    </Box>
  )
}

export default Hero
