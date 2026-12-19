import { useState } from 'react'
import { Link as RouterLink, useLocation, useNavigate } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Button, Link, Stack, TextField, Typography } from '@mui/material'
import AuthCard from './AuthCard'
import { homeFor, useAuth } from '../../hooks/useAuth'
import { errorMessage } from '../../api/client'

const schema = z.object({
  email: z.string().min(1, 'Email or username is required'),
  password: z.string().min(1, 'Password is required'),
})
type Form = z.infer<typeof schema>

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const [error, setError] = useState<string | null>(null)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(schema) })

  const onSubmit = async (values: Form) => {
    setError(null)
    try {
      const role = await login(values)
      navigate(from && !from.startsWith('/login') ? from : homeFor(role), { replace: true })
    } catch (e) {
      setError(errorMessage(e) || 'Invalid email or password')
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Log in to book or manage your salon">
      <Stack component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ gap: 2 }}>
        {error && <Alert severity="error">{error}</Alert>}
        <TextField label="Email" autoComplete="username" autoFocus {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="current-password" {...register('password')} error={!!errors.password} helperText={errors.password?.message} />
        <Button type="submit" variant="contained" size="large" loading={isSubmitting}>Log in</Button>
        <Typography align="center" color="text.secondary">
          New here? <Link component={RouterLink} to="/signup">Create an account</Link>
        </Typography>
      </Stack>
    </AuthCard>
  )
}
