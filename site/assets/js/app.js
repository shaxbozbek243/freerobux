(()=>{'use strict';
const KEY='fr_demo_v3',PREVIOUS=['fr_demo_v2','fr_demo_v1'],MAX_ENERGY=1000;
const $=id=>document.getElementById(id);
const clampEnergy=value=>Math.max(0,Math.min(MAX_ENERGY,Math.floor(Number(value)||0)));
const defaults={balance:0,taps:0,energy:MAX_ENERGY,last:'',name:'player'};
const REWARDS={ad:15,channel:10,chat:10,referral:50,daily:25};
let saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'null')||{};if(!Object.keys(saved).length){for(const oldKey of PREVIOUS){const old=JSON.parse(localStorage.getItem(oldKey)||'null');if(old){saved=old;break;}}}}catch{saved={};}
let state={...defaults,...saved};
state.balance=Math.max(0,Number(state.balance)||0);
state.taps=Math.max(0,Math.floor(Number(state.taps)||0));
state.energy=saved.energy===undefined?MAX_ENERGY:clampEnergy(saved.energy);
state.name=String(state.name||'player').slice(0,18);
let toastTimer,feedbackTimer;
const tg=window.Telegram?.WebApp;
const tgUser=tg?.initDataUnsafe?.user||null;
const API='https://wcjysvlogqkhvhmeeoly.supabase.co/functions/v1/freerobux-api';
let serverReady=false,serverBusy=false;
async function api(action,extra={}){if(!tg?.initData)throw new Error('Telegram ichidan oching.');const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,initData:tg.initData,...extra})});const d=await r.json();if(!r.ok||d.error){const err=new Error(d.error||'Server bilan aloqa yo‘q.');err.payload=d;throw err;}return d;}

