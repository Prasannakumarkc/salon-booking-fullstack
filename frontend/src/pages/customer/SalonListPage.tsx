import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Box, Container, InputAdornment, Skeleton, TextField } from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import { useSalons } from '../../hooks/queries'
import SalonCard from '../../components/common/SalonCard'
import { Empty, ErrorState, PageHeader } from '../../components/common/States'

export default function SalonListPage() {
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const [input, setInput] = useState(q)
  const salons = useSalons(q || undefined)

  // Debounce the search box into the URL.
  useEffect(() => {
    const t = setTimeout(() => {
      if (input.trim() !== q) setParams(input.trim() ? { q: input.trim() } : {}, { replace: true })
    }, 400)
    return () => clearTimeout(t)
  }, [input, q, setParams])

  return (
    <Container sx={{ py: 4 }}>
      <PageHeader
        title="Salons"
        subtitle={q ? `Results for “${q}”` : 'Find a salon and book your appointment'}
        action={
          <TextField
            size="small"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="City, name or area"
            sx={{ width: { xs: '100%', sm: 320 } }}
            slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment> } }}
          />
        }
      />
      {salons.isError && <ErrorState error={salons.error} onRetry={() => salons.refetch()} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 3 }}>
        {salons.isLoading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} variant="rounded" height={280} />)}
        {salons.data?.map((s) => <SalonCard key={s.id} salon={s} />)}
      </Box>
      {salons.data && salons.data.length === 0 && (
        <Empty title="No salons found">{q ? 'Try a different city or name.' : 'No salons have been listed yet.'}</Empty>
      )}
    </Container>
  )
}
