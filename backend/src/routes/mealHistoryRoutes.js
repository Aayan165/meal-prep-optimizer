import { Router } from 'express';
import { createMealHistoryEntry, deleteMealHistoryEntry, listMealHistory } from '../controllers/mealHistoryController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(listMealHistory));
router.post('/', asyncHandler(createMealHistoryEntry));
router.delete('/:id', asyncHandler(deleteMealHistoryEntry));

export default router;
