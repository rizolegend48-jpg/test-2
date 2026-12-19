/* ===== part 2 ===== */
(function(){
const $=id=>document.getElementById(id);
let mode='code';
const input=$('number'),go=$('go'),goText=$('goText'),field=$('field'),preview=$('preview');
const res=$('res'),resIdle=$('resIdle'),resCode=$('resCode'),copyBtn=$('copyBtn'),regenBtn=$('regenBtn'),howto=$('howto');
const timer=$('timer'),timeLeft=$('timeLeft'),bar=$('bar'),barFill=$('barFill'),timerLabel=$('timerLabel'),RING=2*Math.PI*52,waiting=$('waiting'),success=$('success');
const srvBox=$('srvBox'),srvHead=$('srvHead'),srvGrid=$('srvGrid'),srvTitle=$('srvTitle'),srvSub=$('srvSub'),onlineTxt=$('onlineTxt'),srvNote=$('srvNote');
const DEFAULT_CC='92', LIFETIME=120;
let servers=[], selected=null, userPicked=false, currentCode='', countdown=null, poller=null, pollNumber='', pollBase='', lang='en', busy=false, step=1;

/* ---------- text ---------- */
const EN={
  aboutTxt:'A fast WhatsApp bot you connect with a pairing code. Pick a server, enter your number, and you are set.',
  close:'Close', tool:'WhatsApp Pairing Tool',
  heroBig:'<span class="hl1">Connect your <span class="hw">WhatsApp</span></span><span class="hl2">Get pairing code</span>',
  stServer:'Server', stNumber:'Number', stCode:'Code', tapChoose:'Tap to choose',
  lblNumber:'WhatsApp number',
  hint:'Include the country code. If you type 03XX, Pakistan (+92) is added for you.',
  idle:'Your pairing code will appear here', expires:'Code expires in',
  waiting:'Waiting for you to enter the code in WhatsApp... it will detect the connection automatically.',
  okTitle:'Bot connected!', okText:'Start using commands on your WhatsApp. Type',
  howTitle:'How to link on WhatsApp',
  s1:'Open WhatsApp and go to <em>Linked devices</em>.',
  s2:'Tap <em>Link a device</em>.',
  s3:'Choose <em>Link with phone number instead</em> and enter the code.',
  f1:'Song &amp; video download', f2:'Channel reacts &amp; follow',
  f3:'Islamic cartoons &amp; naat', f4:'Anime &amp; stickers',
  channel:'Channel', youtube:'YouTube',
  faqTitle:'Code not arriving or not working?',
  q1:'Use the number with country code, e.g. 923001234567.',
  q2:'Enter the code in WhatsApp within 2 minutes, or press <em>New code</em>.',
  q3:'Use the same number that is active on this phone.',
  q4:'If a server is full or offline, choose another one.'
};
const UR={}; document.querySelectorAll('[data-i]').forEach(e=>{UR[e.dataset.i]=e.innerHTML});
const T={ur:UR,en:EN};

const MSG={
 ur:{
   gen:'Generate Pairing Code', busy:'Code ban raha hai...', copy:'Copy pairing code', copied:'✓ Code copied',
   regen:'↻ Naya code', pick:'Server chunein', selSub:'Select a server',
   needNum:'Apna WhatsApp number likhein.',
   badLen:'Number 8 se 15 digits ka hona chahiye, country code ke saath.',
   expired:'Code expire ho gaya',
   conn:'Server se connect nahi hua. Doosra server chunein ya dobara try karein.',
   progress:'Connection chal raha hai, thodi der ruk kar dobara try karein.',
   reconn:'Is number ka session pehle se hai, reconnect ho raha hai.',
   wait:'Pair code generate ho raha hai...', manual:'Code ko manually select karein',
   generic:'Kuch galat hua. Thori der baad dobara try karein.',
   preview:'Pair hoga:', full:'FULL', off:'OFFLINE', free:'free', linked:'linked accounts',
   auto:'Sab se khali server khud chun liya gaya', none:'Koi server online nahi'
 },
 en:{
   gen:'Generate Pairing Code', busy:'Generating code...', copy:'Copy pairing code', copied:'✓ Code copied',
   regen:'↻ New code', pick:'Select a server', selSub:'Select a server',
   needNum:'Please enter your WhatsApp number.',
   badLen:'Number must be 8 to 15 digits including the country code.',
   expired:'Code expired',
   conn:'Could not reach the server. Pick another server or try again.',
   progress:'A connection is in progress, wait a moment and try again.',
   reconn:'A session already exists for this number, reconnecting.',
   wait:'Generating pairing code...', manual:'Select the code manually',
   generic:'Something went wrong. Please try again shortly.',
   preview:'Will pair:', full:'FULL', off:'OFFLINE', free:'free', linked:'linked accounts',
   auto:'The least busy server was picked for you', none:'No server is online'
 }
};
const M=k=>MSG[lang][k];

function updateIdle(){
  const sp=resIdle&&resIdle.querySelector('span');
  if(sp) sp.innerHTML=mode==='qr'?'Your QR code will appear here':((T[lang]&&T[lang].idle)||sp.innerHTML);
}
function applyLang(){
  document.documentElement.lang=lang==='ur'?'ur':'en';
  document.querySelectorAll('[data-i]').forEach(e=>{
    if(T[lang][e.dataset.i]!==undefined) e.innerHTML=T[lang][e.dataset.i];
  });
  setBusy(busy); copyBtn.textContent=M('copy'); regenBtn.textContent=M('regen'); updateIdle();
  updatePreview(); renderServers();
}

/* ---------- theme ---------- */
function setTheme(t){
  document.documentElement.dataset.theme=t;
  $('themeBtn').textContent=t==='dark'?'🌙':'☀️';
  document.querySelector('meta[name=theme-color]').content=t==='dark'?'#183054':'#dbe7f8';
  try{localStorage.setItem('rizo_theme',t)}catch(_){}
}
let th='dark'; try{th=localStorage.getItem('rizo_theme')||'dark'}catch(_){}
$('themeBtn').addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));

