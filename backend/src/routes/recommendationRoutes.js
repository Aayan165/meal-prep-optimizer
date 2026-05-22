import { Router } from 'express';
import { getRecipeRecommendations } from '../controllers/recommendationController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(getRecipeRecommendations));

export default router;
