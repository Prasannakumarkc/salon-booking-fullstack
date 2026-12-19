import { Link as RouterLink } from 'react-router'
import { Button, Container, Typography } from '@mui/material'

export default function NotFoundPage() {
  return (
    <Container sx={{ py: 12, textAlign: 'center' }}>
      <Typography variant="h3">Page not found</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>The page you're looking for doesn't exist.</Typography>
      <Button component={RouterLink} to="/" variant="contained" sx={{ mt: 3 }}>Go home</Button>
    </Container>
  )
}
