import { Pool } from "pg";

// Tek bir bağlantı havuzu; geliştirme sırasında hot reload'da yeniden oluşmasın diye global'de tutulur.
const globalForPg = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") globalForPg.pgPool = pool;
