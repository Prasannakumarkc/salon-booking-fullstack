import { useState } from 'react'
import { Link as RouterLink } from 'react-router'
import { Controller, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useSnackbar } from 'notistack'
import {
  Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Paper, Table, TableBody,
  TableCell, TableContainer, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/EditOutlined'
import { useCategories, useCreateService, useServices, useUpdateService } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import NeedSalon from './NeedSalon'
import { Empty, ErrorState, Loading, PageHeader } from '../../components/common/States'
import { errorMessage } from '../../api/client'
import { inr, minutes } from '../../utils/format'
import type { ServiceOffering } from '../../types/api'

const schema = z.object({
  name: z.string().min(2, 'Required'),
  description: z.string().min(2, 'Required'),
  price: z.coerce.number<string | number>().int().positive('Must be more than 0'),
  duration: z.coerce.number<string | number>().int().min(5, 'At least 5 minutes'),
  category: z.coerce.number<string | number>().int().positive('Pick a category'),
  image: z.string().url('Enter a full image URL').or(z.literal('')),
})
type Form = z.output<typeof schema>
type FormIn = z.input<typeof schema>

export default function OwnerServicesPage() {
  const { enqueueSnackbar } = useSnackbar()
  const { salon, isLoading, missing } = useOwnerSalon()
  const services = useServices(salon?.id)
  const categories = useCategories(salon?.id)
  const create = useCreateService(salon?.id)
  const update = useUpdateService(salon?.id)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ServiceOffering | null>(null)
  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<FormIn, unknown, Form>({ resolver: zodResolver(schema) })

  if (isLoading) return <Loading />
  if (missing) return <><PageHeader title="Services" /><NeedSalon /></>

  const catName = (id: number) => categories.data?.find((c) => c.id === id)?.name ?? '—'

  const openDialog = (svc?: ServiceOffering) => {
    setEditing(svc ?? null)
    reset(svc
      ? { name: svc.name, description: svc.description, price: svc.price, duration: svc.duration, category: svc.categoryId, image: svc.image ?? '' }
      : { name: '', description: '', price: '', duration: 30, category: categories.data?.[0]?.id ?? '', image: '' })
    setOpen(true)
  }

  const onSubmit = (v: Form) => {
    const opts = {
      onSuccess: () => { enqueueSnackbar(editing ? 'Service updated' : 'Service added', { variant: 'success' }); setOpen(false) },
      onError: (e: unknown) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
    }
    if (editing) {
      update.mutate({ id: editing.id, body: { ...editing, name: v.name, description: v.description, price: v.price, duration: v.duration, image: v.image || undefined } }, opts)
    } else {
      create.mutate({ ...v, image: v.image || undefined }, opts)
    }
  }

  const noCategories = categories.data && categories.data.length === 0

  return (
    <>
      <PageHeader
        title="Services"
        subtitle="What customers can book, with price and duration"
        action={<Button variant="contained" startIcon={<AddIcon />} onClick={() => openDialog()} disabled={!categories.data?.length}>Add service</Button>}
      />
      {noCategories && (
        <Empty title="Add a category first" action={<Button component={RouterLink} to="/owner/categories" variant="contained">Go to categories</Button>}>
          Every service belongs to a category.
        </Empty>
      )}
      {services.isLoading && <Loading />}
      {services.isError && <ErrorState error={services.error} onRetry={() => services.refetch()} />}
      {!noCategories && services.data?.length === 0 && <Empty title="No services yet">Add the services customers can book.</Empty>}
      {!!services.data?.length && (
        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Service</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Duration</TableCell>
                <TableCell align="right">Price</TableCell>
                <TableCell />
              </TableRow>
            </TableHead>
            <TableBody>
              {[...services.data].sort((a, b) => a.name.localeCompare(b.name)).map((s) => (
                <TableRow key={s.id} hover>
                  <TableCell>
                    <Typography sx={{ fontWeight: 600 }}>{s.name}</Typography>
                    <Typography variant="body2" color="text.secondary">{s.description}</Typography>
                  </TableCell>
                  <TableCell>{catName(s.categoryId)}</TableCell>
                  <TableCell align="right">{minutes(s.duration)}</TableCell>
                  <TableCell align="right">{inr(s.price)}</TableCell>
                  <TableCell align="right"><IconButton aria-label="edit" onClick={() => openDialog(s)}><EditIcon /></IconButton></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <form onSubmit={handleSubmit(onSubmit)} noValidate>
          <DialogTitle>{editing ? 'Edit service' : 'Add service'}</DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2, pt: 1 }}>
              <TextField label="Name" {...register('name')} error={!!errors.name} helperText={errors.name?.message} sx={{ gridColumn: 'span 2' }} />
              <TextField label="Description" multiline minRows={2} {...register('description')} error={!!errors.description} helperText={errors.description?.message} sx={{ gridColumn: 'span 2' }} />
              <TextField label="Price (₹)" type="number" {...register('price')} error={!!errors.price} helperText={errors.price?.message} />
              <TextField label="Duration (minutes)" type="number" {...register('duration')} error={!!errors.duration} helperText={errors.duration?.message} />
              <Controller
                name="category"
                control={control}
                render={({ field }) => (
                  <TextField select label="Category" {...field} value={field.value ?? ''} disabled={!!editing} error={!!errors.category}
                    helperText={errors.category?.message ?? (editing ? 'Category cannot be changed after creation' : undefined)} sx={{ gridColumn: 'span 2' }}>
                    {categories.data?.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                  </TextField>
                )}
              />
              <TextField label="Image URL (optional)" {...register('image')} error={!!errors.image} helperText={errors.image?.message} sx={{ gridColumn: 'span 2' }} />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained" loading={create.isPending || update.isPending}>{editing ? 'Save' : 'Add service'}</Button>
          </DialogActions>
        </form>
      </Dialog>
    </>
  )
}
