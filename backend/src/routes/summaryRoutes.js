import { Router } from 'express';
import { getWeeklySummary } from '../controllers/summaryController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/weekly', asyncHandler(getWeeklySummary));

export default router;
