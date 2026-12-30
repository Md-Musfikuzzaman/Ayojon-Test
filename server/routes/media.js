const express = require('express');
const { randomUUID } = require('node:crypto');
const { auth, fail } = require('../helpers');
const db = require('../db');
const router = express.Router();

// Random IDs are unguessable. These images are intended for display in profiles/events.
router.post('/', auth, express.json({ limit: '1500kb' }), async (req, res) => {
  const image = req.body?.image;
  if (typeof image !== 'string' || image.length > 1400000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(image)) fail(400, 'Choose a valid photo under 1 MB.');
  const bytes = Buffer.from(image, 'base64');
  if (bytes.length < 4 || bytes.length > 1050000 || bytes[0] !== 255 || bytes[1] !== 216 || bytes[2] !== 255 || bytes.at(-2) !== 255 || bytes.at(-1) !== 217) fail(400, 'Only JPEG photos are supported.');
  const id = randomUUID();
  await db.query('INSERT INTO media(id,owner_id,image) VALUES($1,$2,$3)', [id, req.user.id, bytes]);
  res.status(201).json({ path: '/media/' + id });
});
router.get('/:id', async (req, res) => {
  const { rows } = await db.query('SELECT image FROM media WHERE id=$1', [req.params.id]);
  if (!rows.length) fail(404, 'Photo not found.');
  res.set('Cache-Control', 'public, max-age=86400');
  res.set('X-Content-Type-Options', 'nosniff');
  res.type('image/jpeg').send(rows[0].image);
});
module.exports = router;
