import { useMemo } from 'react'
import { Link as RouterLink } from 'react-router'
import dayjs from 'dayjs'
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { useCategories, useSalonBookings, useServices } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import NeedSalon from './NeedSalon'
import { ErrorState, Loading, PageHeader } from '../../components/common/States'
import StatusChip from '../../components/common/StatusChip'
import { fmtTime, inr } from '../../utils/format'

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h4" sx={{ mt: 0.5 }}>{value}</Typography>
        {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
      </CardContent>
    </Card>
  )
}

export default function OwnerDashboardPage() {
  const { salon, isLoading, missing } = useOwnerSalon()
  const bookings = useSalonBookings(!!salon)
  const services = useServices(salon?.id)
  const categories = useCategories(salon?.id)

  // /api/bookings/report currently returns null, so the report is computed here.
  const stats = useMemo(() => {
    const all = bookings.data ?? []
    const active = all.filter((b) => b.status !== 'CANCELLED')
    const today = all
      .filter((b) => dayjs(b.startTime).isSame(dayjs(), 'day') && b.status !== 'CANCELLED')
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
    return {
      total: all.length,
      confirmed: all.filter((b) => b.status === 'CONFIRMED').length,
      pending: all.filter((b) => b.status === 'PENDING').length,
      cancelled: all.length - active.length,
      earnings: all.filter((b) => b.status === 'CONFIRMED').reduce((a, b) => a + b.totalPrice, 0),
      refunds: all.filter((b) => b.status === 'CANCELLED').reduce((a, b) => a + b.totalPrice, 0),
      today,
    }
  }, [bookings.data])

  if (isLoading) return <Loading />
  if (missing || !salon) return <><PageHeader title="Welcome" subtitle="Let's get your salon online" /><NeedSalon /></>

  return (
    <>
      <PageHeader title={salon.name} subtitle={`${salon.address}, ${salon.city}`} action={<Button component={RouterLink} to="/owner/bookings" variant="contained">All bookings</Button>} />
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr 1fr', lg: 'repeat(4, 1fr)' }, gap: 2 }}>
        <Stat label="Total bookings" value={stats.total} hint={`${stats.pending} pending payment`} />
        <Stat label="Confirmed" value={stats.confirmed} />
        <Stat label="Earnings (confirmed)" value={inr(stats.earnings)} />
        <Stat label="Cancelled" value={stats.cancelled} hint={`${inr(stats.refunds)} cancelled value`} />
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '2fr 1fr' }, gap: 2, mt: 2 }}>
        <Card>
          <CardContent>
            <Typography variant="h6">Today's appointments</Typography>
            {bookings.isLoading ? <Loading /> : stats.today.length === 0 ? (
              <Typography color="text.secondary" sx={{ mt: 1 }}>No appointments today.</Typography>
            ) : (
              <Stack sx={{ mt: 1, gap: 1 }}>
                {stats.today.map((b) => (
                  <Stack key={b.id} direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', py: 1, borderBottom: 1, borderColor: 'divider' }}>
                    <Typography>{fmtTime(b.startTime)} – {fmtTime(b.endTime)} · Booking #{b.id}</Typography>
                    <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                      <Typography>{inr(b.totalPrice)}</Typography>
                      <StatusChip status={b.status} />
                    </Stack>
                  </Stack>
                ))}
              </Stack>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <Typography variant="h6">Catalogue</Typography>
            <Typography sx={{ mt: 1 }}>{categories.data?.length ?? 0} categories · {services.data?.length ?? 0} services</Typography>
            <Stack direction="row" sx={{ gap: 1, mt: 2 }}>
              <Button component={RouterLink} to="/owner/categories" variant="outlined" size="small">Categories</Button>
              <Button component={RouterLink} to="/owner/services" variant="outlined" size="small">Services</Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </>
  )
}
