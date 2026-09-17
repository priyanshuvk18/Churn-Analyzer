import sqlite3 from "sqlite3";
import fs from "fs";
import path from "path";

const databasePath = process.env.SQLITE_DB_PATH || path.join(process.cwd(), "data", "churn.db");
let dbInstance: sqlite3.Database | null = null;

function promisifyRun(db: sqlite3.Database, sql: string, params: any[] = []) {
  return new Promise<sqlite3.RunResult>((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function promisifyGet<T = any>(db: sqlite3.Database, sql: string, params: any[] = []) {
  return new Promise<T>((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row as T);
    });
  });
}

function promisifyAll<T = any>(db: sqlite3.Database, sql: string, params: any[] = []) {
  return new Promise<T[]>((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows as T[]);
    });
  });
}

export async function connectDB() {
  if (dbInstance) return dbInstance;

  const folder = path.dirname(databasePath);
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder, { recursive: true });
  }

  dbInstance = new sqlite3.Database(databasePath, (err) => {
    if (err) {
      console.error("❌ SQLite connection failed:", err);
      throw err;
    }
  });

  await promisifyRun(dbInstance, `PRAGMA foreign_keys = ON;`);

  await promisifyRun(dbInstance, `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      email TEXT UNIQUE,
      firstName TEXT,
      lastName TEXT,
      profileImageUrl TEXT,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  await promisifyRun(dbInstance, `
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      gender TEXT,
      seniorCitizen INTEGER,
      partner TEXT,
      dependents TEXT,
      tenure INTEGER,
      phoneService TEXT,
      multipleLines TEXT,
      internetService TEXT,
      onlineSecurity TEXT,
      onlineBackup TEXT,
      deviceProtection TEXT,
      techSupport TEXT,
      streamingTV TEXT,
      streamingMovies TEXT,
      contract TEXT,
      paperlessBilling TEXT,
      paymentMethod TEXT,
      monthlyCharges REAL,
      totalCharges REAL,
      churn INTEGER,
      prediction INTEGER,
      predictionProbability REAL,
      riskLevel TEXT,
      segment TEXT,
      churnCost REAL,
      alertLevel TEXT,
      age INTEGER,
      income REAL,
      usage REAL,
      createdAt TEXT NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id)
    );
  `);

  await promisifyRun(dbInstance, `
    CREATE TABLE IF NOT EXISTS models (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      accuracy REAL,
      precision REAL,
      recall REAL,
      f1Score REAL,
      features TEXT,
      filePath TEXT NOT NULL,
      isActive INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL,
      FOREIGN KEY(userId) REFERENCES users(id)
    );
  `);

  return dbInstance;
}

export function getDb() {
  if (!dbInstance) throw new Error("SQLite database not initialized. Call connectDB() first.");
  return dbInstance;
}

export async function runQuery(sql: string, params: any[] = []) {
  const db = getDb();
  return promisifyRun(db, sql, params);
}

export async function getOne<T = any>(sql: string, params: any[] = []) {
  const db = getDb();
  return promisifyGet<T>(db, sql, params);
}

export async function getAll<T = any>(sql: string, params: any[] = []) {
  const db = getDb();
  return promisifyAll<T>(db, sql, params);
}

export const db = { connect: connectDB, getDb, runQuery, getOne, getAll };
export let connectionState = false;

export async function checkConnected() {
  if (!dbInstance) return false;
  return true;
}

export function closeDB() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