/* ---------- steps ---------- */
function setStep(n){
  step=n;
  [1,2,3].forEach(i=>{
    const e=$('st'+i);
    e.classList.toggle('on',i===n);
    e.classList.toggle('done',i<n);
  });
  $('sl1').classList.toggle('on',n>1);
  $('sl2').classList.toggle('on',n>2);
}

/* ---------- servers ---------- */
function fetchT(url,ms){
  const c=new AbortController();
  const t=setTimeout(()=>c.abort(),ms);
  return fetch(url,{signal:c.signal,cache:'no-store',headers:{Accept:'application/json'}})
    .finally(()=>clearTimeout(t));
}
async function loadServerList(){
  let list=null;
  for(const u of ['servers.json','/api/servers']){
    try{
      const r=await fetchT(u,4000);
      if(!r.ok) continue;
      const d=await r.json();
      list=Array.isArray(d)?d:d.servers;
      /* naya format: sirf ek bar url likhein: {"url":"https://...","count":10} */
      if(!Array.isArray(list)&&d&&!Array.isArray(d)&&d.url){
        var n=Math.max(1,Math.min(parseInt(typeof d.servers==='number'?d.servers:d.count,10)||10,30));
        list=Array.from({length:n},function(_,i){return {id:String(i+1),name:'Server '+String(i+1).padStart(2,'0'),url:d.url}});
      }
      if(list&&list.length) break;
    }catch(_){}
  }
  if(!list||!list.length) list=[{name:'Server 01',url:''}];
  servers=list.map((s,i)=>({
    id:String(s.id||i+1),
    name:s.name||('Server '+String(i+1).padStart(2,'0')),
    url:String(s.url||'').replace(/\/+$/,''),
    online:null, active:0, capacity:50, full:false, ms:0
  }));
  /* bot server se connection pehle hi khol lo (button dabate hi DNS/TLS ka intezar na ho) */
  try{ const pu=[...new Set(servers.map(x=>x.url).filter(Boolean))][0]; if(pu){ const l=document.createElement('link'); l.rel='preconnect'; l.href=pu; l.crossOrigin='anonymous'; document.head.appendChild(l); } }catch(_){}
}
async function probe(s){
  const t0=performance.now();
  if(!s.url||/YOUR-APP/i.test(s.url)||s.url===location.origin){ s.online=false; s.ms=0; return; }
  try{
    const r=await fetchT(s.url+'/api/server-info?server='+encodeURIComponent(s.id),4000);
    if(!r.ok) throw 0;
    const d=await r.json();
    s.online=true;
    s.active=+d.active||0;
    s.capacity=+d.capacity||50;
    s.full=!!d.full||s.active>=s.capacity;
  }catch(_){
    try{
      const r=await fetchT(s.url+'/ping',4000);
      if(!r.ok) throw 0;
      const d=await r.json();
      if(!d||d.status!=='active') throw 0;
      s.online=true;
      s.active=+d.activeSessions||0;
      s.capacity=50;
      s.full=s.active>=50;
    }catch(__){s.online=false}
  }
  s.ms=Math.round(performance.now()-t0);
}
const barsOf=s=>!s.online?0:s.ms<350?4:s.ms<800?3:s.ms<1600?2:1;
const usable=s=>s.online&&!s.full;
function bestServer(){
  return servers.filter(usable).sort((a,b)=>a.active/a.capacity-b.active/b.capacity)[0]||null;
}
function ico(){
  return '<svg class="si" viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/></svg>';
}
function renderServers(){
  const on=servers.filter(s=>s.online).length;
  onlineTxt.textContent=on+' online';
  const hOn=$('hintOn'); if(hOn) hOn.textContent=on+'/'+servers.length+' online';
  const linked=servers.reduce((a,s)=>a+(s.online?s.active:0),0);
  $('foot').textContent='PAIRING PORTAL · '+linked+' '+M('linked').toUpperCase();
  if(selected){
    srvTitle.textContent=selected.name;
    srvSub.textContent=selected.active+'/'+selected.capacity+' · '+(selected.capacity-selected.active)+' '+M('free');
  }else{
    srvTitle.textContent=M('selSub');
    srvSub.textContent=T[lang].tapChoose;
  }
  srvGrid.innerHTML='';
  const btns=[];
  servers.forEach((s,ix)=>{
    const b=document.createElement('button');
    b.type='button'; b.setAttribute('role','option');
    const dis=!usable(s);
    const pct=s.online&&s.capacity?Math.round(Math.min(1,s.active/s.capacity)*100):0;
    b.className='sv-item'+(selected===s?' sel':'')+(dis?' dis':'');
    b.setAttribute('aria-selected',selected===s?'true':'false');
    b.innerHTML='<span class="sv-dot'+(s.online?' on':'')+'"></span><span class="sv-n"><span class="sv-top"><b></b><span class="sv-sig l'+barsOf(s)+'"><i></i><i></i><i></i><i></i></span></span><span class="sv-bar"><i style="width:'+pct+'%"></i></span><span class="sv-cap"></span></span>'+(dis?'<span class="sv-badge">'+(s.online?M('full'):M('off'))+'</span>':'');
    b.querySelector('b').textContent=s.name;
    b.querySelector('.sv-cap').textContent=s.online?(s.active+'/'+s.capacity):'—';
    b.addEventListener('click',()=>{
      if(dis) return;
      selected=s; userPicked=true;
      renderServers();
      sxClose();
      if(step<2) setStep(2);
      input.focus({preventScroll:true});
    });
    btns.push(b);
  });
  btns.forEach(x=>srvGrid.appendChild(x));
  srvNote.textContent=(!userPicked&&selected)?M('auto'):(on===0?M('none'):'');
}
/* 10 servers ek hi URL par hon to ab 10 ki jagah 1 request jati hai (/api/servers) */
async function probeAll(){
  const groups=new Map();
  servers.forEach(s=>{
    if(!s.url||/YOUR-APP/i.test(s.url)||s.url===location.origin){ s.online=false; s.ms=0; return; }
    if(!groups.has(s.url)) groups.set(s.url,[]);
    groups.get(s.url).push(s);
  });
  await Promise.all([...groups].map(async ([url,list])=>{
    const t0=performance.now();
    try{
      const r=await fetchT(url+'/api/servers',4000);
      if(!r.ok) throw 0;
      const d=await r.json();
      const rows=Array.isArray(d)?d:(d.servers||[]);
      const byId=new Map(rows.map(x=>[String(x.id),x]));
      const ms=Math.round(performance.now()-t0);
      const miss=[];
      list.forEach(s=>{
        const x=byId.get(s.id);
        if(!x){ miss.push(s); return; }
        s.online=x.online!==false;
        s.active=+x.active||0;
        s.capacity=+x.capacity||50;
        s.full=!!x.full||s.active>=s.capacity;
        s.ms=ms;
      });
      if(miss.length) await Promise.all(miss.map(probe));
    }catch(_){
      await Promise.all(list.map(probe));   // purana tareeqa (bot ka version purana ho to)
    }
  }));
}
let refreshing=null;
function refreshServers(){
  if(refreshing) return refreshing;
  refreshing=(async()=>{
    try{ await probeAll(); }
    finally{ refreshing=null; }
    if(selected&&!usable(selected)){selected=null;userPicked=false}
    if(!selected){const b=bestServer(); if(b) selected=b}
    renderServers();
  })();
  return refreshing;
}
function sxAnim(){}
function sxClose(){
  if(!srvBox.classList.contains('open')) return;
  srvBox.classList.remove('open');
  srvHead.setAttribute('aria-expanded','false');
}
srvHead.addEventListener('click',()=>{
  if(srvBox.classList.contains('open')){ sxClose(); return; }
  srvBox.classList.add('open');
  srvHead.setAttribute('aria-expanded','true');
  sxAnim();
});

