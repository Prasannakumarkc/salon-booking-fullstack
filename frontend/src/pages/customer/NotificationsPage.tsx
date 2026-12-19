import { Container } from '@mui/material'
import { useUserNotifications } from '../../hooks/queries'
import { useAuthStore } from '../../store/authStore'
import { PageHeader } from '../../components/common/States'
import NotificationsList from './NotificationsList'

export default function NotificationsPage() {
  const user = useAuthStore((s) => s.user)
  const query = useUserNotifications(user?.id)
  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <PageHeader title="Notifications" subtitle="Click a notification to mark it as read" />
      <NotificationsList query={query} />
    </Container>
  )
}
