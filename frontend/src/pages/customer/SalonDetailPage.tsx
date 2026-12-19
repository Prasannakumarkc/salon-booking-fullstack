import { useMemo, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router'
import {
  Box, Button, Card, CardContent, Checkbox, Chip, Container, Divider, Paper, Stack, Tab, Tabs, Typography,
} from '@mui/material'
import PlaceIcon from '@mui/icons-material/PlaceOutlined'
import PhoneIcon from '@mui/icons-material/PhoneOutlined'
import EmailIcon from '@mui/icons-material/EmailOutlined'
import ScheduleIcon from '@mui/icons-material/Schedule'
import { useCategories, useReviews, useSalon, useServices } from '../../hooks/queries'
import { ErrorState, Empty, Loading } from '../../components/common/States'
import ReviewsSection from './ReviewsSection'
import { fallbackTo, fmtLocalTime, inr, minutes, salonImage, salonPlaceholder } from '../../utils/format'
import { useAuthStore } from '../../store/authStore'

export default function SalonDetailPage() {
  const salonId = Number(useParams().salonId)
  const navigate = useNavigate()
  const role = useAuthStore((s) => s.role)
  const salon = useSalon(salonId)
  const categories = useCategories(salonId)
  const services = useServices(salonId)
  const reviews = useReviews(salonId)
  const [tab, setTab] = useState<'services' | 'reviews'>('services')
  const [category, setCategory] = useState<number | 'all'>('all')
  const [selected, setSelected] = useState<number[]>([])

  const visible = useMemo(
    () => (services.data ?? []).filter((s) => category === 'all' || s.categoryId === category).sort((a, b) => a.name.localeCompare(b.name)),
    [services.data, category],
  )
  const chosen = (services.data ?? []).filter((s) => selected.includes(s.id))
  const total = chosen.reduce((a, s) => a + s.price, 0)
  const duration = chosen.reduce((a, s) => a + s.duration, 0)
  const avg = reviews.data?.length ? reviews.data.reduce((a, r) => a + r.rating, 0) / reviews.data.length : null

  if (salon.isLoading) return <Loading />
  if (salon.isError || !salon.data) return <Container sx={{ py: 4 }}><ErrorState error={salon.error ?? new Error('Salon not found')} /></Container>
  const s = salon.data
  const images = s.images?.filter(Boolean).length ? s.images.filter(Boolean) : [salonImage(s)]

  const toggle = (id: number) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  return (
    <Container sx={{ py: 4 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: images.length > 1 ? '2fr 1fr' : '1fr' }, gap: 1.5, mb: 3 }}>
        <Box component="img" src={images[0]} alt={s.name} onError={fallbackTo(salonPlaceholder(s))} sx={{ width: '100%', height: { xs: 220, md: 340 }, objectFit: 'cover', borderRadius: 3 }} />
        {images.length > 1 && (
          <Stack sx={{ gap: 1.5, display: { xs: 'none', md: 'flex' } }}>
            {images.slice(1, 3).map((src) => (
              <Box key={src} component="img" src={src} alt="" onError={fallbackTo(salonPlaceholder(s))} sx={{ width: '100%', height: 164, objectFit: 'cover', borderRadius: 3 }} />
            ))}
          </Stack>
        )}
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 340px' }, gap: 4 }}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h3" sx={{ fontSize: { xs: 30, md: 40 } }}>{s.name}</Typography>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 2, mt: 1, color: 'text.secondary' }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}><PlaceIcon fontSize="small" />{s.address}, {s.city}</Stack>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}><ScheduleIcon fontSize="small" />{fmtLocalTime(s.openTime)} – {fmtLocalTime(s.closeTime)}</Stack>
            {avg !== null && <Chip size="small" color="secondary" label={`★ ${avg.toFixed(1)} (${reviews.data!.length})`} />}
          </Stack>

          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mt: 3, borderBottom: 1, borderColor: 'divider' }}>
            <Tab value="services" label={`Services${services.data ? ` (${services.data.length})` : ''}`} />
            <Tab value="reviews" label={`Reviews${reviews.data ? ` (${reviews.data.length})` : ''}`} />
          </Tabs>

          {tab === 'services' && (
            <Box sx={{ mt: 2 }}>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', mb: 2 }}>
                <Chip label="All" color={category === 'all' ? 'primary' : 'default'} onClick={() => setCategory('all')} />
                {categories.data?.map((c) => (
                  <Chip key={c.id} label={c.name} color={category === c.id ? 'primary' : 'default'} onClick={() => setCategory(c.id)} />
                ))}
              </Stack>
              {services.isLoading && <Loading label="Loading services…" />}
              {services.isError && <ErrorState error={services.error} onRetry={() => services.refetch()} />}
              {services.data && visible.length === 0 && <Empty title="No services yet" />}
              <Stack sx={{ gap: 1.5 }}>
                {visible.map((svc) => (
                  <Card key={svc.id} sx={{ borderColor: selected.includes(svc.id) ? 'primary.main' : undefined }}>
                    <CardContent sx={{ display: 'flex', gap: 2, alignItems: 'center', '&:last-child': { pb: 2 } }}>
                      {svc.image && <Box component="img" src={svc.image} alt="" sx={{ width: 72, height: 72, objectFit: 'cover', borderRadius: 2 }} />}
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600 }}>{svc.name}</Typography>
                        <Typography variant="body2" color="text.secondary">{svc.description}</Typography>
                        <Typography variant="body2" sx={{ mt: 0.5 }}>{inr(svc.price)} · {minutes(svc.duration)}</Typography>
                      </Box>
                      {role !== 'SALON_OWNER' && <Checkbox checked={selected.includes(svc.id)} onChange={() => toggle(svc.id)} slotProps={{ input: { "aria-label": `Select ${svc.name}` } }} />}
                    </CardContent>
                  </Card>
                ))}
              </Stack>
            </Box>
          )}
          {tab === 'reviews' && <ReviewsSection salonId={salonId} />}
        </Box>

        <Box>
          <Paper variant="outlined" sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 88 } }}>
            <Typography variant="h6">Your selection</Typography>
            {chosen.length === 0 ? (
              <Typography color="text.secondary" sx={{ mt: 1 }}>Select one or more services to book.</Typography>
            ) : (
              <Stack sx={{ mt: 1, gap: 0.5 }}>
                {chosen.map((c) => (
                  <Stack key={c.id} direction="row" sx={{ justifyContent: 'space-between' }}>
                    <Typography variant="body2">{c.name}</Typography>
                    <Typography variant="body2">{inr(c.price)}</Typography>
                  </Stack>
                ))}
                <Divider sx={{ my: 1 }} />
                <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography sx={{ fontWeight: 600 }}>Total · {minutes(duration)}</Typography>
                  <Typography sx={{ fontWeight: 600 }}>{inr(total)}</Typography>
                </Stack>
              </Stack>
            )}
            <Button
              fullWidth variant="contained" size="large" sx={{ mt: 2 }}
              disabled={!chosen.length || role === 'SALON_OWNER'}
              onClick={() => navigate(`/salons/${salonId}/book?services=${selected.join(',')}`)}
            >
              Choose a time
            </Button>
            {role === 'SALON_OWNER' && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                Log in with a customer account to book.
              </Typography>
            )}
            <Divider sx={{ my: 2 }} />
            <Stack sx={{ gap: 1, color: 'text.secondary' }}>
              <Stack direction="row" sx={{ gap: 1 }}><PhoneIcon fontSize="small" /><Typography variant="body2">{s.phoneNumber}</Typography></Stack>
              <Stack direction="row" sx={{ gap: 1 }}><EmailIcon fontSize="small" /><Typography variant="body2">{s.email}</Typography></Stack>
            </Stack>
            <Button component={RouterLink} to="/salons" fullWidth sx={{ mt: 2 }}>Back to salons</Button>
          </Paper>
        </Box>
      </Box>
    </Container>
  )
}
