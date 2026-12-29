const crypto = require('node:crypto');
const db = require('./db');

function fail(status, message) {
  const err = new Error(message);
  err.status = status;
  throw err;
}
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return salt + ':' + crypto.scryptSync(password, salt, 64).toString('hex');
}
function passwordMatches(password, stored) {
  if (typeof password !== 'string') return false;
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(password, salt, 64));
}
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  await db.query('INSERT INTO sessions(token_hash,user_id) VALUES($1,$2)', [hashToken(token),userId]);
  return token;
}
function publicUser(user) {
  const { password_hash, ...safeUser } = user;
  return safeUser;
}
async function auth(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) fail(401, 'Please log in.');
  const result = await db.query('SELECT users.* FROM users JOIN sessions ON users.id=sessions.user_id WHERE token_hash=$1 AND expires_at>now()', [hashToken(token)]);
  if (!result.rows.length) fail(401, 'Session expired. Log in again.');
  req.user = result.rows[0];
  req.tokenHash = hashToken(token);
  next();
}
function role(req, required) {
  if (req.user.role !== required) fail(403, 'This action requires an ' + required + ' account.');
}
async function eventFor(req, id, ownerOnly = false, client = db, lock = false) {
  const { rows } = await client.query('SELECT * FROM events WHERE id=$1' + (lock ? ' FOR UPDATE' : ''), [id]);
  const event = rows[0];
  if (!event || (event.status === 'draft' && event.organizerId !== req.user.id)) fail(404, 'Event not found.');
  if (ownerOnly && (req.user.role !== 'organizer' || event.organizerId !== req.user.id)) fail(403, 'Only the event owner can do this.');
  return event;
}
async function transaction(work) {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally { client.release(); }
}
function required(value, label, max = 500) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(400, label + ' is required (max ' + max + ' characters).');
  return value.trim();
}
function email(value) {
  const result = required(value, 'Email', 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) fail(400, 'Enter a valid email.');
  return result;
}
function password(value) {
  if (typeof value !== 'string' || value.length < 8 || value.length > 128) fail(400, 'Password must be 8–128 characters.');
  return value;
}
module.exports = { fail, hashPassword, passwordMatches, hashToken, createSession, publicUser, auth, role, eventFor, transaction, required, email, password };
