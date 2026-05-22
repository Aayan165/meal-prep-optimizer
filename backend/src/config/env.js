import dotenv from 'dotenv';

dotenv.config();

export const PORT = Number(process.env.PORT || 3001);
export const DB_PATH = process.env.DB_PATH || './data/meal-prep.db';
export const NODE_ENV = process.env.NODE_ENV || 'development';
