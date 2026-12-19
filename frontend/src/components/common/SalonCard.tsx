import { Link as RouterLink } from 'react-router'
import { Box, Card, CardActionArea, CardContent, CardMedia, Stack, Typography } from '@mui/material'
import PlaceIcon from '@mui/icons-material/PlaceOutlined'
import ScheduleIcon from '@mui/icons-material/Schedule'
import type { Salon } from '../../types/api'
import { fallbackTo, fmtLocalTime, salonImage, salonPlaceholder } from '../../utils/format'

export default function SalonCard({ salon }: { salon: Salon }) {
  return (
    <Card sx={{ height: '100%' }}>
      <CardActionArea component={RouterLink} to={`/salons/${salon.id}`} sx={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch' }}>
        <CardMedia component="img" height="170" image={salonImage(salon)} alt={salon.name} onError={fallbackTo(salonPlaceholder(salon))} />
        <CardContent sx={{ flexGrow: 1 }}>
          <Typography variant="h6" noWrap>{salon.name}</Typography>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, color: 'text.secondary', mt: 0.5 }}>
            <PlaceIcon fontSize="small" />
            <Typography variant="body2" noWrap>{salon.address}, {salon.city}</Typography>
          </Stack>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, color: 'text.secondary', mt: 0.5 }}>
            <ScheduleIcon fontSize="small" />
            <Typography variant="body2">{fmtLocalTime(salon.openTime)} – {fmtLocalTime(salon.closeTime)}</Typography>
          </Stack>
          <Box />
        </CardContent>
      </CardActionArea>
    </Card>
  )
}
