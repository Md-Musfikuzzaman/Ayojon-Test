const express = require('express');
const db = require('../db');
const { eventFor, role, required, fail, transaction } = require('../helpers');
const router = express.Router();
// Member 2 N1: Waitlist. First-come list, users manually book when a seat opens.
router.get('/events/:id/waitlist', async (req,res) => {
  role(req,'attendee');
  await eventFor(req,req.params.id);
  const {rows} = await db.query('SELECT user_id FROM waitlist WHERE event_id=$1 ORDER BY joined_at,user_id',[req.params.id]);
  const position = rows.findIndex(r=>r.user_id===req.user.id)+1;
  res.json({joined:position>0,position,total:rows.length});
});
router.post('/events/:id/waitlist', async (req,res) => {
  role(req,'attendee');
  await transaction(async client=>{
    const event = await eventFor(req,req.params.id,false,client,true);
    const {rows} = await client.query('SELECT "userId" FROM bookings WHERE "eventId"=$1 AND status=\'booked\'',[event.id]);
    if (event.status!=='published' || rows.length<event.seatLimit) fail(409,'Waitlist is for open, fully booked events.');
    if (rows.some(r=>r.userId===req.user.id)) fail(409,'You already have a seat.');
    await client.query('INSERT INTO waitlist(event_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[event.id,req.user.id]);
  });
  res.status(201).json({message:'Joined waitlist.'});
});
router.delete('/events/:id/waitlist', async (req,res) => {
  role(req,'attendee');
  await db.query('DELETE FROM waitlist WHERE event_id=$1 AND user_id=$2',[req.params.id,req.user.id]);
  res.json({message:'Left waitlist.'});
});
// Member 2 N2: Review an attended event. One editable review per attendee.
router.get('/events/:id/reviews', async (req,res) => {
  await eventFor(req,req.params.id);
  const {rows} = await db.query('SELECT r.rating,r.comment,r.updated_at,u.name,(r.user_id=$2) AS mine FROM reviews r JOIN users u ON u.id=r.user_id WHERE event_id=$1 ORDER BY updated_at DESC',[req.params.id,req.user.id]);
  res.json(rows);
});
router.patch('/events/:id/reviews', async (req,res) => {
  role(req,'attendee');
  await eventFor(req,req.params.id);
  const {rows} = await db.query('SELECT 1 FROM bookings WHERE "eventId"=$1 AND "userId"=$2 AND status=\'booked\' AND "checkedInAt" IS NOT NULL',[req.params.id,req.user.id]);
  if (!rows.length) fail(403,'Only checked-in attendees can review an event.');
  const rating=req.body.rating;
  if (!Number.isInteger(rating)||rating<1||rating>5) fail(400,'Rating must be 1–5.');
  await db.query('INSERT INTO reviews(event_id,user_id,rating,comment) VALUES($1,$2,$3,$4) ON CONFLICT(event_id,user_id) DO UPDATE SET rating=EXCLUDED.rating,comment=EXCLUDED.comment,updated_at=now()',[req.params.id,req.user.id,rating,required(req.body.comment,'Review',500)]);
  res.json({message:'Review saved.'});
});
router.delete('/events/:id/reviews', async (req,res) => {
  role(req,'attendee');
  await db.query('DELETE FROM reviews WHERE event_id=$1 AND user_id=$2',[req.params.id,req.user.id]);
  res.json({message:'Review removed.'});
});
module.exports=router;
