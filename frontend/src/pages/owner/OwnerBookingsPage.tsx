import { useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useSnackbar } from 'notistack'
import {
  Button, Chip, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { useSalonBookings, useServices, useUpdateBookingStatus, useUser } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import NeedSalon from './NeedSalon'
import StatusChip from '../../components/common/StatusChip'
import { Empty, ErrorState, Loading, PageHeader } from '../../components/common/States'
import { errorMessage } from '../../api/client'
import { fmtDateTime, fmtTime, inr } from '../../utils/format'
import type { BookingStatus } from '../../types/api'

function Customer({ id }: { id: number }) {
  const u = useUser(id)
  return <>{u.data?.fullName || u.data?.username || `Customer #${id}`}</>
}

type Filter = 'ALL' | BookingStatus

export default function OwnerBookingsPage() {
  const { enqueueSnackbar } = useSnackbar()
  const { salon, isLoading, missing } = useOwnerSalon()
  const bookings = useSalonBookings(!!salon)
  const services = useServices(salon?.id)
  const update = useUpdateBookingStatus()
  const [filter, setFilter] = useState<Filter>('ALL')
  const [date, setDate] = useState('')

  const rows = useMemo(
    () =>
      [...(bookings.data ?? [])]
        .filter((b) => filter === 'ALL' || b.status === filter)
        .filter((b) => !date || dayjs(b.startTime).format('YYYY-MM-DD') === date)
        .sort((a, b) => b.startTime.localeCompare(a.startTime)),
    [bookings.data, filter, date],
  )

  if (isLoading) return <Loading />
  if (missing) return <><PageHeader title="Bookings" /><NeedSalon /></>

  const svcNames = (ids: number[]) =>
    ids.map((id) => services.data?.find((s) => s.id === id)?.name ?? `#${id}`).join(', ')

  const setStatus = (id: number, status: BookingStatus) =>
    update.mutate({ id, status }, {
      onSuccess: () => enqueueSnackbar(`Booking #${id} ${status.toLowerCase()}`, { variant: 'success' }),
      onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
    })

  return (
    <>
      <PageHeader title="Bookings" subtitle={`${bookings.data?.length ?? 0} bookings for ${salon?.name}`} />
      <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, mb: 2, alignItems: { sm: 'center' } }}>
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          {(['ALL', 'PENDING', 'CONFIRMED', 'CANCELLED'] as Filter[]).map((f) => (
            <Chip key={f} label={f === 'ALL' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()} color={filter === f ? 'primary' : 'default'} onClick={() => setFilter(f)} />
          ))}
        </Stack>
        <TextField size="small" type="date" label="Date" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} />
        {date && <Button onClick={() => setDate('')}>Clear date</Button>}
      </Stack>
      {bookings.isLoading && <Loading />}
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => bookings.refetch()} />}
      {bookings.data && rows.length === 0 && <Empty title="No bookings match">Try another filter.</Empty>}
      {rows.length > 0 && (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>When</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Services</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((b) => (
                <TableRow key={b.id} hover>
                  <TableCell>{b.id}</TableCell>
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>{fmtDateTime(b.startTime)}<Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>until {fmtTime(b.endTime)}</Typography></TableCell>
                  <TableCell><Customer id={b.customerId} /></TableCell>
                  <TableCell>{svcNames(b.serviceIds ?? [])}</TableCell>
                  <TableCell align="right">{inr(b.totalPrice)}</TableCell>
                  <TableCell><StatusChip status={b.status} /></TableCell>
                  <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                    {b.status === 'PENDING' && <Button size="small" onClick={() => setStatus(b.id, 'CONFIRMED')}>Confirm</Button>}
                    {b.status !== 'CANCELLED' && <Button size="small" color="error" onClick={() => setStatus(b.id, 'CANCELLED')}>Cancel</Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  )
}
