import { useState } from 'react'
import { useSnackbar } from 'notistack'
import { Avatar, Box, Button, Card, CardContent, IconButton, Stack, TextField, Typography } from '@mui/material'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import CategoryIcon from '@mui/icons-material/CategoryOutlined'
import { useCategories, useCreateCategory, useDeleteCategory } from '../../hooks/queries'
import { useOwnerSalon } from './useOwnerSalon'
import NeedSalon from './NeedSalon'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import { Empty, ErrorState, Loading, PageHeader } from '../../components/common/States'
import { errorMessage } from '../../api/client'
import type { Category } from '../../types/api'

export default function OwnerCategoriesPage() {
  const { enqueueSnackbar } = useSnackbar()
  const { salon, isLoading, missing } = useOwnerSalon()
  const categories = useCategories(salon?.id)
  const create = useCreateCategory(salon?.id)
  const remove = useDeleteCategory(salon?.id)
  const [name, setName] = useState('')
  const [image, setImage] = useState('')
  const [deleting, setDeleting] = useState<Category | null>(null)

  if (isLoading) return <Loading />
  if (missing) return <><PageHeader title="Categories" /><NeedSalon /></>

  const add = () =>
    create.mutate(
      { name: name.trim(), image: image.trim() || undefined },
      {
        onSuccess: () => { enqueueSnackbar('Category added', { variant: 'success' }); setName(''); setImage('') },
        onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
      },
    )

  return (
    <>
      <PageHeader title="Categories" subtitle="Group your services, for example Hair, Skin, Spa" />
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2 }}>
            <TextField label="Category name" value={name} onChange={(e) => setName(e.target.value)} sx={{ flex: 1 }} />
            <TextField label="Image URL (optional)" value={image} onChange={(e) => setImage(e.target.value)} sx={{ flex: 2 }} />
            <Button variant="contained" onClick={add} disabled={name.trim().length < 2} loading={create.isPending}>Add category</Button>
          </Stack>
        </CardContent>
      </Card>
      {categories.isLoading && <Loading />}
      {categories.isError && <ErrorState error={categories.error} onRetry={() => categories.refetch()} />}
      {categories.data?.length === 0 && <Empty title="No categories yet">Add your first category above.</Empty>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(3, 1fr)' }, gap: 2 }}>
        {categories.data?.map((c) => (
          <Card key={c.id}>
            <CardContent sx={{ display: 'flex', alignItems: 'center', gap: 2, '&:last-child': { pb: 2 } }}>
              <Avatar variant="rounded" src={c.image ?? undefined} sx={{ width: 48, height: 48, bgcolor: 'primary.light' }}><CategoryIcon /></Avatar>
              <Typography sx={{ fontWeight: 600, flexGrow: 1 }}>{c.name}</Typography>
              <IconButton aria-label="delete" onClick={() => setDeleting(c)}><DeleteIcon /></IconButton>
            </CardContent>
          </Card>
        ))}
      </Box>
      <ConfirmDialog
        open={!!deleting} title={`Delete “${deleting?.name}”?`} confirmLabel="Delete" loading={remove.isPending}
        message="Services in this category stay listed but lose their category filter."
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, {
          onSuccess: () => { enqueueSnackbar('Category deleted', { variant: 'success' }); setDeleting(null) },
          onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
        })}
      />
    </>
  )
}
