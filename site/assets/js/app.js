(()=>{'use strict';
const KEY='fr_demo_v3',PREVIOUS=['fr_demo_v2','fr_demo_v1'],MAX_ENERGY=1000;
const $=id=>document.getElementById(id);
const clampEnergy=value=>Math.max(0,Math.min(MAX_ENERGY,Math.floor(Number(value)||0)));
const defaults={balance:0,taps:0,energy:MAX_ENERGY,last:'',name:'player'};
const REWARDS={ad:10,channel:10,chat:10,referral:200,daily:25};
let saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'null')||{};if(!Object.keys(saved).length){for(const oldKey of PREVIOUS){const old=JSON.parse(localStorage.getItem(oldKey)||'null');if(old){saved=old;break;}}}}catch{saved={};}
let state={...defaults,...saved};
state.balance=Math.max(0,Number(state.balance)||0);
state.taps=Math.max(0,Math.floor(Number(state.taps)||0));
state.energy=saved.energy===undefined?MAX_ENERGY:clampEnergy(saved.energy);
state.name=String(state.name||'player').slice(0,18);
let toastTimer,feedbackTimer;
let leaderboardLoaded=false;
const tg=window.Telegram?.WebApp;
const tgUser=tg?.initDataUnsafe?.user||null;
const API='https://wcjysvlogqkhvhmeeoly.supabase.co/functions/v1/freerobux-api';
let serverReady=false,serverBusy=false,serverProfile={},rewardAdBusy=false;
let bootstrapPromise=null;
const rewardControllers=new Map();
const INTERSTITIAL_BLOCK_ID='int-67278';
let interstitialTimer=null,interstitialBusy=false,interstitialController=null;
async function api(action,extra={}){if(!tg?.initData)throw new Error('Telegram ichidan oching.');const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,initData:tg.initData,...extra})});const d=await r.json();if(!r.ok||d.error){const err=new Error(d.error||'Server bilan aloqa yo‘q.');err.payload=d;throw err;}return d;}
function createAdsgramTask(onReward,rewardText='+10 Robux'){
 const task=document.createElement('adsgram-task');task.setAttribute('data-block-id','task-67634');task.className='adsgram-task-widget';
 const reward=document.createElement('p');reward.slot='reward';reward.textContent=rewardText;
 const button=document.createElement('button');button.slot='button';button.className='earn-button';button.textContent='Reklama ko‘rish · '+rewardText;
 const claim=document.createElement('button');claim.slot='claim';claim.className='earn-button';claim.textContent='Mukofotni olish';
 const done=document.createElement('button');done.slot='done';done.className='earn-button';done.textContent='Mukofot olindi';done.disabled=true;
 task.append(reward,button,claim,done);let handled=false;
 task.addEventListener('reward',async()=>{if(handled)return;handled=true;claim.textContent='Tekshirilmoqda…';claim.disabled=true;try{await onReward();done.textContent='Mukofot olindi';}catch(e){handled=false;claim.disabled=false;claim.textContent='Qayta urinish';toast(e.message||'Mukofotni olishda xatolik.');}});
 for(const eventName of ['onError','onBannerNotFound','onTooLongSession'])task.addEventListener(eventName,()=>toast(eventName==='onBannerNotFound'?'Hozir reklama mavjud emas. Keyinroq urinib ko‘ring.':eventName==='onTooLongSession'?'Reklama sessiyasi tugadi. Ilovani qayta oching.':'Reklama yuklanmadi. Internetni tekshirib, qayta urinib ko‘ring.'));
 return task;
}
function getRewardController(blockId='67279'){if(!window.Adsgram)throw new Error('Adsgram yuklanmadi. Ilovani qayta oching.');if(!rewardControllers.has(blockId))rewardControllers.set(blockId,window.Adsgram.init({blockId}));return rewardControllers.get(blockId);}
async function showRewardAd(blockId='67279'){if(!isMiniAppActive())throw new Error('Reklama faqat Mini App ochiq bo‘lganda ishlaydi.');if(rewardAdBusy)throw new Error('Reklama hozir ko‘rsatilmoqda.');rewardAdBusy=true;try{if(!isMiniAppActive())throw new Error('Mini App faol emas.');const result=await getRewardController(blockId).show();if(!isMiniAppActive())throw new Error('Mini App yopildi. Reklama mukofoti tasdiqlanmadi.');if(result?.error||result?.done===false)throw new Error('Reklama oxirigacha ko‘rilmadi. Mukofot berilmadi.');return true;}finally{rewardAdBusy=false;if(serverReady&&isMiniAppActive())startInterstitialLoop();}}
let miniAppActive=tg?.isActive!==false;
let pageHasFocus=document.hasFocus();
function isMiniAppActive(){return miniAppActive&&document.visibilityState==='visible'&&(!tg||tg.isActive!==false);}
function isInterstitialPageEligible(){
 return document.visibilityState==='visible';
}
function stopInterstitialLoop(){
 if(interstitialTimer){clearTimeout(interstitialTimer);interstitialTimer=null;}
 if((!isMiniAppActive()||!isInterstitialPageEligible())&&interstitialController){
  try{interstitialController.destroy?.();}catch{}
  interstitialController=null;
 }
}
function startInterstitialLoop(){
 if(interstitialTimer||interstitialBusy||rewardAdBusy||!serverReady||!isMiniAppActive()||!isInterstitialPageEligible())return;
 interstitialTimer=setTimeout(async()=>{
  interstitialTimer=null;
  if(!serverReady||rewardAdBusy||!isMiniAppActive()||!isInterstitialPageEligible())return;
  interstitialBusy=true;
  try{
   if(!window.Adsgram)throw new Error('Adsgram SDK hali yuklanmagan.');
   if(!interstitialController)interstitialController=window.Adsgram.init({blockId:INTERSTITIAL_BLOCK_ID});
   if(!isMiniAppActive()||!isInterstitialPageEligible())return;
   await interstitialController.show();
  }catch(e){
   console.warn('FreeRobux interstitial:',e?.description||e?.message||e);
  }finally{
   interstitialBusy=false;
   if(serverReady&&isMiniAppActive()&&isInterstitialPageEligible())startInterstitialLoop();
  }
 },60000);
}
function onMiniAppInactive(){
 miniAppActive=false;
 stopInterstitialLoop();
 stopTapHold?.();
 if(rewardAdBusy){for(const controller of rewardControllers.values()){try{controller.destroy?.();}catch{}}}
}
function onMiniAppActive(){miniAppActive=true;if(isMiniAppActive()&&isInterstitialPageEligible())startInterstitialLoop();}
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'){if(!tg||tg.isActive!==false)onMiniAppActive();}
 else onMiniAppInactive();
});
window.addEventListener('pagehide',onMiniAppInactive,{capture:true});
window.addEventListener('pageshow',()=>{pageHasFocus=document.hasFocus();if(document.visibilityState==='visible'&&(!tg||tg.isActive!==false))onMiniAppActive();},{capture:true});
window.addEventListener('beforeunload',onMiniAppInactive,{capture:true});
window.addEventListener('freeze',onMiniAppInactive,{capture:true});
window.addEventListener('blur',()=>{pageHasFocus=false;stopInterstitialLoop();stopTapHold?.();},{capture:true});
window.addEventListener('focus',()=>{pageHasFocus=true;if(document.visibilityState==='visible'&&(!tg||tg.isActive!==false))onMiniAppActive();},{capture:true});
if(tg?.onEvent){
 tg.onEvent('deactivated',onMiniAppInactive);
 tg.onEvent('activated',onMiniAppActive);
}
function applyServerProfile(p){if(!p)return;serverProfile={...serverProfile,...p};if(p.demo_balance!==undefined)state.balance=Number(p.demo_balance)||0;if(p.energy!==undefined)state.energy=clampEnergy(p.energy);if(p.taps!==undefined)state.taps=Number(p.taps)||0;}
function remainingLabel(ms){const sec=Math.max(0,Math.ceil(ms/1000));return Math.floor(sec/3600)+' soat '+Math.floor(sec%3600/60)+' daqiqa';}

