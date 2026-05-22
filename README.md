# Meal Prep Optimizer

Meal Prep Optimizer is a small full-stack app for managing pantry ingredients, storing recipes, recommending meals based on what is already available, and tracking basic weekly nutrition.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: SQLite
- Language: JavaScript

## Features

- Pantry CRUD: add, edit, delete, and filter pantry items by category
- Recipe CRUD: add, edit, delete, and search recipes by name
- Recommendation engine: ranks recipes by pantry match and ingredients close to expiry
- Expiry alerts: highlights items expiring within 1 day and 3 days
- Weekly nutrition summary: aggregates logged meal history for calories, protein, carbs, and fats
- Local persistence: data is stored in SQLite and survives app restarts

## Project Structure

- `backend/` Express API, SQLite setup, controllers, routes, and validation
- `frontend/` React UI, pages, reusable components, and API service helpers

## Setup

1. Install Node.js 18 or newer.
2. From the project root, install dependencies:

   ```bash
   npm install
   ```

3. Create backend and frontend env files from the examples:

   ```bash
   copy backend\.env.example backend\.env
   copy frontend\.env.example frontend\.env
   ```

4. Start both apps in development mode:

   ```bash
   npm run dev
   ```

5. Open the app in your browser:
   - Frontend: http://localhost:5173
   - Backend health check: http://localhost:3001/api/health

## Useful Scripts

- `npm run dev` starts backend and frontend together
- `npm run build` builds both packages
- `npm run start` starts the backend server

## Notes

- The backend initializes the SQLite schema automatically on startup.
- Seed data is added only when the database tables are empty.
- The frontend uses a Vite dev-server proxy so API calls stay simple during development.
