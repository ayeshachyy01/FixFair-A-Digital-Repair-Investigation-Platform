import { createTheme } from '@mui/material/styles'

const theme = createTheme({
  palette: {
    mode: 'light',

    // deep gold for buttons and main actions
    primary: {
      main: '#8A7128',
      dark: '#7B6743',
      light: '#E8E1C3',
      contrastText: '#FFFFFF'
    },

    // sky blue accent
    secondary: {
      main: '#3A78A8',
      light: '#E6F2FA',
      contrastText: '#FFFFFF'
    },

    info: {
      main: '#3A78A8',
      contrastText: '#FFFFFF'
    },

    background: {
      default: '#FBF9F3',
      paper: '#FFFFFF'
    },

    text: {
      primary: '#2E2A22',
      secondary: '#6B6250'
    },

    divider: '#E8E1C3'
  },

  typography: {
    fontFamily: 'Inter, Arial, sans-serif',

    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 600 },

    button: {
      textTransform: 'none',
      fontWeight: 600
    }
  },

  // base corner size; card corners such as borderRadius: 3
  // are multiplied by this value (3 x 6 = 18px)
  shape: {
    borderRadius: 6
  },

  components: {

    // flat buttons without the heavy shadow
    MuiButton: {
      defaultProps: {
        disableElevation: true
      },

      styleOverrides: {
        root: {
          borderRadius: 10
        }
      }
    },

    // warm borders on text fields
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF',
          borderRadius: 10,

          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: '#D9D0B0'
          },

          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#A49165'
          }
        }
      }
    },

    // warm divider lines
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: '#E8E1C3'
        }
      }
    }
  }
})

export default theme
