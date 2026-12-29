const express = require('express');
const { randomUUID } = require('node:crypto');
const db = require('../db');
const { role, eventFor, required, fail, transaction } = require('../helpers');
const router = express.Router();
const categories = ['Workshop','Seminar','Sports','Concert','Community'];
const locations = ['AIUB Campus','Banani','Dhanmondi','Online'];
const statuses = ['draft','published','closed'];
function values(body, allowOld = false) {
  const { category, location, status, date, time, seatLimit } = body;
  if (!categories.includes(category) || !locations.includes(location) || !statuses.includes(status)) fail(400,'Invalid category, location or status.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date) fail(400,'Enter a valid date.');
  if (!allowOld && date < new Date().toISOString().slice(0,10)) fail(400,'Event date cannot be in the past.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) fail(400,'Enter a valid time.');
  if (!Number.isInteger(seatLimit) || seatLimit<1 || seatLimit>100000) fail(400,'Enter a positive seat limit.');
  const banner = required(body.banner,'Banner',1000);
  if (!/^(https?:\/\/[^\s]+|[a-z]+-[a-z]+)$/.test(banner)) fail(400,'Invalid banner.');
  return [required(body.title,'Title',150),category,banner,required(body.description,'Description',2000),required(body.organizerName,'Organizer',100),date,time,required(body.venue,'Venue',150),location,seatLimit,status];
}
router.get('/:id', async (req,res) => res.json(await eventFor(req,req.params.id)));
router.post('/', async (req,res) => {
  role(req,'organizer');
  const { rows } = await db.query('INSERT INTO events(id,"organizerId",title,category,banner,description,"organizerName",date,time,venue,location,"seatLimit",status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING *',[randomUUID(),req.user.id,...values(req.body)]);
  res.status(201).json(rows[0]);
});
router.patch('/:id', async (req,res) => {
  const event = await transaction(async client => {
    const old = await eventFor(req, req.params.id,true,client,true);
    const {rows} = await client.query('SELECT count(*)::int AS count FROM bookings WHERE "eventId"=$1 AND status=\'booked\'',[old.id]);
    if (req.body.seatLimit < rows[0].count) fail(409,'Seat limit cannot be below existing bookings.');
    const result = await client.query('UPDATE events SET title=$1,category=$2,banner=$3,description=$4,"organizerName"=$5,date=$6,time=$7,venue=$8,location=$9,"seatLimit"=$10,status=$11 WHERE id=$12 RETURNING *',[...values(req.body,old.date===req.body.date),old.id]);
    return result.rows[0];
  });
  res.json(event);
});
router.patch('/:id/status', async (req,res) => {
  await eventFor(req,req.params.id,true);
  if (!statuses.includes(req.body.status)) fail(400,'Invalid status.');
  const {rows} = await db.query('UPDATE events SET status=$1 WHERE id=$2 RETURNING *',[req.body.status,req.params.id]);
  res.json(rows[0]);
});
module.exports = router;
