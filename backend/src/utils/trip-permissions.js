import { HttpError } from './http-error.js'

export function assertTripCreator(trip, userId) {
  if (!trip || trip.createdBy == null || String(trip.createdBy) !== String(userId)) {
    throw new HttpError(403, 'Only the person who created this trip can manage it.')
  }
}
