import { NavLink, Outlet } from 'react-router'
import { Box, Container, List, ListItemButton, ListItemIcon, ListItemText, Paper } from '@mui/material'
import DashboardIcon from '@mui/icons-material/SpaceDashboardOutlined'
import StoreIcon from '@mui/icons-material/StorefrontOutlined'
import CategoryIcon from '@mui/icons-material/CategoryOutlined'
import SpaIcon from '@mui/icons-material/SpaOutlined'
import EventIcon from '@mui/icons-material/EventNote'
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined'

const items = [
  { to: '/owner', label: 'Dashboard', icon: <DashboardIcon />, end: true },
  { to: '/owner/bookings', label: 'Bookings', icon: <EventIcon /> },
  { to: '/owner/services', label: 'Services', icon: <SpaIcon /> },
  { to: '/owner/categories', label: 'Categories', icon: <CategoryIcon /> },
  { to: '/owner/notifications', label: 'Notifications', icon: <NotificationsIcon /> },
  { to: '/owner/salon', label: 'Salon settings', icon: <StoreIcon /> },
]

export default function OwnerLayout() {
  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '240px 1fr' }, gap: 3 }}>
        <Paper variant="outlined" sx={{ alignSelf: 'start', position: { md: 'sticky' }, top: { md: 88 } }}>
          <List>
            {items.map((i) => (
              <ListItemButton
                key={i.to}
                component={NavLink}
                to={i.to}
                end={i.end}
                sx={{ mx: 1, borderRadius: 2, '&.active': { bgcolor: 'primary.main', color: 'primary.contrastText', '& .MuiListItemIcon-root': { color: 'inherit' } } }}
              >
                <ListItemIcon sx={{ minWidth: 40 }}>{i.icon}</ListItemIcon>
                <ListItemText primary={i.label} />
              </ListItemButton>
            ))}
          </List>
        </Paper>
        <Box sx={{ minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>
    </Container>
  )
}
