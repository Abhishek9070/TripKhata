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
  const legacyExtraUnitPrice = body.extraUnitPrice == null || body.extraUnitPrice === '' ? null : Number(body.extraUnitPrice)
  const shares = parseShares(body.shares)
  if (title.length < 1 || title.length > 100 || !Number.isFinite(unitPrice) || unitPrice <= 0 || unitPrice > 10000000) {
    throw new HttpError(400, 'Enter a food or drink name and a valid price per portion.')
  }
  if (legacyExtraUnitPrice !== null
    && (!Number.isFinite(legacyExtraUnitPrice) || legacyExtraUnitPrice <= 0 || legacyExtraUnitPrice > unitPrice)) {
    throw new HttpError(400, 'The extra portion price must be positive and no more than the regular portion price.')
  }
  if (!Array.isArray(shares) || !shares.length || shares.length > 100) {
    throw new HttpError(400, 'Select at least one portion for a trip member.')
  }

  const memberIds = new Set()
  const parsedShares = shares.map((share) => {
    if (!share || typeof share !== 'object' || Array.isArray(share)) {
      throw new HttpError(400, 'One or more portion selections are invalid.')
    }
    const memberId = Number(share.memberId)
    const quantity = Number(share.quantity)
    const rawLegacyExtraUnitPrice = Object.hasOwn(share, 'extraUnitPrice')
      ? share.extraUnitPrice
      : legacyExtraUnitPrice
    const legacyExtraUnitPriceForShare = rawLegacyExtraUnitPrice == null || rawLegacyExtraUnitPrice === ''
      ? null
      : Number(rawLegacyExtraUnitPrice)
    const rawExtraCharge = Object.hasOwn(share, 'extraCharge') ? share.extraCharge : null
    const enteredExtraCharge = rawExtraCharge == null || rawExtraCharge === '' ? null : Number(rawExtraCharge)
    if (!Number.isSafeInteger(memberId) || memberId <= 0 || memberIds.has(memberId)
      || !Number.isInteger(quantity) || quantity < 0 || quantity > 999) {
      throw new HttpError(400, 'One or more portion selections are invalid.')
    }
    if (legacyExtraUnitPriceForShare !== null
      && (!Number.isFinite(legacyExtraUnitPriceForShare)
        || legacyExtraUnitPriceForShare <= 0
        || legacyExtraUnitPriceForShare > unitPrice)) {
      throw new HttpError(400, 'Each extra portion price must be positive and no more than the regular portion price.')
    }
    if (enteredExtraCharge !== null
      && (!Number.isFinite(enteredExtraCharge) || enteredExtraCharge <= 0 || enteredExtraCharge > 10000000)) {
      throw new HttpError(400, 'Each extra charge must be positive and no more than 10000000.')
    }
    const extraCharge = enteredExtraCharge
      ?? (legacyExtraUnitPriceForShare && quantity > 1
        ? Math.round((quantity - 1) * legacyExtraUnitPriceForShare * 100) / 100
        : null)
    memberIds.add(memberId)
    return { memberId, quantity, extraCharge }
  })
  if (!parsedShares.some((share) => share.quantity > 0)) {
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

  return { title, unitPrice, shares: parsedShares, latitude, longitude }
}
