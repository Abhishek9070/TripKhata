import { HttpError } from './http-error.js'

export function assertExpenseCreator(expense, userId) {
  if (String(expense.createdBy) !== String(userId)) {
    throw new HttpError(403, 'Only the person who created this expense can remove it.')
  }
}
