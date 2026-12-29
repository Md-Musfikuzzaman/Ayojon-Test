const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');
const { hashPassword, transaction } = require('./helpers');
const users = require('./mock-users.json');
const events = require('./mock-events.json');
const bookings = require('./mock-bookings.json');
async function seed() {
  await db.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
  await transaction(async client=>{
    // Seed once, so a redeploy does not restore user-deleted data.
    const existing = await client.query("SELECT id FROM users WHERE id='u1'");
    if(existing.rowCount) return;
    const demoHash=hashPassword('password123');
    for (const u of users) await client.query('INSERT INTO users(id,name,email,password_hash,role,phone,bio,"avatarUrl") VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING',[u.id,u.name,u.email,demoHash,u.role,u.phone,u.bio,u.avatarUrl]);
    for (const [i,e] of events.entries()) {
      const date=new Date();date.setUTCDate(date.getUTCDate()+i+2);
      await client.query('INSERT INTO events(id,title,category,banner,description,"organizerId","organizerName",date,time,venue,location,"seatLimit",status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ON CONFLICT DO NOTHING',[e.id,e.title,e.category,e.banner,e.description,e.organizerId,e.organizerName,date.toISOString().slice(0,10),e.time,e.venue,e.location,e.seatLimit,e.status]);
    }
    const guestHash=hashPassword(require('node:crypto').randomUUID());
    for (const b of bookings) {
      if (b.userId.startsWith('guest-')) await client.query('INSERT INTO users(id,name,email,password_hash,role) VALUES($1,$2,$3,$4,\'attendee\') ON CONFLICT DO NOTHING',[b.userId,b.attendeeName,b.userId+'@demo.invalid',guestHash]);
      await client.query('INSERT INTO bookings(id,"eventId","userId","attendeeName","attendeeEmail",status,"bookedAt","checkedInAt") VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT DO NOTHING',[b.id,b.eventId,b.userId,b.attendeeName,b.attendeeEmail,b.status,b.bookedAt,b.checkedInAt]);
    }
    await client.query('INSERT INTO saved_events("userId","eventId") VALUES(\'u1\',\'e2\') ON CONFLICT DO NOTHING');
  });
  console.log('Demo accounts and events seeded.');
}
seed().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>db.end());
