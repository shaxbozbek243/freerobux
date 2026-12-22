(()=>{'use strict';
const KEY='fr_demo_v2',OLD='fr_demo_v1',MAX_ENERGY=1000;
const $=id=>document.getElementById(id);
const defaults={balance:0,taps:0,energy:MAX_ENERGY,last:'',name:'player'};
let state={...defaults};
try{const saved=JSON.parse(localStorage.getItem(KEY)||localStorage.getItem(OLD)||'{}');state={...defaults,...saved};state.balance=Number(state.balance)||0;state.taps=Number(state.taps)||0;state.energy=Math.max(0,Math.min(MAX_ENERGY,Number.isFinite(Number(saved.energy))?Number(saved.energy):MAX_ENERGY));}catch{}
let toastTimer;
const tg=window.Telegram?.WebApp;
if(tg){tg.ready();tg.expand();tg.setHeaderColor?.('#11120f');tg.setBackgroundColor?.('#10120f');tg.disableVerticalSwipes?.();}
const fmt=n=>Number(n).toLocaleString('uz-UZ',{minimumFractionDigits:2,maximumFractionDigits:2});
function toast(message){const el=$('toast');el.textContent=message;el.style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.style.display='none',2300);}
function today(){return new Date().toLocaleDateString('en-CA');}
function render(){
 const name=state.name||'player',level=Math.floor(state.balance/100)+1,progress=state.balance%100,energy=Math.max(0,Math.min(MAX_ENERGY,state.energy));
 $('balance').textContent=fmt(state.balance);$('walletBalance').innerHTML=fmt(state.balance)+' <img class="robux-icon tiny" src="https://img.icons8.com/color/96/robux--v1.png" alt="Robux">';
 $('taps').textContent=state.taps.toLocaleString('uz-UZ');$('player').textContent=name;$('welcomeName').textContent=name;$('profileName').textContent=name;
 $('profileBalance').textContent=fmt(state.balance);$('profileTaps').textContent=state.taps.toLocaleString('uz-UZ');
 $('level').textContent='LVL '+level;$('profileLevel').textContent='LVL '+level;$('levelProgress').textContent=fmt(progress)+' / 100';$('progress').style.width=progress+'%';
 $('energyText').textContent=energy.toLocaleString('uz-UZ')+' / '+MAX_ENERGY;$('energyProgress').style.width=(energy/MAX_ENERGY*100)+'%';
 $('tap').disabled=energy<1;$('tap').setAttribute('aria-label',energy<1?'Energiya tugadi':'Har bosishda 0.01 demo Robux olish');
 $('dailyText').textContent=state.last===today()?'bugungi bonus olindi.':'bugungi bonus hali olinmagan.';
 $('claim').disabled=state.last===today();$('claim').textContent=$('claim').disabled?'Bonus olindi':'Bonusni olish';
 $('nickname').value=document.activeElement===$('nickname')?$('nickname').value:(name==='player'?'':name);
 $('recharge').disabled=energy===MAX_ENERGY;
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}render();}
function showPage(id){document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===id));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===id));window.scrollTo({top:0,behavior:'instant'});if(tg?.BackButton){id==='home'?tg.BackButton.hide():tg.BackButton.show();}}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>showPage(el.dataset.page)));
tg?.BackButton?.onClick(()=>showPage('home'));
$('tap').addEventListener('click',()=>{
 if(state.energy<1)return toast('Energiya tugadi. Uni 3 ta reklama orqali tiklash mumkin.');
 state.energy=Math.max(0,state.energy-1);state.balance=Math.round((state.balance+0.01)*100)/100;state.taps++;
 const tap=$('tap');tap.classList.remove('tap-pop');void tap.offsetWidth;tap.classList.add('tap-pop');save();
});
$('recharge').addEventListener('click',()=>toast('Reklama hali ulanmagan. Keyingi bosqichda 3 ta reklama ko‘rilgach energiya 1000 ga to‘ladi.'));
$('claim').addEventListener('click',()=>{if(state.last===today())return toast('Kunlik bonus allaqachon olingan');state.last=today();state.balance=Math.round((state.balance+25)*100)/100;save();toast('+25 demo Robux!');});
$('copy').addEventListener('click',async()=>{const link=tg?.initDataUnsafe?.start_param?location.href:location.href;try{await navigator.clipboard.writeText(link);toast('Havola nusxalandi. Bot referali keyin ulanadi.');}catch{toast('Referal havolasi uchun bot ulanishi kerak.');}});
document.querySelectorAll('[data-task]').forEach(button=>button.addEventListener('click',()=>toast('Bu vazifa hali ulanmagan. Reklama va Telegram tekshiruvi keyingi bosqichda qo‘shiladi.')));
$('save').addEventListener('click',()=>{const name=$('nickname').value.trim().replace(/[^a-zA-Z0-9_]/g,'').slice(0,18);if(name.length<2)return toast('Nickname kamida 2 ta belgi bo‘lsin');state.name=name;save();toast('Profil saqlandi');});
render();
})();