import {getStore} from '@netlify/blobs';
import {createHash,timingSafeEqual} from 'node:crypto';
const hash=v=>createHash('sha256').update(String(v)).digest();
export default async req=>{
 if(req.method!=='POST')return new Response(null,{status:405});
 let b;try{b=await req.json()}catch{return new Response(null,{status:400})}
 const pass=Netlify.env.get('ADMIN_PASSWORD');
 if(!pass||pass.length<12||!timingSafeEqual(hash(b.pass),hash(pass)))return new Response(null,{status:401});
 const store=getStore({name:'sky',consistency:'strong'});
 if(b.del){if(String(b.del).startsWith('w/'))await store.delete(b.del);return Response.json({ok:1})}
 const boxes=(await store.list({prefix:'box/'})).blobs,all=(await store.list({prefix:'w/'})).blobs;
 const from=Math.max(0,Number(b.from)||0);
 const skies=await Promise.all(boxes.slice(from,from+20).map(async x=>{
  const id=x.key.slice(4),box=await store.get(x.key,{type:'json'});
  const wishes=await Promise.all(all.filter(w=>w.key.startsWith('w/'+id+'/')).map(async w=>({k:w.key,text:(await store.get(w.key,{type:'json'}))?.text})));
  return {name:box.name,wishes};
 }));
 return Response.json({totalSkies:boxes.length,totalWishes:all.length,skies},{headers:{'cache-control':'no-store'}});
};
export const config={path:'/api/admin',rateLimit:{windowLimit:20,windowSize:60,aggregateBy:['ip','domain']}};
