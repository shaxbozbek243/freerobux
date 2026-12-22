(()=>{'use strict';
const KEY='freerobux_demo_v2';
const defaults={balance:0,taps:0,bonus:0,tasks:[],lastDaily:'',name:'player',refs:0};
let state={...defaults};
try{const saved=JSON.parse(localStorage.getItem(KEY)||'{}');state={...defaults,...saved};}catch{}
const $=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString('en-CA');
function save(){localStorage.setItem(KEY,JSON.stringify(state));render();}
let toastTimer;
function toast(message){const el=$('toast');el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2300);}
function level(){return Math.floor(state.balance/100)+1;}
function render(){
  const lvl=level(),progress=state.balance%100;
  $('balance').textContent=state.balance.toLocaleString('en-US');
  $('walletBalance').textContent=state.balance.toLocaleString('en-US');
  $('level').textContent=lvl;$('walletLevel').textContent=lvl;
  $('nextLevel').textContent='keyingi level: '+(lvl*100)+' ball';
  $('progressText').textContent=progress+' / 100';
  $('progressBar').style.width=progress+'%';
  $('tapCount').textContent=state.taps.toLocaleString('en-US');
  $('bonusCount').textContent=state.bonus;
  $('taskCount').textContent=state.tasks.length;
  $('refCount').textContent=state.refs;
  $('playerName').textContent=state.name;
  $('helloName').textContent=state.name;
  $('nameInput').value=state.name==='player'?'':state.name;
  const claimed=state.lastDaily===today();
  $('dailyStatus').textContent=claimed?'bugungi bonus olindi. ertaga yana keling!':'bugungi bonus hali olinmagan.';
  $('dailyClaim').disabled=claimed;
  $('dailyClaim').textContent=claimed?'bonus olindi ✓':'bonusni olish';
}
function go(page){document.querySelectorAll('.page').forEach(el=>el.classList.toggle('active',el.id===page));document.querySelectorAll('.nav-item').forEach(el=>el.classList.toggle('active',el.dataset.page===page));window.scrollTo({top:0,behavior:'smooth'});}
document.querySelectorAll('[data-page]').forEach(el=>el.addEventListener('click',()=>go(el.dataset.page)));
$('tapButton').addEventListener('click',()=>{state.balance++;state.taps++;save();const btn=$('tapButton');btn.classList.add('pop');setTimeout(()=>btn.classList.remove('pop'),100);});
$('dailyClaim').addEventListener('click',()=>{if(state.lastDaily===today())return toast('bugungi bonusni olib bo‘lgansiz');state.lastDaily=today();state.balance+=25;state.bonus++;save();toast('+25 demo ball qo‘shildi!');});
function claimTask(id,condition,reward){if(state.tasks.includes(id))return toast('bu vazifa avval bajarilgan');if(!condition)return toast('avval shartni bajaring');state.tasks.push(id);state.balance+=reward;save();toast('+'+reward+' demo ball qo‘shildi');}
$('taskOne').addEventListener('click',()=>toast('telegram kanali ulanmagan — mukofot berilmadi'));
$('taskTwo').addEventListener('click',()=>claimTask('first50',state.taps>=50,25));
$('copyRef').addEventListener('click',async()=>{toast('bot username sozlangandan keyin havola ishlaydi');});
$('saveName').addEventListener('click',()=>{const name=$('nameInput').value.trim().replace(/[^a-zA-Z0-9_]/g,'').slice(0,18);if(name.length<2)return toast('nickname kamida 2 ta belgi bo‘lsin');state.name=name;save();toast('nickname saqlandi');});
$('resetGame').addEventListener('click',()=>{if(!confirm('demo natijalari qayta boshlansinmi?'))return;state={...defaults};save();go('home');toast('o‘yin qayta boshlandi');});
render();
})();