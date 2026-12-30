// Check public project destinations without affecting deploys or visitor traffic.
import {readFileSync} from 'node:fs';
const projects=JSON.parse(readFileSync('projects.json','utf8'));
async function status(url,method) {
  const response=await fetch(url,{method,signal:AbortSignal.timeout(12000)});
  await response.body?.cancel();
  return response.status;
}
for(const {name,url,retired} of projects){
  if(retired)continue;
  try {
    if(new URL(url).protocol!=='https:')throw Error('Expected HTTPS');
    let code=await status(url,'HEAD').catch(()=>0);
    if(!code||code>=400)code=await status(url,'GET');
    if(code>=400)throw Error('HTTP '+code);
    console.log(name,code);
  } catch(error) {
    console.error('Review link for',name,error.message);
    process.exitCode=1;
  }
}
