// Isolated route regression test: mock DB boundary; no production credentials/data.
const assert = require('node:assert/strict');
const express = require('express');
const media = new Map();
const events = new Map();
const db = {
  async query(sql, params) {
    if (sql.startsWith('SELECT users.*')) return { rows: [{ id: 'organizer', role: 'organizer' }] };
    if (sql.startsWith('INSERT INTO media')) { media.set(params[0], params[2]); return { rows: [] }; }
    if (sql.startsWith('SELECT image')) return { rows: media.has(params[0]) ? [{ image: media.get(params[0]) }] : [] };
    if (sql.startsWith('INSERT INTO events')) {
      assert.equal(params.length, 15);
      const keys = ['id','organizerId','title','category','banner','description','organizerName','date','time','venue','location','seatLimit','status','latitude','longitude'];
      const event = Object.fromEntries(keys.map((key,i)=>[key,params[i]]));
      events.set(event.id,event); return {rows:[event]};
    }
    if (sql.startsWith('SELECT * FROM events')) return { rows: events.has(params[0]) ? [events.get(params[0])] : [] };
    throw new Error('Unexpected query: '+sql);
  }
};
require.cache[require.resolve('./db')] = { exports: db };
const { auth } = require('./helpers');
const app = express();
app.use('/api/media', require('./routes/media'));
app.use(express.json({ limit:'100kb' }));
app.use('/api/events', auth, require('./routes/events'));
app.use((err,req,res,next)=>res.status(err.status || 500).json({error:err.message}));
const jpeg = Buffer.from([255,216,255,224,255,217]);
const test = async () => {
  const server = app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  const base = 'http://127.0.0.1:'+server.address().port+'/api';
  async function call(path,method='GET',body,authenticated=true,expected=200) {
    const response = await fetch(base+path,{method,headers:{...(authenticated?{Authorization:'Bearer test'}:{}),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    assert.equal(response.status,expected,path);
    return response;
  }
  try {
    await call('/media','POST',{image:jpeg.toString('base64')},false,401);
    await call('/media','POST',{image:'bad'},true,400);
    const {path} = await (await call('/media','POST',{image:jpeg.toString('base64')},true,201)).json();
    const photo = await call(path,'GET',undefined,false);
    assert.equal(photo.headers.get('content-type'),'image/jpeg');
    assert.deepEqual(Buffer.from(await photo.arrayBuffer()),jpeg);
    const payload = {title:'Test event',category:'Workshop',banner:base+path,description:'',organizerName:'Test group',date:'2099-01-01',time:'14:30',venue:'Hall',location:'Custom location',seatLimit:20,status:'published',latitude:23.8,longitude:90.4};
    const event = await (await call('/events','POST',payload,true,201)).json();
    assert.equal(event.location,'Custom location'); assert.equal(event.latitude,23.8); assert.equal(event.longitude,90.4);
    const fetched = await (await call('/events/'+event.id)).json(); assert.deepEqual(fetched,event);
    await call('/events','POST',{...payload,latitude:91},true,400);
    await call('/events','POST',{...payload,longitude:null},true,400);
    const legacy = await (await call('/events','POST',{...payload,latitude:undefined,longitude:undefined},true,201)).json();
    assert.equal(legacy.latitude,null);
    console.log('PASS: upload auth, JPEG validation, media retrieval, custom events, coordinate validation, legacy payload');
  } finally { server.close(); }
};
test().catch(e=>{console.error(e);process.exitCode=1;});
