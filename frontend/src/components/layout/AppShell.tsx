import { Suspense, useEffect, useState } from 'react'
import { Link as RouterLink, Outlet } from 'react-router'
import {
  AppBar, Avatar, Badge, Box, Button, Container, Divider, IconButton, ListItemIcon, Menu, MenuItem, Toolbar, Typography,
} from '@mui/material'
import ContentCutIcon from '@mui/icons-material/ContentCut'
import NotificationsIcon from '@mui/icons-material/NotificationsOutlined'
import LogoutIcon from '@mui/icons-material/Logout'
import PersonIcon from '@mui/icons-material/PersonOutlined'
import EventIcon from '@mui/icons-material/EventNote'
import StoreIcon from '@mui/icons-material/StorefrontOutlined'
import { useAuth } from '../../hooks/useAuth'
import { useProfile, useUserNotifications } from '../../hooks/queries'
import { useAuthStore } from '../../store/authStore'
import { Loading } from '../common/States'

const YEAR = new Date().getFullYear()

export default function AppShell() {
  const { isAuthenticated, role, user, logout } = useAuth()
  const setUser = useAuthStore((s) => s.setUser)
  const profile = useProfile()
  const [anchor, setAnchor] = useState<null | HTMLElement>(null)
  const isOwner = role === 'SALON_OWNER'
  const notifications = useUserNotifications(!isOwner ? user?.id : undefined)
  const unread = notifications.data?.filter((n) => !n.isRead).length ?? 0

  // Keep the stored user in sync with /api/users/profile.
  useEffect(() => {
    if (profile.data?.id) setUser(profile.data)
  }, [profile.data, setUser])

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Toolbar sx={{ gap: 1 }}>
          <Box component={RouterLink} to="/" sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none', mr: 2 }}>
            <ContentCutIcon color="primary" />
            <Typography variant="h6" color="primary" sx={{ fontWeight: 700 }}>GlowUp</Typography>
          </Box>
          {isAuthenticated && !isOwner && (
            <>
              <Button component={RouterLink} to="/salons" color="inherit">Salons</Button>
              <Button component={RouterLink} to="/bookings" color="inherit">My bookings</Button>
            </>
          )}
          {isAuthenticated && isOwner && (
            <Button component={RouterLink} to="/owner" color="inherit">Dashboard</Button>
          )}
          <Box sx={{ flexGrow: 1 }} />
          {!isAuthenticated ? (
            <>
              <Button component={RouterLink} to="/login" color="inherit">Log in</Button>
              <Button component={RouterLink} to="/signup" variant="contained">Sign up</Button>
            </>
          ) : (
            <>
              <IconButton component={RouterLink} to={isOwner ? '/owner/notifications' : '/notifications'} aria-label="notifications">
                <Badge color="secondary" badgeContent={unread} invisible={!unread}>
                  <NotificationsIcon />
                </Badge>
              </IconButton>
              <IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="account">
                <Avatar sx={{ width: 34, height: 34, bgcolor: 'primary.main', fontSize: 15 }}>
                  {(user?.fullName || user?.username || '?').charAt(0).toUpperCase()}
                </Avatar>
              </IconButton>
              <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} onClick={() => setAnchor(null)}>
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography sx={{ fontWeight: 600 }}>{user?.fullName || user?.username || 'Signed in'}</Typography>
                  <Typography variant="body2" color="text.secondary">{user?.email}</Typography>
                </Box>
                <Divider />
                <MenuItem component={RouterLink} to="/profile">
                  <ListItemIcon><PersonIcon fontSize="small" /></ListItemIcon>Profile
                </MenuItem>
                {isOwner ? (
                  <MenuItem component={RouterLink} to="/owner/salon">
                    <ListItemIcon><StoreIcon fontSize="small" /></ListItemIcon>My salon
                  </MenuItem>
                ) : (
                  <MenuItem component={RouterLink} to="/bookings">
                    <ListItemIcon><EventIcon fontSize="small" /></ListItemIcon>My bookings
                  </MenuItem>
                )}
                <MenuItem onClick={logout}>
                  <ListItemIcon><LogoutIcon fontSize="small" /></ListItemIcon>Log out
                </MenuItem>
              </Menu>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ flexGrow: 1 }}>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </Box>
      <Box component="footer" sx={{ py: 3, borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Container>
          <Typography variant="body2" color="text.secondary" align="center">
            GlowUp salon booking · {YEAR}
          </Typography>
        </Container>
      </Box>
    </Box>
  )
}
