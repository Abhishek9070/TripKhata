import { Router } from 'express'
import { deleteExpense, saveExpense } from '../controllers/expense-controller.js'
import { authenticate } from '../middleware/authenticate.js'
import { requireTripMember } from '../middleware/require-trip-member.js'
import { uploadPhoto } from '../middleware/upload.js'

const router = Router({ mergeParams: true })

router.use(authenticate, requireTripMember)
router.post('/', uploadPhoto.single('photo'), saveExpense)
router.patch('/:expenseId', uploadPhoto.single('photo'), saveExpense)
router.delete('/:expenseId', deleteExpense)

export default router
