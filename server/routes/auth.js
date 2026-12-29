const express = require('express');
const { randomUUID } = require('node:crypto');
const db = require('../db');
const { auth, fail, hashPassword, passwordMatches, createSession, publicUser, required, email, password, transaction } = require('../helpers');
const router = express.Router();

router.post('/register', async (req,res) => {
  const { role } = req.body;
  if (!['attendee','organizer'].includes(role)) fail(400,'Select a valid role.');
  const { rows } = await db.query('INSERT INTO users(id,name,email,password_hash,role) VALUES($1,$2,$3,$4,$5) RETURNING *',
    [randomUUID(),required(req.body.name,'Name',100),email(req.body.email),hashPassword(password(req.body.password)),role]);
  res.status(201).json({ user: publicUser(rows[0]), token: await createSession(rows[0].id) });
});
router.post('/login', async (req,res) => {
  const { rows } = await db.query('SELECT * FROM users WHERE email=$1',[email(req.body.email)]);
  if (!rows[0] || !passwordMatches(req.body.password, rows[0].password_hash)) fail(401,'Incorrect email or password.');
  res.json({ user: publicUser(rows[0]), token: await createSession(rows[0].id) });
});
router.post('/logout', auth, async (req,res) => {
  await db.query('DELETE FROM sessions WHERE token_hash=$1',[req.tokenHash]);
  res.json({message:'Logged out.'});
});
router.patch('/profile', auth, async (req,res) => {
  const { name, phone, bio, avatarUrl } = req.body;
  const { rows } = await db.query('UPDATE users SET name=$1,phone=$2,bio=$3,"avatarUrl"=$4 WHERE id=$5 RETURNING *',
    [required(name,'Name',100),String(phone||'').slice(0,40),String(bio||'').slice(0,500),String(avatarUrl||'').slice(0,1000),req.user.id]);
  res.json(publicUser(rows[0]));
});
// M1 N1 — Change password, revoke other sessions.
router.patch('/password', auth, async (req,res) => {
  if (!passwordMatches(req.body.currentPassword,req.user.password_hash)) fail(400,'Current password is incorrect.');
  const next = password(req.body.newPassword);
  if (passwordMatches(next,req.user.password_hash)) fail(400,'Choose a different password.');
  await transaction(async client => {
    await client.query('UPDATE users SET password_hash=$1 WHERE id=$2',[hashPassword(next),req.user.id]);
    await client.query('DELETE FROM sessions WHERE user_id=$1 AND token_hash<>$2',[req.user.id,req.tokenHash]);
  });
  res.json({message:'Password changed. Other sessions signed out.'});
});
module.exports = router;
