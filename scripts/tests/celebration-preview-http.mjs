/** Exercise the built app on loopback only, without an external database. */
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const port='3327',base=`http://127.0.0.1:${port}`;
const env={...process.env,CELEBRATION_PREVIEW:'0',NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:9',NEXT_PUBLIC_SUPABASE_ANON_KEY:'synthetic-preview-only'};
delete env.SUPABASE_SERVICE_ROLE;delete env.SUPABASE_SERVICE_ROLE_KEY;
const server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'start','--hostname','127.0.0.1','--port',port],{env,stdio:['ignore','pipe','pipe'],windowsHide:true});
try{
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('LOCAL_SERVER_TIMEOUT')),20000);
  const fail=()=>{clearTimeout(timer);reject(Error('LOCAL_SERVER_UNAVAILABLE'));};
  server.once('error',fail);server.once('exit',fail);
  server.stderr.on('data',()=>{});
  server.stdout.on('data',chunk=>{if(chunk.toString().includes('Ready')){clearTimeout(timer);resolve();}});
 });
 const id='11111111-1111-4111-8111-111111111111',results=[];
 for(const locale of ['it','en','fr','es','de'])for(const path of [`/${locale}/anteprima/feste?eventId=${id}&type=birthday`,`/${locale}/anteprima/feste/nuova`,`/${locale}/anteprima/feste/moduli/budget?eventId=${id}&type=fifty`]){
  const response=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(10000)});results.push({path,status:response.status});await response.text();
 }
 for(const [method,path] of [['GET','/api/my/celebration-plan'],['PATCH','/api/my/celebration-plan'],['POST','/api/my/celebration-create']]){
  const response=await fetch(base+path,{method,headers:{'content-type':'application/json'},...(method==='GET'?{}:{body:'{}'}),signal:AbortSignal.timeout(10000)});results.push({method,path,status:response.status});await response.text();
 }
 const failures=results.filter(result=>result.status!==404);
 console.log(JSON.stringify({checks:results.length,status:failures.length?'FAIL':'PASS_DEFAULT_404_LOCAL_HTTP',failures}));
 if(failures.length)process.exitCode=1;
}catch(error){console.error(JSON.stringify({status:'FAIL_LOCAL_HTTP',message:error.message}));process.exitCode=1;}
finally{server.kill();}
