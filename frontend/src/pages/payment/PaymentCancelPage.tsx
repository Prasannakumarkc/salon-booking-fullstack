import { Link as RouterLink } from 'react-router'
import { Button, Card, CardContent, Container, Stack, Typography } from '@mui/material'
import CancelIcon from '@mui/icons-material/CancelOutlined'

export default function PaymentCancelPage() {
  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card>
        <CardContent sx={{ textAlign: 'center', py: 5 }}>
          <CancelIcon color="error" sx={{ fontSize: 64 }} />
          <Typography variant="h4">Payment cancelled</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Your booking stays pending and is not confirmed until it is paid.
          </Typography>
          <Stack direction="row" sx={{ justifyContent: 'center', gap: 2, mt: 4 }}>
            <Button component={RouterLink} to="/bookings" variant="contained">My bookings</Button>
            <Button component={RouterLink} to="/salons">Browse salons</Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  )
}
