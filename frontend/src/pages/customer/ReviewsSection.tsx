import { useState } from 'react'
import { useSnackbar } from 'notistack'
import { Avatar, Box, Button, Card, CardContent, IconButton, Rating, Stack, TextField, Typography } from '@mui/material'
import EditIcon from '@mui/icons-material/EditOutlined'
import DeleteIcon from '@mui/icons-material/DeleteOutlined'
import { useDeleteReview, useReviews, useSaveReview, useUser } from '../../hooks/queries'
import { useAuthStore } from '../../store/authStore'
import { Empty, ErrorState, Loading } from '../../components/common/States'
import { errorMessage } from '../../api/client'
import { fmtDate } from '../../utils/format'
import type { Review } from '../../types/api'

function Reviewer({ userId }: { userId: number }) {
  const u = useUser(userId)
  const name = u.data?.fullName || u.data?.username || `Customer #${userId}`
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
      <Avatar sx={{ width: 32, height: 32, fontSize: 14 }}>{name.charAt(0).toUpperCase()}</Avatar>
      <Typography sx={{ fontWeight: 600 }}>{name}</Typography>
    </Stack>
  )
}

export default function ReviewsSection({ salonId }: { salonId: number }) {
  const { enqueueSnackbar } = useSnackbar()
  const { user, role } = useAuthStore()
  const reviews = useReviews(salonId)
  const save = useSaveReview(salonId)
  const remove = useDeleteReview(salonId)
  const [editing, setEditing] = useState<Review | null>(null)
  const [rating, setRating] = useState<number | null>(5)
  const [text, setText] = useState('')

  const submit = () => {
    if (!rating || !text.trim()) return
    save.mutate(
      { id: editing?.id, body: { rating, reviewText: text.trim() } },
      {
        onSuccess: () => {
          enqueueSnackbar(editing ? 'Review updated' : 'Thanks for your review!', { variant: 'success' })
          setEditing(null); setText(''); setRating(5)
        },
        onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }),
      },
    )
  }

  return (
    <Box sx={{ mt: 2 }}>
      {role === 'CUSTOMER' && (
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Typography sx={{ fontWeight: 600 }}>{editing ? 'Edit your review' : 'Write a review'}</Typography>
            <Rating value={rating} onChange={(_, v) => setRating(v)} sx={{ mt: 1 }} />
            <TextField fullWidth multiline minRows={2} sx={{ mt: 1 }} placeholder="How was your visit?" value={text} onChange={(e) => setText(e.target.value)} />
            <Stack direction="row" sx={{ gap: 1, mt: 1.5, justifyContent: 'flex-end' }}>
              {editing && <Button onClick={() => { setEditing(null); setText(''); setRating(5) }}>Cancel</Button>}
              <Button variant="contained" onClick={submit} loading={save.isPending} disabled={!rating || !text.trim()}>
                {editing ? 'Save' : 'Post review'}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      )}
      {reviews.isLoading && <Loading label="Loading reviews…" />}
      {reviews.isError && <ErrorState error={reviews.error} onRetry={() => reviews.refetch()} />}
      {reviews.data?.length === 0 && <Empty title="No reviews yet">Be the first to share your experience.</Empty>}
      <Stack sx={{ gap: 1.5 }}>
        {[...(reviews.data ?? [])].reverse().map((r) => (
          <Card key={r.id}>
            <CardContent>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Reviewer userId={r.userId} />
                {user?.id === r.userId && (
                  <Box>
                    <IconButton size="small" aria-label="edit" onClick={() => { setEditing(r); setText(r.reviewText); setRating(r.rating) }}><EditIcon fontSize="small" /></IconButton>
                    <IconButton size="small" aria-label="delete" onClick={() => remove.mutate(r.id, { onError: (e) => enqueueSnackbar(errorMessage(e), { variant: 'error' }) })}><DeleteIcon fontSize="small" /></IconButton>
                  </Box>
                )}
              </Stack>
              <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mt: 1 }}>
                <Rating value={r.rating} readOnly size="small" precision={0.5} />
                {r.createdAt && <Typography variant="caption" color="text.secondary">{fmtDate(r.createdAt)}</Typography>}
              </Stack>
              <Typography sx={{ mt: 1 }}>{r.reviewText}</Typography>
            </CardContent>
          </Card>
        ))}
      </Stack>
    </Box>
  )
}
