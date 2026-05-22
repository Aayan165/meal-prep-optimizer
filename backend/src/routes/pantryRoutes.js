import { Router } from 'express';
import { createPantryItem, deletePantryItem, listPantryItems, updatePantryItem } from '../controllers/pantryController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(listPantryItems));
router.post('/', asyncHandler(createPantryItem));
router.put('/:id', asyncHandler(updatePantryItem));
router.delete('/:id', asyncHandler(deletePantryItem));

export default router;
