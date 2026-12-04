import test from 'node:test'
import assert from 'node:assert/strict'
import { assertExpenseCreator } from '../src/utils/expense-permissions.js'
import { HttpError } from '../src/utils/http-error.js'

test('allows only the expense creator to edit or delete an expense', () => {
  assert.doesNotThrow(() => assertExpenseCreator({ createdBy: 12 }, '12'))
  assert.throws(() => assertExpenseCreator({ createdBy: 12 }, 15), (error) => {
    assert.ok(error instanceof HttpError)
    assert.equal(error.status, 403)
    return true
  })
  assert.throws(() => assertExpenseCreator({ createdBy: null }, 15), HttpError)
  assert.throws(() => assertExpenseCreator(null, 15), HttpError)
})
