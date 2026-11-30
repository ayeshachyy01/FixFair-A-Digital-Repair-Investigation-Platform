
import { useEffect, useState } from 'react'

import Hero from '../components/Hero'
import Workflow from '../components/Workflow'
import ProblemForm from '../components/ProblemForm'
import ReportSummary from '../components/ReportSummary'
import FeatureCards from '../components/FeatureCards'
import Footer from '../components/Footer'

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
        <Hero />

        <section id="workflow">
          <Workflow />
        </section>

        {!checkingUser && (!user || user.role === 'user') && (
          <section id="report">
            <ProblemForm onReportSubmit={handleReportSubmit} />

            <ReportSummary report={report} />
          </section>
        )}

        <FeatureCards />
      </main>

      <Footer userRole={user?.role} />
    </>
  )
}

export default Home
