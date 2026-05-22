import { Router } from 'express';
import { createRecipe, deleteRecipe, listRecipes, suggestRecipe, updateRecipe } from '../controllers/recipeController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(listRecipes));
router.post('/suggest', asyncHandler(suggestRecipe));
router.post('/', asyncHandler(createRecipe));
router.put('/:id', asyncHandler(updateRecipe));
router.delete('/:id', asyncHandler(deleteRecipe));

export default router;
