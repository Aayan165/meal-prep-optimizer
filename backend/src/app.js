import express from 'express';
import pantryRoutes from './routes/pantryRoutes.js';
import recipeRoutes from './routes/recipeRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import alertsRoutes from './routes/alertsRoutes.js';
import mealHistoryRoutes from './routes/mealHistoryRoutes.js';
import summaryRoutes from './routes/summaryRoutes.js';
import { errorHandler, notFoundHandler } from './utils/errors.js';

const app = express();

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/pantry', pantryRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/meal-history', mealHistoryRoutes);
app.use('/api/summary', summaryRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
