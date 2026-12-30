const express = require('express');
const cors = require('cors');
const fs = require('node:fs');
const path = require('node:path');
const db = require('./db');
const { auth } = require('./helpers');
const app = express();
app.use(cors());
app.use('/api/media', require('./routes/media'));
app.use(express.json({limit:'100kb'}));
app.get('/', (req,res)=>res.json({message:'Ayojon REST API',health:'/health'}));
app.get('/health', async (req,res)=> {
  await db.query('SELECT 1');
  res.json({status:'ok',database:'connected'});
});
app.use('/api/auth', require('./routes/auth'));
app.use('/api/state', auth, require('./routes/state'));
app.use('/api/events', auth, require('./routes/events'));
app.use('/api/places', auth, require('./routes/places'));
app.use('/map-assets', express.static(path.join(__dirname,'node_modules','leaflet','dist')));
app.get('/map', (req,res)=>res.sendFile(path.join(__dirname,'public','map.html')));
app.use('/api/bookings', auth, require('./routes/bookings'));
app.use('/api/bookings', auth, require('./routes/checkin'));
app.use('/api/features', auth, require('./routes/attendee-features'));
app.use('/api/features', auth, require('./routes/organizer-features'));
app.use((req,res)=>res.status(404).json({error:'Route not found.'}));
app.use((err,req,res,next)=>{
  if (err.code==='23505') return res.status(409).json({error:'This record already exists.'});
  if (err.status && (err.status<500 || err.status===503)) return res.status(err.status).json({error:err.message});
  console.error(err);
  res.status(500).json({error:'Server error. Please try again.'});
});
async function start() {
  await db.query(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
  app.listen(process.env.PORT || 3000,'0.0.0.0',()=>console.log('Ayojon API is running'));
}
start().catch(err=>{console.error(err);process.exit(1);});