/* ---------- number helpers ---------- */
function normalize(v){
  let n=String(v||'').replace(/\D/g,'');
  if(n.startsWith('00')) n=n.slice(2);
  if(n.startsWith(DEFAULT_CC+'0')&&n.length===DEFAULT_CC.length+11) n=DEFAULT_CC+n.slice(DEFAULT_CC.length+1);
  else if(n.startsWith('0')) n=DEFAULT_CC+n.slice(1);
  return n;
}
const pretty=n=>n?'+'+n.replace(/^(\d{2})(\d{3})(\d+)$/,'$1 $2 $3'):'';
function updatePreview(){
  const n=normalize(input.value);
  preview.innerHTML=n.length>=8?M('preview')+' <b>'+pretty(n)+'</b>':'';
}
function setBusy(b){
  busy=b; go.disabled=b;
  go.classList.toggle('loading',b);
  goText.textContent=b?M('busy'):(mode==='qr'?'Generate QR':M('gen'));
}

/* ---------- result area ---------- */
function resetState(){
  clearInterval(countdown); clearInterval(poller);
  countdown=poller=null;
  timer.classList.remove('show');
  waiting.classList.remove('show');
  success.classList.remove('show');
  copyBtn.classList.remove('show');
  regenBtn.classList.remove('show');
  howto.classList.remove('show');
  currentCode='';
}
function showMsg(text,cls){
  if(typeof text!=='string'){
    try{ text=(text&&(text.message||text.error||text.details))||JSON.stringify(text) }catch(_){ text=String(text) }
    if(typeof text!=='string') try{ text=JSON.stringify(text) }catch(_){ text='Error' }
  }
  resetState();
  res.className='res'+(cls?' '+cls:'');
  resIdle.style.display='none';
  resCode.style.display='block';
  resCode.textContent=text;
}
function showCode(code){
  resetState();
  currentCode=String(code);
  res.className='res';
  resIdle.style.display='none';
  resCode.style.display='block';
  resCode.innerHTML='';
  const clean=currentCode.replace(/[^A-Za-z0-9]/g,'');
  const chars=clean.length===8?(clean.slice(0,4)+'-'+clean.slice(4)).split(''):currentCode.split('');
  const card=document.createElement('div');
  card.className='pc-card';
  const lab=document.createElement('div');
  lab.className='pc-label'; lab.textContent='YOUR PAIRING CODE';
  const w=document.createElement('div');
  w.className='pc-row'; w.setAttribute('aria-label',currentCode);
  let k=0;
  chars.forEach(c=>{
    if(c==='-'){const s=document.createElement('span');s.className='pc-sep';w.appendChild(s);return}
    const d=document.createElement('div');
    d.className='pc-ch';
    d.textContent=c;
    d.style.animationDelay=(k++*70)+'ms';
    w.appendChild(d);
  });
  card.appendChild(lab); card.appendChild(w);
  resCode.appendChild(card);
  copyBtn.textContent=M('copy');
  copyBtn.classList.remove('done');
  copyBtn.classList.add('show');
  howto.classList.add('show');
  waiting.classList.add('show');
  setStep(3);
  startCountdown();
  startPolling();
}
function startCountdown(){
  let left=LIFETIME;
  timer.classList.add('show');
  bar.classList.remove('low');
  timerLabel.textContent=M('expires');
  barFill.style.transition='none'; paint(); void barFill.getBoundingClientRect(); barFill.style.transition='';
  countdown=setInterval(()=>{
    left--; paint();
    if(left<=0){clearInterval(countdown); onExpire()}
  },1000);
  function paint(){
    timeLeft.innerHTML=Math.floor(left/60)+'<i>:</i>'+String(left%60).padStart(2,'0');
    barFill.style.strokeDashoffset=(RING*(1-Math.max(0,left)/LIFETIME)).toFixed(2);
    bar.classList.toggle('low',left<=30);
    timer.style.setProperty('--p',(Math.max(0,left)/LIFETIME).toFixed(4));
  }
}
function onExpire(){
  clearInterval(poller);
  waiting.classList.remove('show');
  copyBtn.classList.remove('show');
  regenBtn.textContent=M('regen');
  regenBtn.classList.add('show');
  timeLeft.textContent='0:00'; timer.style.setProperty('--p',0);
  timerLabel.textContent=M('expired');
}
function startPolling(){
  clearInterval(poller);
  let tries=0;
  poller=setInterval(async()=>{
    if(++tries>60){clearInterval(poller);return}
    try{
      const r=await fetchT(pollBase+'/status?number='+encodeURIComponent(pollNumber),6000);
      const d=await r.json();
      if(d&&d.isConnected) onConnected();
    }catch(_){}
  },3000);
}
function onConnected(){
  qrStop();
  clearInterval(poller); clearInterval(countdown);
  res.style.display='none';
  howto.classList.remove('show');
  waiting.classList.remove('show');
  success.classList.add('show');
  step=4;
  [1,2,3].forEach(i=>{
    $('st'+i).classList.remove('on');
    $('st'+i).classList.add('done');
  });
  $('sl1').classList.add('on');
  $('sl2').classList.add('on');
  try{if(navigator.vibrate) navigator.vibrate([60,40,60])}catch(_){}
  refreshServers();
}
function bad(){
  field.classList.remove('bad');
  void field.offsetWidth;
  field.classList.add('bad');
}

