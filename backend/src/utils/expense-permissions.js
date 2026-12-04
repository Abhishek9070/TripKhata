import { HttpError } from './http-error.js'

export function assertExpenseCreator(expense, userId) {
  if (!expense || expense.createdBy == null || userId == null || String(expense.createdBy) !== String(userId)) {
    throw new HttpError(403, 'Only the person who created this expense can edit or remove it.')
  }
}
