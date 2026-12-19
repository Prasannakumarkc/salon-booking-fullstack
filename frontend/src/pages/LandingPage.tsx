import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router'
import { Box, Button, Card, CardContent, Container, InputAdornment, Stack, TextField, Typography } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import EventAvailableIcon from '@mui/icons-material/EventAvailable'
import PaymentsIcon from '@mui/icons-material/PaymentsOutlined'
import StorefrontIcon from '@mui/icons-material/StorefrontOutlined'
import { useAuthStore } from '../store/authStore'

const features = [
  { icon: <SearchIcon color="primary" />, title: 'Find a salon', text: 'Search by city, name or area and compare services and prices.' },
  { icon: <EventAvailableIcon color="primary" />, title: 'Pick a free slot', text: 'See live availability and book the time that suits you.' },
  { icon: <PaymentsIcon color="primary" />, title: 'Pay securely', text: 'Pay online with Razorpay or Stripe; your booking is confirmed instantly.' },
  { icon: <StorefrontIcon color="primary" />, title: 'Own a salon?', text: 'List your salon, manage services and confirm bookings from one dashboard.' },
]

export default function LandingPage() {
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const jwt = useAuthStore((s) => s.jwt)

  const search = () => navigate(q.trim() ? `/salons?q=${encodeURIComponent(q.trim())}` : '/salons')

  return (
    <>
      <Box sx={{ background: 'linear-gradient(135deg, #8e3b6f 0%, #c0587a 55%, #d98f5c 100%)', color: '#fff', py: { xs: 8, md: 12 } }}>
        <Container maxWidth="md" sx={{ textAlign: 'center' }}>
          <Typography variant="h2" sx={{ fontSize: { xs: 36, md: 52 } }}>Book your next salon visit in minutes</Typography>
          <Typography sx={{ mt: 2, opacity: 0.9, fontSize: 18 }}>
            Haircuts, spa, grooming and more from salons near you.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ mt: 4, gap: 1.5, justifyContent: 'center' }}>
            <TextField
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && search()}
              placeholder="Search by city, salon name or area"
              sx={{ bgcolor: '#fff', borderRadius: 2, width: { sm: 420 } }}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
            />
            <Button size="large" variant="contained" color="secondary" onClick={search} sx={{ px: 4 }}>Search</Button>
          </Stack>
          {!jwt && (
            <Typography variant="body2" sx={{ mt: 2, opacity: 0.85 }}>
              You'll be asked to log in to browse salons.
            </Typography>
          )}
        </Container>
      </Box>
      <Container sx={{ py: 8 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(4, 1fr)' }, gap: 3 }}>
          {features.map((f) => (
            <Card key={f.title}>
              <CardContent>
                {f.icon}
                <Typography variant="h6" sx={{ mt: 1 }}>{f.title}</Typography>
                <Typography color="text.secondary" sx={{ mt: 0.5 }}>{f.text}</Typography>
              </CardContent>
            </Card>
          ))}
        </Box>
        {!jwt && (
          <Stack direction="row" sx={{ justifyContent: 'center', gap: 2, mt: 6 }}>
            <Button component={RouterLink} to="/signup" variant="contained" size="large">Create an account</Button>
            <Button component={RouterLink} to="/signup?role=SALON_OWNER" variant="outlined" size="large">List your salon</Button>
          </Stack>
        )}
      </Container>
    </>
  )
}
