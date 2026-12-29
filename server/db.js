require('dotenv').config();
const { Pool } = require('pg');
if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL in server/.env');
const db = new Pool({ connectionString: process.env.DATABASE_URL });
module.exports = db;
