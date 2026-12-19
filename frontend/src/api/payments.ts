import { http } from './client'

export const paymentsApi = {
  proceed: (paymentId: string, paymentLinkId: string) =>
    http.patch<boolean>('/api/payments/proceed', null, { params: { paymentId, paymentLinkId } }),
}
