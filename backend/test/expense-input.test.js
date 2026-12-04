import test from 'node:test'
import assert from 'node:assert/strict'
import { parseExpenseInput } from '../src/utils/expense-input.js'
import { HttpError } from '../src/utils/http-error.js'
import { calculateShareAmount } from '../src/utils/expense-pricing.js'

test('charges only additional portions at the extra portion price', () => {
  assert.equal(calculateShareAmount(0, 100, 10), 0)
  assert.equal(calculateShareAmount(1, 100, 10), 100)
  assert.equal(calculateShareAmount(2, 100, 10), 110)
  assert.equal(calculateShareAmount(3, 100, 10), 120)
  assert.equal(calculateShareAmount(2, 100), 200)
})

test('parses item price, portions, and a complete geo-tag', () => {
  const result = parseExpenseInput({
    title: '  Kachori  ',
    unitPrice: '12.50',
    shares: JSON.stringify([
      { memberId: 3, quantity: 2, extraUnitPrice: '3.50' },
      { memberId: 4, quantity: 2, extraUnitPrice: '2.25' },
    ]),
    latitude: '26.9124',
    longitude: '75.7873',
  })

  assert.equal(result.title, 'Kachori')
  assert.equal(result.unitPrice, 12.5)
  assert.equal(result.extraUnitPrice, null)
  assert.deepEqual(result.shares, [
    { memberId: 3, quantity: 2, extraUnitPrice: 3.5 },
    { memberId: 4, quantity: 2, extraUnitPrice: 2.25 },
  ])
  assert.equal(result.latitude, 26.9124)
  assert.equal(result.longitude, 75.7873)
})

test('allows an omitted per-person extra price and rejects a price above the regular portion', () => {
  const shares = JSON.stringify([{ memberId: 3, quantity: 1 }])
  assert.equal(parseExpenseInput({ title: 'Kachori', unitPrice: '12', shares }).extraUnitPrice, null)
  assert.throws(() => parseExpenseInput({
    title: 'Kachori',
    unitPrice: '12',
    shares: JSON.stringify([{ memberId: 3, quantity: 2, extraUnitPrice: '12.01' }]),
  }), HttpError)
})

test('supports the legacy shared extra price when no per-person price is supplied', () => {
  const result = parseExpenseInput({
    title: 'Kachori',
    unitPrice: '12',
    extraUnitPrice: '3.50',
    shares: JSON.stringify([{ memberId: 3, quantity: 2 }]),
  })

  assert.equal(result.shares[0].extraUnitPrice, 3.5)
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