/* ---------- request code ---------- */
async function getCode(){
  if(busy) return;
  qrStop();
  res.style.display=''; success.classList.remove('show');
  if(!selected&&refreshing){ setBusy(true); showMsg(M('wait'),'wait'); try{ await refreshing; }catch(_){} setBusy(false); }
  if(!selected){
    srvBox.classList.add('open'); sxAnim();
    srvHead.setAttribute('aria-expanded','true');
    showMsg(servers.every(function(x){return !x.url||/YOUR-APP/i.test(x.url)||x.url===location.origin})
      ? 'servers.json has no Railway bot link. Replace YOUR-APP.up.railway.app with your own link.'
      : M('pick'),'err'); return;
  }
  const num=normalize(input.value);
  if(!num){bad(); showMsg(M('needNum'),'err'); input.focus(); return}
  if(num.length<8||num.length>15){bad(); showMsg(M('badLen'),'err'); input.focus(); return}
  try{localStorage.setItem('rizo_last',num)}catch(_){}
  pollNumber=num; pollBase=selected.url;
  if(step<2) setStep(2);
  setBusy(true);
  showMsg(M('wait'),'wait');
  try{
    const r=await fetchT(pollBase+'/code?'+new URLSearchParams({number:num,server:selected.id,settings:JSON.stringify(window.RIZO_SETTINGS?window.RIZO_SETTINGS():{})}).toString(),45000);
    let d; try{d=await r.json()}catch(_){throw new Error('json')}
    if(d.code) showCode(d.code);
    else if(d.status==='already_connected') onConnected();
    else if(!r.ok){
      showMsg(d.message||d.error||d.details||M('generic'),'err');
      if(d.error==='server_full'){selected.full=true; selected=null; userPicked=false; refreshServers()}
    }
    else showMsg(M({connection_in_progress:'progress',reconnecting:'reconn'}[d.status]||'generic'),'err');
  }catch(e){
    showMsg(M('conn'),'err');
    refreshServers();
  }finally{setBusy(false)}
}
async function copyCode(){
  if(!currentCode) return;
  try{
    if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(currentCode);
    else throw 0;
  }catch(_){
    const t=document.createElement('textarea');
    t.value=currentCode; t.setAttribute('readonly','');
    t.style.cssText='position:fixed;opacity:0';
    document.body.appendChild(t); t.select();
    let ok=false; try{ok=document.execCommand('copy')}catch(__){}
    t.remove();
    if(!ok){copyBtn.textContent=M('manual'); return}
  }
  copyBtn.textContent=M('copied');
  copyBtn.classList.add('done');
  setTimeout(()=>{copyBtn.textContent=M('copy'); copyBtn.classList.remove('done')},1800);
}

