import fs from 'node:fs';
import path from 'node:path';
import sqlite3 from 'sqlite3';
import { DB_PATH } from '../config/env.js';

sqlite3.verbose();

const absoluteDbPath = path.isAbsolute(DB_PATH) ? DB_PATH : path.resolve(process.cwd(), DB_PATH);
const dbDirectory = path.dirname(absoluteDbPath);

if (!fs.existsSync(dbDirectory)) {
  fs.mkdirSync(dbDirectory, { recursive: true });
}

const database = new sqlite3.Database(absoluteDbPath);

export function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    database.run(sql, params, function onRun(error) {
      if (error) {
        reject(error);
        return;
      }
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

export function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    database.get(sql, params, (error, row) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(row);
    });
  });
}

export function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    database.all(sql, params, (error, rows) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(rows);
    });
  });
}

export function transaction(work) {
  return new Promise((resolve, reject) => {
    database.serialize(() => {
      database.run('BEGIN TRANSACTION');
      Promise.resolve()
        .then(work)
        .then((result) => {
          database.run('COMMIT', (commitError) => {
            if (commitError) {
              reject(commitError);
              return;
            }
            resolve(result);
          });
        })
        .catch((error) => {
          database.run('ROLLBACK', () => reject(error));
        });
    });
  });
}

export function close() {
  return new Promise((resolve, reject) => {
    database.close((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}