if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#10110d');tg.setBackgroundColor?.('#10110d');tg.disableVerticalSwipes?.();}
if(tgUser){const fullName=[tgUser.first_name,tgUser.last_name].filter(Boolean).join(' ').trim();if((!saved.name||saved.name==='player')&&fullName)state.name=fullName.slice(0,18);}
const fmt=n=>Number(n).toFixed(2);
const today=()=>new Date().toLocaleDateString('en-CA');
function toast(message){const el=$('toast');el.textContent=message;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',2200);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Saqlashda xatolik yuz berdi');}}
function render(){
 const energy=clampEnergy(state.energy),level=Math.floor(state.balance/100)+1,levelProgress=state.balance%100,name=state.name||'player';
 $('balance').textContent=fmt(state.balance);$('walletBalance').innerHTML=fmt(state.balance)+' <img class="robux-icon tiny" src="https://img.icons8.com/color/96/robux--v1.png" alt="Robux">';
 $('taps').textContent=state.taps.toLocaleString('uz-UZ');$('player').textContent=name;$('welcomeName').textContent=(tgUser?.first_name||name);$('profileName').textContent=name;
 $('profileBalance').textContent=fmt(state.balance);$('profileTaps').textContent=state.taps.toLocaleString('uz-UZ');
 const avatar=$('profileAvatar');if(tgUser?.photo_url){const photo=document.createElement('img');photo.src=tgUser.photo_url;photo.alt='Telegram profil rasmi';avatar.replaceChildren(photo);avatar.classList.add('has-photo');}else{avatar.textContent=(name.trim()[0]||'P').toUpperCase();avatar.classList.remove('has-photo');}
 $('level').textContent='LVL '+level;$('profileLevel').textContent='LVL '+level;$('levelProgress').textContent=fmt(levelProgress)+' / 100';$('progress').style.width=(levelProgress)+'%';
 $('energyText').textContent=energy+' / '+MAX_ENERGY;$('energyProgress').style.width=(energy/MAX_ENERGY*100)+'%';
 $('tap').disabled=energy<=0;$('tap').classList.toggle('energy-empty',energy<=0);
 $('dailyText').textContent=state.last===today()?'bugungi bonus olindi.':'bugungi bonus hali olinmagan.';
 $('claim').disabled=state.last===today();$('claim').textContent=state.last===today()?'Bonus olindi':`Reklama orqali +${REWARDS.daily} Robux`;
 $('nickname').value=document.activeElement===$('nickname')?$('nickname').value:(name==='player'?'':name);
 $('recharge').disabled=energy===MAX_ENERGY;
}
function save(){persist();render();}
function showPage(id){document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===id));window.scrollTo({top:0,behavior:'instant'});if(tg?.BackButton){id==='home'?tg.BackButton.hide():tg.BackButton.show();}}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>showPage(el.dataset.page)));
tg?.BackButton?.onClick(()=>showPage('home'));
$('tap').addEventListener('click',()=>{
 if(!serverReady){toast('Avval botdagi majburiy obunani bajaring.');return;}
 if(serverBusy)return;
 if(state.energy<=0){toast('Energiya tugadi. 3 ta reklama ko‘rib tiklang.');return;}
 if(serverReady&&!serverBusy){serverBusy=true;api('tap').then(d=>{if(d.profile){state.balance=Number(d.profile.demo_balance);state.energy=Number(d.profile.energy);state.taps=Number(d.profile.taps);save();}}).catch(e=>toast(e.message)).finally(()=>serverBusy=false);return;}
 state.energy=clampEnergy(state.energy-1);
 state.balance=Math.round((state.balance+0.01)*100)/100;
 state.taps+=1;
 const button=$('tap');button.classList.remove('tap-pop');void button.offsetWidth;button.classList.add('tap-pop');
 const feedback=$('tapFeedback');if(feedback){feedback.textContent='+0.01';feedback.classList.remove('show');void feedback.offsetWidth;feedback.classList.add('show');clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.classList.remove('show'),550);}
 save();
});
$('recharge').addEventListener('click',()=>toast('3 ta reklama ulanishi keyingi bosqichda. Hozircha energiya avtomatik berilmaydi.'));
$('claim').addEventListener('click',()=>toast('Kunlik +25 ochko reklamani to‘liq ko‘rganingiz tasdiqlangandan keyin beriladi. Reklama provayderi hali ulanmagan.'));
$('spin')?.addEventListener('click',async()=>{
 if(!serverReady)return toast('Spin Telegram ilovasida ochilganda ishlaydi.');
 if(serverBusy)return;
 const btn=$('spin'),wheel=$('spinWheel');
 serverBusy=true;btn.disabled=true;btn.textContent='Aylanmoqda...';
 $('spinText').textContent='G‘ildirak aylanmoqda... omad tilaymiz!';
 const loop=wheel.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:1350,iterations:Infinity,easing:'linear'});
 try{
  const d=await api('spin');
  const reward=Number(d.reward)||0,prizes=[0,25,50,75,100],index=prizes.indexOf(reward);
  if(index<0)throw new Error('Spin mukofoti noto‘g‘ri qaytdi.');
  const matrix=getComputedStyle(wheel).transform;
  let current=0;
  if(matrix&&matrix!=='none'){
   const values=matrix.match(/^matrix\\(([^)]+)\\)$/);
   if(values){const parts=values[1].split(',').map(Number);current=Math.atan2(parts[1],parts[0])*180/Math.PI;if(current<0)current+=360;}
  }
  loop.cancel();
  wheel.style.transition='none';
  wheel.style.transform='rotate('+current+'deg)';
  void wheel.offsetWidth;
  const targetAngle=(360-(index*72)%360)%360;
  const extra=(targetAngle-(current%360)+360)%360;
  const finalAngle=current+360*8+extra;
  wheel.style.transition='transform 10s cubic-bezier(.12,.72,.12,1)';
  wheel.style.transform='rotate('+finalAngle+'deg)';
  await new Promise(resolve=>setTimeout(resolve,10200));
  if(d.profile?.demo_balance!==undefined)state.balance=Number(d.profile.demo_balance)||0;
  else state.balance=Math.round((state.balance+reward)*100)/100;
  $('spinResult').textContent='+'+reward+' Robux';
  $('spinText').textContent='Tabriklaymiz! +'+reward+' Robux yutdingiz. Keyingi bepul spin 24 soatdan keyin.';
  btn.textContent='Bugungi spin ishlatildi';save();
 }catch(e){
  loop.cancel();wheel.style.transition='transform .35s ease';wheel.style.transform='rotate(0deg)';
  btn.disabled=false;btn.textContent='🎡 Spin aylantirish';
  $('spinText').textContent='Spin amalga oshmadi. Qayta urinib ko‘ring.';toast(e.message);
 }finally{serverBusy=false;}
});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);toast('Havola nusxalandi. Bot referali keyin ulanadi.');}catch{toast('Havolani nusxalash uchun bot ulanishi kerak.');}});
document.querySelectorAll('[data-task]').forEach(button=>button.addEventListener('click',()=>{const type=button.dataset.task;const amount=type==='reward-ad'?REWARDS.ad:type==='channel'?REWARDS.channel:REWARDS.chat;toast('Mukofot: +'+amount+' Robux. Bu topshiriq tekshiruvi hali ulanmagan.');}));
$('save').addEventListener('click',()=>{const name=$('nickname').value.trim().replace(/[^a-zA-Z0-9_]/g,'').slice(0,18);if(name.length<2)return toast('Nickname kamida 2 ta belgi bo‘lsin');state.name=name;save();toast('Profil saqlandi');});
render();
$('adminPanelButton')?.addEventListener('click',()=>{window.location.href='./admin.html';});
(async()=>{try{const d=await api('bootstrap');serverReady=true;const p=d.profile||{};if(Number(tgUser?.id)===8709569916&&d.isAdmin===true){const adminButton=$('adminPanelButton');if(adminButton)adminButton.hidden=false;}state.balance=Number(p.demo_balance)||0;state.energy=Number(p.energy??MAX_ENERGY);state.taps=Number(p.taps)||0;if(p.first_name&&!saved.name)state.name=p.first_name;render();persist();await renderRequiredChannels();renderTasks(d.tasks||[],d.claims||[]);}catch(e){console.warn('FreeRobux API:',e.message);if(e.payload?.blocked&&Array.isArray(e.payload.missing))showMembershipGate(e.payload.missing);else toast(e.message);}})();
function showMembershipGate(missing){
 const gate=document.createElement('div');gate.id='frMembershipGate';
 gate.style.cssText='position:fixed;inset:0;z-index:99999;background:#10110d;color:#fff;display:flex;align-items:center;justify-content:center;padding:22px;font-family:inherit;';
 const panel=document.createElement('div');panel.style.cssText='width:min(100%,420px);background:#1b2119;border:1px solid #b88b2e;border-radius:22px;padding:22px;text-align:center;';
 const title=document.createElement('h2');title.textContent='🔒 Majburiy obuna';title.style.cssText='margin:0 0 10px;font-size:22px;';
 const info=document.createElement('p');info.textContent='Ilovaga kirish uchun quyidagi kanallarga obuna bo‘ling. Keyin obunani tekshiring.';info.style.cssText='color:#c1c9bb;font-size:13px;line-height:1.5;';
 panel.append(title,info);
 for(const ch of missing){const link=document.createElement('button');link.textContent='➕ '+ch.title+' kanaliga obuna bo‘lish';link.style.cssText='display:block;width:100%;padding:13px;margin:9px 0;border:0;border-radius:12px;background:#e6b83e;color:#211803;font-weight:800;';link.onclick=()=>tg?.openTelegramLink?tg.openTelegramLink(ch.invite_url):window.open(ch.invite_url,'_blank');panel.append(link);}
 const verify=document.createElement('button');verify.textContent='🔄 Obunani tekshirish';verify.style.cssText='display:block;width:100%;padding:14px;margin-top:14px;border:0;border-radius:12px;background:#f6d36b;color:#211803;font-weight:900;';
 verify.onclick=async()=>{verify.disabled=true;try{const d=await api('check_required');if(!d.missing?.length)location.reload();else toast('Hali barcha kanallarga obuna bo‘lmagansiz.');}catch(e){toast(e.message);}finally{verify.disabled=false;}};
 panel.append(verify);gate.append(panel);document.body.append(gate);
}
function renderTasks(tasks,claims){
 const host=$('dynamicTaskList');if(!host)return;host.replaceChildren();
 const claimed=new Set((claims||[]).map(x=>String(x.task_id)));
 for(const task of (tasks||[])){
  const type=String(task.task_type||'custom');
  const card=document.createElement('article');card.className='earn-task';
  const icon=document.createElement('div');icon.className='earn-icon '+(type==='chat'?'chat-icon':'channel-icon');icon.textContent=type==='chat'?'☏':type==='ad'?'▶':'✈';
  const copy=document.createElement('div');copy.className='earn-copy';
  const title=document.createElement('b');title.textContent=task.title||'Topshiriq';
  const desc=document.createElement('small');desc.textContent=task.target_member_count?'Obunachilar: '+(task.current_member_count??'—')+' / '+task.target_member_count:(task.description||'Topshiriqni bajaring');
  copy.append(title,desc);
  const reward=document.createElement('div');reward.className='earn-reward';reward.textContent='+'+(Number(task.reward)||0)+' Robux';
  card.append(icon,copy,reward);
  const action=document.createElement('button');action.className='earn-button';
  if(claimed.has(String(task.id))){action.textContent='Mukofot olingan';action.disabled=true;}
  else if(type==='ad'){action.textContent='Reklama provayderi ulanmagan';action.disabled=true;}
  else {
   action.textContent=type==='channel'?'Obuna bo‘lish · Tekshirish':type==='chat'?'Chatga kirish · Tekshirish':'Bajarildi · Tekshirish';
   action.addEventListener('click',async()=>{
    if(task.target_url){if(tg?.openTelegramLink)tg.openTelegramLink(task.target_url);else window.open(task.target_url,'_blank');}
    action.disabled=true;
    try{const result=await api('claim_task',{task_id:task.id});const amount=Number(result.reward)||0;state.balance=Math.round((state.balance+amount)*100)/100;save();action.textContent='Mukofot olindi';toast('+'+amount+' Robux qo‘shildi');}
    catch(e){action.disabled=false;toast(e.message);}
   });
  }
  card.append(action);host.append(card);
 }
}
async function renderRequiredChannels(){const host=$('requiredChannelList');if(!host||!serverReady)return;try{const d=await api('check_required');const missing=d.missing||[];host.replaceChildren();if(!missing.length)return;const heading=document.createElement('div');heading.className='interstitial-note';heading.innerHTML='<span class="pulse-dot"></span><div><b>Majburiy obuna</b><small>O‘yinni davom ettirish uchun quyidagi kanallarga obuna bo‘ling.</small></div>';host.append(heading);for(const ch of missing){const card=document.createElement('article');card.className='earn-task';const icon=document.createElement('div');icon.className='earn-icon channel-icon';icon.textContent='✈';const copy=document.createElement('div');copy.className='earn-copy';const title=document.createElement('b');title.textContent=ch.title;const small=document.createElement('small');small.textContent='Obuna bo‘lish shart';copy.append(title,small);const reward=document.createElement('div');reward.className='earn-reward';reward.textContent='Majburiy';const go=document.createElement('button');go.className='earn-button';go.textContent='O‘tish';go.onclick=()=>tg?.openTelegramLink?tg.openTelegramLink(ch.invite_url):window.open(ch.invite_url,'_blank');const verify=document.createElement('button');verify.className='earn-button';verify.textContent='Obuna bo‘ldim · Tekshirish';verify.onclick=async()=>{try{const result=await api('check_required');if(!result.missing?.length){host.replaceChildren();toast('Obuna tasdiqlandi!');}else toast('Hali barcha kanallarga obuna bo‘lmagansiz.');}catch(e){toast(e.message);}};card.append(icon,copy,reward,go,verify);host.append(card);}}catch(e){console.warn(e.message);}}
})();