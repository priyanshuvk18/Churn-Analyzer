import { readFileSync } from "fs";
import { createPool, type Pool, type PoolOptions } from "mysql2/promise";

let dbInstance: Pool | null = null;

function resolveMysqlSsl(): PoolOptions["ssl"] | undefined {
  const caEnv = process.env.MYSQL_SSL_CA?.trim();
  const rejectUnauthorized =
    process.env.MYSQL_SSL_REJECT_UNAUTHORIZED?.trim().toLowerCase() !== "false";

  if (caEnv) {
    const ca = caEnv.includes("-----BEGIN") ? caEnv : readFileSync(caEnv);
    return { ca, rejectUnauthorized };
  }

  if (process.env.MYSQL_SSL?.trim().toLowerCase() === "true") {
    return { rejectUnauthorized };
  }

  return undefined;
}

export async function connectDB() {
  if (dbInstance) return dbInstance;

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set to a MySQL connection string.");
  }

  const parsedUrl = new URL(databaseUrl);
  if (parsedUrl.protocol !== "mysql:") {
    throw new Error("DATABASE_URL must use the mysql:// protocol.");
  }

  const ssl = resolveMysqlSsl();
  const poolOptions: PoolOptions = {
    host: parsedUrl.hostname,
    port: Number(parsedUrl.port || 3306),
    user: decodeURIComponent(parsedUrl.username),
    password: decodeURIComponent(parsedUrl.password),
    database: decodeURIComponent(parsedUrl.pathname.slice(1)),
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    allowPublicKeyRetrieval:
      process.env.NODE_ENV !== "production" &&
      process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL === "true" &&
      ["localhost", "127.0.0.1", "::1"].includes(parsedUrl.hostname),
    ssl,
  };
  console.log("[DB]", {
    host: poolOptions.host,
    port: poolOptions.port,
    nodeEnv: process.env.NODE_ENV || "development",
    sslEnabled: Boolean(poolOptions.ssl),
  });
  const pool = createPool(poolOptions);
  try {
    await pool.query("SELECT 1");

    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE,
        firstName VARCHAR(255),
        lastName VARCHAR(255),
        profileImageUrl TEXT,
        createdAt VARCHAR(30) NOT NULL,
        updatedAt VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS customers (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        gender VARCHAR(255),
        seniorCitizen TINYINT,
        partner VARCHAR(255),
        dependents VARCHAR(255),
        tenure INT,
        phoneService VARCHAR(255),
        multipleLines VARCHAR(255),
        internetService VARCHAR(255),
        onlineSecurity VARCHAR(255),
        onlineBackup VARCHAR(255),
        deviceProtection VARCHAR(255),
        techSupport VARCHAR(255),
        streamingTV VARCHAR(255),
        streamingMovies VARCHAR(255),
        contract VARCHAR(255),
        paperlessBilling VARCHAR(255),
        paymentMethod VARCHAR(255),
        monthlyCharges DOUBLE,
        totalCharges DOUBLE,
        churn TINYINT,
        prediction TINYINT,
        predictionProbability DOUBLE,
        riskLevel VARCHAR(255),
        segment VARCHAR(255),
        churnCost DOUBLE,
        alertLevel VARCHAR(255),
        age INT,
        income DOUBLE,
        \`usage\` DOUBLE,
        createdAt VARCHAR(30) NOT NULL,
        CONSTRAINT fk_customers_user FOREIGN KEY (userId) REFERENCES users(id)
      ) ENGINE=InnoDB
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS models (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        userId INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(255) NOT NULL,
        accuracy DOUBLE,
        \`precision\` DOUBLE,
        recall DOUBLE,
        f1Score DOUBLE,
        features TEXT,
        filePath TEXT NOT NULL,
        isActive TINYINT DEFAULT 0,
        createdAt VARCHAR(30) NOT NULL,
        CONSTRAINT fk_models_user FOREIGN KEY (userId) REFERENCES users(id)
      ) ENGINE=InnoDB
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        sid VARCHAR(128) NOT NULL PRIMARY KEY,
        sess MEDIUMTEXT NOT NULL,
        expires BIGINT NOT NULL,
        INDEX idx_sessions_expires (expires)
      ) ENGINE=InnoDB
    `);

    dbInstance = pool;
    return dbInstance;
  } catch (error) {
    await pool.end();
    throw error;
  }
}

export function getDb() {
  if (!dbInstance) throw new Error("MySQL database not initialized. Call connectDB() first.");
  return dbInstance;
}

export async function runQuery(sql: string, params: any[] = []) {
  const [result] = await getDb().execute(sql, params);
  return result;
}

export async function getOne<T = any>(sql: string, params: any[] = []) {
  const [rows] = await getDb().execute(sql, params);
  return (rows as T[])[0];
}

export async function getAll<T = any>(sql: string, params: any[] = []) {
  const [rows] = await getDb().execute(sql, params);
  return rows as T[];
}

export const db = { connect: connectDB, getDb, runQuery, getOne, getAll };
export let connectionState = false;

export async function checkConnected() {
  if (!dbInstance) return false;
  await dbInstance.query("SELECT 1");
  return true;
}

export async function closeDB() {
  if (dbInstance) {
    const pool = dbInstance;
    dbInstance = null;
    await pool.end();
  }
}
