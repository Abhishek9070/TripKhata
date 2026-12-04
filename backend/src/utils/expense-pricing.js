export function calculateShareAmount(quantity, unitPrice, extraUnitPrice = unitPrice) {
  if (quantity <= 0) return 0

  const regularCents = Math.round(unitPrice * 100)
  const extraCents = Math.round(extraUnitPrice * 100)
  return (regularCents + (quantity - 1) * extraCents) / 100
}
