import { randomBytes } from 'node:crypto'
import { all, get, query } from '../db/pool.js'
import { withTransaction } from '../db/transaction.js'
import { asyncHandler } from '../utils/async-handler.js'
import { HttpError } from '../utils/http-error.js'
import { calculateShareAmount } from '../utils/expense-pricing.js'
import { assertTripCreator } from '../utils/trip-permissions.js'
import { removeExpensePhoto, resolveExpensePhotoUrls } from '../utils/upload-files.js'

export const listTrips = asyncHandler(async (req, res) => {
  const trips = await all(`
    SELECT t.id, t.name, t.invite_code AS "inviteCode", t.created_by AS "createdBy"
    FROM trips t JOIN members m ON m.trip_id = t.id
    WHERE m.user_id = $1 ORDER BY t.created_at DESC
  `, [req.user.id])
  res.json({ trips })
})

export const createTrip = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, 'Trip name must be between 2 and 80 characters.')
  }

  const trip = await withTransaction(async (client) => {
    let inviteCode
    do {
      inviteCode = randomBytes(4).toString('hex').slice(0, 7).toUpperCase()
    } while ((await client.query('SELECT 1 FROM trips WHERE invite_code = $1', [inviteCode])).rowCount)

    const result = await client.query(
      'INSERT INTO trips (name, invite_code, created_by) VALUES ($1, $2, $3) RETURNING id',
      [name, inviteCode, req.user.id],
    )
    await client.query(
      'INSERT INTO members (trip_id, user_id, name) VALUES ($1, $2, $3)',
      [result.rows[0].id, req.user.id, req.user.name],
    )
    return { id: result.rows[0].id }
  })

  res.status(201).json({ tripId: trip.id })
})

export const updateTrip = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2 || name.length > 80) {
    throw new HttpError(400, 'Trip name must be between 2 and 80 characters.')
  }

  const trip = await withTransaction(async (client) => {
    const existing = await client.query(
      'SELECT id, created_by AS "createdBy" FROM trips WHERE id = $1 FOR UPDATE',
      [req.params.tripId],
    )
    if (!existing.rows[0]) throw new HttpError(404, 'This trip no longer exists.')
    assertTripCreator(existing.rows[0], req.user.id)
    const updated = await client.query(
      'UPDATE trips SET name = $1 WHERE id = $2 RETURNING id, name, created_by AS "createdBy"',
      [name, req.params.tripId],
    )
    return updated.rows[0]
  })

  res.json({ trip })
})

export const deleteTrip = asyncHandler(async (req, res) => {
  const imageUrls = await withTransaction(async (client) => {
    const existing = await client.query(
      'SELECT id, created_by AS "createdBy" FROM trips WHERE id = $1 FOR UPDATE',
      [req.params.tripId],
    )
    if (!existing.rows[0]) throw new HttpError(404, 'This trip no longer exists.')
    assertTripCreator(existing.rows[0], req.user.id)
    const photos = await client.query(
      'SELECT image_url AS "imageUrl" FROM expenses WHERE trip_id = $1 AND image_url IS NOT NULL',
      [req.params.tripId],
    )
    await client.query('DELETE FROM trips WHERE id = $1', [req.params.tripId])
    return photos.rows.map((photo) => photo.imageUrl)
  })

  for (const imageUrl of imageUrls) {
    try {
      await removeExpensePhoto(imageUrl)
    } catch (error) {
      console.error('Could not remove a deleted trip expense photo:', error)
    }
  }
  res.json({ ok: true })
})

export const joinTrip = asyncHandler(async (req, res) => {
  const inviteCode = String(req.body.inviteCode || '').trim().toUpperCase()
  const name = String(req.body.name || '').trim()
  if (name.length < 2 || name.length > 60) {
    throw new HttpError(400, 'Your name must be between 2 and 60 characters.')
  }

  const result = await withTransaction(async (client) => {
    const trip = await client.query(
      'SELECT id FROM trips WHERE invite_code = $1 FOR UPDATE',
      [inviteCode],
    )
    if (!trip.rows[0]) throw new HttpError(404, 'That invite code was not found. Check with your trip leader.')

    const tripId = trip.rows[0].id
    const existing = await client.query(
      'SELECT id FROM members WHERE trip_id = $1 AND user_id = $2',
      [tripId, req.user.id],
    )
    if (existing.rows[0]) return { tripId, alreadyJoined: true }

    const namedMember = await client.query(
      'SELECT id FROM members WHERE trip_id = $1 AND user_id IS NULL AND lower(name) = lower($2) ORDER BY id LIMIT 1',
      [tripId, name],
    )
    if (namedMember.rows[0]) {
      await client.query('UPDATE members SET user_id = $1 WHERE id = $2', [req.user.id, namedMember.rows[0].id])
    } else {
      await client.query(
        'INSERT INTO members (trip_id, user_id, name) VALUES ($1, $2, $3)',
        [tripId, req.user.id, name],
      )
    }

    return { tripId, alreadyJoined: false }
  })

  res.status(result.alreadyJoined ? 200 : 201).json({ tripId: result.tripId })
})

