const express = require('express');
const db = require('../db');
const { eventFor, role, required, fail, transaction } = require('../helpers');
const router = express.Router();
// Member 3 N1: Organizer posts event announcements; attendees can read them.
router.get('/events/:id/announcements', async (req,res)=>{
  await eventFor(req,req.params.id);
  res.json((await db.query('SELECT * FROM announcements WHERE event_id=$1 ORDER BY id DESC',[req.params.id])).rows);
});
router.post('/events/:id/announcements', async (req,res)=>{
  await eventFor(req,req.params.id,true);
  const {rows}=await db.query('INSERT INTO announcements(event_id,message) VALUES($1,$2) RETURNING *',[req.params.id,required(req.body.message,'Announcement',500)]);
  res.status(201).json(rows[0]);
});
router.delete('/events/:id/announcements/:announcementId', async (req,res)=>{
  await eventFor(req,req.params.id,true);
  if (!/^\d+$/.test(req.params.announcementId)) fail(400,'Invalid announcement.');
  const result=await db.query('DELETE FROM announcements WHERE event_id=$1 AND id=$2',[req.params.id,req.params.announcementId]);
  if (!result.rowCount) fail(404,'Announcement not found.');
  res.json({message:'Announcement deleted.'});
});
// Member 3 N2: Private organizer notes attached to attendee tickets.
async function ownTicket(req) {
  const {rows}=await db.query('SELECT * FROM bookings WHERE id=$1',[req.params.id]);
  if (!rows[0]) fail(404,'Ticket not found.');
  await eventFor(req,rows[0].eventId,true);
}
router.get('/tickets/:id/note', async (req,res)=>{
  await ownTicket(req);
  const {rows}=await db.query('SELECT note,updated_at FROM attendee_notes WHERE ticket_id=$1',[req.params.id]);
  res.json(rows[0]||{note:''});
});
router.patch('/tickets/:id/note', async (req,res)=>{
  await ownTicket(req);
  const note=required(req.body.note,'Note',500);
  await db.query('INSERT INTO attendee_notes(ticket_id,note) VALUES($1,$2) ON CONFLICT(ticket_id) DO UPDATE SET note=EXCLUDED.note,updated_at=now()',[req.params.id,note]);
  res.json({message:'Note saved.'});
});
router.delete('/tickets/:id/note', async (req,res)=>{
  await ownTicket(req);
  await db.query('DELETE FROM attendee_notes WHERE ticket_id=$1',[req.params.id]);
  res.json({message:'Note deleted.'});
});
module.exports=router;
