import type { ReactNode } from 'react'
import { Box, Card, CardContent, Container, Typography } from '@mui/material'
import ContentCutIcon from '@mui/icons-material/ContentCut'

export default function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <Container maxWidth="sm" sx={{ py: { xs: 4, md: 8 } }}>
      <Card sx={{ p: { xs: 1, sm: 3 } }}>
        <CardContent>
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <ContentCutIcon color="primary" sx={{ fontSize: 40 }} />
            <Typography variant="h4" sx={{ mt: 1 }}>{title}</Typography>
            <Typography color="text.secondary">{subtitle}</Typography>
          </Box>
          {children}
        </CardContent>
      </Card>
    </Container>
  )
}
