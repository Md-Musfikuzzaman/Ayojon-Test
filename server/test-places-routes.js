// Test the route with a fake geocoding provider and fake auth/database boundary.
const assert=require('node:assert/strict');
const express=require('express');
require.cache[require.resolve('./db')]={exports:{}};
const realFetch=global.fetch;
let calls=0;
global.fetch=async(url,options)=>{
  calls++;
  assert.match(options.headers['User-Agent'],/Ayojon/);
  const row={place_id:1,display_name:'Mirpur, Dhaka, Bangladesh',lat:'23.8',lon:'90.36'};
  return {ok:true,json:async()=>url.includes('/reverse?')?row:[row,{place_id:2,display_name:'Mirpur 10, Dhaka',lat:'23.81',lon:'90.36'}]};
};
const app=express();
app.use((req,res,next)=>{req.user={role:req.headers['x-role']||'organizer'};next()});
app.use('/places',require('./routes/places'));
app.use((err,req,res,next)=>res.status(err.status||500).json({error:err.message}));
(async()=>{
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  try {
    const base='http://127.0.0.1:'+server.address().port+'/places';
    const res=await realFetch(base+'/search?q=Mirpur');assert.equal(res.status,200);
    const results=await res.json();assert.equal(results.length,2);assert.equal(results[0].latitude,23.8);
    await realFetch(base+'/search?q=Mirpur');assert.equal(calls,1);
    const reverse=await realFetch(base+'/reverse?lat=23.8&lon=90.36');assert.equal((await reverse.json()).name,'Mirpur, Dhaka, Bangladesh');
    assert.equal((await realFetch(base+'/search?q=x')).status,400);
    assert.equal((await realFetch(base+'/reverse?lat=91&lon=90')).status,400);
    assert.equal((await realFetch(base+'/search?q=Mirpur',{headers:{'x-role':'attendee'}})).status,403);
    console.log('PASS: multiple place matches, reverse address, shared cache, invalid inputs and organizer authorization');
  } finally {server.close();global.fetch=realFetch;}
})().catch(err=>{console.error(err);process.exitCode=1});
