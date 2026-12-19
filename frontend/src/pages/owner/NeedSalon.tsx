import { Link as RouterLink } from 'react-router'
import { Button } from '@mui/material'
import { Empty } from '../../components/common/States'

export default function NeedSalon() {
  return (
    <Empty title="Create your salon first" action={<Button component={RouterLink} to="/owner/salon" variant="contained">Set up salon</Button>}>
      Add your salon's details, then you can add categories, services and take bookings.
    </Empty>
  )
}
