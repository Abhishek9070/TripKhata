import test from 'node:test'
import assert from 'node:assert/strict'
import { parseExpenseInput } from '../src/utils/expense-input.js'
import { HttpError } from '../src/utils/http-error.js'

test('parses item price, portions, and a complete geo-tag', () => {
  const result = parseExpenseInput({
    title: '  Kachori  ',
    unitPrice: '12.50',
    shares: JSON.stringify([{ memberId: 3, quantity: 2 }, { memberId: 4, quantity: 1 }]),
    latitude: '26.9124',
    longitude: '75.7873',
  })

  assert.equal(result.title, 'Kachori')
  assert.equal(result.unitPrice, 12.5)
  assert.deepEqual(result.shares, [{ memberId: 3, quantity: 2 }, { memberId: 4, quantity: 1 }])
  assert.equal(result.latitude, 26.9124)
  assert.equal(result.longitude, 75.7873)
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
