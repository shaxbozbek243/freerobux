(()=>{'use strict';
const KEY='fr_demo_v3',PREVIOUS=['fr_demo_v2','fr_demo_v1'],MAX_ENERGY=1000;
const $=id=>document.getElementById(id);
const clampEnergy=value=>Math.max(0,Math.min(MAX_ENERGY,Math.floor(Number(value)||0)));
const defaults={balance:0,taps:0,energy:MAX_ENERGY,last:'',name:'player'};
let saved={};
try{saved=JSON.parse(localStorage.getItem(KEY)||'null')||{};if(!Object.keys(saved).length){for(const oldKey of PREVIOUS){const old=JSON.parse(localStorage.getItem(oldKey)||'null');if(old){saved=old;break;}}}}catch{saved={};}
let state={...defaults,...saved};
state.balance=Math.max(0,Number(state.balance)||0);
state.taps=Math.max(0,Math.floor(Number(state.taps)||0));
state.energy=saved.energy===undefined?MAX_ENERGY:clampEnergy(saved.energy);
state.name=String(state.name||'player').slice(0,18);
let toastTimer,feedbackTimer;
const tg=window.Telegram?.WebApp;
if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#10110d');tg.setBackgroundColor?.('#10110d');tg.disableVerticalSwipes?.();}
const fmt=n=>Number(n).toFixed(2);
const today=()=>new Date().toLocaleDateString('en-CA');
function toast(message){const el=$('toast');el.textContent=message;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',2200);}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{toast('Saqlashda xatolik yuz berdi');}}
function render(){
 const energy=clampEnergy(state.energy),level=Math.floor(state.balance/100)+1,levelProgress=state.balance%100,name=state.name||'player';
 $('balance').textContent=fmt(state.balance);$('walletBalance').innerHTML=fmt(state.balance)+' <img class="robux-icon tiny" src="https://img.icons8.com/color/96/robux--v1.png" alt="Robux">';
 $('taps').textContent=state.taps.toLocaleString('uz-UZ');$('player').textContent=name;$('welcomeName').textContent=name;$('profileName').textContent=name;
 $('profileBalance').textContent=fmt(state.balance);$('profileTaps').textContent=state.taps.toLocaleString('uz-UZ');
 $('level').textContent='LVL '+level;$('profileLevel').textContent='LVL '+level;$('levelProgress').textContent=fmt(levelProgress)+' / 100';$('progress').style.width=(levelProgress)+'%';
 $('energyText').textContent=energy+' / '+MAX_ENERGY;$('energyProgress').style.width=(energy/MAX_ENERGY*100)+'%';
 $('tap').disabled=energy<=0;$('tap').classList.toggle('energy-empty',energy<=0);
 $('dailyText').textContent=state.last===today()?'bugungi bonus olindi.':'bugungi bonus hali olinmagan.';
 $('claim').disabled=state.last===today();$('claim').textContent=state.last===today()?'Bonus olindi':'Bonusni olish';
 $('nickname').value=document.activeElement===$('nickname')?$('nickname').value:(name==='player'?'':name);
 $('recharge').disabled=energy===MAX_ENERGY;
}
function save(){persist();render();}
function showPage(id){document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===id));window.scrollTo({top:0,behavior:'instant'});if(tg?.BackButton){id==='home'?tg.BackButton.hide():tg.BackButton.show();}}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>showPage(el.dataset.page)));
tg?.BackButton?.onClick(()=>showPage('home'));
$('tap').addEventListener('click',()=>{
 if(state.energy<=0){toast('Energiya tugadi. 3 ta reklama ko‘rib tiklang.');return;}
 state.energy=clampEnergy(state.energy-1);
 state.balance=Math.round((state.balance+0.01)*100)/100;
 state.taps+=1;
 const button=$('tap');button.classList.remove('tap-pop');void button.offsetWidth;button.classList.add('tap-pop');
 const feedback=$('tapFeedback');if(feedback){feedback.textContent='+0.01';feedback.classList.remove('show');void feedback.offsetWidth;feedback.classList.add('show');clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>feedback.classList.remove('show'),550);}
 save();
});
$('recharge').addEventListener('click',()=>toast('3 ta reklama ulanishi keyingi bosqichda. Hozircha energiya avtomatik berilmaydi.'));
$('claim').addEventListener('click',()=>{if(state.last===today())return toast('Kunlik bonus allaqachon olingan');state.last=today();state.balance=Math.round((state.balance+25)*100)/100;save();toast('+25 demo Robux!');});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);toast('Havola nusxalandi. Bot referali keyin ulanadi.');}catch{toast('Havolani nusxalash uchun bot ulanishi kerak.');}});
document.querySelectorAll('[data-task]').forEach(button=>button.addEventListener('click',()=>toast('Bu vazifa hali ulanmagan. Keyingi bosqichda reklama va Telegram tekshiruvi qo‘shiladi.')));
$('save').addEventListener('click',()=>{const name=$('nickname').value.trim().replace(/[^a-zA-Z0-9_]/g,'').slice(0,18);if(name.length<2)return toast('Nickname kamida 2 ta belgi bo‘lsin');state.name=name;save();toast('Profil saqlandi');});
render();
})();