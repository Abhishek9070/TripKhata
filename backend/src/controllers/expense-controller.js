import { all, query } from '../db/pool.js'
import { withTransaction } from '../db/transaction.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpError } from '../utils/http-error.js'
import { parseExpenseInput } from '../utils/expense-input.js'
import { assertExpenseCreator } from '../utils/expense-permissions.js'
import { removeExpensePhoto, uploadExpensePhoto } from '../utils/upload-files.js'

async function validateExpense(req) {
  const data = parseExpenseInput(req.body)
  const members = await all('SELECT id FROM members WHERE trip_id = $1', [req.params.tripId])
  const allowedIds = new Set(members.map((member) => member.id))
  for (const share of data.shares) {
    if (!allowedIds.has(Number(share.memberId))) {
      throw new HttpError(400, 'One or more portion selections are invalid.')
    }
  }

  return data
}

export const saveExpense = asyncHandler(async (req, res) => {
  const data = await validateExpense(req)
  const imageUrl = req.file ? await uploadExpensePhoto(req.file) : null
  let previousImageUrl = null
  let expenseId
  try {
    expenseId = await withTransaction(async (client) => {
      let id
      if (req.method === 'POST') {
        const result = await client.query(`
          INSERT INTO expenses (trip_id, created_by, title, unit_price, extra_unit_price, image_url, latitude, longitude)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id
        `, [
          req.params.tripId,
          req.user.id,
          data.title,
          data.unitPrice,
          data.extraUnitPrice,
          imageUrl,
          data.latitude,
          data.longitude,
        ])
        id = result.rows[0].id
      } else {
        const existing = await client.query(
          'SELECT id, image_url AS "imageUrl", created_by AS "createdBy" FROM expenses WHERE id = $1 AND trip_id = $2 FOR UPDATE',
          [req.params.expenseId, req.params.tripId],
        )
        if (!existing.rows[0]) throw new HttpError(404, 'This expense no longer exists.')
        assertExpenseCreator(existing.rows[0], req.user.id)

        id = existing.rows[0].id
        previousImageUrl = req.file ? existing.rows[0].imageUrl : null
        await client.query(`
          UPDATE expenses
          SET title = $1, unit_price = $2, extra_unit_price = $3, image_url = $4,
            latitude = $5, longitude = $6
          WHERE id = $7
        `, [
          data.title,
          data.unitPrice,
          data.extraUnitPrice,
          imageUrl || existing.rows[0].imageUrl,
          data.latitude,
          data.longitude,
          id,
        ])
        await client.query('DELETE FROM expense_shares WHERE expense_id = $1', [id])
      }

      for (const share of data.shares) {
        if (Number(share.quantity) > 0) {
          await client.query(
            `INSERT INTO expense_shares (expense_id, member_id, quantity, extra_unit_price)
             VALUES ($1, $2, $3, $4)`,
            [id, Number(share.memberId), Number(share.quantity), share.extraUnitPrice],
          )
        }
      }
      return id
    })
  } catch (error) {
    if (imageUrl) {
      await removeExpensePhoto(imageUrl).catch((cleanupError) => {
        console.error('Could not remove photo after the expense save failed:', cleanupError)
      })
    }
    throw error
  }

  if (previousImageUrl) {
    await removeExpensePhoto(previousImageUrl).catch((error) => {
      console.error('Could not remove replaced expense photo:', error)
    })
  }
  res.status(req.method === 'POST' ? 201 : 200).json({ expenseId })
})

export const deleteExpense = asyncHandler(async (req, res) => {
  let imageUrl
  const deleted = await withTransaction(async (client) => {
    const existing = await client.query(
      'SELECT image_url AS "imageUrl", created_by AS "createdBy" FROM expenses WHERE id = $1 AND trip_id = $2 FOR UPDATE',
      [req.params.expenseId, req.params.tripId],
    )
    if (!existing.rows[0]) throw new HttpError(404, 'This expense no longer exists.')
    assertExpenseCreator(existing.rows[0], req.user.id)
    imageUrl = existing.rows[0].imageUrl
    await client.query('DELETE FROM expenses WHERE id = $1', [req.params.expenseId])
    return true
  })

  if (deleted && imageUrl) {
    await removeExpensePhoto(imageUrl).catch((error) => {
      console.error('Could not remove deleted expense photo:', error)
    })
  }
  res.json({ ok: true })
})
