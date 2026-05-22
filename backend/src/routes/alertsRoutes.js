import { Router } from 'express';
import { getExpiryAlerts } from '../controllers/alertsController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();

router.get('/', asyncHandler(getExpiryAlerts));

export default router;
