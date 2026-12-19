import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSnackbar } from 'notistack'
import { Button, Card, CardContent, Chip, Container, Stack, TextField, Typography } from '@mui/material'
import { useProfile, useUpdateProfile } from '../../hooks/queries'
import { ErrorState, Loading, PageHeader } from '../../components/common/States'
import { errorMessage } from '../../api/client'
import { fmtDate } from '../../utils/format'

const schema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  username: z.string().min(3, 'At least 3 characters'),
  email: z.string().email('Enter a valid email'),
})
type Form = z.infer<typeof schema>

export default function ProfilePage() {
  const { enqueueSnackbar } = useSnackbar()
  const profile = useProfile()
  const update = useUpdateProfile()
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<Form>({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (profile.data) reset({ fullName: profile.data.fullName ?? '', username: profile.data.username ?? '', email: profile.data.email ?? '' })
  }, [profile.data, reset])

  if (profile.isLoading) return <Loading />
  if (profile.isError || !profile.data) return <Container sx={{ py: 4 }}><ErrorState error={profile.error ?? new Error('Profile not found')} onRetry={() => profile.refetch()} /></Container>
  const p = profile.data

  const onSubmit = (v: Form) =>
    update.mutate(
      // The backend overwrites role too, so send the current one back.
      { id: p.id, body: { ...v, role: p.role } },
      {
        onSuccess: () => enqueueSnackbar('Profile updated', { variant: 'success' }),
        onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
      },
    )

  return (
    <Container maxWidth="sm" sx={{ py: 4 }}>
      <PageHeader title="Profile" />
      <Card>
        <CardContent>
          <Stack direction="row" sx={{ gap: 1, mb: 2, alignItems: 'center' }}>
            <Chip color="primary" label={p.role === 'SALON_OWNER' ? 'Salon owner' : p.role === 'ADMIN' ? 'Admin' : 'Customer'} />
            {p.createdAt && <Typography variant="body2" color="text.secondary">Member since {fmtDate(p.createdAt)}</Typography>}
          </Stack>
          <Stack component="form" onSubmit={handleSubmit(onSubmit)} sx={{ gap: 2 }}>
            <TextField label="Full name" {...register('fullName')} error={!!errors.fullName} helperText={errors.fullName?.message} />
            <TextField label="Username" {...register('username')} error={!!errors.username} helperText={errors.username?.message ?? 'Changing this does not change your login.'} />
            <TextField label="Email" {...register('email')} error={!!errors.email} helperText={errors.email?.message ?? 'Log in still uses the email registered with your account.'} />
            <Button type="submit" variant="contained" disabled={!isDirty} loading={update.isPending}>Save changes</Button>
          </Stack>
        </CardContent>
      </Card>
    </Container>
  )
}
