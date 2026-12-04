import test from 'node:test'
import assert from 'node:assert/strict'
import { assertTripCreator } from '../src/utils/trip-permissions.js'
import { HttpError } from '../src/utils/http-error.js'

test('allows only the trip creator to manage a trip', () => {
  assert.doesNotThrow(() => assertTripCreator({ createdBy: 12 }, '12'))
  assert.throws(() => assertTripCreator({ createdBy: 12 }, 15), (error) => {
    assert.ok(error instanceof HttpError)
    assert.equal(error.status, 403)
    return true
  })
  assert.throws(() => assertTripCreator({ createdBy: null }, 15), HttpError)
  assert.throws(() => assertTripCreator(null, 15), HttpError)
})