/* ---------- QR login (number ki zaroorat nahi) ---------- */
let qrPoll=null,qrLast='';
function qrStop(){clearInterval(qrPoll); qrPoll=null; qrLast=''}
function showQr(src){
  resetState();
  res.className='res'; resIdle.style.display='none';
  resCode.style.display='block'; resCode.innerHTML='';
  const im=new Image(); im.src=src; im.alt='WhatsApp QR code';
  im.style.cssText='width:min(280px,80%);height:auto;background:#fff;padding:10px;border-radius:14px;display:block;margin:0 auto';
  const p=document.createElement('p');
  p.style.cssText='margin:12px 0 0;font-size:14px;opacity:.85;text-align:center';
  p.textContent='WhatsApp → Linked devices → Link a device → scan this QR';
  resCode.append(im,p);
}
function startQrPoll(id){
  qrStop();
  let tries=0,shown=false,scanned=false;
  qrPoll=setInterval(async()=>{
    if(++tries>80){qrStop(); showMsg('QR expired. Tap GENERATE QR again.','err'); return}
    try{
      const r=await fetchT(pollBase+'/qr?id='+encodeURIComponent(id),6000);
      const d=await r.json();
      if(d.status==='connected'){onConnected()}
      else if(d.status==='scanned'){ if(!scanned){scanned=true; showMsg('QR scanned ✅ Connecting your bot...','wait')} }
      else if(d.status==='qr'&&d.qr){ if(d.qr!==qrLast&&!scanned){qrLast=d.qr; shown=true; showQr(d.qr)} }
      else if(d.status==='expired'&&(shown||scanned)){qrStop(); showMsg('QR expired. Tap GENERATE QR again.','err')}
    }catch(_){}
  },2000);
}
async function getQr(){
  if(busy) return;
  qrStop(); res.style.display=''; success.classList.remove('show');
  if(!selected){
    srvBox.classList.add('open'); sxAnim();
    srvHead.setAttribute('aria-expanded','true');
    showMsg(M('pick'),'err'); return;
  }
  pollBase=selected.url;
  if(step<2) setStep(2);
  setBusy(true);
  showMsg('Generating QR code...','wait');
  try{
    const r=await fetchT(pollBase+'/code?'+new URLSearchParams({mode:'qr',server:selected.id,settings:JSON.stringify(window.RIZO_SETTINGS?window.RIZO_SETTINGS():{})}).toString(),45000);
    let d; try{d=await r.json()}catch(_){throw new Error('json')}
    if(d.status==='qr_pending'&&d.id) startQrPoll(d.id);
    else if(d.error==='Number required') showMsg('Bot purana hai: bina number QR ke liye bot ko naye version (RIZO_MINI_BOT v10-10) par update karke redeploy karein.','err');
    else if(!r.ok){
      showMsg(d.message||d.error||d.details||M('generic'),'err');
      if(d.error==='server_full'){selected.full=true; selected=null; userPicked=false; refreshServers()}
    }
    else showMsg(M('generic'),'err');
  }catch(e){
    showMsg(M('conn'),'err');
    refreshServers();
  }finally{setBusy(false)}
}

/* ---------- login method tabs: 8-DIGIT CODE / GET QR CODE ---------- */
function runLogin(){ return mode==='qr'?getQr():getCode() }
function setMode(m){
  if(mode===m) return;
  mode=m; qrStop();
  $('tabCode').classList.toggle('on',m==='code'); $('tabCode').setAttribute('aria-selected',m==='code');
  $('tabQr').classList.toggle('on',m==='qr');     $('tabQr').setAttribute('aria-selected',m==='qr');
  if(!success.classList.contains('show')){
    resetState(); res.className='res'; resCode.style.display='none'; resCode.innerHTML=''; resIdle.style.display='';
  }
  $('numBox').style.display=m==='qr'?'none':'';
  document.body.classList.toggle('qr-mode',m==='qr');
  setBusy(busy); updateIdle();
}
$('tabCode').addEventListener('click',()=>setMode('code'));
$('tabQr').addEventListener('click',()=>setMode('qr'));

go.addEventListener('click',runLogin);
regenBtn.addEventListener('click',runLogin);
copyBtn.addEventListener('click',copyCode);
input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!go.disabled) runLogin()});
input.addEventListener('input',()=>{
  input.value=input.value.replace(/[^0-9+\s-]/g,'');
  updatePreview();
});
try{const last=localStorage.getItem('rizo_last'); if(last) input.value=last}catch(_){}
setTheme(th); applyLang(); setStep(1);
(async()=>{
  await loadServerList();
  renderServers();
  refreshServers().then(()=>{ if(selected&&step<2) setStep(1); });
  setInterval(refreshServers,20000);
})();
})();
;

