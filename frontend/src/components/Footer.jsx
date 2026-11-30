import { Link as RouterLink } from 'react-router-dom'

import {
  Box,
  Container,
  Link,
  Stack,
  Typography
} from '@mui/material'

import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined'
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined'
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined'
import FacebookIcon from '@mui/icons-material/Facebook'
import InstagramIcon from '@mui/icons-material/Instagram'



// FixFair contact details and social links
// Change these to your own details.
// Leave a social link as '' to hide its icon.

const CONTACT = {
  address: '2/3, RE Tower (11th floor), Banani, Dhaka',
  email: 'info@fixfair.com',
  phone: '01397628282'
}

const SOCIAL_LINKS = [
  { name: 'Facebook', label: 'FixFair', url: 'https://facebook.com/fixfair' },
  { name: 'Instagram', label: 'FixFair', url: 'https://instagram.com/fixfair' }
]


// shared look for footer links
const linkSx = {
  color: '#2E2A22',
  fontSize: '0.95rem',
  '&:hover': { color: '#8A7128' }
}


// a footer column with a heading
function FooterColumn({ title, children }) {

  return (
    <Box>

      <Typography
        variant="overline"
        fontWeight={700}
        letterSpacing={1.5}
        sx={{ color: '#7B6743', display: 'block', mb: 1.5 }}
      >
        {title}
      </Typography>

      <Stack spacing={1.2}>
        {children}
      </Stack>

    </Box>
  )
}


// icons for each social network
const SOCIAL_ICONS = {
  Facebook: FacebookIcon,
  Instagram: InstagramIcon
}


function Footer({ userRole }) {


  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: '#F4EFDD',
        color: '#2E2A22',
        borderTop: '1px solid #E8E1C3',
        pt: 7,
        pb: 4
      }}
    >
      <Container maxWidth="lg">

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              sm: '1fr 1fr',
              md: '1.5fr 1fr 1.1fr 1.4fr 0.9fr'
            },
            gap: { xs: 4, md: 5 }
          }}
        >

          {/* About */}
          <Box>

            <Typography
              variant="h5"
              fontWeight={800}
              letterSpacing={-1}
              mb={1.5}
            >
              FixFair<span style={{ color: '#A08430' }}>.</span>
            </Typography>

            <Typography
              variant="body2"
              sx={{ color: '#6B6250', lineHeight: 1.8, maxWidth: '320px' }}
            >
              FixFair helps people understand phone problems, compare
              repair proposals from verified repairers, keep a full
              repair history with DeviceDNA, and give unwanted phones
              a second life through Reboot.
            </Typography>

            <Link
              component={RouterLink}
              to="/faq#about"
              underline="none"
              sx={{ ...linkSx, display: 'inline-block', mt: 1.5, fontWeight: 600, color: '#8A7128' }}
            >
              More about FixFair →
            </Link>

          </Box>


          {/* Explore */}
          <FooterColumn title="Explore">

            <Link href="#home" underline="none" sx={linkSx}>
              Home
            </Link>

            <Link href="#workflow" underline="none" sx={linkSx}>
              How it works
            </Link>

            {/* only visitors and customers can report a problem */}
            {(!userRole || userRole === 'user') && (
              <Link href="#report" underline="none" sx={linkSx}>
                Report a problem
              </Link>
            )}

            {userRole !== 'admin' && (
              <>
                {userRole !== 'repairer' && (
                  <Link component={RouterLink} to="/repairers" underline="none" sx={linkSx}>
                    Find a Repairer
                  </Link>
                )}

                <Link component={RouterLink} to="/reboot" underline="none" sx={linkSx}>
                  Reboot Marketplace
                </Link>
              </>
            )}

          </FooterColumn>


          {/* Get help: FAQ topics */}
          <FooterColumn title="FAQ">

            <Link component={RouterLink} to="/faq#getting-started" underline="none" sx={linkSx}>
              Getting started
            </Link>

            <Link component={RouterLink} to="/faq#repairs" underline="none" sx={linkSx}>
              How repairs work
            </Link>

            <Link component={RouterLink} to="/faq#devicedna" underline="none" sx={linkSx}>
              About DeviceDNA
            </Link>

            <Link component={RouterLink} to="/faq#reboot" underline="none" sx={linkSx}>
              Selling on Reboot
            </Link>

            <Link component={RouterLink} to="/faq#account" underline="none" sx={linkSx}>
              Account help
            </Link>

          </FooterColumn>


          {/* Find us */}
          <FooterColumn title="Office">

            <Stack direction="row" spacing={1} alignItems="flex-start">
              <LocationOnOutlinedIcon fontSize="small" sx={{ color: '#8A7128', mt: 0.2 }} />
              <Typography variant="body2" sx={{ color: '#2E2A22' }}>
                {CONTACT.address}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              <EmailOutlinedIcon fontSize="small" sx={{ color: '#8A7128' }} />
              <Link href={`mailto:${CONTACT.email}`} underline="none" sx={linkSx}>
                {CONTACT.email}
              </Link>
            </Stack>

            <Stack direction="row" spacing={1} alignItems="center">
              <PhoneOutlinedIcon fontSize="small" sx={{ color: '#8A7128' }} />
              <Link
                href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
                underline="none"
                sx={linkSx}
              >
                {CONTACT.phone}
              </Link>
            </Stack>

          </FooterColumn>


          {/* Follow us */}
          <FooterColumn title="Follow us">

            {SOCIAL_LINKS.map((item) => {

              const Icon = SOCIAL_ICONS[item.name]

              const content = (
                <Stack direction="row" spacing={1} alignItems="center">
                  <Icon fontSize="small" sx={{ color: '#7B6743' }} />
                  <Typography variant="body2" sx={{ color: '#2E2A22' }}>
                    {item.label}
                  </Typography>
                </Stack>
              )

              return item.url ? (
                <Link
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="none"
                  aria-label={`FixFair on ${item.name}`}
                  sx={{ '&:hover p': { color: '#8A7128' } }}
                >
                  {content}
                </Link>
              ) : (
                <Box key={item.name} aria-label={`FixFair on ${item.name}`}>
                  {content}
                </Box>
              )
            })}

          </FooterColumn>

        </Box>


        {/* Bottom bar */}
        <Box
          sx={{
            borderTop: '1px solid #D9D0B0',
            mt: 5,
            pt: 3,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 2
          }}
        >
          <Typography variant="caption" sx={{ color: '#6B6250' }}>
            © {new Date().getFullYear()} FixFair. All rights reserved.
          </Typography>

          <Stack direction="row" spacing={2} alignItems="center">

            <Box
              component="a"
              href="#home"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                color: '#8A7128',
                textDecoration: 'none',
                fontSize: '0.85rem'
              }}
            >
              Back to top
              <ArrowUpwardIcon fontSize="small" />
            </Box>

          </Stack>
        </Box>

      </Container>
    </Box>
  )
}

export default Footer
