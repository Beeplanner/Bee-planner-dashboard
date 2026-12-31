/* The app is encrypted in content-*.bin. A customer's code opens its key in keys.json. */
window.BEE=(()=>{
const $=i=>document.getElementById(i),V='__VERSION__',SAVE='bee-dash-code',gate=$('gate'),inp=$('code'),err=gate.querySelector('.err'),go=$('go');
const raw=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){return null}};
const me={first:false,install:null};let app=null,on=false;
// the gate wears the colours of the last used theme
try{const p=JSON.parse(ls('bee-dash-paint'));if(p){for(const[a,b]of[['gbg','bg'],['gcard','card'],['gsoft','soft'],['gline','line'],['gtext','text'],['gmuted','muted'],['gbrand','brand'],['gon','on'],['logo','logo']])if(/^#[0-9a-f]{6}$/i.test(p[b]))gate.style.setProperty('--'+a,p[b]);if(p.dark)gate.style.setProperty('--gerr','#ff9a90')}}catch(e){}
async function get(u){const r=await fetch(u);if(!r.ok)throw Error(r.status);return r}
const aes=async(k,d)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.subarray(0,12)},await crypto.subtle.importKey('raw',k,'AES-GCM',false,['decrypt']),d.subarray(12)));
const clean=t=>t.replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-1776).toUpperCase().replace(/[^A-Z0-9]/g,'');
// true when the code is right, false when it is not; throws when files cannot be loaded
async function open(text){
 const code=clean(text);if(code.length!==16)return false;
 const k=await(await get('keys.json')).json();
 const d=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:raw(k.salt),iterations:k.rounds},await crypto.subtle.importKey('raw',new TextEncoder().encode(code),'PBKDF2',false,['deriveBits']),384));
 const box=k.keys[btoa(String.fromCharCode(...d.subarray(0,16)))];if(!box)return false;
 const js=await aes(await aes(d.subarray(16),raw(box)),new Uint8Array(await(await get(k.content)).arrayBuffer()));
 app=JSON.parse(new TextDecoder().decode(js));ls(SAVE,code);ls('bee_planner_bac_unlocked_v2',null);return true}
function run(){
 const c=document.createElement('style'),s=document.createElement('script');c.textContent=app.css;document.head.append(c);
 $('app').innerHTML=app.html;s.textContent=app.js;app=null;on=true;document.body.append(s);
 gate.classList.add('out');setTimeout(()=>gate.remove(),450)}
function ask(msg){gate.classList.remove('wait');err.textContent=msg||''}
const NET='ما قدرناش نحمّلو التطبيق، تأكد من الإنترنت وعاود';
let busy=false;
async function enter(){
 if(busy)return;busy=true;err.textContent='';go.disabled=true;go.textContent='لحظة…';
 let ok,net;try{ok=await open(inp.value)}catch(e){net=true}
 busy=false;go.disabled=false;go.textContent='تفعيل والدخول';
 if(ok){me.first=true;inp.blur();return run()}
 ask(net?NET:'كود التفعيل غير صحيح، يرجى التأكد وإعادة المحاولة.');gate.classList.remove('bad');void gate.offsetWidth;gate.classList.add('bad');inp.focus()}
go.onclick=enter;inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();enter()}};
inp.oninput=()=>{const c=clean(inp.value).slice(0,16);if(inp.selectionStart===inp.value.length)inp.value=c.replace(/(.{4})(?=.)/g,'$1-')};
me.lock=()=>ls(SAVE,null);
const old=ls(SAVE);
if(old){gate.classList.add('wait');open(old).then(ok=>{if(ok)return run();ls(SAVE,null);ask('هذا الكود ما عادش يخدم، تواصل مع البائع')}).catch(()=>{ask(NET);inp.value=old})}
else if(ls('bee_planner_bac_unlocked_v2'))$('gmsg').textContent='التطبيق تجدّد وولى كل واحد عندو كود خاص بيه. اطلب الكود الجديد من البائع، وبياناتك مازالت محفوظة.';
/* install button */
let prompt;const ib=$('install');
addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e;ib.hidden=false;me.install=()=>{if(prompt){prompt.prompt();prompt=null;me.install=null;ib.hidden=true}}});
ib.onclick=()=>me.install&&me.install();addEventListener('appinstalled',()=>{ib.hidden=true;me.install=null});
/* offline copy and updates */
if('serviceWorker'in navigator&&location.protocol.startsWith('http')){
 const sw=navigator.serviceWorker,b=$('update');
 sw.register('sw.js').then(r=>{const check=()=>{if(document.hidden)return;r.update().catch(()=>{});if(r.active)r.active.postMessage('check')};check();document.addEventListener('visibilitychange',check);addEventListener('online',check)}).catch(()=>{});
 sw.addEventListener('message',e=>{if(!e.data.version||e.data.version===V)return;
  let last=1;try{last=sessionStorage.getItem('bee-dash-up');sessionStorage.setItem('bee-dash-up',e.data.version)}catch(x){}
  if(!on&&!busy&&!inp.value&&last!==e.data.version)location.reload();else b.hidden=false});
 b.onclick=()=>{if(!window.APP_BUSY||!APP_BUSY()||confirm('كاين جلسة ولا نافذة مفتوحة، نحدّثو دروك؟'))location.reload()}}
return me})();
