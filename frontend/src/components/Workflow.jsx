
import {
  Box,
  Container,
  Typography
} from '@mui/material'

import SearchIcon from '@mui/icons-material/Search'
import ManageSearchIcon from '@mui/icons-material/ManageSearch'
import CompareArrowsIcon from '@mui/icons-material/CompareArrows'
import AutorenewIcon from '@mui/icons-material/Autorenew'

const steps = [
  {
    number: '01',
    title: 'Identify',
    description:
      'Select your phone and describe the problems or symptoms you are experiencing.',
    icon: <SearchIcon />
  },
  {
    number: '02',
    title: 'Investigate',
    description:
      'Verified repairers review your report and photos, then send you repair proposals.',
    icon: <ManageSearchIcon />
  },
  {
    number: '03',
    title: 'Compare',
    description:
      'Review repair proposals, costs and repairer information.',
    icon: <CompareArrowsIcon />
  },
  {
    number: '04',
    title: 'Continue',
    description:
      'Track your repair and explore options to reuse, resell or recover device parts.',
    icon: <AutorenewIcon />
  }
]

function Workflow() {
  return (
    <Box
      id="workflow"
      sx={{
        pb: { xs: 6, md: 8 },
        backgroundColor: 'background.default'
      }}
    >
      <Container maxWidth="lg">

        <Box
          sx={{
            borderTop: '1px solid #E8E1C3',
            pt: { xs: 6, md: 7 }
          }}
        >

          {/* Section heading */}
          <Box mb={5}>
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '1.9rem', md: '2.2rem' },
                fontWeight: 800,
                color: 'text.primary',
                mb: 1.5
              }}
            >
              How it works
            </Typography>

            <Typography
              color="text.secondary"
              sx={{ maxWidth: '560px', lineHeight: 1.7, fontSize: '1.05rem' }}
            >
              From the first crack to a fixed phone, in four simple steps.
            </Typography>
          </Box>

          {/* Workflow steps */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                sm: '1fr 1fr',
                md: 'repeat(4, 1fr)'
              },
              gap: { xs: 4, md: 5 }
            }}
          >
            {steps.map((step) => (
              <Box key={step.number}>

                {/* Step number */}
                <Typography
                  variant="overline"
                  color="primary.main"
                  fontWeight={800}
                >
                  STEP {step.number}
                </Typography>

                {/* Icon */}
                <Box
                  sx={{
                    width: 52,
                    height: 52,
                    borderRadius: 3,
                    backgroundColor: '#F4EFDD',
                    color: 'primary.dark',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    my: 2
                  }}
                >
                  {step.icon}
                </Box>

                {/* Title */}
                <Typography
                  variant="h5"
                  fontWeight={700}
                  color="text.primary"
                  mb={1.2}
                >
                  {step.title}
                </Typography>

                {/* Description */}
                <Typography
                  variant="body2"
                  color="text.secondary"
                  lineHeight={1.8}
                >
                  {step.description}
                </Typography>

              </Box>
            ))}
          </Box>

          {/* Possible outcomes */}
          <Box
            sx={{
              mt: 5,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 1.2
            }}
          >
            {['Repair', 'Reuse', 'Resell', 'Recover parts', 'Recycle'].map(
              (outcome) => (
                <Box
                  key={outcome}
                  sx={{
                    px: 2.2,
                    py: 0.8,
                    borderRadius: '30px',
                    border: '1px solid #E8E1C3',
                    color: 'primary.dark',
                    fontWeight: 600,
                    fontSize: '0.9rem'
                  }}
                >
                  {outcome}
                </Box>
              )
            )}
          </Box>

        </Box>

      </Container>
    </Box>
  )
}

export default Workflow
