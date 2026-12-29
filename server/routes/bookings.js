const express = require('express');
const crypto = require('node:crypto');
const db = require('../db');
const { role, eventFor, required, email, fail, transaction } = require('../helpers');
const router = express.Router();
router.post('/', async (req,res) => {
  role(req,'attendee');
  const booking = await transaction(async client => {
    const event = await eventFor(req,req.body.eventId,false,client,true);
    if (event.status !== 'published') fail(409,'Registration is closed.');
    const {rows} = await client.query('SELECT "userId" FROM bookings WHERE "eventId"=$1 AND status=\'booked\'',[event.id]);
    if (rows.some(row=>row.userId===req.user.id)) fail(409,'You already have a ticket.');
    if (rows.length>=event.seatLimit) fail(409,'No seats left.');
    const id = 'AYO-' + crypto.randomBytes(6).toString('hex').toUpperCase();
    const result = await client.query('INSERT INTO bookings(id,"eventId","userId","attendeeName","attendeeEmail",status) VALUES($1,$2,$3,$4,$5,\'booked\') RETURNING *',[id,event.id,req.user.id,required(req.body.attendeeName,'Name',100),email(req.body.attendeeEmail)]);
    await client.query('DELETE FROM waitlist WHERE event_id=$1 AND user_id=$2',[event.id,req.user.id]);
    return result.rows[0];
  });
  res.status(201).json(booking);
});
router.patch('/:id/cancel', async (req,res) => {
  role(req,'attendee');
  const {rows} = await db.query('UPDATE bookings SET status=\'cancelled\' WHERE id=$1 AND "userId"=$2 AND status=\'booked\' AND "checkedInAt" IS NULL RETURNING *',[req.params.id,req.user.id]);
  if (!rows.length) fail(409,'Ticket not found or cannot be cancelled.');
  res.json(rows[0]);
});
module.exports = router;