/* ===== part 3 ===== */
/* ---------- visual effects only ---------- */
(function(){
  var $=function(i){return document.getElementById(i)};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mirror(){
    var on=parseInt(($('onlineTxt')||{}).textContent,10)||0;
    var lk=parseInt((($('foot')||{}).textContent||'').replace(/\D/g,''),10)||0;
    if($('stOnline'))$('stOnline').textContent=on;
    if($('stLinked'))$('stLinked').textContent=lk;
    if($('avDot'))$('avDot').classList.toggle('off',on===0);
  }
  ['onlineTxt','foot'].forEach(function(id){
    var e=$(id);
    if(e) new MutationObserver(mirror).observe(e,{childList:true,characterData:true,subtree:true});
  });
  mirror();

  var av=$('avatar'),hero=document.querySelector('.hero');
  if(av&&hero&&!reduce){
    hero.addEventListener('pointermove',function(e){
      var r=av.getBoundingClientRect(),
          x=(e.clientX-(r.left+r.width/2))/(window.innerWidth/2),
          y=(e.clientY-(r.top+r.height/2))/(window.innerHeight/2);
      av.style.setProperty('--ry',(Math.max(-1,Math.min(1,x))*16).toFixed(1)+'deg');
      av.style.setProperty('--rx',(Math.max(-1,Math.min(1,y))*-12).toFixed(1)+'deg');
    });
    hero.addEventListener('pointerleave',function(){
      av.style.setProperty('--rx','0deg');
      av.style.setProperty('--ry','0deg');
    });
  }

  var cv=$('fx');
  if(!cv||reduce) return;
  var cx=cv.getContext('2d'),
      W=0,H=0,dpr=Math.min(window.devicePixelRatio||1,2),
      P=[],C=[],raf=0;

  function size(){
    W=innerWidth; H=innerHeight;
    cv.width=W*dpr; cv.height=H*dpr;
    cx.setTransform(dpr,0,0,dpr,0,0);
    var n=0;
    P=[];
    for(var i=0;i<n;i++)
      P.push({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*.38,vy:(Math.random()-.5)*.38,r:Math.random()*1.7+.6});
  }
  size();
  addEventListener('resize',size);

  function light(){return document.documentElement.dataset.theme==='light'}

  function frame(){
    if(!P.length&&!C.length){cx.clearRect(0,0,W,H);raf=0;return}
    cx.clearRect(0,0,W,H);
    var lt=light(),
        dot=lt?'79,107,255':'160,200,255',
        ln=lt?'79,107,255':'110,170,255';

    for(var i=0;i<P.length;i++){
      var p=P[i];
      p.x+=p.vx; p.y+=p.vy;
      if(p.x<0||p.x>W)p.vx*=-1;
      if(p.y<0||p.y>H)p.vy*=-1;
      cx.beginPath(); cx.arc(p.x,p.y,p.r,0,6.283);
      cx.fillStyle='rgba('+dot+','+(lt?.5:.78)+')'; cx.fill();
      for(var j=i+1;j<P.length;j++){
        var q=P[j],dx=p.x-q.x,dy=p.y-q.y,d=dx*dx+dy*dy;
        if(d<13000){
          cx.strokeStyle='rgba('+ln+','+((1-d/13000)*(lt?.20:.32)).toFixed(3)+')';
          cx.lineWidth=.7;
          cx.beginPath(); cx.moveTo(p.x,p.y); cx.lineTo(q.x,q.y); cx.stroke();
        }
      }
    }
    for(var k=C.length-1;k>=0;k--){
      var c=C[k];
      c.vy+=.12; c.vx*=.992; c.x+=c.vx; c.y+=c.vy; c.rot+=c.vr; c.life--;
      if(c.life<=0||c.y>H+20){C.splice(k,1); continue}
      cx.save(); cx.translate(c.x,c.y); cx.rotate(c.rot);
      cx.globalAlpha=Math.min(1,c.life/40);
      cx.fillStyle=c.col;
      cx.fillRect(-c.w/2,-c.h/2,c.w,c.h);
      cx.restore();
    }
    raf=requestAnimationFrame(frame);
  }
  function start(){if(!raf&&!document.hidden) raf=requestAnimationFrame(frame)}
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){cancelAnimationFrame(raf);raf=0}
    else start();
  });
  start();

  function burst(){
    var cols=['#ff9a3d','#ff5fa8','#8d6bf0','#3aa0ff','#2ecf8f','#ffd24a','#ffffff'];
    for(var i=0;i<130;i++){
      var a=Math.random()*Math.PI-Math.PI, s=Math.random()*9+4;
      C.push({
        x:W/2, y:H*.35,
        vx:Math.cos(a)*s*(Math.random()+.4),
        vy:Math.sin(a)*s-2,
        w:Math.random()*7+4, h:Math.random()*4+2,
        rot:Math.random()*6, vr:(Math.random()-.5)*.4,
        col:cols[i%cols.length],
        life:110+Math.random()*60
      });
    }
    start();
  }
  var sc=$('success');
  if(sc){
    var was=false;
    new MutationObserver(function(){
      var on=sc.classList.contains('show');
      if(on&&!was) burst();
      was=on;
    }).observe(sc,{attributes:true,attributeFilter:['class']});
  }
})();
;

/* ===== part 6 ===== */
(function(){
  if('serviceWorker' in navigator) window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
  var dp=null,b=document.getElementById('pwaBtn');
  window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();dp=e;b.style.display='inline-flex'});
  b.addEventListener('click',function(){if(!dp)return;dp.prompt();dp.userChoice.finally(function(){dp=null;b.style.display='none'})});
  window.addEventListener('appinstalled',function(){b.style.display='none'});
})();
;

/* ===== part 9 ===== */
(function(){var r=document.getElementById('cdkR'),d=document.querySelectorAll('#cdkD i');if(!r||!d.length)return;var q=0;
function up(){q=0;var c=r.children[0],w=c.offsetWidth+12,n=Math.max(0,Math.min(d.length-1,Math.round(r.scrollLeft/w)));if(r.scrollLeft+r.clientWidth>=r.scrollWidth-4)n=d.length-1;for(var i=0;i<d.length;i++)d[i].className=i===n?'on':''}
r.addEventListener('scroll',function(){if(!q)q=requestAnimationFrame(up)},{passive:true});up()})();
;



