export function calculateShareAmount(quantity, unitPrice, extraCharge = 0) {
  if (quantity <= 0) return 0

  const regularCents = Math.round(unitPrice * 100)
  const extraCents = Math.round(extraCharge * 100)
  return (quantity * regularCents + extraCents) / 100
}
