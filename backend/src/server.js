import app from './app.js';
import { initializeDatabase } from './db/initDb.js';
import { close } from './db/database.js';
import { NODE_ENV, PORT } from './config/env.js';

async function startServer() {
  await initializeDatabase();

  const server = app.listen(PORT, () => {
    console.log(`Meal Prep Optimizer backend running on port ${PORT} (${NODE_ENV})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
