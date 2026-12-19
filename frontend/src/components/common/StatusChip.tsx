import { Chip } from '@mui/material'
import type { BookingStatus } from '../../types/api'

const colors: Record<BookingStatus, 'warning' | 'success' | 'default'> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'default',
}

export default function StatusChip({ status }: { status: BookingStatus }) {
  return <Chip size="small" label={status.charAt(0) + status.slice(1).toLowerCase()} color={colors[status] ?? 'default'} variant={status === 'CANCELLED' ? 'outlined' : 'filled'} />
}
