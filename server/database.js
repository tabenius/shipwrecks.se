/**
 * PostgreSQL Database Connection and Query Module
 *
 * Manages connection pool and provides database query functions.
 */

import pg from 'pg';
const { Pool } = pg;

// Parse DATABASE_URL or construct from individual components
function getDatabaseConfig() {
  if (process.env.DATABASE_URL) {
    return {
      connectionString: process.env.DATABASE_URL,
      ssl: false /*process.env.NODE_ENV === 'production' ? {
        rejectUnauthorized: false
      } : false*/
    };
  }

  return {
    user: process.env.POSTGRES_USER || 'shipwrecks',
    password: process.env.POSTGRES_PASSWORD || 'shipwrecks_dev_password',
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'shipwrecks',
    ssl: process.env.NODE_ENV === 'production' ? {
      rejectUnauthorized: false
    } : false
  };
}

// Create connection pool
const pool = new Pool(getDatabaseConfig());

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected database error:', err);
});

// Test connection on startup
async function testConnection() {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('✓ Database connected successfully at:', result.rows[0].now);
    client.release();
    return true;
  } catch (err) {
    console.error('✗ Database connection failed:', err.message);
    return false;
  }
}

/**
 * Execute a query with parameters
 * @param {string} text - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise<Object>} Query result
 */
export async function query(text, params = []) {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;

    if (process.env.DEBUG === 'true') {
      console.log('Query executed:', { text, duration, rows: result.rowCount });
    }

    return result;
  } catch (err) {
    console.error('Query error:', err.message);
    console.error('Query:', text);
    console.error('Params:', params);
    throw err;
  }
}

/**
 * Get a client from the pool for transactions
 * @returns {Promise<Client>} Database client
 */
export async function getClient() {
  return await pool.connect();
}

/**
 * Close the connection pool (for graceful shutdown)
 */
export async function closePool() {
  await pool.end();
  console.log('Database pool closed');
}

// Initialize database connection on module load
testConnection();

export default {
  query,
  getClient,
  closePool,
  pool
};
