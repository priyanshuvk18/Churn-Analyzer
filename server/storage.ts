import { runQuery, getOne, getAll } from "./db";

interface IStorage {
  getUser(id: number | string): Promise<any | undefined>;
  getUserByUsername(username: string): Promise<any | undefined>;
  createUser(user: { username: string; password: string; email?: string | null; firstName?: string | null; lastName?: string | null; profileImageUrl?: string | null; }): Promise<any>;
  createCustomer(customer: any, userId: string | number): Promise<any>;
  getCustomers(userId: string | number): Promise<any[]>;
  getCustomer(id: string | number, userId?: string | number): Promise<any | undefined>;
  getRecentPredictions(userId: string | number, limit?: number): Promise<any[]>;
  searchCustomers(userId: string | number, filters: { segment?: string; alertLevel?: string; minTenure?: number }): Promise<any[]>;
  createModel(model: any, userId: string | number): Promise<any>;
  getModels(userId: string | number): Promise<any[]>;
  getActiveModel(userId: string | number): Promise<any | undefined>;
  activateModel(id: string | number, userId: string | number): Promise<void>;
  getDashboardStats(userId: string | number): Promise<any>;
}

function mapUser(row: any) {
  if (!row) return undefined;
  return { ...row, id: row.id, _id: row.id };
}

function mapCustomer(row: any) {
  if (!row) return undefined;
  return { ...row, id: row.id, _id: row.id };
}

class DatabaseStorage implements IStorage {
  async getUser(id: number | string): Promise<any | undefined> {
    return mapUser(await getOne(`SELECT * FROM users WHERE id = ? LIMIT 1`, [Number(id)]).catch(() => undefined));
  }

  async getUserByUsername(username: string): Promise<any | undefined> {
    return mapUser(await getOne(`SELECT * FROM users WHERE username = ? LIMIT 1`, [username]).catch(() => undefined));
  }

