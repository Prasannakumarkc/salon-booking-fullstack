import { List, ListItemButton, ListItemIcon, ListItemText, Paper, Typography } from '@mui/material'
import CircleIcon from '@mui/icons-material/Circle'
import EventIcon from '@mui/icons-material/EventAvailable'
import type { UseQueryResult } from '@tanstack/react-query'
import { useMarkNotificationRead } from '../../hooks/queries'
import { Empty, ErrorState, Loading } from '../../components/common/States'
import { fmtDateTime } from '../../utils/format'
import type { Notification } from '../../types/api'

export default function NotificationsList({ query }: { query: UseQueryResult<Notification[]> }) {
  const markRead = useMarkNotificationRead()
  if (query.isLoading) return <Loading />
  if (query.isError) return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  const items = [...(query.data ?? [])].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id - a.id)
  if (!items.length) return <Empty title="No notifications">Booking confirmations will appear here.</Empty>
  return (
    <Paper variant="outlined">
      <List disablePadding>
        {items.map((n, i) => (
          <ListItemButton key={n.id} divider={i < items.length - 1} onClick={() => !n.isRead && markRead.mutate(n.id)}>
            <ListItemIcon><EventIcon color={n.isRead ? 'disabled' : 'primary'} /></ListItemIcon>
            <ListItemText
              primary={<Typography sx={{ fontWeight: n.isRead ? 400 : 600 }}>{n.description}</Typography>}
              secondary={`${n.type ?? 'BOOKING'} · Booking #${n.bookingId}${n.createdAt ? ' · ' + fmtDateTime(n.createdAt) : ''}`}
            />
            {!n.isRead && <CircleIcon color="secondary" sx={{ fontSize: 10 }} />}
          </ListItemButton>
        ))}
      </List>
    </Paper>
  )
}
