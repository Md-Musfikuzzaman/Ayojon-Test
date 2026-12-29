const express = require('express');
const crypto = require('node:crypto');
const db = require('../db');
const { role, eventFor, required, email, fail, transaction } = require('../helpers');
const router = express.Router();
router.post('/check-in', async (req,res) => {
  const event = await eventFor(req,req.body.eventId,true);
  const result = await transaction(async client => {
    const {rows} = await client.query('SELECT * FROM bookings WHERE id=$1 FOR UPDATE',[req.body.ticketId]);
    const ticket = rows[0];
    if (!ticket || ticket.eventId!==event.id || ticket.status!=='booked') return {outcome:'invalid',reason:'Ticket not found, cancelled or for another event.'};
    if (ticket.checkedInAt) return {outcome:'already',reason:'This ticket was already checked in.'};
    await client.query('UPDATE bookings SET "checkedInAt"=now() WHERE id=$1',[ticket.id]);
    await client.query('INSERT INTO checkin_history(ticket_id,organizer_id,action) VALUES($1,$2,\'check_in\')',[ticket.id,req.user.id]);
    return {outcome:'valid',reason:'Attendance recorded successfully.'};
  });
  res.json(result);
});
// M1 N2 — Correct a mistaken check-in, with persistent audit history.
router.patch('/:id/undo-check-in', async (req,res) => {
  const result = await transaction(async client => {
    const {rows} = await client.query('SELECT * FROM bookings WHERE id=$1 FOR UPDATE',[req.params.id]);
    if (!rows[0]) fail(404,'Ticket not found.');
    await eventFor(req,rows[0].eventId,true,client);
    if (!rows[0].checkedInAt) fail(409,'Ticket is not checked in.');
    const updated = await client.query('UPDATE bookings SET "checkedInAt"=NULL WHERE id=$1 RETURNING *',[req.params.id]);
    await client.query('INSERT INTO checkin_history(ticket_id,organizer_id,action) VALUES($1,$2,\'undo\')',[req.params.id,req.user.id]);
    return updated.rows[0];
  });
  res.json(result);
});
router.get('/:id/check-in-history', async (req,res) => {
  const {rows} = await db.query('SELECT * FROM bookings WHERE id=$1',[req.params.id]);
  if (!rows[0]) fail(404,'Ticket not found.');
  await eventFor(req,rows[0].eventId,true);
  res.json((await db.query('SELECT action,created_at FROM checkin_history WHERE ticket_id=$1 ORDER BY id DESC',[req.params.id])).rows);
});
module.exports = router;
