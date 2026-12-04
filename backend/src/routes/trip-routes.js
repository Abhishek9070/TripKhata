import { Router } from 'express'
import { addMember, createTrip, deleteTrip, getTrip, joinTrip, listTrips, updateTrip } from '../controllers/trip-controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireTripMember } from '../middleware/require-trip-member.js'

const router = Router()

router.use(authenticate)
router.get('/', listTrips)
router.post('/', createTrip)
router.post('/join', joinTrip)
router.get('/:tripId', requireTripMember, getTrip)
router.patch('/:tripId', requireTripMember, updateTrip)
router.delete('/:tripId', requireTripMember, deleteTrip)
router.post('/:tripId/members', requireTripMember, addMember)

export default router