/* ===== bot settings ===== */
(function(){
  var KEY='aman_bot_settings',box=document.getElementById('botSettings');
  if(!box) return;
  var $=function(id){return document.getElementById(id)};
  var sw=box.querySelectorAll('.bs-sw');
  var DEF={name:'',prefix:'.',mode:'public',emoji:'❤️',image:'',music:'',footer:'',channel:'',features:{}};
  function read(){
    var f={}; sw.forEach(function(c){f[c.dataset.k]=c.checked});
    return {name:$('bsName').value.trim(),prefix:($('bsPrefix').value.trim()||'.').slice(0,3),mode:$('bsMode').value,
            emoji:$('bsEmoji').value.trim()||'❤️',image:$('bsImg').value.trim(),music:$('bsMusic').value.trim(),footer:$('bsFooter').value.trim().slice(0,60),channel:$('bsChannel').value.trim().slice(0,200),features:f};
  }
  function write(s){
    $('bsName').value=s.name||''; $('bsPrefix').value=s.prefix||'.'; $('bsMode').value=s.mode||'public';
    $('bsEmoji').value=s.emoji||'❤️'; $('bsImg').value=s.image||''; $('bsMusic').value=s.music||''; $('bsFooter').value=s.footer||''; $('bsChannel').value=s.channel||'';
    sw.forEach(function(c){c.checked=!!(s.features&&s.features[c.dataset.k])});
  }
  var saved=DEF; try{saved=Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(_){}
  write(saved);
  window.RIZO_SETTINGS=function(){
    var s=read();
    if(s.image&&!/^https?:\/\//i.test(s.image)) s.image='';
    if(s.music&&!/^https?:\/\//i.test(s.music)) s.music='';
    if(s.channel&&!/^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]{10,60}\/?(\?.*)?$/i.test(s.channel)) s.channel='';
    return s;
  };
  /* ----- shareable pairing link: settings link ke andar (?b=...) ----- */
  var b64e=function(o){return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  var b64d=function(x){x=String(x).replace(/-/g,'+').replace(/_/g,'/'); while(x.length%4)x+='='; return JSON.parse(decodeURIComponent(escape(atob(x))))};
  function fromLink(){
    try{
      var raw=new URLSearchParams(location.search).get('b'); if(!raw||raw.length>3000) return null;
      var o=b64d(raw); if(!o||typeof o!=='object') return null;
      var f={}; (Array.isArray(o.x)?o.x:[]).forEach(function(k){f[String(k)]=true});
      return {name:String(o.n||'').slice(0,30),prefix:String(o.p||'.').slice(0,3),mode:String(o.d||'public'),emoji:String(o.e||'❤️').slice(0,8),
              image:String(o.i||''),music:String(o.m||''),footer:String(o.f||'').slice(0,60),channel:String(o.c||'').slice(0,200),features:f};
    }catch(_){return null}
  }
  var linked=fromLink();
  if(linked){
    var sh=$('bsShared'); if(sh&&linked.name){sh.hidden=false; sh.textContent='🔗 '+linked.name+' ka pairing link — neeche apna naam aur channel likho, bot tumhare apne naam ka banega.'}
  }
  $('bsLink').addEventListener('click',function(){
    var s=window.RIZO_SETTINGS(), o={};
    if(s.name) o.n=s.name;
    if(!s.name){alert('Pehle Bot name likho.'); $('bsName').focus(); return}
    var link=location.origin+'/?b='+b64e(o);
    $('bsLinkOut').value=link; var bx=$('bsLinkBox'); bx.hidden=false; bx.style.display='flex'; $('bsLinkOut').select();
  });
  $('bsLinkCopy').addEventListener('click',function(){
    var i=$('bsLinkOut'),c=this; i.select();
    var done=function(){c.textContent='✓ Copied'; setTimeout(function(){c.textContent='Copy'},1500)};
    if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(i.value).then(done,function(){document.execCommand('copy'); done()});
    else {document.execCommand('copy'); done()}
  });
  var btn=$('bsSave'),txt=$('bsSaveTxt'),t;
  btn.addEventListener('click',function(){
    try{localStorage.setItem(KEY,JSON.stringify(window.RIZO_SETTINGS()))}catch(_){}
    txt.textContent='✓ Settings saved'; btn.classList.add('ok');
    clearTimeout(t); t=setTimeout(function(){txt.textContent='Save settings'; btn.classList.remove('ok')},1800);
  });
})();


/* ===== bot settings UI helpers (mode chips, counters, quick actions) ===== */
(function(){
  var box=document.getElementById('botSettings'); if(!box) return;
  var sel=document.getElementById('bsMode'), chips=box.querySelectorAll('.bs-m'), sw=box.querySelectorAll('.bs-sw');
  function paintMode(){ chips.forEach(function(c){c.setAttribute('aria-checked',String(c.dataset.v===sel.value))}) }
  chips.forEach(function(c){c.addEventListener('click',function(){ sel.value=c.dataset.v; paintMode() })});
  function count(){
    var on=0; sw.forEach(function(c){ if(c.checked) on++ });
    var n=document.getElementById('bsOn'); if(n) n.textContent=on;
    box.querySelectorAll('[data-grp]').forEach(function(g){
      var a=g.querySelectorAll('.bs-sw'), k=0; a.forEach(function(c){ if(c.checked) k++ });
      var s=g.querySelector('[data-gc]'); if(s) s.textContent=k;
    });
  }
  sw.forEach(function(c){c.addEventListener('change',count)});
  function setAll(v){ sw.forEach(function(c){c.checked=v}); count() }
  var a=document.getElementById('bsAll'), b=document.getElementById('bsNone');
  if(a) a.addEventListener('click',function(){setAll(true)});
  if(b) b.addEventListener('click',function(){setAll(false)});
  paintMode(); count();
})();

;(function(){
  document.querySelectorAll('#botSettings .bs-gh').forEach(function(g){
    g.setAttribute('role','button');g.setAttribute('tabindex','0');
    function t(){var p=g.parentElement;p.classList.toggle('shut');g.setAttribute('aria-expanded',!p.classList.contains('shut'))}
    g.addEventListener('click',t);
    g.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}});
  });
})();

