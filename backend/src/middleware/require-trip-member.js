import { get } from '../db/pool.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpError } from '../utils/http-error.js'

export const requireTripMember = asyncHandler(async (req, _res, next) => {
  const member = await get(
    'SELECT id FROM members WHERE trip_id = $1 AND user_id = $2',
    [req.params.tripId, req.user.id],
  )
  if (!member) throw new HttpError(403, 'You are not a member of this trip.')
  req.tripMember = member
  next()
})
