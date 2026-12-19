import { useSalonNotifications } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import NeedSalon from './NeedSalon'
import { Loading, PageHeader } from '../../components/common/States'
import NotificationsList from '../customer/NotificationsList'

export default function OwnerNotificationsPage() {
  const { salon, isLoading, missing } = useOwnerSalon()
  const query = useSalonNotifications(salon?.id)
  if (isLoading) return <Loading />
  if (missing) return <><PageHeader title="Notifications" /><NeedSalon /></>
  return (
    <>
      <PageHeader title="Notifications" subtitle="New paid bookings for your salon" />
      <NotificationsList query={query} />
    </>
  )
}