;(function(){
  /* ================= RIZO-MD MUSIC PLAYER =================
     Gaane js/music.js file se aate hain (wahin links add/badlo). */
  var CFG=window.RIZO_MUSIC||{};
  var ARTIST=CFG.artist||'Rizo';
  var SONGS=(CFG.songs||[]).filter(function(x){return x&&x.s});

  var box=document.getElementById('mp'); if(!box) return;
  var a=document.getElementById('mpAud'),sk=document.getElementById('mpSeek'),
      ttl=document.getElementById('mpTitle'),art=document.getElementById('mpArtist'),
      bPlay=document.getElementById('mpPlay'),bPrev=document.getElementById('mpPrev'),bNext=document.getElementById('mpNext');
  var idx=0,loaded=-1,errRun=0;
  if(!SONGS.length){ttl.textContent='Add songs in music.js';art.textContent='';box.classList.add('err');return}

  function paint(){
    var d=a.duration,c=a.currentTime,p=(d&&isFinite(d))?Math.min(1,c/d):0;
    box.style.setProperty('--p',(p*100).toFixed(2)+'%');
    sk.setAttribute('aria-valuenow',Math.round(p*100));
  }
  function meta(){
    ttl.textContent=SONGS[idx].t;
    if('mediaSession' in navigator&&window.MediaMetadata){
      try{navigator.mediaSession.metadata=new MediaMetadata({title:SONGS[idx].t,artist:ARTIST,album:'RIZO MD',
        artwork:[{src:'/images/logo.png',sizes:'512x512',type:'image/png'}]})}catch(_){}
    }
  }
  function load(n){
    idx=(n+SONGS.length)%SONGS.length;
    box.classList.remove('err');a.src=SONGS[idx].s;loaded=idx;a.load();paint();meta();
  }
  function play(){var r=a.play();if(r&&r.catch)r.catch(function(e){if(e&&e.name==='NotAllowedError')return;onBad()})}
  function toggle(){if(loaded!==idx||a.error){for(var j=0;j<SONGS.length;j++)SONGS[j].dead=false;load(idx)}if(a.paused)play();else a.pause()}
  function next(){load(idx+1);play()}
  function prev(){if(a.currentTime>3){a.currentTime=0;paint();return}load(idx-1);play()}
  function onBad(){
    var bad=SONGS[idx].s,n=-1,i;
    for(i=1;i<SONGS.length;i++){var k=(idx+i)%SONGS.length;if(SONGS[k].s!==bad&&!SONGS[k].dead){n=k;break}}
    SONGS[idx].dead=true;
    if(n<0||errRun>=SONGS.length){errRun=0;box.classList.remove('playing');ttl.textContent='Song load nahi hua';box.classList.add('err');return}
    errRun++;load(n);play();
  }

  art.textContent=ARTIST;
  bPlay.addEventListener('click',toggle);
  bNext.addEventListener('click',next);
  bPrev.addEventListener('click',prev);
  a.addEventListener('playing',function(){box.classList.add('playing');bPlay.setAttribute('aria-label','Pause')});
  a.addEventListener('pause',function(){if(a.readyState>=2||a.error||!a.getAttribute('src')){box.classList.remove('playing');bPlay.setAttribute('aria-label','Play')}});
  a.addEventListener('playing',function(){errRun=0;for(var j=0;j<SONGS.length;j++)SONGS[j].dead=false});
  a.addEventListener('ended',next);
  a.addEventListener('timeupdate',paint);
  a.addEventListener('loadedmetadata',paint);
  a.addEventListener('error',function(){if(a.getAttribute('src'))onBad()});

  /* seek: touch / mouse / keyboard */
  function seekAt(x){
    if(!(a.duration&&isFinite(a.duration))) return;
    var r=sk.getBoundingClientRect(),p=Math.min(1,Math.max(0,(x-r.left)/r.width));
    a.currentTime=a.duration*p;paint();
  }
  var drag=false;
  sk.addEventListener('pointerdown',function(e){drag=true;try{sk.setPointerCapture(e.pointerId)}catch(_){}seekAt(e.clientX)});
  sk.addEventListener('pointermove',function(e){if(drag)seekAt(e.clientX)});
  sk.addEventListener('pointerup',function(){drag=false});
  sk.addEventListener('pointercancel',function(){drag=false});
  sk.addEventListener('keydown',function(e){
    if(!(a.duration&&isFinite(a.duration))) return;
    if(e.key==='ArrowRight'){a.currentTime=Math.min(a.duration,a.currentTime+5);paint();e.preventDefault()}
    if(e.key==='ArrowLeft'){a.currentTime=Math.max(0,a.currentTime-5);paint();e.preventDefault()}
  });

  /* lock-screen / notification controls */
  if('mediaSession' in navigator){
    try{
      var ms=navigator.mediaSession;
      ms.setActionHandler('play',toggle);ms.setActionHandler('pause',function(){a.pause()});
      ms.setActionHandler('previoustrack',prev);ms.setActionHandler('nexttrack',next);
    }catch(_){}
  }
  meta();
})();
