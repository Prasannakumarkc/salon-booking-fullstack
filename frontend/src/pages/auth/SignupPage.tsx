import { useState } from 'react'
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Alert, Button, Link, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import PersonIcon from '@mui/icons-material/PersonOutlined'
import StoreIcon from '@mui/icons-material/StorefrontOutlined'
import AuthCard from './AuthCard'
import { homeFor, useAuth } from '../../hooks/useAuth'
import { errorMessage } from '../../api/client'

const schema = z
  .object({
    fullName: z.string().min(2, 'Enter your full name'),
    username: z.string().min(3, 'At least 3 characters').regex(/^[a-zA-Z0-9._-]+$/, 'Letters, numbers, . _ - only'),
    email: z.string().email('Enter a valid email'),
    password: z.string().min(6, 'At least 6 characters'),
    confirm: z.string(),
    role: z.enum(['CUSTOMER', 'SALON_OWNER']),
  })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })
type Form = z.infer<typeof schema>

export default function SignupPage() {
  const { signup } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = useState<string | null>(null)
  const { register, control, handleSubmit, formState: { errors, isSubmitting } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { role: params.get('role') === 'SALON_OWNER' ? 'SALON_OWNER' : 'CUSTOMER' },
  })

  const onSubmit = async ({ confirm: _confirm, ...values }: Form) => {
    setError(null)
    try {
      const role = await signup(values)
      navigate(homeFor(role ?? values.role), { replace: true })
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <AuthCard title="Create your account" subtitle="Book appointments or list your salon">
      <Stack component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ gap: 2 }}>
        {error && <Alert severity="error">{error}</Alert>}
        <Controller
          name="role"
          control={control}
          render={({ field }) => (
            <ToggleButtonGroup exclusive fullWidth color="primary" value={field.value} onChange={(_, v) => v && field.onChange(v)}>
              <ToggleButton value="CUSTOMER"><PersonIcon sx={{ mr: 1 }} />I want to book</ToggleButton>
              <ToggleButton value="SALON_OWNER"><StoreIcon sx={{ mr: 1 }} />I own a salon</ToggleButton>
            </ToggleButtonGroup>
          )}
        />
        <TextField label="Full name" {...register('fullName')} error={!!errors.fullName} helperText={errors.fullName?.message} />
        <TextField label="Username" {...register('username')} error={!!errors.username} helperText={errors.username?.message} />
        <TextField label="Email" type="email" autoComplete="email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} />
        <TextField label="Password" type="password" autoComplete="new-password" {...register('password')} error={!!errors.password} helperText={errors.password?.message} />
        <TextField label="Confirm password" type="password" autoComplete="new-password" {...register('confirm')} error={!!errors.confirm} helperText={errors.confirm?.message} />
        <Button type="submit" variant="contained" size="large" loading={isSubmitting}>Sign up</Button>
        <Typography align="center" color="text.secondary">
          Already have an account? <Link component={RouterLink} to="/login">Log in</Link>
        </Typography>
      </Stack>
    </AuthCard>
  )
}
