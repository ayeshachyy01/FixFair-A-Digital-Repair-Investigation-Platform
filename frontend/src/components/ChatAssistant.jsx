
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputBase,
  Typography
} from '@mui/material'

import CloseIcon from '@mui/icons-material/Close'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'


// quick questions shown before the first message
const QUICK_QUESTIONS = [
  'My screen is cracked',
  'Battery drains fast',
  'What is DeviceDNA?'
]

const GREETING = {
  role: 'assistant',
  content: "Hi, I'm Fixie! Tell me what's wrong with your phone and I'll help you fill in your report ✨"
}


// Fixie, a little smiling phone
function FixieFace({ size = 40 }) {

  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <rect x="9" y="3" width="22" height="34" rx="6" fill="#8A7128" />
      <rect x="12" y="7" width="16" height="24" rx="3.5" fill="#FBF9F3" />
      <circle cx="16.8" cy="16.5" r="1.9" fill="#2E2A22" />
      <circle cx="23.2" cy="16.5" r="1.9" fill="#2E2A22" />
      <circle cx="17.4" cy="15.8" r="0.6" fill="#FFFFFF" />
      <circle cx="23.8" cy="15.8" r="0.6" fill="#FFFFFF" />
      <ellipse cx="14.6" cy="20.6" rx="1.7" ry="1.1" fill="#F2A7A0" />
      <ellipse cx="25.4" cy="20.6" rx="1.7" ry="1.1" fill="#F2A7A0" />
      <path d="M17.6 21.2q2.4 2.4 4.8 0" stroke="#2E2A22" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <rect x="17.5" y="33" width="5" height="1.6" rx="0.8" fill="#E8E1C3" />
      <path d="M31 9.5l3.2-3.2M32.6 12.6h3.6M29 6.2V2.8" stroke="#3A78A8" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}