if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#10110d');tg.setBackgroundColor?.('#10110d');tg.disableVerticalSwipes?.();}
if(tgUser){const fullName=[tgUser.first_name,tgUser.last_name].filter(Boolean).join(' ').trim();if((!saved.name||saved.name==='player')&&fullName)state.name=fullName.slice(0,18);}
const fmt=n=>Number(n).toFixed(2);
const today=()=>new Date().toLocaleDateString('en-CA');
function toast(message){const el=$('toast');el.textContent=message;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',2200);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Saqlashda xatolik yuz berdi');}}
function render(){
 const energy=clampEnergy(state.energy),level=Math.floor(state.balance/100)+1,levelProgress=state.balance%100,name=state.name||'player';
 $('balance').textContent=fmt(state.balance);
 const wallet=$('walletBalance');let walletValue=wallet.querySelector('[data-wallet-value]');
 if(!walletValue){wallet.innerHTML='<span data-wallet-value></span> <img class="robux-icon tiny" src="https://img.icons8.com/color/96/robux--v1.png" alt="Robux">';walletValue=wallet.querySelector('[data-wallet-value]');}
 walletValue.textContent=fmt(state.balance);
 $('taps').textContent=state.taps.toLocaleString('uz-UZ');$('player').textContent=name;$('welcomeName').textContent=(tgUser?.first_name||name);$('profileName').textContent=name;
 $('profileBalance').textContent=fmt(state.balance);$('profileTaps').textContent=state.taps.toLocaleString('uz-UZ');
 const avatar=$('profileAvatar');if(tgUser?.photo_url){const currentPhoto=avatar.querySelector('img');if(!currentPhoto||currentPhoto.src!==tgUser.photo_url){const photo=document.createElement('img');photo.src=tgUser.photo_url;photo.alt='Telegram profil rasmi';photo.decoding='async';photo.loading='eager';avatar.replaceChildren(photo);}avatar.classList.add('has-photo');}else{if(!avatar.querySelector('img'))avatar.textContent=(name.trim()[0]||'P').toUpperCase();avatar.classList.remove('has-photo');}
 $('level').textContent='LVL '+level;$('profileLevel').textContent='LVL '+level;$('levelProgress').textContent=fmt(levelProgress)+' / 100';$('progress').style.width=(levelProgress)+'%';
 $('energyText').textContent=energy+' / '+MAX_ENERGY;$('energyProgress').style.width=(energy/MAX_ENERGY*100)+'%';
 $('tap').disabled=energy<=0;$('tap').classList.toggle('energy-empty',energy<=0);
 $('dailyText').textContent='Reklamani oxirigacha ko‘ring va har safar +25 Robux oling.';
 $('claim').disabled=rewardAdBusy;$('claim').textContent=`Reklama orqali +${REWARDS.daily} Robux`;
 const energyAds=Math.min(3,Number(serverProfile.energy_ad_progress)||0);
 $('recharge').textContent=energy===MAX_ENERGY?'Energiya to‘liq':('Reklama ko‘rish · Energiya ('+energyAds+'/3)');
 const spinCredits=Number(serverProfile.ad_spin_credits)||0;
 if($('spinAd')){
  $('spinAd').hidden=false;
  $('spinAd').disabled=rewardAdBusy;
  $('spinAd').textContent='Reklama ko‘rib +1 spin';
 }
 if($('spin')&&!serverBusy){
  const canFreeSpin=serverProfile.daily_spin_available!==false;
  $('spin').hidden=!canFreeSpin&&spinCredits<=0;
  if(spinCredits>0){$('spin').disabled=false;$('spin').textContent='Qo‘shimcha spin ('+spinCredits+')';}
  else{$('spin').disabled=!canFreeSpin;$('spin').textContent='🎡 Spin aylantirish';}
 }
 $('nickname').value=document.activeElement===$('nickname')?$('nickname').value:(name==='player'?'':name);
 const withdrawForm=$('withdrawForm'),withdrawInfo=$('withdrawInfo');
 if(withdrawForm&&withdrawInfo){
  const canWithdraw=Number(state.balance)>=1000;
  withdrawForm.hidden=!canWithdraw;
  withdrawInfo.textContent=canWithdraw?'Minimal yechib olish: 1000 Robux. Balansingiz: '+fmt(state.balance)+' Robux.':'Yechib olish tugmasi 1000 Robux yig‘ilgach ochiladi. Hozir: '+fmt(state.balance)+' Robux.';
  const amount=$('withdrawAmount');if(amount&&!amount.matches(':focus')){amount.max=String(Math.floor(Number(state.balance)||0));amount.value=String(Math.min(Math.max(1000,Number(amount.value)||1000),Math.floor(Number(state.balance)||0)));}
 }

 $('recharge').disabled=energy===MAX_ENERGY;
}
function save(){persist();render();}
function showPage(id){document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===id));window.scrollTo({top:0,behavior:'instant'});stopInterstitialLoop();if(isMiniAppActive())startInterstitialLoop();if(tg?.BackButton){id==='home'?tg.BackButton.hide():tg.BackButton.show();}}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>{showPage(el.dataset.page);if(el.dataset.page==='ranking')renderLeaderboard();}));
tg?.BackButton?.onClick(()=>showPage('home'));
let tapQueue=0,tapFlushBusy=false,tapHoldTimer=null,tapFlushTimer=null,lastEnergyToast=0;
function animateTap(){
 const button=$('tap');button.classList.remove('tap-pop');void button.offsetWidth;button.classList.add('tap-pop');
 const feedback=$('tapFeedback');if(feedback){feedback.textContent='+0.01';feedback.classList.remove('show');void feedback.offsetWidth;feedback.classList.add('show');clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.classList.remove('show'),450);}
}
function scheduleTapFlush(delay=350){
 if(tapFlushTimer)return;
 tapFlushTimer=setTimeout(()=>{
  tapFlushTimer=null;
  flushTapQueue();
 },delay);
}
function queueTap(){
 if(!serverReady||serverBusy)return;
 if(state.energy<=0){
  if(tapHoldTimer){clearInterval(tapHoldTimer);tapHoldTimer=null;}
  if(Date.now()-lastEnergyToast>1800){toast('Energiya tugadi. 3 ta reklama ko‘rib tiklang.');lastEnergyToast=Date.now();}
  return;
 }
 state.energy=clampEnergy(state.energy-1);
 state.balance=Math.round((state.balance+0.01)*100)/100;
 state.taps+=1;tapQueue+=1;animateTap();render();persist();
 if(tapQueue>=20)flushTapQueue();
 else scheduleTapFlush();
}
async function flushTapQueue(){
 if(tapFlushBusy||!serverReady||tapQueue<=0)return;
 tapFlushBusy=true;
 try{
  while(tapQueue>0){
   const batch=Math.min(20,tapQueue);tapQueue-=batch;
   const d=await api('tap_batch',{count:batch});
   if(!d.profile)throw new Error('Server javobi noto‘g‘ri.');
   const applied=Number(d.profile.applied??batch);
   applyServerProfile(d.profile);
   if(applied<batch){tapQueue=0;if(tapHoldTimer){clearInterval(tapHoldTimer);tapHoldTimer=null;}toast('Energiya tugadi.');}
   state.energy=Math.max(0,state.energy-tapQueue);
   state.balance=Math.round((state.balance+tapQueue*0.01)*100)/100;
   state.taps+=tapQueue;
   render();persist();
  }
 }catch(e){
  tapQueue=0;applyServerProfile(serverProfile);render();persist();toast(e.message||'Tap saqlanmadi.');
 }finally{
  tapFlushBusy=false;
  if(tapQueue>0)flushTapQueue();
 }
}
$('tap').addEventListener('pointerdown',event=>{
 event.preventDefault();
 if(!serverReady){toast('Avval botdagi majburiy obunani bajaring.');return;}
 if(serverBusy)return;
 try{$('tap').setPointerCapture(event.pointerId);}catch{}
 queueTap();
 if(tapHoldTimer)clearInterval(tapHoldTimer);
 tapHoldTimer=setInterval(queueTap,100);
});
function stopTapHold(){if(tapHoldTimer){clearInterval(tapHoldTimer);tapHoldTimer=null;}if(tapFlushTimer){clearTimeout(tapFlushTimer);tapFlushTimer=null;}if(tapQueue>0)scheduleTapFlush(80);}
$('tap').addEventListener('pointerup',stopTapHold);
$('tap').addEventListener('pointercancel',stopTapHold);
$('tap').addEventListener('lostpointercapture',stopTapHold);
window.addEventListener('pointerup',stopTapHold,true);
window.addEventListener('pointercancel',stopTapHold,true);
window.addEventListener('blur',stopTapHold);
$('tap').addEventListener('contextmenu',event=>event.preventDefault());
$('recharge').addEventListener('click',async()=>{
 if(serverBusy||rewardAdBusy)return toast('Boshqa amal tugashini kuting.');
 if(Number(state.energy)>=MAX_ENERGY)return toast('Energiya allaqachon to‘liq.');
 const button=$('recharge');button.disabled=true;
 try{
  await ensureServerReady();
  await showRewardAd();
  const result=await api('claim_ad_reward',{placement:'energy'});
  if(!result?.ok||!result.profile)throw new Error(result?.error||'Energiya reklamasi tasdiqlanmadi.');
  applyServerProfile(result.profile);
  render();
  if(result.restored||Number(result.profile.energy)>=MAX_ENERGY){
   toast('3/3 reklama bajarildi. Energiya 1000 ga to‘ldi!');
  }else{
   toast('Energiya reklamasi: '+result.completed_ads+'/3. Yana '+(3-result.completed_ads)+' ta kerak.');
  }
 }catch(e){toast(e.message||'Reklama ishlamadi.');}
 finally{render();}
});
$('claim').addEventListener('click',async()=>{
 if(serverBusy||rewardAdBusy)return toast('Boshqa amal tugashini kuting.');
 const button=$('claim');button.disabled=true;button.textContent='Ilova ulanmoqda...';
 try{await ensureServerReady();button.textContent='Reklama yuklanmoqda...';await showRewardAd();const result=await api('claim_ad_reward',{placement:'daily'});applyServerProfile(result.profile);render();toast('+'+result.reward+' Robux qo‘shildi!');}
 catch(e){toast(e.message||'Reklamani ishga tushirib bo‘lmadi.');render();}
});
$('spinAd')?.addEventListener('click',async()=>{
 if(serverBusy||rewardAdBusy)return toast('Boshqa amal tugashini kuting.');
 const button=$('spinAd');button.disabled=true;button.textContent='Reklama yuklanmoqda...';
 try{
  await ensureServerReady();
  await showRewardAd();
  const result=await api('claim_ad_reward',{placement:'spin'});
  if(!result?.ok||!result.profile)throw new Error(result?.error||'Spin mukofoti tasdiqlanmadi.');
  applyServerProfile(result.profile);render();
  toast('+1 spin qo‘shildi!');
 }catch(e){toast(e.message||'Reklamani ishga tushirib bo‘lmadi.');render();}
});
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
   const values=matrix.match(/^matrix\(([^)]+)\)$/);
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
  if(d.profile){applyServerProfile(d.profile);}
  else state.balance=Math.round((state.balance+reward)*100)/100;
  if(!d.adSpin)serverProfile.daily_spin_available=false;
  $('spinResult').textContent='+'+reward+' Robux';
  $('spinText').textContent='Tabriklaymiz! +'+reward+' Robux yutdingiz. Keyingi bepul spin 24 soatdan keyin.';
  const credits=Number(serverProfile.ad_spin_credits)||0;
  btn.disabled=credits<=0;btn.textContent=credits>0?'Qo‘shimcha spin ('+credits+')':'Bugungi spin ishlatildi';save();
 }catch(e){
  loop.cancel();wheel.style.transition='transform .35s ease';wheel.style.transform='rotate(0deg)';
  const waiting=Number(serverProfile.ad_spin_credits||0)<=0&&String(e.message||'').includes('Keyingi bepul');
  btn.disabled=waiting;btn.textContent=waiting?'24 soatlik taymer':'🎡 Spin aylantirish';
  $('spinText').textContent='Spin amalga oshmadi. '+(waiting?'Qo‘shimcha spin uchun reklama ko‘ring yoki taymer tugashini kuting.':'Qayta urinib ko‘ring.');toast(e.message);
 }finally{serverBusy=false;}
});
let referralUrl='';
async function copyReferralLink(){
 if(!referralUrl){toast('Referal havola yuklanmoqda. Biroz kuting.');return;}
 try{
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(referralUrl);}
  else{
   const field=document.createElement('textarea');field.value=referralUrl;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();
   const copied=document.execCommand('copy');field.remove();if(!copied)throw new Error('copy failed');
  }
  toast('Referal havola nusxalandi!');
 }catch{toast('Havolani nusxalash imkoni bo‘lmadi.');}
}
$('copy').addEventListener('click',copyReferralLink);
document.querySelectorAll('[data-task]').forEach(button=>button.addEventListener('click',()=>{const type=button.dataset.task;const amount=type==='reward-ad'?REWARDS.ad:type==='channel'?REWARDS.channel:REWARDS.chat;toast('Mukofot: +'+amount+' Robux.');}));
function renderWithdrawals(rows){
 const host=$('withdrawHistory');if(!host)return;host.replaceChildren();
 if(!rows?.length){const p=document.createElement('small');p.textContent='Hozircha yechib olish so‘rovi yo‘q.';host.append(p);return;}
 for(const item of rows){
  const line=document.createElement('div');line.className='withdraw-history-row';
  const left=document.createElement('span');left.textContent=Number(item.amount).toLocaleString('uz-UZ')+' Robux · '+item.roblox_username;
  const right=document.createElement('b');right.textContent=item.status==='paid'?'Yuborildi':item.status==='rejected'?'Rad etildi':'Kutilmoqda';
  line.append(left,right);host.append(line);
 }
}
$('withdrawButton')?.addEventListener('click',async()=>{
 const button=$('withdrawButton');if(button.disabled)return;
 const username=$('robloxUsername').value.trim();
 const amount=Math.floor(Number($('withdrawAmount').value)||0);
 if(!/^[A-Za-z0-9_]{3,20}$/.test(username))return toast('Roblox username 3–20 belgi: harf, raqam yoki _ bo‘lsin.');
 if(amount<1000)return toast('Minimal yechib olish miqdori 1000 Robux.');
 if(amount>Number(state.balance))return toast('Balansingiz yetarli emas.');
 button.disabled=true;button.textContent='So‘rov yuborilmoqda...';
 try{
  await ensureServerReady();
  const result=await api('withdraw_request',{roblox_username:username,amount});
  applyServerProfile(result.profile);renderWithdrawals(result.withdrawals||[]);render();persist();
  toast('So‘rov qabul qilindi. Robux 1 hafta ichida yuboriladi.');
 }catch(e){toast(e.message||'So‘rov yuborilmadi.');}
 finally{button.disabled=false;button.textContent='Robux olish';}
});
$('save').addEventListener('click',()=>{const name=$('nickname').value.trim().replace(/[^a-zA-Z0-9_]/g,'').slice(0,18);if(name.length<2)return toast('Nickname kamida 2 ta belgi bo‘lsin');state.name=name;save();toast('Profil saqlandi');});
render();
$('adminPanelButton')?.addEventListener('click',()=>{window.location.href='./admin.html';});
async function ensureServerReady(){
 if(serverReady)return true;
 if(bootstrapPromise)return bootstrapPromise;
 bootstrapPromise=(async()=>{
  const d=await api('bootstrap');
  if(!d?.ok)throw new Error(d?.error||'Server hali tayyor emas.');
  serverReady=true;
  startInterstitialLoop();
  const p=d.profile||{};
  applyServerProfile(p);
  if(p.referral_code){
   referralUrl='https://t.me/BEPULrbx_bot/bepulrobux?startapp=ref_'+encodeURIComponent(p.referral_code);
   $('copy').disabled=false;
  }
  if(d.isAdmin===true){
   const adminButton=$('adminPanelButton');
   if(adminButton)adminButton.hidden=false;
  }
  if(p.first_name&&!saved.name)state.name=p.first_name;
  render();persist();
  await renderRequiredChannels();
  renderTasks(d.tasks||[],d.claims||[]);
  renderWithdrawals(d.withdrawals||[]);
  return true;
 })();
 try{return await bootstrapPromise;}
 catch(e){
  if(e.payload?.blocked&&Array.isArray(e.payload.missing))showMembershipGate(e.payload.missing);
  throw e;
 }finally{bootstrapPromise=null;}
}
(async()=>{try{await ensureServerReady();}catch(e){console.warn('FreeRobux API:',e.message);if(!e.payload?.blocked)toast(e.message||'Serverga ulanib bo‘lmadi. Qayta urinib ko‘ring.');}})();
function showMembershipGate(missing){
 if($('frMembershipGate'))return;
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
 const claimStatuses=new Map((claims||[]).map(x=>[String(x.task_id),x.status]));
 const adCard=document.createElement('article');adCard.className='earn-task';
 const adIcon=document.createElement('div');adIcon.className='earn-icon';adIcon.textContent='▶';
 const adCopy=document.createElement('div');adCopy.className='earn-copy';
 const adTitle=document.createElement('b');adTitle.textContent='Reklama ko‘rish';
 const adDesc=document.createElement('small');adDesc.textContent='Videoni oxirigacha ko‘ring va mukofot oling.';
 adCopy.append(adTitle,adDesc);
 const adReward=document.createElement('div');adReward.className='earn-reward';adReward.textContent='+10 Robux';
 const adTask=createAdsgramTask(async()=>{const result=await api('claim_ad_reward',{placement:'task'});applyServerProfile(result.profile);render();toast('+10 Robux qo‘shildi');save();});
  adCard.append(adIcon,adCopy,adReward,adTask);
  for(const task of (tasks||[])){
  const type=String(task.task_type||'custom');
  if(type==='ad')continue; // AdsGram task-67634 is rendered once above.
  const card=document.createElement('article');card.className='earn-task';
  const icon=document.createElement('div');icon.className='earn-icon '+(type==='chat'?'chat-icon':'channel-icon');icon.textContent=type==='chat'?'☏':type==='ad'?'▶':'✈';
  const copy=document.createElement('div');copy.className='earn-copy';
  const title=document.createElement('b');title.textContent=task.title||'Topshiriq';
  const desc=document.createElement('small');desc.textContent=task.target_member_count?'Obunachilar: '+(task.current_member_count??'—')+' / '+task.target_member_count:(task.description||'Topshiriqni bajaring');
  copy.append(title,desc);
  const reward=document.createElement('div');reward.className='earn-reward';reward.textContent='+'+(Number(task.reward)||0)+' Robux';
  card.append(icon,copy,reward);
  if(claimStatuses.get(String(task.id))==='completed'){
   const done=document.createElement('button');done.className='earn-button';done.textContent='Mukofot olingan';done.disabled=true;card.append(done);
  }else if(claimStatuses.get(String(task.id))==='pending'){
   const pending=document.createElement('button');pending.className='earn-button';pending.textContent='Admin tekshiruvida';pending.disabled=true;card.append(pending);
  }else if(type==='channel'||type==='chat'){
   const go=document.createElement('button');go.className='earn-button';go.textContent=type==='channel'?'➜ O‘tish':'➜ Chatga kirish';
   go.addEventListener('click',()=>{if(task.target_url){if(tg?.openTelegramLink)tg.openTelegramLink(task.target_url);else window.open(task.target_url,'_blank');}});
   const verify=document.createElement('button');verify.className='earn-button';verify.textContent='✓ Obuna bo‘ldim';
   verify.addEventListener('click',async()=>{verify.disabled=true;try{const result=await api('claim_task',{task_id:task.id});const amount=Number(result.reward)||0;state.balance=Math.round((state.balance+amount)*100)/100;save();verify.textContent='Mukofot olingan';go.disabled=true;toast('+'+amount+' Robux qo‘shildi');}catch(e){verify.disabled=false;toast(e.message);}});
   card.append(go,verify);
  }else{
   const action=document.createElement('button');action.className='earn-button';action.textContent='Bajarildi · Tekshirish';
   action.addEventListener('click',async()=>{action.disabled=true;try{const result=await api('claim_task',{task_id:task.id});if(result.pending){action.textContent='Admin tekshiruvida';toast('Topshiriq so‘rovi admin tasdig‘iga yuborildi.');return;}const amount=Number(result.reward)||0;state.balance=Math.round((state.balance+amount)*100)/100;save();action.textContent='Mukofot olingan';toast('+'+amount+' Robux qo‘shildi');}catch(e){action.disabled=false;toast(e.message);}});
   card.append(action);
  }
  host.append(card);
 }
}
async function renderLeaderboard(){
 const host=$('leaderboardList');if(!host)return;
 host.replaceChildren();const loading=document.createElement('p');loading.className='leaderboard-empty';loading.textContent='Reyting yuklanmoqda...';host.append(loading);
 try{
  const d=await api('leaderboard');const rows=Array.isArray(d.leaders)?d.leaders:[];
  host.replaceChildren();
  if(!rows.length){const empty=document.createElement('p');empty.className='leaderboard-empty';empty.textContent='Hozircha reytingda o‘yinchilar yo‘q.';host.append(empty);return;}
  rows.forEach((player,index)=>{
   const row=document.createElement('div');row.className='leaderboard-row';
   const place=document.createElement('span');place.className='leaderboard-place';place.textContent=String(index+1);
   const name=document.createElement('b');name.className='leaderboard-name';name.textContent=player.first_name||player.username||'O‘yinchi';
   const details=document.createElement('span');details.className='leaderboard-referrals';details.textContent='👥 Taklif: '+Number(player.referral_count||0);
   const amount=document.createElement('strong');amount.className='leaderboard-balance';amount.textContent=Number(player.demo_balance||0).toLocaleString('uz-UZ',{maximumFractionDigits:2})+' Robux';
   const info=document.createElement('div');info.className='leaderboard-player-info';info.append(name,details);
   row.append(place,info,amount);host.append(row);
  });
  leaderboardLoaded=true;
 }catch(e){host.replaceChildren();const error=document.createElement('p');error.className='leaderboard-empty';error.textContent='Reytingni yuklab bo‘lmadi. Qayta urinib ko‘ring.';host.append(error);}
}
async function renderRequiredChannels(){const host=$('requiredChannelList');if(!host||!serverReady)return;try{const d=await api('check_required');const missing=d.missing||[];host.replaceChildren();if(!missing.length)return;const heading=document.createElement('div');heading.className='interstitial-note';heading.innerHTML='<span class="pulse-dot"></span><div><b>Majburiy obuna</b><small>O‘yinni davom ettirish uchun quyidagi kanallarga obuna bo‘ling.</small></div>';host.append(heading);for(const ch of missing){const card=document.createElement('article');card.className='earn-task';const icon=document.createElement('div');icon.className='earn-icon channel-icon';icon.textContent='✈';const copy=document.createElement('div');copy.className='earn-copy';const title=document.createElement('b');title.textContent=ch.title;const small=document.createElement('small');small.textContent='Obuna bo‘lish shart';copy.append(title,small);const reward=document.createElement('div');reward.className='earn-reward';reward.textContent='Majburiy';const go=document.createElement('button');go.className='earn-button';go.textContent='O‘tish';go.onclick=()=>tg?.openTelegramLink?tg.openTelegramLink(ch.invite_url):window.open(ch.invite_url,'_blank');const verify=document.createElement('button');verify.className='earn-button';verify.textContent='Obuna bo‘ldim';verify.onclick=async()=>{try{const result=await api('check_required');if(!result.missing?.length){host.replaceChildren();toast('Obuna tasdiqlandi!');}else toast('Hali barcha kanallarga obuna bo‘lmagansiz.');}catch(e){toast(e.message);}};card.append(icon,copy,reward,go,verify);host.append(card);}}catch(e){console.warn(e.message);}}
})();