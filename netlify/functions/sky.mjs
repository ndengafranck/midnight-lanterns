import {getStore} from '@netlify/blobs';
const out=(d,s=200)=>Response.json(d,{status:s});
const clean=(v,n)=>String(v||'').trim().slice(0,n);
export default async req=>{
 if(req.method!=='POST')return out({},405);
 const store=getStore({name:'sky',consistency:'strong'});
 let b;try{b=await req.json()}catch{return out({},400)}
 if(b.a==='new'){const id=crypto.randomUUID().slice(0,8),key=crypto.randomUUID(),open=Math.min(Number(b.open)||0,Date.parse('2027-01-01T12:00Z'));
  await store.setJSON('box/'+id,{name:clean(b.name,20)||'Friend',key,open});return out({id,key})}
 if(!/^[a-f0-9]{8}$/.test(b.id))return out({},400);
 const box=await store.get('box/'+b.id,{type:'json'});if(!box)return out({},404);
 const {blobs}=await store.list({prefix:'w/'+b.id+'/'});
 if(b.a==='send'){const text=clean(b.text,140);
  if(!text||/https?:|www\.|\d{7,}/i.test(text)||blobs.length>=60)return out({},400);
  await store.setJSON(`w/${b.id}/${crypto.randomUUID()}`,{text});return out({ok:1})}
 if(b.key!==box.key)return out({name:box.name});
 if(b.a==='name'){const name=clean(b.name,20);if(!name)return out({},400);await store.setJSON('box/'+b.id,{...box,name});return out({ok:1})}
 if(b.a==='del'){const k=String(b.k);if(k.startsWith('w/'+b.id+'/'))await store.delete(k);return out({ok:1})}
 const open=Date.now()>=box.open;
 const wishes=open?await Promise.all(blobs.map(async x=>({k:x.key,...await store.get(x.key,{type:'json'})}))):[];
 return out({name:box.name,open:box.open,count:blobs.length,wishes});
};
export const config={path:'/api/sky',rateLimit:{windowLimit:30,windowSize:60,aggregateBy:['ip','domain']}};
