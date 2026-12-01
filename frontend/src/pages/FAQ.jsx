import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Container,
  Paper,
  Typography
} from '@mui/material'

import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'


// frequently asked questions, grouped by topic
const FAQ_GROUPS = [
  {
    id: 'getting-started',
    title: 'Getting started',
    questions: [
      {
        question: 'Who can use FixFair?',
        answer: 'Anyone can browse repairers and Reboot listings. Create a customer account to register your phones, report problems and list devices. Repair shops can create a repairer account.'
      },
      {
        question: 'Why do I register my phone first?',
        answer: 'Registering a phone once in My Devices connects all of its repair requests and Reboot listings to it, so you never retype its details and its history stays in one place.'
      },
      {
        question: 'Is FixFair a diagnosis service?',
        answer: 'No. Your report helps repairers understand the problem before they propose a repair. The repairer confirms what is actually wrong.'
      }
    ]
  },
  {
    id: 'fixie',
    title: 'Fixie, the chat helper',
    questions: [
      {
        question: 'Who is Fixie?',
        answer: 'Fixie is the little phone in the bottom-right corner. Describe your phone\'s problem in your own words and Fixie suggests which category and problems to pick on the report form. Tap Report a problem in the chat and the form is filled in for you. Fixie can also explain how FixFair works.'
      },
      {
        question: 'Can Fixie tell me exactly what is wrong with my phone?',
        answer: 'No. Fixie only suggests what a problem sounds like, to help you fill in your report. A repairer checks the phone and confirms what is actually wrong.'
      },
      {
        question: 'Is my chat with Fixie private?',
        answer: 'Fixie cannot see your account, your phones or your repairs. Your messages are sent to an AI service to get Fixie\'s answer, so please do not share your name, phone number, address or other personal details in the chat.'
      }
    ]
  },
  {
    id: 'repairs',
    title: 'Repairs',
    questions: [
      {
        question: 'How are repairers verified?',
        answer: 'Every new repairer account starts as Pending. A FixFair administrator reviews it before the repairer can see any customer requests or photos.'
      },
      {
        question: 'Do I have to accept the first proposal?',
        answer: 'No. You can wait for several proposals and compare their cost, repair time and solution before accepting one. Once you accept, the other proposals are closed.'
      },
      {
        question: 'How do I follow my repair?',
        answer: 'Your dashboard shows each stage: Accepted, Device Received, Diagnosis, Repairing, Repair Completed and Device Returned. Your repairer updates it as the work moves along.'
      },
      {
        question: 'Can I review my repairer?',
        answer: 'Yes. Once your repairer marks your phone as returned, a Leave a review button appears on your dashboard. Give 1 to 5 stars and an optional comment. Your review and first name are shown on the repairer\'s profile. You can remove your review later and write a new one.'
      },
      {
        question: 'What if I was not happy with a repair?',
        answer: 'Leave an honest review with a low rating and explain what went wrong. Other customers can read it before choosing a repairer. You can only review a repair you actually made through FixFair, once per repair.'
      },
      {
        question: 'Can I delete a repair report?',
        answer: 'Only while it is still waiting for proposals. Once a proposal is accepted, the report is kept so the repair and your phone\'s history are not lost.'
      }
    ]
  },
  {
    id: 'devicedna',
    title: 'DeviceDNA',
    questions: [
      {
        question: 'What is DeviceDNA?',
        answer: 'DeviceDNA is your phone\'s history on FixFair: when it was registered, every problem reported, which repairer fixed it, the date of each repair stage, and whether it was listed or sold on Reboot.'
      },
      {
        question: 'Who can see my DeviceDNA?',
        answer: 'You see the full timeline in My Devices. When you list a phone on Reboot, buyers see its completed repair history, so they know what they are buying.'
      }
    ]
  },
  {
    id: 'reboot',
    title: 'Reboot Marketplace',
    questions: [
      {
        question: 'What can I list on Reboot?',
        answer: 'Any registered phone you no longer need, working or damaged: for sale, for parts, or for reuse and donation.'
      },
      {
        question: 'Is my phone number shown to everyone?',
        answer: 'No. Your contact number is private. Buyers send you a request through FixFair, and you reply there. A buyer\'s number is only shared with the seller they contact.'
      },
      {
        question: 'What happens when I withdraw a listing?',
        answer: 'It is hidden from Explore and kept for 30 days, so you can publish it again. After 30 days it is deleted with its photos.'
      },
      {
        question: 'What happens when I mark a listing as sold?',
        answer: 'It shows as Sold in Explore for 7 days, then disappears from Explore. The sale is added to the phone\'s DeviceDNA.'
      }
    ]
  },
  {
    id: 'account',
    title: 'Account',
    questions: [
      {
        question: 'I forgot my password. What do I do?',
        answer: 'Click Forgot password? on the login page and enter your email. The reset link works once and expires after 30 minutes.'
      },
      {
        question: 'Can I change my name, photo, email or password?',
        answer: 'Yes. Click your name at the top right and choose Profile, Account or Password. Changing your email or password asks for your current password to confirm it is really you.'
      }
    ]
  }
]