  async createUser(user: any): Promise<any> {
    const now = new Date().toISOString();
    const result = await runQuery(
      `INSERT INTO users (username, password, email, firstName, lastName, profileImageUrl, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [user.username, user.password, user.email || null, user.firstName || null, user.lastName || null, user.profileImageUrl || null, now, now],
    );
    const id = (result as { insertId: number }).insertId;
    return { ...user, id, _id: id, createdAt: now, updatedAt: now };
  }

  async createCustomer(customer: any, userId: string | number): Promise<any> {
    const createdAt = new Date().toISOString();
    const result = await runQuery(
      `INSERT INTO customers (userId, gender, seniorCitizen, partner, dependents, tenure, phoneService, multipleLines, internetService, onlineSecurity, onlineBackup, deviceProtection, techSupport, streamingTV, streamingMovies, contract, paperlessBilling, paymentMethod, monthlyCharges, totalCharges, churn, prediction, predictionProbability, riskLevel, segment, churnCost, alertLevel, age, income, \`usage\`, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(userId),
        customer.gender || null,
        customer.seniorCitizen ?? null,
        customer.partner || null,
        customer.dependents || null,
        customer.tenure ?? null,
        customer.phoneService || null,
        customer.multipleLines || null,
        customer.internetService || null,
        customer.onlineSecurity || null,
        customer.onlineBackup || null,
        customer.deviceProtection || null,
        customer.techSupport || null,
        customer.streamingTV || null,
        customer.streamingMovies || null,
        customer.contract || null,
        customer.paperlessBilling || null,
        customer.paymentMethod || null,
        customer.monthlyCharges ?? null,
        customer.totalCharges ?? null,
        customer.churn ? 1 : 0,
        customer.prediction ? 1 : 0,
        customer.predictionProbability ?? null,
        customer.riskLevel || null,
        customer.segment || null,
        customer.churnCost ?? null,
        customer.alertLevel || null,
        customer.age ?? null,
        customer.income ?? null,
        customer.usage ?? null,
        createdAt,
      ],
    );
    const id = (result as { insertId: number }).insertId;
    return { ...customer, id, _id: id, userId: Number(userId), createdAt };
  }

  async getCustomers(userId: string | number): Promise<any[]> {
    const rows = await getAll(`SELECT * FROM customers WHERE userId = ? ORDER BY createdAt DESC`, [Number(userId)]).catch(() => []);
    return rows.map(mapCustomer);
  }

  async getCustomer(id: string | number, userId?: string | number): Promise<any | undefined> {
    if (userId !== undefined && userId !== null) {
      return mapCustomer(await getOne(`SELECT * FROM customers WHERE id = ? AND userId = ? LIMIT 1`, [Number(id), Number(userId)]).catch(() => undefined));
    }
    return mapCustomer(await getOne(`SELECT * FROM customers WHERE id = ? LIMIT 1`, [Number(id)]).catch(() => undefined));
  }

  async getRecentPredictions(userId: string | number, limit = 5): Promise<any[]> {
    const rows = await getAll(`SELECT * FROM customers WHERE userId = ? AND prediction IS NOT NULL ORDER BY createdAt DESC LIMIT ?`, [Number(userId), limit]).catch(() => []);
    return rows.map(mapCustomer);
  }

  async searchCustomers(userId: string | number, filters: any): Promise<any[]> {
    const conditions: string[] = ["userId = ?"];
    const params: any[] = [Number(userId)];
    if (filters.segment) { conditions.push("segment = ?"); params.push(filters.segment); }
    if (filters.alertLevel) { conditions.push("alertLevel = ?"); params.push(filters.alertLevel); }
    if (filters.minTenure) { conditions.push("tenure >= ?"); params.push(filters.minTenure); }
    const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const rows = await getAll(`SELECT * FROM customers ${where} ORDER BY createdAt DESC`, params).catch(() => []);
    return rows.map(mapCustomer);
  }

  async createModel(model: any, userId: string | number): Promise<any> {
    const now = new Date().toISOString();
    const features = model.features ? JSON.stringify(model.features) : null;
    const result = await runQuery(
      `INSERT INTO models (userId, name, type, accuracy, \`precision\`, recall, f1Score, features, filePath, isActive, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [Number(userId), model.name, model.type, model.accuracy ?? null, model.precision ?? null, model.recall ?? null, model.f1Score ?? null, features, model.filePath, model.isActive ? 1 : 0, now],
    );
    const id = (result as { insertId: number }).insertId;
    return { ...model, id, _id: id, userId: Number(userId), createdAt: now, features: model.features || [] };
  }

  async getModel(id: string | number, userId: string | number): Promise<any | undefined> {
    const row = await getOne(
      `SELECT * FROM models WHERE id = ? AND userId = ? LIMIT 1`,
      [Number(id), Number(userId)]
    ).catch(() => undefined);
    if (!row) return undefined;
    try {
      return { ...row, id: row.id, _id: row.id, features: row.features ? JSON.parse(row.features) : [] };
    } catch {
      return { ...row, id: row.id, _id: row.id, features: [] };
    }
  }

  async getModels(userId: string | number): Promise<any[]> {
    const rows = await getAll(`SELECT * FROM models WHERE userId = ? ORDER BY createdAt DESC`, [Number(userId)]).catch(() => []);
    return rows.map((row: any) => {
      let features: any[] = [];
      try { features = row.features ? JSON.parse(row.features) : []; } catch { features = []; }
      return { ...row, id: row.id, _id: row.id, features };
    });
  }

  async getActiveModel(userId: string | number): Promise<any | undefined> {
    const row = await getOne(`SELECT * FROM models WHERE userId = ? AND isActive = 1 ORDER BY createdAt DESC LIMIT 1`, [Number(userId)]).catch(() => undefined);
    if (!row) return undefined;
    let features: any[] = [];
    try { features = row.features ? JSON.parse(row.features) : []; } catch { features = []; }
    return { ...row, id: row.id, _id: row.id, features };
  }

  async activateModel(id: string | number, userId: string | number): Promise<void> {
    await runQuery(`UPDATE models SET isActive = 0 WHERE userId = ?`, [Number(userId)]);
    await runQuery(`UPDATE models SET isActive = 1 WHERE id = ? AND userId = ?`, [Number(id), Number(userId)]);
  }

  async getDashboardStats(userId: string | number): Promise<any> {
    const allCustomers = await this.getCustomers(userId);
    const totalCustomers = allCustomers.length;
    const churned = allCustomers.filter((c: any) => c.prediction === 1 || c.prediction === true);
    const predictedCustomers = allCustomers.filter(
      (c: any) => c.predictionProbability !== null &&
        c.predictionProbability !== undefined
    );
    const churnRate = predictedCustomers.length > 0
      ? (churned.filter((c: any) =>
          c.predictionProbability !== null &&
          c.predictionProbability !== undefined
        ).length / predictedCustomers.length) * 100
      : 0;
    const highRisk = allCustomers.filter((c: any) => c.riskLevel === "High");
    const revenueAtRisk = highRisk.reduce((sum: number, c: any) => sum + (Number(c.monthlyCharges) || 0), 0);
    const totalChurnCost = allCustomers.reduce((sum: number, c: any) => sum + (Number(c.churnCost) || 0), 0);
    const segmentMap = new Map<string, number>();
    allCustomers.forEach((c: any) => { if (c.segment) segmentMap.set(c.segment, (segmentMap.get(c.segment) || 0) + 1); });
    const segments = Array.from(segmentMap.entries()).map(([name, value]) => ({ name, value }));
    return {
      totalCustomers,
      churnRate,
      highRiskCount: highRisk.length,
      revenueAtRisk,
      totalChurnCost,
      segments,
      recentPredictions: allCustomers.filter((c: any) => c.prediction !== null && c.prediction !== undefined).sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 10),
    };
  }
}

export const storage = new DatabaseStorage();
