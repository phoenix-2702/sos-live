import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,'Content-Type':'application/json'}});
  if (req.method !== 'POST') return json({error:'Method not allowed'},405);
  const auth=req.headers.get('Authorization'); if(!auth)return json({error:'Authentication required'},401);
  const client=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:authError}=await client.auth.getUser();if(authError||!user)return json({error:'Invalid session'},401);
  let alertId:string;try{alertId=(await req.json()).alertId;}catch{return json({error:'Invalid JSON'},400);}if(typeof alertId!=='string')return json({error:'alertId is required'},400);
  const {data:alert,error:alertError}=await client.from('emergency_alerts').select('*').eq('id',alertId).eq('user_id',user.id).single();if(alertError||!alert)return json({error:'Alert not found'},404);
  const {data:contacts}=await client.from('trusted_contacts').select('name,email,phone').eq('user_id',user.id);
  if(!contacts?.length)return json({error:'Add trusted contacts before using automatic alerts'},422);
  const map=alert.latitude!=null&&alert.longitude!=null?`https://maps.google.com/?q=${alert.latitude},${alert.longitude}`:'Location unavailable';
  const body=`SAFEHER EMERGENCY ALERT. ${alert.note||'The user requested help.'} Location: ${map}. Please call the user immediately and contact local emergency services if needed.`;
  const tasks:Promise<{channel:string;recipient:string;ok:boolean;error?:string}>[]=[];
  const resend=Deno.env.get('RESEND_API_KEY'),from=Deno.env.get('ALERT_FROM_EMAIL');
  for(const c of contacts){if(c.email&&resend&&from)tasks.push((async()=>{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${resend}`,'Content-Type':'application/json'},body:JSON.stringify({from,to:[c.email],subject:'SAFEHER emergency alert',text:`Hello ${c.name},\n\n${body}`})});return {channel:'email',recipient:c.email,ok:r.ok,error:r.ok?undefined:await r.text()};})());}
  const sid=Deno.env.get('TWILIO_ACCOUNT_SID'),token=Deno.env.get('TWILIO_AUTH_TOKEN'),fromPhone=Deno.env.get('TWILIO_FROM_NUMBER');
  for(const c of contacts){if(c.phone&&sid&&token&&fromPhone)tasks.push((async()=>{const form=new URLSearchParams({To:c.phone,From:fromPhone,Body:body});const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,{method:'POST',headers:{Authorization:`Basic ${btoa(`${sid}:${token}`)}`,'Content-Type':'application/x-www-form-urlencoded'},body:form});return {channel:'sms',recipient:c.phone,ok:r.ok,error:r.ok?undefined:await r.text()};})());}
  if(!tasks.length)return json({error:'No alert provider configured for contacts. Configure Resend email and/or Twilio SMS secrets.'},503);
  const results=await Promise.all(tasks);const accepted=results.filter(x=>x.ok).length;
  return json({success:accepted>0,attempted:results.length,accepted,results});
});