export const getTrip = asyncHandler(async (req, res) => {
  const [trip, members, expenses] = await Promise.all([
    get(
      'SELECT id, name, invite_code AS "inviteCode", created_by AS "createdBy" FROM trips WHERE id = $1',
      [req.params.tripId],
    ),
    all(`
      SELECT m.id, m.name, m.user_id AS "userId",
        COALESCE(SUM(es.quantity), 0)::int AS portions
      FROM members m
      LEFT JOIN expense_shares es ON es.member_id = m.id
      LEFT JOIN expenses e ON e.id = es.expense_id
      WHERE m.trip_id = $1
      GROUP BY m.id, m.name, m.user_id, m.created_at
      ORDER BY m.created_at
    `, [req.params.tripId]),
    all(`
      SELECT id, title, unit_price::float8 AS "unitPrice",
        extra_unit_price::float8 AS "extraUnitPrice", image_url AS "imageUrl",
        latitude, longitude, created_by AS "createdBy", created_at AS "createdAt"
      FROM expenses WHERE trip_id = $1 ORDER BY created_at DESC, id DESC
    `, [req.params.tripId]),
  ])
  if (!trip) throw new HttpError(404, 'This trip no longer exists.')

  if (expenses.length) {
    const [shares, photoUrls] = await Promise.all([
      all(`
        SELECT es.expense_id AS "expenseId", es.member_id AS "memberId",
          m.name, es.quantity, es.extra_unit_price::float8 AS "extraUnitPrice"
        FROM expense_shares es
        JOIN members m ON m.id = es.member_id
        WHERE es.expense_id = ANY($1::bigint[])
        ORDER BY m.created_at
      `, [expenses.map((expense) => expense.id)]),
      resolveExpensePhotoUrls(expenses.map((expense) => expense.imageUrl)),
    ])
    expenses.forEach((expense, index) => {
      expense.imageUrl = photoUrls[index]
    })
    const sharesByExpense = new Map()
    const expensesById = new Map(expenses.map((expense) => [expense.id, expense]))
    const memberTotals = new Map()

    for (const share of shares) {
      const expense = expensesById.get(share.expenseId)
      share.amount = calculateShareAmount(
        share.quantity,
        expense.unitPrice,
        share.extraUnitPrice
          ?? (share.quantity > 1 ? expense.extraUnitPrice : null)
          ?? expense.unitPrice,
      )
      share.extraUnitPrice ??= share.quantity > 1 ? expense.extraUnitPrice : null
      memberTotals.set(share.memberId, (memberTotals.get(share.memberId) || 0) + share.amount)
      const current = sharesByExpense.get(share.expenseId) || []
      current.push(share)
      sharesByExpense.set(share.expenseId, current)
    }

    for (const expense of expenses) {
      expense.shares = sharesByExpense.get(expense.id) || []
      expense.totalQuantity = expense.shares.reduce((total, share) => total + share.quantity, 0)
      expense.total = expense.shares.reduce((total, share) => total + share.amount, 0)
    }
    for (const member of members) member.total = memberTotals.get(member.id) || 0
  } else {
    for (const expense of expenses) expense.shares = []
    for (const member of members) member.total = 0
  }

  res.json({ trip: { ...trip, members, expenses } })
})

export const addMember = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2 || name.length > 60) {
    throw new HttpError(400, 'Friend name must be between 2 and 60 characters.')
  }

  await query('INSERT INTO members (trip_id, name) VALUES ($1, $2)', [req.params.tripId, name])
  res.status(201).json({ ok: true })
})