function FAQ() {

  const location = useLocation()

  // scroll to the About section when the link has #about
  useEffect(() => {

    if (location.hash) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })
    } else {
      window.scrollTo(0, 0)
    }

  }, [location.hash])


  return (

    <Container maxWidth="md" sx={{ pt: 5, pb: 8 }}>

      <Button
        component={Link}
        to="/"
        startIcon={<ArrowBackIcon />}
        sx={{ mb: 3, px: 0 }}
      >
        Back to Home
      </Button>


      {/* About FixFair */}
      <Paper
        id="about"
        elevation={0}
        sx={{
          scrollMarginTop: '100px',
          p: { xs: 3, sm: 4 },
          mb: 5,
          border: '1px solid #E8E1C3',
          borderRadius: 3,
          backgroundColor: '#FFFFFF'
        }}
      >

        <Typography variant="h4" fontWeight={700} mb={2}>
          About FixFair
        </Typography>

        <Typography color="text.secondary" lineHeight={1.8} mb={2}>
          When a phone breaks, people usually have to guess what's wrong,
          visit several repair shops, compare prices by hand and hope the
          repair goes well. Old or damaged phones often end up forgotten in
          a drawer, even when they could be repaired, reused or taken apart
          for parts.
        </Typography>

        <Typography color="text.secondary" lineHeight={1.8}>
          FixFair brings all of this into one platform. You report a problem,
          compare proposals from verified repairers, follow the repair, and
          build a history of your phone through DeviceDNA. When you no longer
          need it, Reboot helps you sell it, recover its parts or pass it on,
          so fewer phones become electronic waste.
        </Typography>

      </Paper>


      {/* FAQ */}
      <Typography variant="h4" fontWeight={700} mb={1}>
        Frequently asked questions
      </Typography>

      <Typography color="text.secondary" mb={4}>
        Quick answers about repairs, reviews, Fixie, DeviceDNA, Reboot and your account.
      </Typography>


      {FAQ_GROUPS.map((group) => (

        <Box key={group.title} id={group.id} mb={4} sx={{ scrollMarginTop: '100px' }}>

          <Typography variant="h6" fontWeight={700} mb={1.5} color="primary.dark">
            {group.title}
          </Typography>

          {group.questions.map((item) => (

            <Accordion
              key={item.question}
              disableGutters
              elevation={0}
              sx={{
                border: '1px solid #E8E1C3',
                '&:not(:last-of-type)': { borderBottom: 0 },
                '&::before': { display: 'none' }
              }}
            >

              <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                <Typography fontWeight={600}>
                  {item.question}
                </Typography>
              </AccordionSummary>

              <AccordionDetails>
                <Typography color="text.secondary" lineHeight={1.8}>
                  {item.answer}
                </Typography>
              </AccordionDetails>

            </Accordion>

          ))}

        </Box>

      ))}

    </Container>

  )
}

export default FAQ
