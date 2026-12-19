import { useEffect, useRef, useState } from 'react'
import { Link as RouterLink, useParams, useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { Alert, Button, Card, CardContent, CircularProgress, Container, Stack, Typography } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import { paymentsApi } from '../../api/payments'
import { errorMessage } from '../../api/client'

type State = 'verifying' | 'success' | 'pending' | 'error'

/**
 * Razorpay redirects to /payment-success/{orderId}?razorpay_payment_id=…&razorpay_payment_link_id=…
 * Stripe redirects to /payment-success/{orderId} with no ids (the backend has nothing to verify).
 */
export default function PaymentSuccessPage() {
  const { orderId } = useParams()
  const [params] = useSearchParams()
  const qc = useQueryClient()
  const paymentId = params.get('razorpay_payment_id')
  const paymentLinkId = params.get('razorpay_payment_link_id')
  const linkStatus = params.get('razorpay_payment_link_status')
  const [state, setState] = useState<State>(paymentId && paymentLinkId ? 'verifying' : 'pending')
  const [error, setError] = useState<string | null>(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current || !paymentId || !paymentLinkId) return
    ran.current = true
    paymentsApi
      .proceed(paymentId, paymentLinkId)
      .then((ok) => {
        setState(ok ? 'success' : linkStatus === 'paid' ? 'success' : 'pending')
        qc.invalidateQueries({ queryKey: ['bookings'] })
        qc.invalidateQueries({ queryKey: ['notifications'] })
      })
      .catch((e) => {
        setError(errorMessage(e))
        setState('error')
      })
  }, [paymentId, paymentLinkId, linkStatus, qc])

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Card>
        <CardContent sx={{ textAlign: 'center', py: 5 }}>
          {state === 'verifying' && (
            <Stack sx={{ alignItems: 'center', gap: 2 }}>
              <CircularProgress />
              <Typography variant="h5">Confirming your payment…</Typography>
            </Stack>
          )}
          {state === 'success' && (
            <Stack sx={{ alignItems: 'center', gap: 1 }}>
              <CheckCircleIcon color="success" sx={{ fontSize: 64 }} />
              <Typography variant="h4">Booking confirmed</Typography>
              <Typography color="text.secondary">Payment received for order #{orderId}. See you at the salon!</Typography>
            </Stack>
          )}
          {state === 'pending' && (
            <Stack sx={{ alignItems: 'center', gap: 1 }}>
              <CheckCircleIcon color="primary" sx={{ fontSize: 64 }} />
              <Typography variant="h4">Payment submitted</Typography>
              <Typography color="text.secondary">
                Order #{orderId} is being processed. Your booking shows as confirmed once the payment is verified.
              </Typography>
            </Stack>
          )}
          {state === 'error' && (
            <Alert severity="error" sx={{ textAlign: 'left' }}>
              We couldn't confirm the payment for order #{orderId}: {error}. If money was taken, your booking will be updated shortly.
            </Alert>
          )}
          <Stack direction="row" sx={{ justifyContent: 'center', gap: 2, mt: 4 }}>
            <Button component={RouterLink} to="/bookings" variant="contained">View my bookings</Button>
            <Button component={RouterLink} to="/salons">Browse salons</Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  )
}
