import { HttpError } from './http-error.js'

function parseShares(value) {
  try {
    return JSON.parse(value || '[]')
  } catch {
    throw new HttpError(400, 'Portions were not formatted correctly.')
  }
}

export function parseExpenseInput(body) {
  const title = String(body.title || '').trim()
  const unitPrice = Number(body.unitPrice)
  const shares = parseShares(body.shares)
  if (title.length < 1 || title.length > 100 || !Number.isFinite(unitPrice) || unitPrice <= 0 || unitPrice > 10000000) {
    throw new HttpError(400, 'Enter a food or drink name and a valid price per portion.')
  }
  if (!Array.isArray(shares) || !shares.length || shares.length > 100) {
    throw new HttpError(400, 'Select at least one portion for a trip member.')
  }

  const memberIds = new Set()
  for (const share of shares) {
    const memberId = Number(share.memberId)
    const quantity = Number(share.quantity)
    if (!Number.isSafeInteger(memberId) || memberId <= 0 || memberIds.has(memberId)
      || !Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
      throw new HttpError(400, 'One or more portion selections are invalid.')
    }
    memberIds.add(memberId)
  }
  if (!shares.some((share) => Number(share.quantity) > 0)) {
    throw new HttpError(400, 'Add at least one portion.')
  }

  const hasLatitude = body.latitude !== undefined && body.latitude !== ''
  const hasLongitude = body.longitude !== undefined && body.longitude !== ''
  const latitude = hasLatitude ? Number(body.latitude) : null
  const longitude = hasLongitude ? Number(body.longitude) : null
  if (hasLatitude !== hasLongitude
    || (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90))
    || (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) {
    throw new HttpError(400, 'The location coordinates are invalid.')
  }

  return { title, unitPrice, shares, latitude, longitude }
}
