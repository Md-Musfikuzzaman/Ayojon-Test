const express = require('express');
const { role, fail } = require('../helpers');
const router = express.Router();

// Explicit searches only (no per-keystroke requests). Shared queue and bounded cache.
const base = (process.env.GEOCODER_URL || 'https://nominatim.openstreetmap.org').replace(/\/$/,'');
const cache = new Map();
const active = new Map();
let queue = Promise.resolve(), nextAt = 0;
function place(row) {
  const latitude = Number(row.lat), longitude = Number(row.lon);
  const name = String(row.display_name || row.name || '').trim();
  if (!name || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude)>90 || Math.abs(longitude)>180) return null;
  return { id: String(row.place_id || row.osm_id || name), name, latitude, longitude };
}
async function lookup(path, params) {
  const key = path + '?' + new URLSearchParams(params);
  const cached = cache.get(key);
  if (cached && cached.until > Date.now()) return cached.value;
  if(active.has(key)) return active.get(key);
  if(active.size >= 8) fail(429,'Location search is busy. Try again shortly.');
  const job = queue.then(async()=>{
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,nextAt-Date.now())));
    nextAt=Date.now()+1100;
    let response;
    try {
      response=await fetch(base+key,{headers:{'User-Agent':'Ayojon educational event app (https://github.com/Md-Musfikuzzaman/Ayojon-Test)','Accept':'application/json','Accept-Language':'en'},signal:AbortSignal.timeout(9000)});
    } catch {
      fail(503,'Location provider unavailable. Try again or enter a location manually.');
    }
    if(!response.ok) fail(503,'Location provider unavailable. Try again or enter a location manually.');
    const value=await response.json();
    if(cache.size>=300)cache.delete(cache.keys().next().value);
    cache.set(key,{value,until:Date.now()+60*60*1000});
    return value;
  });
  active.set(key,job);queue=job.catch(()=>{});
  try{return await job;}finally{active.delete(key);}
}
router.get('/search',async(req,res)=>{
  role(req,'organizer');
  const q=typeof req.query.q==='string'?req.query.q.trim():'';
  if(q.length<2||q.length>200)fail(400,'Enter a location name between 2 and 200 characters.');
  const data=await lookup('/search',{q,format:'jsonv2',limit:'8',viewbox:'88,26.8,93,20.5',bounded:'0'});
  res.json(Array.isArray(data)?data.map(place).filter(Boolean):[]);
});
router.get('/reverse',async(req,res)=>{
  role(req,'organizer');
  const {lat,lon}=req.query;
  if(typeof lat!=='string'||typeof lon!=='string'||!lat.trim()||!lon.trim()||!Number.isFinite(Number(lat))||!Number.isFinite(Number(lon))||Math.abs(Number(lat))>90||Math.abs(Number(lon))>180)fail(400,'Invalid location.');
  const data=await lookup('/reverse',{lat:Number(lat).toFixed(5),lon:Number(lon).toFixed(5),format:'jsonv2',zoom:'18'});
  const result=place(data);
  if(!result)fail(404,'No address found for your location.');
  res.json(result);
});
module.exports=router;