function ChatAssistant() {

  const navigate = useNavigate()
  const location = useLocation()

  const [role, setRole] = useState(null)
  const [open, setOpen] = useState(false)
  const [showHello, setShowHello] = useState(false)

  const [messages, setMessages] = useState([GREETING])
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)

  const bottomRef = useRef(null)


  // check who is logged in (Fixie is for visitors and customers)
  useEffect(() => {

    async function loadUser() {

      try {

        const response = await fetch('/api/me', {
          credentials: 'include'
        })

        if (!response.ok) {
          setRole(null)
          return
        }

        const data = await response.json()
        const user = data.user || data

        setRole(user.role || null)

      } catch {
        setRole(null)
      }
    }

    loadUser()

  }, [location.pathname])


  // say hello once per visit
  useEffect(() => {

    let alreadyGreeted = false

    try {
      alreadyGreeted = sessionStorage.getItem('fixie-hello') === '1'
      sessionStorage.setItem('fixie-hello', '1')
    } catch {
      // storage can be blocked, Fixie still works
    }

    if (alreadyGreeted) return

    const showTimer = setTimeout(() => setShowHello(true), 1500)
    const hideTimer = setTimeout(() => setShowHello(false), 8000)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }

  }, [])


  // keep the newest message in view
  useEffect(() => {

    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })

  }, [messages, sending, open])


  // send a message to Fixie
  async function sendMessage(messageText) {

    const content = messageText.trim()

    if (!content || sending) return

    const newMessages = [
      ...messages,
      { role: 'user', content }
    ]

    setMessages(newMessages)
    setText('')
    setSending(true)

    try {

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          // the greeting is not sent
          messages: newMessages
            .slice(1)
            .map((item) => ({ role: item.role, content: item.content }))
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Fixie could not answer right now.')
      }

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: data.reply,
          suggestion: data.suggestion,
          symptoms: content
        }
      ])

    } catch (err) {

      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: err.message || 'Fixie could not answer right now.',
          isError: true
        }
      ])

    } finally {
      setSending(false)
    }
  }


  // fill the report form with Fixie's suggestion
  function applySuggestion(message) {

    setOpen(false)

    navigate('/', {
      state: {
        fixieSuggestion: {
          category: message.suggestion.category,
          problemIds: message.suggestion.problems.map((item) => item.id),
          description: message.symptoms
        }
      }
    })
  }


  // repairers and admins do not need Fixie
  if (role === 'repairer' || role === 'admin') {
    return null
  }


  return (
    <>

      {/* chat window */}
      {open && (
        <Box
          role="dialog"
          aria-label="Chat with Fixie"
          sx={{
            position: 'fixed',
            right: { xs: 12, sm: 24 },
            bottom: { xs: 92, sm: 104 },
            width: { xs: 'calc(100vw - 24px)', sm: 380 },
            height: { xs: 'calc(100vh - 120px)', sm: 560 },
            maxHeight: 'calc(100vh - 120px)',
            zIndex: 1300,
            display: 'flex',
            flexDirection: 'column',
            backgroundColor: '#FBF9F3',
            border: '1px solid #E8E1C3',
            borderRadius: '22px',
            overflow: 'hidden',
            boxShadow: '0 14px 40px rgba(90, 70, 30, 0.18)'
          }}
        >

          {/* header */}
          <Box
            sx={{
              backgroundColor: '#8A7128',
              color: '#FBF9F3',
              px: 2,
              py: 1.8,
              display: 'flex',
              alignItems: 'center',
              gap: 1.5
            }}
          >

            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                backgroundColor: '#F4EFDD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}
            >
              <FixieFace size={34} />
            </Box>

            <Box sx={{ flexGrow: 1 }}>
              <Typography fontWeight={700} lineHeight={1.2}>
                Fixie
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>
                FixFair's little helper · online
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              sx={{
                color: '#FBF9F3',
                backgroundColor: 'rgba(255, 255, 255, 0.15)',
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.25)' }
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>

          </Box>


          {/* privacy note */}
          <Box
            sx={{
              backgroundColor: '#F4EFDD',
              color: 'text.secondary',
              fontSize: 12.5,
              px: 2,
              py: 1
            }}
          >
            🔒 Please don't share your name, number or address here.
          </Box>


          {/* messages */}
          <Box
            sx={{
              flexGrow: 1,
              overflowY: 'auto',
              p: 2,
              display: 'flex',
              flexDirection: 'column',
              gap: 1.2
            }}
          >

            {messages.map((message, index) => (

              message.role === 'user' ? (

                <Box
                  key={index}
                  sx={{
                    alignSelf: 'flex-end',
                    maxWidth: '80%',
                    backgroundColor: '#8A7128',
                    color: '#FFFFFF',
                    px: 1.6,
                    py: 1.2,
                    borderRadius: '18px 18px 5px 18px',
                    fontSize: 14,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word'
                  }}
                >
                  {message.content}
                </Box>

              ) : (

                <Box key={index}>

                  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1 }}>

                    <Box
                      sx={{
                        width: 28,
                        height: 28,
                        borderRadius: '50%',
                        backgroundColor: '#F4EFDD',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0
                      }}
                    >
                      <FixieFace size={22} />
                    </Box>

                    <Box
                      sx={{
                        maxWidth: '80%',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid #EFE9D6',
                        color: message.isError ? 'error.main' : 'text.primary',
                        px: 1.6,
                        py: 1.2,
                        borderRadius: '18px 18px 18px 5px',
                        fontSize: 14,
                        lineHeight: 1.45,
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word'
                      }}
                    >

                      {message.content}

                      {/* suggested problems for the report form */}
                      {message.suggestion && (
                        <Box sx={{ mt: 1 }}>

                          <Typography variant="caption" color="text.secondary" display="block">
                            On the report form, try:
                          </Typography>

                          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.5 }}>

                            <Box
                              component="span"
                              sx={{ backgroundColor: '#F1ECD9', color: '#5E4F33', borderRadius: '10px', px: 1, py: 0.2, fontSize: 12.5 }}
                            >
                              Category: {message.suggestion.category === 'Both' ? 'All problems' : message.suggestion.category}
                            </Box>

                            {message.suggestion.problems.map((item) => (
                              <Box
                                key={item.id}
                                component="span"
                                sx={{ backgroundColor: '#F1ECD9', color: '#5E4F33', borderRadius: '10px', px: 1, py: 0.2, fontSize: 12.5 }}
                              >
                                {item.problem_name}
                              </Box>
                            ))}

                          </Box>

                          <Button
                            size="small"
                            variant="contained"
                            endIcon={<ArrowForwardIcon />}
                            onClick={() => applySuggestion(message)}
                            sx={{ mt: 1.2 }}
                          >
                            Report a problem
                          </Button>

                        </Box>
                      )}

                    </Box>

                  </Box>


                  {/* quick questions under the greeting */}
                  {index === 0 && messages.length === 1 && (
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.8, mt: 1.2, pl: 4.5 }}>
                      {QUICK_QUESTIONS.map((question) => (
                        <Box
                          key={question}
                          component="button"
                          type="button"
                          onClick={() => sendMessage(question)}
                          sx={{
                            border: '1px solid #C9B98A',
                            color: '#7B6743',
                            backgroundColor: '#FBF9F3',
                            borderRadius: '20px',
                            px: 1.4,
                            py: 0.7,
                            fontSize: 12.5,
                            fontFamily: 'inherit',
                            cursor: 'pointer',
                            '&:hover': { backgroundColor: '#F4EFDD' }
                          }}
                        >
                          {question}
                        </Box>
                      ))}
                    </Box>
                  )}

                </Box>

              )

            ))}

            {sending && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 4.5, color: 'text.secondary' }}>
                <CircularProgress size={14} color="inherit" />
                <Typography variant="caption">Fixie is thinking...</Typography>
              </Box>
            )}

            <div ref={bottomRef} />

          </Box>


          {/* input */}
          <Box
            component="form"
            onSubmit={(event) => {
              event.preventDefault()
              sendMessage(text)
            }}
            sx={{
              p: 1.5,
              borderTop: '1px solid #E8E1C3',
              backgroundColor: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 1
            }}
          >

            <InputBase
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder="Describe your phone's problem..."
              inputProps={{ maxLength: 800, 'aria-label': 'Message Fixie' }}
              sx={{
                flexGrow: 1,
                border: '1px solid #E8E1C3',
                borderRadius: '22px',
                px: 1.8,
                py: 0.8,
                fontSize: 14,
                backgroundColor: '#FBF9F3'
              }}
            />

            <IconButton
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send"
              sx={{
                width: 40,
                height: 40,
                backgroundColor: '#8A7128',
                color: '#FFFFFF',
                '&:hover': { backgroundColor: '#7B6743' },
                '&.Mui-disabled': { backgroundColor: '#C9B98A', color: '#FFFFFF' }
              }}
            >
              <ArrowForwardIcon fontSize="small" />
            </IconButton>

          </Box>

        </Box>
      )}


      {/* hello bubble */}
      {showHello && !open && (
        <Box
          onClick={() => {
            setShowHello(false)
            setOpen(true)
          }}
          sx={{
            position: 'fixed',
            right: { xs: 92, sm: 104 },
            bottom: { xs: 32, sm: 40 },
            zIndex: 1300,
            backgroundColor: '#FFFFFF',
            border: '1px solid #E8E1C3',
            borderRadius: '16px 16px 4px 16px',
            px: 1.8,
            py: 1.2,
            fontSize: 14,
            cursor: 'pointer',
            boxShadow: '0 4px 14px rgba(90, 70, 30, 0.08)'
          }}
        >
          Hi! Need help with your phone? 👋
        </Box>
      )}


      {/* Fixie button */}
      <Box
        component="button"
        type="button"
        onClick={() => {
          setShowHello(false)
          setOpen((previous) => !previous)
        }}
        aria-label={open ? 'Close chat with Fixie' : 'Chat with Fixie'}
        sx={{
          position: 'fixed',
          right: { xs: 16, sm: 24 },
          bottom: { xs: 16, sm: 24 },
          zIndex: 1300,
          width: 66,
          height: 66,
          borderRadius: '50%',
          border: '3px solid #8A7128',
          backgroundColor: '#F4EFDD',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          cursor: 'pointer',
          p: 0,
          boxShadow: '0 8px 20px rgba(138, 113, 40, 0.35)',
          transition: 'transform 0.15s',
          '&:hover': { transform: 'scale(1.06)' }
        }}
      >
        {open
          ? <CloseIcon sx={{ color: '#8A7128' }} />
          : <FixieFace size={50} />}
      </Box>

    </>
  )
}

export default ChatAssistant
