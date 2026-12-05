import test from 'node:test'
import assert from 'node:assert/strict'
import { parseExpenseInput } from '../src/utils/expense-input.js'
import { HttpError } from '../src/utils/http-error.js'
import { calculateShareAmount } from '../src/utils/expense-pricing.js'

test('adds the per-person extra charge to the regular portion total', () => {
  assert.equal(calculateShareAmount(0, 100, 10), 0)
  assert.equal(calculateShareAmount(1, 100, 10), 110)
  assert.equal(calculateShareAmount(2, 100, 10), 210)
  assert.equal(calculateShareAmount(3, 100, 10), 310)
  assert.equal(calculateShareAmount(2, 100), 200)
})

test('includes an extra charge only in the assigned member totals', () => {
  const amounts = [
    calculateShareAmount(1, 12.5, 3.25),
    calculateShareAmount(2, 12.5),
  ]

  assert.deepEqual(amounts, [15.75, 25])
  assert.equal(amounts.reduce((total, amount) => total + amount, 0), 40.75)
})

test('parses item price, portions, and a complete geo-tag', () => {
  const result = parseExpenseInput({
    title: '  Kachori  ',
    unitPrice: '12.50',
    shares: JSON.stringify([
      { memberId: 3, quantity: 2, extraCharge: '3.50' },
      { memberId: 4, quantity: 2, extraCharge: '2.25' },
    ]),
    latitude: '26.9124',
    longitude: '75.7873',
  })

  assert.equal(result.title, 'Kachori')
  assert.equal(result.unitPrice, 12.5)
  assert.deepEqual(result.shares, [
    { memberId: 3, quantity: 2, extraCharge: 3.5 },
    { memberId: 4, quantity: 2, extraCharge: 2.25 },
  ])
  assert.equal(result.latitude, 26.9124)
  assert.equal(result.longitude, 75.7873)
})

test('allows an omitted extra charge and rejects an invalid charge', () => {
  const shares = JSON.stringify([{ memberId: 3, quantity: 1 }])
  assert.deepEqual(parseExpenseInput({ title: 'Kachori', unitPrice: '12', shares }).shares[0].extraCharge, null)
  assert.throws(() => parseExpenseInput({
    title: 'Kachori',
    unitPrice: '12',
    shares: JSON.stringify([{ memberId: 3, quantity: 1, extraCharge: '0' }]),
  }), HttpError)
})

test('converts legacy extra-portion prices to a per-person charge', () => {
  const result = parseExpenseInput({
    title: 'Kachori',
    unitPrice: '12',
    extraUnitPrice: '3.50',
    shares: JSON.stringify([{ memberId: 3, quantity: 2 }]),
  })

  assert.equal(result.shares[0].extraCharge, 3.5)
})

test('rejects duplicate member shares and fractional portions', () => {
  assert.throws(() => parseExpenseInput({
    title: 'Chai',
    unitPrice: '10',
    shares: JSON.stringify([{ memberId: 3, quantity: 1 }, { memberId: 3, quantity: 2 }]),
  }), HttpError)

  assert.throws(() => parseExpenseInput({
    title: 'Chai',
    unitPrice: '10',
    shares: JSON.stringify([{ memberId: 3, quantity: 1.5 }]),
  }), HttpError)
})

test('rejects partial or out-of-range geo-tags', () => {
  const shares = JSON.stringify([{ memberId: 3, quantity: 1 }])
  assert.throws(() => parseExpenseInput({ title: 'Chai', unitPrice: '10', shares, latitude: '20' }), HttpError)
  assert.throws(() => parseExpenseInput({ title: 'Chai', unitPrice: '10', shares, latitude: '91', longitude: '20' }), HttpError)
})
