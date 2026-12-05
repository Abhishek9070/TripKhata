import { useCallback, useEffect, useState } from 'react'
import AuthPage from './features/auth/AuthPage'
import TripDashboard from './features/trips/TripDashboard'
import WelcomePage from './features/trips/WelcomePage'
import LoadingScreen from './components/shared/LoadingScreen'
import { AppProvider } from './contexts/AppContext'
import { apiRequest } from './lib/api'
import { readStoredUser } from './lib/formatters'
import './App.css'

function readStoredToken() {
  return localStorage.getItem('tripkhata-token')
}

export default function App() {
  const [token, setToken] = useState(readStoredToken)
  const [user, setUser] = useState(readStoredUser)
  const [locationPermission, setLocationPermission] = useState(
    () => localStorage.getItem('tripkhata-location-permission') || '',
  )
  const [trips, setTrips] = useState([])
  const [trip, setTrip] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(readStoredToken()))
  const [authBusy, setAuthBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [dialog, setDialog] = useState('')

  const loadTrips = useCallback(async (activeToken, preferredId) => {
    const data = await apiRequest('/api/trips', {}, activeToken)
    setTrips(data.trips)
    const selected = data.trips.find((item) => String(item.id) === String(preferredId)) || data.trips[0]
    if (!selected) {
      setTrip(null)
      localStorage.removeItem('tripkhata-active-trip')
      return
    }

    const details = await apiRequest(`/api/trips/${selected.id}`, {}, activeToken)
    setTrip(details.trip)
    localStorage.setItem('tripkhata-active-trip', selected.id)
  }, [])

  useEffect(() => {
    if (!token) return undefined

    let active = true
    apiRequest('/api/trips', {}, token)
      .then(async ({ trips: availableTrips }) => {
        if (!active) return null
        setTrips(availableTrips)
        const preferredId = localStorage.getItem('tripkhata-active-trip')
        const selected = availableTrips.find((item) => String(item.id) === preferredId) || availableTrips[0]
        if (!selected) {
          setTrip(null)
          return null
        }
        return apiRequest(`/api/trips/${selected.id}`, {}, token)
      })
      .then((data) => {
        if (active && data) setTrip(data.trip)
      })
      .catch((error) => {
        if (!active) return
        if (error.status === 401) {
          clearSession()
        } else {
          setNotice(error.message)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [token])

  function clearSession() {
    localStorage.removeItem('tripkhata-token')
    localStorage.removeItem('tripkhata-user')
    localStorage.removeItem('tripkhata-active-trip')
    localStorage.removeItem('tripkhata-location-permission')
    setToken(null)
    setUser(null)
    setLocationPermission('')
    setTrip(null)
    setTrips([])
    setIsLoading(false)
  }

  function showError(error) {
    setNotice(error.message || 'Something went wrong.')
  }

  function requestLocationPermission() {
    if (!navigator.geolocation) {
      localStorage.setItem('tripkhata-location-permission', 'unavailable')
      setLocationPermission('unavailable')
      setNotice('This browser does not support location access. You can continue without geo-tags.')
      return
    }

    setLocationPermission('requesting')
    navigator.geolocation.getCurrentPosition(
      () => {
        localStorage.setItem('tripkhata-location-permission', 'granted')
        setLocationPermission('granted')
      },
      (error) => {
        const permission = error.code === 1 ? 'denied' : 'granted'
        localStorage.setItem('tripkhata-location-permission', permission)
        setLocationPermission(permission)
        setNotice(permission === 'denied'
          ? 'Location permission was denied. Enable it in browser settings and sign in again to add geo-tags.'
          : 'Could not get your location at sign-in. You can try again when adding an expense.')
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 10000 },
    )
  }

  async function handleAuth(event, mode) {
    event.preventDefault()
    setAuthBusy(true)
    setNotice('')
    const payload = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      const data = await apiRequest(`/api/auth/${mode}`, { method: 'POST', body: JSON.stringify(payload) })
      localStorage.setItem('tripkhata-token', data.token)
      localStorage.setItem('tripkhata-user', JSON.stringify(data.user))
      setIsLoading(true)
      setToken(data.token)
      setUser(data.user)
      requestLocationPermission()
    } catch (error) {
      showError(error)
    } finally {
      setAuthBusy(false)
    }
  }

  async function createTrip(event) {
    event.preventDefault()
    setBusy(true)
    const name = new FormData(event.currentTarget).get('name')
    try {
      const data = await apiRequest('/api/trips', {
        method: 'POST',
        body: JSON.stringify({ name }),
      }, token)
      setDialog('')
      setNotice('')
      await loadTrips(token, data.tripId)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function joinTrip(event) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      const data = await apiRequest('/api/trips/join', {
        method: 'POST',
        body: JSON.stringify({ inviteCode: form.get('inviteCode'), name: form.get('name') }),
      }, token)
      setDialog('')
      setNotice('')
      await loadTrips(token, data.tripId)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function renameTrip(event) {
    event.preventDefault()
    setBusy(true)
    const name = new FormData(event.currentTarget).get('name')
    try {
      await apiRequest(`/api/trips/${trip.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name }),
      }, token)
      setDialog('')
      await loadTrips(token, trip.id)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function deleteTrip() {
    if (!window.confirm(`Permanently delete "${trip.name}" and all its expenses, members, and photos? This cannot be undone.`)) return
    setBusy(true)
    try {
      await apiRequest(`/api/trips/${trip.id}`, { method: 'DELETE' }, token)
      setNotice('')
      await loadTrips(token)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function addMember(event) {
    event.preventDefault()
    setBusy(true)
    const name = new FormData(event.currentTarget).get('name')
    try {
      await apiRequest(`/api/trips/${trip.id}/members`, {
        method: 'POST',
        body: JSON.stringify({ name }),
      }, token)
      setDialog('')
      await openTrip(trip.id)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function saveExpense(event, existing, selectedPhoto) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const payload = new FormData()
    payload.append('title', form.get('title'))
    payload.append('unitPrice', form.get('unitPrice'))
    payload.append('shares', JSON.stringify(trip.members.map((member) => ({
      memberId: member.id,
      quantity: Math.max(0, Number(form.get(`member-${member.id}`) || 0)),
      extraCharge: form.get(`member-extra-charge-${member.id}`) || null,
    }))))
    if (form.get('latitude')) payload.append('latitude', form.get('latitude'))
    if (form.get('longitude')) payload.append('longitude', form.get('longitude'))
    const photo = selectedPhoto
    if (photo?.size) payload.append('photo', photo)

    try {
      await apiRequest(`/api/trips/${trip.id}/expenses${existing ? `/${existing.id}` : ''}`, {
        method: existing ? 'PATCH' : 'POST',
        body: payload,
      }, token)
      setDialog('')
      await openTrip(trip.id)
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  async function openTrip(id) {
    try {
      const data = await apiRequest(`/api/trips/${id}`, {}, token)
      setTrip(data.trip)
      localStorage.setItem('tripkhata-active-trip', id)
      setNotice('')
    } catch (error) {
      showError(error)
    }
  }

  async function deleteExpense(expense) {
    if (!window.confirm(`Remove ${expense.title} from the trip?`)) return
    try {
      await apiRequest(`/api/trips/${trip.id}/expenses/${expense.id}`, { method: 'DELETE' }, token)
      await openTrip(trip.id)
    } catch (error) {
      showError(error)
    }
  }

  async function copyInviteCode() {
    try {
      await navigator.clipboard.writeText(trip.inviteCode)
      setNotice('Invite code copied.')
    } catch {
      setNotice(`Share this invite code with your friends: ${trip.inviteCode}`)
    }
  }

  async function saveProfile(event) {
    event.preventDefault()
    setBusy(true)
    const form = new FormData(event.currentTarget)
    try {
      const data = await apiRequest('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: form.get('name'), email: form.get('email') }),
      }, token)
      localStorage.setItem('tripkhata-token', data.token)
      localStorage.setItem('tripkhata-user', JSON.stringify(data.user))
      setToken(data.token)
      setUser(data.user)
      setNotice('Your profile was updated.')
    } catch (error) {
      showError(error)
    } finally {
      setBusy(false)
    }
  }

  if (!token) {
    return <AuthPage busy={authBusy} notice={notice} onSubmit={handleAuth} onClearNotice={() => setNotice('')} />
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  const appData = {
    trip,
    trips,
    user,
    locationPermission,
    notice,
    dialog,
    busy,
    dismissNotice: () => setNotice(''),
    setDialog,
    selectTrip: openTrip,
    signOut: clearSession,
    copyInvite: copyInviteCode,
    createTrip,
    joinTrip,
    renameTrip,
    deleteTrip,
    addMember,
    saveExpense,
    deleteExpense,
    saveProfile,
  }

  return (
    <AppProvider value={appData}>
      {trip ? <TripDashboard /> : <WelcomePage />}
    </AppProvider>
  )
}
