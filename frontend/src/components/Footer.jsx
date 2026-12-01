import { Link as RouterLink } from 'react-router-dom'

import {
  Box,
  Container,
  Link,
  Stack,
  Typography
} from '@mui/material'

import { LogoMark, LogoWord } from './Navbar'



// FixFair contact details and social links
// Change these to your own details.
// Leave a social link as '' to show it as plain text.

const CONTACT = {
  address: 'Uposhohor, Sylhet, Bangladesh',
  email: 'info@fixfair.com',
  phone: '01397628282'
}

const SOCIAL_LINKS = [
  { name: 'Facebook', label: 'FixFair', url: 'https://facebook.com/fixfair' },
  { name: 'Instagram', label: 'FixFair', url: 'https://instagram.com/fixfair' }
]


// shared look for footer links
const linkSx = {
  color: '#6B6250',
  fontSize: '0.9rem',
  '&:hover': { color: '#8A7128' }
}


function Footer({ userRole }) {


  return (
    <Box
      component="footer"
      sx={{
        backgroundColor: 'background.default',
        borderTop: '1px solid #E8E1C3',
        py: 4
      }}
    >
      <Container maxWidth="lg">

        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 3
          }}
        >

          {/* Office */}
          <Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8, mb: 0.8 }}>
              <LogoMark size={26} />
              <LogoWord size="1.35rem" />
            </Box>

            <Typography
              variant="body2"
              sx={{ color: '#6B6250', lineHeight: 1.8 }}
            >
              {CONTACT.address}
            </Typography>

            <Typography
              variant="body2"
              sx={{ color: '#6B6250', lineHeight: 1.8 }}
            >
              <Link href={`mailto:${CONTACT.email}`} underline="none" sx={linkSx}>
                {CONTACT.email}
              </Link>
              {' · '}
              <Link
                href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}
                underline="none"
                sx={linkSx}
              >
                {CONTACT.phone}
              </Link>
            </Typography>

          </Box>


          {/* Links */}
          <Stack direction="row" spacing={3} alignItems="center" flexWrap="wrap">

            <Link component={RouterLink} to="/faq" underline="always" sx={linkSx}>
              FAQ
            </Link>

            <Link component={RouterLink} to="/faq#about" underline="always" sx={linkSx}>
              About
            </Link>

            {SOCIAL_LINKS.map((item) => (

              item.url ? (
                <Link
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  underline="none"
                  aria-label={`${item.label} on ${item.name}`}
                  sx={linkSx}
                >
                  {item.name}
                </Link>
              ) : (
                <Typography key={item.name} sx={linkSx}>
                  {item.name}
                </Typography>
              )

            ))}

          </Stack>

        </Box>

      </Container>
    </Box>
  )
}

export default Footer
