import { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'

import {
  Box,
  Container,
  Link,
  Typography
} from '@mui/material'

import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined'
import AutorenewOutlinedIcon from '@mui/icons-material/AutorenewOutlined'

import Hero from '../components/Hero'
import Workflow from '../components/Workflow'
import ProblemForm from '../components/ProblemForm'
import ReportSummary from '../components/ReportSummary'
import Footer from '../components/Footer'

// ---------- bottom section: DeviceDNA and Reboot ----------

// one column: icon, heading, text and a link
function NextStep({ icon, title, text, linkText, to }) {
  return (
    <Box>

      <Box sx={{ color: 'primary.main', display: 'flex' }}>
        {icon}
      </Box>

      <Typography
        variant="h5"
        fontWeight={700}
        color="text.primary"
        sx={{ mt: 2, mb: 1.2 }}
      >
        {title}
      </Typography>

      <Typography
        color="text.secondary"
        sx={{ lineHeight: 1.7, maxWidth: '420px', mb: 2.5 }}
      >
        {text}
      </Typography>

      <Link
        component={RouterLink}
        to={to}
        underline="none"
        sx={{
          color: 'primary.main',
          fontWeight: 700,
          fontSize: '0.95rem',
          borderBottom: '2px solid #E8E1C3',
          pb: 0.4,
          '&:hover': { borderColor: 'primary.main' }
        }}
      >
        {linkText} →
      </Link>

    </Box>
  )
}


function NextSteps({ userRole }) {

  // admins do not use DeviceDNA or Reboot
  if (userRole === 'admin') {
    return null
  }

  const isRepairer = userRole === 'repairer'

  const iconSx = { fontSize: 30 }

  return (
    <Box
      id="features"
      sx={{
        pb: { xs: 7, md: 9 },
        backgroundColor: 'background.default'
      }}
    >
      <Container maxWidth="lg">

        <Box
          sx={{
            borderTop: '1px solid #E8E1C3',
            pt: { xs: 6, md: 8 },
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: isRepairer ? '1fr' : '1fr 1fr'
            },
            gap: { xs: 5, md: 0 }
          }}
        >

          {/* DeviceDNA (visitors and customers) */}
          {!isRepairer && (
            <Box sx={{ pr: { md: 6 } }}>
              <NextStep
                icon={<HistoryOutlinedIcon sx={iconSx} />}
                title="Keep your phone's history"
                text="Every repair is saved to its DeviceDNA, with dates, repairers and costs, so you or the next owner can see what was done."
                linkText="View my devices"
                to="/my-devices"
              />
            </Box>
          )}

          {/* Reboot */}
          <Box
            sx={{
              pl: { md: isRepairer ? 0 : 6 },
              borderLeft: { md: isRepairer ? 'none' : '1px solid #E8E1C3' }
            }}
          >
            {isRepairer ? (
              <NextStep
                icon={<AutorenewOutlinedIcon sx={iconSx} />}
                title="Looking for parts?"
                text="Buy used phones for parts or reuse on Reboot. Each listing shows the phone's repair history."
                linkText="Go to Reboot"
                to="/reboot"
              />
            ) : (
              <NextStep
                icon={<AutorenewOutlinedIcon sx={iconSx} />}
                title="Done with an old phone?"
                text="Sell it, give it away for parts, or donate it on Reboot. Its repair history goes with it."
                linkText="Go to Reboot"
                to="/reboot"
              />
            )}
          </Box>

        </Box>

      </Container>
    </Box>
  )
}


// ---------- page ----------

function Home() {
  const [report, setReport] = useState(null)
  const [user, setUser] = useState(null)
  const [checkingUser, setCheckingUser] = useState(true)

  // check who is currently logged in
  useEffect(() => {
    const checkUser = async () => {
      try {
        const response = await fetch('/api/me', {
          credentials: 'include'
        })

        if (response.ok) {
          const data = await response.json()
          setUser(data.user)
        }
      } catch (error) {
        console.error('Could not check user:', error)
      } finally {
        setCheckingUser(false)
      }
    }

    checkUser()
  }, [])

  // receive the submitted report
  function handleReportSubmit(reportData) {
    setReport(reportData)
  }

  // scroll to the summary after submission
  useEffect(() => {
    if (report) {
      document.getElementById('report-summary')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    }
  }, [report])

  return (
    <>

      <main>
        <Hero userRole={user?.role} />

        <section id="workflow">
          <Workflow />
        </section>

        {!checkingUser && (!user || user.role === 'user') && (
          <section id="report">
            <ProblemForm onReportSubmit={handleReportSubmit} />

            <ReportSummary report={report} />
          </section>
        )}

        {!checkingUser && <NextSteps userRole={user?.role} />}
      </main>

      <Footer userRole={user?.role} />
    </>
  )
}

export default Home
