import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSnackbar } from 'notistack'
import { Box, Button, Card, CardContent, IconButton, Stack, TextField, Typography } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import AddIcon from '@mui/icons-material/Add'
import { useSaveSalon } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import { Loading, PageHeader } from '../../components/common/States'
import { errorMessage } from '../../api/client'

const schema = z
  .object({
    name: z.string().min(2, 'Required'),
    address: z.string().min(3, 'Required'),
    city: z.string().min(2, 'Required'),
    phoneNumber: z.string().min(7, 'Enter a valid phone number'),
    email: z.string().email('Enter a valid email'),
    openTime: z.string().min(1, 'Required'),
    closeTime: z.string().min(1, 'Required'),
    images: z.array(z.object({ url: z.string().url('Enter a full image URL').or(z.literal('')) })),
  })
  .refine((v) => v.openTime < v.closeTime, { message: 'Closing time must be after opening time', path: ['closeTime'] })
type Form = z.infer<typeof schema>

const hhmm = (t?: string) => (t ? t.slice(0, 5) : '')
const withSeconds = (t: string) => (t.length === 5 ? `${t}:00` : t)

export default function OwnerSalonPage() {
  const { enqueueSnackbar } = useSnackbar()
  const navigate = useNavigate()
  const { salon, isLoading } = useOwnerSalon()
  const save = useSaveSalon()
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', address: '', city: '', phoneNumber: '', email: '', openTime: '09:00', closeTime: '20:00', images: [{ url: '' }] },
  })
  const images = useFieldArray({ control, name: 'images' })

  useEffect(() => {
    if (salon)
      reset({
        name: salon.name, address: salon.address, city: salon.city, phoneNumber: salon.phoneNumber, email: salon.email,
        openTime: hhmm(salon.openTime), closeTime: hhmm(salon.closeTime),
        images: salon.images?.length ? salon.images.map((url) => ({ url })) : [{ url: '' }],
      })
  }, [salon, reset])

  if (isLoading) return <Loading />

  const onSubmit = (v: Form) =>
    save.mutate(
      {
        id: salon?.id,
        body: {
          ...v,
          openTime: withSeconds(v.openTime),
          closeTime: withSeconds(v.closeTime),
          images: v.images.map((i) => i.url.trim()).filter(Boolean),
          ownerId: salon?.ownerId,
        },
      },
      {
        onSuccess: () => {
          enqueueSnackbar(salon ? 'Salon updated' : 'Salon created', { variant: 'success' })
          if (!salon) navigate('/owner/categories')
        },
        onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
      },
    )

  return (
    <>
      <PageHeader title={salon ? 'Salon settings' : 'Set up your salon'} subtitle={salon ? 'Customers see these details on your salon page' : 'Step 1 of 3: salon details, then categories and services'} />
      <Card>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
            <TextField label="Salon name" {...register('name')} error={!!errors.name} helperText={errors.name?.message} sx={{ gridColumn: { sm: 'span 2' } }} />
            <TextField label="Address" {...register('address')} error={!!errors.address} helperText={errors.address?.message} sx={{ gridColumn: { sm: 'span 2' } }} />
            <TextField label="City" {...register('city')} error={!!errors.city} helperText={errors.city?.message} />
            <TextField label="Phone number" {...register('phoneNumber')} error={!!errors.phoneNumber} helperText={errors.phoneNumber?.message} />
            <TextField label="Email" {...register('email')} error={!!errors.email} helperText={errors.email?.message} sx={{ gridColumn: { sm: 'span 2' } }} />
            <TextField label="Opens at" type="time" {...register('openTime')} error={!!errors.openTime} helperText={errors.openTime?.message} slotProps={{ inputLabel: { shrink: true } }} />
            <TextField label="Closes at" type="time" {...register('closeTime')} error={!!errors.closeTime} helperText={errors.closeTime?.message} slotProps={{ inputLabel: { shrink: true } }} />
            <Box sx={{ gridColumn: { sm: 'span 2' } }}>
              <Typography sx={{ fontWeight: 600, mb: 1 }}>Photos (image URLs)</Typography>
              <Stack sx={{ gap: 1 }}>
                {images.fields.map((f, i) => (
                  <Stack key={f.id} direction="row" sx={{ gap: 1, alignItems: 'flex-start' }}>
                    <TextField fullWidth size="small" placeholder="https://…" {...register(`images.${i}.url`)} error={!!errors.images?.[i]?.url} helperText={errors.images?.[i]?.url?.message} />
                    <IconButton aria-label="remove image" onClick={() => images.remove(i)} disabled={images.fields.length === 1}><DeleteIcon /></IconButton>
                  </Stack>
                ))}
              </Stack>
              <Button startIcon={<AddIcon />} onClick={() => images.append({ url: '' })} sx={{ mt: 1 }}>Add photo</Button>
            </Box>
            <Box sx={{ gridColumn: { sm: 'span 2' }, display: 'flex', justifyContent: 'flex-end' }}>
              <Button type="submit" variant="contained" size="large" loading={save.isPending}>{salon ? 'Save changes' : 'Create salon'}</Button>
            </Box>
          </Box>
        </CardContent>
      </Card>
    </>
  )
}
