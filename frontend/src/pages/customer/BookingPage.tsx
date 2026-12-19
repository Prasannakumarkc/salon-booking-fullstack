import { useState } from 'react'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router'
import dayjs from 'dayjs'
import { useSnackbar } from 'notistack'
import {
  Alert, Box, Button, Card, CardContent, Checkbox, Container, Divider, FormControlLabel, Paper, Radio, RadioGroup,
  Stack, TextField, ToggleButton, Typography,
} from '@mui/material'
import { useBookedSlots, useSalon, useServices } from '../../hooks/queries'
import { bookingsApi } from '../../api/bookings'
import { errorMessage } from '../../api/client'
import { ErrorState, Loading, PageHeader } from '../../components/common/States'
import { buildSlots, toLocalDateTime } from '../../utils/slots'
import { fmtLocalTime, inr, minutes } from '../../utils/format'
import type { PaymentMethod } from '../../types/api'

export default function BookingPage() {
  const salonId = Number(useParams().salonId)
  const [params] = useSearchParams()
  const { enqueueSnackbar } = useSnackbar()
  const salon = useSalon(salonId)
  const services = useServices(salonId)
  const [selected, setSelected] = useState<number[]>(() =>
    (params.get('services') ?? '').split(',').map(Number).filter((n) => n > 0),
  )
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [slot, setSlot] = useState<string | null>(null)
  const [method, setMethod] = useState<PaymentMethod>('RAZORPAY')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const booked = useBookedSlots(salonId, date)

  const chosen = (services.data ?? []).filter((s) => selected.includes(s.id))
  const total = chosen.reduce((a, s) => a + s.price, 0)
  const duration = chosen.reduce((a, s) => a + s.duration, 0)

  const slots =
    salon.data && booked.data && duration
      ? buildSlots(date, salon.data.openTime, salon.data.closeTime, duration, booked.data)
      : []

  if (salon.isLoading || services.isLoading) return <Loading />
  if (salon.isError || !salon.data) return <Container sx={{ py: 4 }}><ErrorState error={salon.error} /></Container>

  const toggle = (id: number) => {
    setSlot(null)
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))
  }

  const book = async () => {
    if (!slot || !chosen.length) return
    setSubmitting(true)
    setError(null)
    try {
      const res = await bookingsApi.create(salonId, method, { startTime: slot, serviceIds: selected })
      if (!res?.payment_link_url) throw new Error('Booking created but no payment link was returned.')
      enqueueSnackbar('Booking created. Redirecting to payment…', { variant: 'info' })
      window.location.href = res.payment_link_url
    } catch (e) {
      setError(errorMessage(e))
      booked.refetch()
      setSubmitting(false)
    }
  }

  const available = slots.filter((s) => s.available)

  return (
    <Container sx={{ py: 4 }}>
      <PageHeader title="Book an appointment" subtitle={`${salon.data.name} · open ${fmtLocalTime(salon.data.openTime)} – ${fmtLocalTime(salon.data.closeTime)}`} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 340px' }, gap: 4 }}>
        <Stack sx={{ gap: 3, minWidth: 0 }}>
          <Card>
            <CardContent>
              <Typography variant="h6">1. Services</Typography>
              <Stack sx={{ mt: 1 }}>
                {services.data?.map((s) => (
                  <FormControlLabel
                    key={s.id}
                    control={<Checkbox checked={selected.includes(s.id)} onChange={() => toggle(s.id)} />}
                    label={<Typography>{s.name} <Typography component="span" color="text.secondary">· {inr(s.price)} · {minutes(s.duration)}</Typography></Typography>}
                  />
                ))}
              </Stack>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6">2. Date and time</Typography>
              <TextField
                type="date" label="Date" value={date} sx={{ mt: 2, width: 220 }}
                onChange={(e) => { setDate(e.target.value); setSlot(null) }}
                slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: dayjs().format('YYYY-MM-DD') } }}
              />
              {!duration && <Alert severity="info" sx={{ mt: 2 }}>Pick at least one service to see free times.</Alert>}
              {booked.isLoading && duration > 0 && <Loading label="Checking availability…" />}
              {booked.isError && <ErrorState error={booked.error} onRetry={() => booked.refetch()} />}
              {duration > 0 && booked.data && (
                available.length === 0 ? (
                  <Alert severity="warning" sx={{ mt: 2 }}>No free slots for {minutes(duration)} on this day. Try another date.</Alert>
                ) : (
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 1, mt: 2 }}>
                    {slots.map((s) => {
                      const value = toLocalDateTime(s.start)
                      return (
                        <ToggleButton
                          key={value} value={value} size="small" color="primary"
                          selected={slot === value} disabled={!s.available}
                          onChange={() => setSlot(value)}
                        >
                          {s.start.format('hh:mm A')}
                        </ToggleButton>
                      )
                    })}
                  </Box>
                )
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <Typography variant="h6">3. Payment</Typography>
              <RadioGroup row value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)} sx={{ mt: 1 }}>
                <FormControlLabel value="RAZORPAY" control={<Radio />} label="Razorpay (UPI, cards, net banking)" />
                <FormControlLabel value="STRIPE" control={<Radio />} label="Stripe (cards)" />
              </RadioGroup>
            </CardContent>
          </Card>
        </Stack>

        <Box>
          <Paper variant="outlined" sx={{ p: 2.5, position: { md: 'sticky' }, top: { md: 88 } }}>
            <Typography variant="h6">Summary</Typography>
            <Stack sx={{ mt: 1, gap: 0.5 }}>
              {chosen.map((c) => (
                <Stack key={c.id} direction="row" sx={{ justifyContent: 'space-between' }}>
                  <Typography variant="body2">{c.name}</Typography>
                  <Typography variant="body2">{inr(c.price)}</Typography>
                </Stack>
              ))}
            </Stack>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body2" color="text.secondary">
              {slot ? `${dayjs(slot).format('ddd, DD MMM · hh:mm A')} – ${dayjs(slot).add(duration, 'minute').format('hh:mm A')}` : 'No time selected'}
            </Typography>
            <Stack direction="row" sx={{ justifyContent: 'space-between', mt: 1 }}>
              <Typography sx={{ fontWeight: 600 }}>Total</Typography>
              <Typography sx={{ fontWeight: 600 }}>{inr(total)}</Typography>
            </Stack>
            {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
            <Button fullWidth size="large" variant="contained" sx={{ mt: 2 }} disabled={!slot || !chosen.length} loading={submitting} onClick={book}>
              Pay {total ? inr(total) : ''} and book
            </Button>
            <Button component={RouterLink} to={`/salons/${salonId}`} fullWidth sx={{ mt: 1 }}>Back to salon</Button>
          </Paper>
        </Box>
      </Box>
    </Container>
  )
}
