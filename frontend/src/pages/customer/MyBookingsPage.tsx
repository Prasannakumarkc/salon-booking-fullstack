import { useMemo, useState } from 'react'
import { Link as RouterLink } from 'react-router'
import dayjs from 'dayjs'
import { useSnackbar } from 'notistack'
import { Box, Button, Card, CardContent, Container, Stack, Tab, Tabs, Typography } from '@mui/material'
import { useMyBookings, useSalon, useServicesByIds, useUpdateBookingStatus } from '../../hooks/queries'
import { Empty, ErrorState, Loading, PageHeader } from '../../components/common/States'
import StatusChip from '../../components/common/StatusChip'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import { errorMessage } from '../../api/client'
import { fmtDateTime, fmtTime, inr } from '../../utils/format'
import type { Booking } from '../../types/api'

function BookingCard({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const salon = useSalon(booking.salonId)
  const services = useServicesByIds(booking.serviceIds ?? [])
  const upcoming = dayjs(booking.startTime).isAfter(dayjs())
  return (
    <Card>
      <CardContent>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ justifyContent: 'space-between', gap: 1 }}>
          <Box>
            <Typography
              variant="h6" component={RouterLink} to={`/salons/${booking.salonId}`}
              sx={{ textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
            >
              {salon.data?.name ?? `Salon #${booking.salonId}`}
            </Typography>
            <Typography color="text.secondary">
              {fmtDateTime(booking.startTime)} – {fmtTime(booking.endTime)}
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              {services.data?.map((s) => s.name).join(', ') || `${booking.serviceIds?.length ?? 0} service(s)`}
            </Typography>
          </Box>
          <Stack sx={{ alignItems: { sm: 'flex-end' }, gap: 1 }}>
            <StatusChip status={booking.status} />
            <Typography sx={{ fontWeight: 600 }}>{inr(booking.totalPrice)}</Typography>
            {upcoming && booking.status !== 'CANCELLED' && (
              <Button size="small" color="error" onClick={() => onCancel(booking)}>Cancel booking</Button>
            )}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  )
}

export default function MyBookingsPage() {
  const { enqueueSnackbar } = useSnackbar()
  const bookings = useMyBookings()
  const update = useUpdateBookingStatus()
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const [cancelling, setCancelling] = useState<Booking | null>(null)

  const lists = useMemo(() => {
    const all = [...(bookings.data ?? [])].sort((a, b) => a.startTime.localeCompare(b.startTime))
    const now = dayjs()
    return {
      upcoming: all.filter((b) => dayjs(b.startTime).isAfter(now) && b.status !== 'CANCELLED'),
      past: all.filter((b) => !dayjs(b.startTime).isAfter(now) || b.status === 'CANCELLED').reverse(),
    }
  }, [bookings.data])

  const confirmCancel = () => {
    if (!cancelling) return
    update.mutate(
      { id: cancelling.id, status: 'CANCELLED' },
      {
        onSuccess: () => { enqueueSnackbar('Booking cancelled', { variant: 'success' }); setCancelling(null) },
        onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
      },
    )
  }

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageHeader title="My bookings" action={<Button component={RouterLink} to="/salons" variant="contained">Book a salon</Button>} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
        <Tab value="upcoming" label={`Upcoming (${lists.upcoming.length})`} />
        <Tab value="past" label={`Past and cancelled (${lists.past.length})`} />
      </Tabs>
      {bookings.isLoading && <Loading />}
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />}
      {bookings.data && lists[tab].length === 0 && (
        <Empty title={tab === 'upcoming' ? 'No upcoming bookings' : 'Nothing here yet'}>
          {tab === 'upcoming' ? 'Find a salon and book your next visit.' : 'Completed and cancelled bookings will show here.'}
        </Empty>
      )}
      <Stack sx={{ gap: 2 }}>
        {lists[tab].map((b) => <BookingCard key={b.id} booking={b} onCancel={setCancelling} />)}
      </Stack>
      <ConfirmDialog
        open={!!cancelling} title="Cancel this booking?" confirmLabel="Cancel booking" loading={update.isPending}
        message="The salon will be told the slot is free again. Refunds follow the salon's policy."
        onConfirm={confirmCancel} onClose={() => setCancelling(null)}
      />
    </Container>
  )
}
