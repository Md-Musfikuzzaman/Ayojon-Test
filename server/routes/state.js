const express = require('express');
const db = require('../db');
const { eventFor, publicUser } = require('../helpers');
const router = express.Router();
router.get('/', async (req,res) => {
  const user = publicUser(req.user);
  const events = (await db.query('SELECT * FROM events WHERE status<>\'draft\' OR "organizerId"=$1 ORDER BY date,time',[user.id])).rows;
  // Owner sees full booking details. Everyone else sees anonymous occupied-seat records.
  const bookings = (await db.query('SELECT b.*,e."organizerId" FROM bookings b JOIN events e ON e.id=b."eventId" WHERE e.status<>\'draft\' OR e."organizerId"=$1',[user.id])).rows
    .filter(b=>b.userId===user.id || b.organizerId===user.id || b.status==='booked')
    .map((b,index)=>{
      const { organizerId, ...booking } = b;
      if (booking.userId===user.id || organizerId===user.id) return booking;
      return {id:'occupied-'+index,eventId:booking.eventId,userId:'',attendeeName:'',attendeeEmail:'',status:'booked',bookedAt:'',checkedInAt:null};
    });
  const saved = (await db.query('SELECT * FROM saved_events WHERE "userId"=$1',[user.id])).rows;
  res.json({currentUserId:user.id,users:[user],events,bookings,saved});
});
router.post('/saved/:id', async (req,res) => {
  await eventFor(req,req.params.id);
  await db.query('INSERT INTO saved_events("userId","eventId") VALUES($1,$2) ON CONFLICT DO NOTHING',[req.user.id,req.params.id]);
  res.json({saved:true});
});
router.delete('/saved/:id', async (req,res) => {
  await db.query('DELETE FROM saved_events WHERE "userId"=$1 AND "eventId"=$2',[req.user.id,req.params.id]);
  res.json({saved:false});
});
module.exports = router;
