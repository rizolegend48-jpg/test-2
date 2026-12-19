
const ss={get:k=>{try{return sessionStorage.getItem(k)}catch(_){return null}},set:(k,v)=>{try{sessionStorage.setItem(k,v)}catch(_){}},del:k=>{try{sessionStorage.removeItem(k)}catch(_){}}};
const $=id=>document.getElementById(id);
const TABS=[['dash','Dashboard','📊'],['chan','Channels','🔗'],['bot','Bot Settings','⚙️'],['menu','Menu Style','📋'],['frame','Frame & Connected','🖼️'],['servers','Servers','🖥️']];
const BOT_SW=[['ANTI_CALL','Anti-call'],['AUTO_VIEW_STATUS','Auto view status'],['AUTO_LIKE_STATUS','Auto like status'],['AUTO_STATUS_REPLY','Auto status reply'],['READ_MESSAGE','Auto read messages'],['AUTO_TYPING','Auto typing'],['AUTO_RECORDING','Auto recording'],['WELCOME_ENABLE','Welcome default'],['GOODBYE_ENABLE','Goodbye default']];
const BOT_TX=[['BOT_NAME','Bot name'],['OWNER_NAME','Owner name'],['BOT_FOOTER','Footer'],['PREFIX','Prefix'],['AUTO_STATUS_MSG','Status reply message'],['REJECT_MSG','Call reject message'],['IMAGE_PATH','Menu image (URL)'],['CONNECT_VIDEO','Connect video (URL)'],['CHANNEL_LINK','Channel link'],['GROUP_INVITE_LINK','Group invite link'],['DEFAULT_COUNTRY_CODE','Default country code']];
const MENU_TX=['HEADER','ALL_TITLE','ALL_TITLE_TEXT','CATEGORY_TOP','CATEGORY_TITLE','COMMAND_FIRST','COMMAND_ONLY','COMMAND','COMMAND_LAST','CATEGORY_BOTTOM','LIST_TOP','LIST_TITLE','LIST_ITEM','LIST_BOTTOM','FOOTER'];
const MENU_SW=['USE_STATIC_MENU','SORT_COMMANDS','SHOW_HIDDEN','VIDEO_AS_GIF'];
const FRAME_K=['TOP','HEAD','TITLE_PREFIX','TITLE_SUFFIX','LINE_PREFIX','LINE_EMPTY','FOOT','BOTTOM','DEFAULT_TITLE'];
let token=ss.get('pt')||'',timer,S=null,tab='dash',builtin=[];

/* ---------- DEMO MODE: token "demo" -> sirf dikhane ke liye nakli data, bot se koi connection nahi ---------- */
const DEMO_TOKEN='demo';let demo=false,demoS=null;
function demoSettings(){
  const bot={WORK_TYPE:'public'};BOT_SW.forEach(([k],i)=>bot[k]=i%2?'true':'false');
  const tx={BOT_NAME:'RIZO-MD',OWNER_NAME:'Rizo',BOT_FOOTER:'© RIZO-MD Bot',PREFIX:'.',AUTO_STATUS_MSG:'Seen by RIZO-MD',REJECT_MSG:'Calls allowed nahi hain',IMAGE_PATH:'https://example.com/menu.jpg',CONNECT_VIDEO:'https://example.com/connect.mp4',CHANNEL_LINK:'https://whatsapp.com/channel/demo',GROUP_INVITE_LINK:'https://chat.whatsapp.com/demo',DEFAULT_COUNTRY_CODE:'92'};
  BOT_TX.forEach(([k])=>bot[k]=tx[k]??'');
  const menu={};MENU_SW.forEach((k,i)=>menu[k]=i%2===0);menu.LIST_PER_ROW=3;menu.MAX_CHARS=1500;
  const mt={HEADER:'╭━━〔 {BOT} 〕━━╮\n┃ Owner: {OWNER}\n┃ Prefix: {PREFIX}\n┃ Uptime: {UPTIME}\n┃ Commands: {COUNT}\n╰━━━━━━━━━━━━╯',ALL_TITLE:'{TITLE}',ALL_TITLE_TEXT:'ALL COMMANDS',CATEGORY_TOP:'╭──',CATEGORY_TITLE:'┃ {CAT}',COMMAND_FIRST:'┃ ➤ {CMD}',COMMAND:'┃ ➤ {CMD}',COMMAND_LAST:'┃ ➤ {CMD}',CATEGORY_BOTTOM:'╰──',FOOTER:'© RIZO-MD'};
  MENU_TX.forEach(k=>menu[k]=mt[k]??'');
  const frame={TOP:'╭────────╮',HEAD:'│ RIZO-MD',TITLE_PREFIX:'│ ✦ ',TITLE_SUFFIX:'',LINE_PREFIX:'│ ',LINE_EMPTY:'│',FOOT:'│ Powered by RIZO',BOTTOM:'╰────────╯',DEFAULT_TITLE:'RESULT'};
  return{channels:{own:['120363000000000001@newsletter'],followIds:['120363000000000002@newsletter'],systemAutoFollow:true,autoFollow:true,force1:'https://whatsapp.com/channel/demo1',force2:'https://whatsapp.com/channel/demo2',updateJid:'120363000000000003@newsletter'},
    autoReact:{enabled:true,channels:['120363000000000001@newsletter'],emojis:['❤️','🔥','😍','👑']},
    workTypes:['public','private','inbox','groups'],bot,menu,frame,
    connectedLines:['✅ CONNECTED','Owner: {OWNER}','Prefix: {PREFIX}','Mode: {MODE}','Commands: {COUNT}']};
}
function demoApi(what,method,body){
  if(!demoS)demoS=demoSettings();
  if(what==='metrics'){const j=(a,b)=>a+Math.floor(Math.random()*(b-a));
    return{status:'online',processUptimeSeconds:93784+j(0,500),
      sessions:{connected:3,tracked:4,items:[{number:'92300•••4567',connected:true,uptimeSeconds:86400+j(0,99)},{number:'92345•••1205',connected:true,uptimeSeconds:52000+j(0,99)},{number:'91987•••3321',connected:true,uptimeSeconds:7300+j(0,99)},{number:'92311•••9008',connected:false,uptimeSeconds:0}]},
      memory:{rssMB:j(180,210),heapUsedMB:j(95,120),heapTotalMB:140},
      system:{hostFreeMemoryMB:j(2400,2600),hostTotalMemoryMB:8192,cpuCores:4,nodeVersion:'v20.11.1'}}}
  if(what==='logs'){const L=['Session 92300•••4567 connected','Command .play handled','Auto-react sent to 3 channels','Newsletter follow ok','Session 92311•••9008 disconnected','Menu image refreshed','Pair code generated'];
    return{logs:L.map((m,i)=>({time:new Date(Date.now()-i*47000).toISOString(),level:i===4?'WARN':'INFO',message:m}))}}
  if(what==='settings'){if(method==='POST'){demoS=Object.assign(demoS,body);return{saved:'demo'}}return JSON.parse(JSON.stringify(demoS))}
  if(what==='reset'){demoS=demoSettings();return{ok:true}}
  if(what==='follow')return{sessions:3,channels:2};
  throw new Error('Demo mode: ye option available nahi');
}
const CK='aman_custom_servers';
const customs=()=>{try{const a=JSON.parse(localStorage.getItem(CK)||'[]');return Array.isArray(a)?a.filter(x=>x&&/^https:\/\//.test(x.url)):[]}catch(_){return[]}};
const saveCustoms=a=>{try{localStorage.setItem(CK,JSON.stringify(a))}catch(_){toast('⚠️ Browser storage band hai, server save nahi hoga')}};
const hostOf=u=>{try{return new URL(u).host}catch(_){return u}};
function buildSrv(sel){
  const c=customs();
  $('srv').innerHTML=builtin.map(x=>`<option value="${x.id}">Server ${x.id+1} · ${esc(x.host)}</option>`).join('')
    +c.map((x,i)=>`<option value="c${i}">${esc(x.name||'Custom '+(i+1))} · ${esc(hostOf(x.url))}</option>`).join('');
  if(sel!==undefined&&[...$('srv').options].some(o=>o.value===String(sel)))$('srv').value=String(sel);
  $('srv').classList.toggle('hide',$('srv').options.length<2);
}
function setTheme(t){document.documentElement.dataset.theme=t;$('themeBtn').textContent=t==='dark'?'🌙':'☀️';document.querySelector('meta[name=theme-color]').content=t==='dark'?'#183054':'#dbe7f8';try{localStorage.setItem('rizo_theme',t)}catch(_){}}
try{setTheme(localStorage.getItem('rizo_theme')||'dark')}catch(_){setTheme('dark')}
$('themeBtn').onclick=()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>{s=+s||0;const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return(d?d+'d ':'')+(h?h+'h ':'')+m+'m'};
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2800)}
async function api(what,{method='GET',body,extra=''}={}){
  if(demo){await new Promise(r=>setTimeout(r,180));return demoApi(what,method,body)}
  const v=$('srv').value||'0',c=v[0]==='c'?customs()[+v.slice(1)]:null;
  if(v[0]==='c'&&!c)throw new Error('Server nahi mila — dubara select karo');
  const r=await fetch(`/api/proxy?what=${what}&${c?'base='+encodeURIComponent(c.url):'server='+v}${extra}`,{method,headers:{'x-panel-token':token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({error:'Invalid response'}));
  if(!r.ok)throw new Error(j.error||('HTTP '+r.status));return j;
}
function showTab(t){tab=t;TABS.forEach(([k])=>$('t-'+k).classList.toggle('hide',k!==t));
  [...$('tabs').children].forEach((b,i)=>b.classList.toggle('on',TABS[i][0]===t));$('bar').classList.toggle('hide',t==='dash'||t==='servers');if(t==='servers')renderServers()}
async function doLogin(){
  token=$('tok').value.trim();$('err').textContent='';
  demo=token===DEMO_TOKEN;
  try{
    const s=demo?{servers:[{id:0,host:'demo.rizo-md.app'}]}:await fetch('/api/proxy?what=servers').then(r=>r.json());if(s.error)throw new Error(s.error);
    builtin=s.servers||[];buildSrv();if(!$('srv').options.length)throw new Error('Koi server nahi — servers.json / BOT_URLS set karo');
    $('tabs').innerHTML=TABS.map(([k,l,i])=>`<button class="tab" type="button" data-tab="${k}"><i>${i}</i>${l}</button>`).join('');
    await loadAll();ss.set('pt',token);
    if(demo){document.body.classList.add('demo');const sm=document.querySelector('.brand small');if(sm)sm.textContent='Admin Panel · DEMO MODE'}
    $('login').classList.add('hide');$('app').classList.remove('hide');showTab('dash');
    clearInterval(timer);timer=setInterval(()=>tab==='dash'&&loadDash().catch(()=>{}),15000);
  }catch(e){$('err').textContent=e.message}
}
async function loadAll(){await loadDash();await loadSettings()}
async function loadDash(){
  const m=await api('metrics'),l=await api('logs',{extra:'&limit=50'});
  const c=[['Status',m.status==='online'?'🟢 Online':'🔴 '+m.status],['Sessions',m.sessions.connected+' / '+m.sessions.tracked],['Uptime',fmt(m.processUptimeSeconds)],['RAM (RSS)',m.memory.rssMB+' MB'],['Heap',m.memory.heapUsedMB+' / '+m.memory.heapTotalMB+' MB'],['Host free RAM',m.system.hostFreeMemoryMB+' / '+m.system.hostTotalMemoryMB+' MB'],['CPU cores',m.system.cpuCores],['Node',m.system.nodeVersion]];
  $('cards').innerHTML=c.map(([a,b])=>`<div class="chip"><b>${esc(b)}</b><span>${a}</span></div>`).join('');
  $('sess').innerHTML=m.sessions.items.length?m.sessions.items.map(s=>`<tr><td>${esc(s.number)}</td><td><span class="dot ${s.connected?'':'off'}"></span>${s.connected?'Connected':'Offline'}</td><td>${fmt(s.uptimeSeconds)}</td></tr>`).join(''):'<tr><td colspan="3">Koi session connected nahi</td></tr>';
  $('logs').innerHTML=l.logs.length?l.logs.map(x=>`<div class="log">${esc(typeof x==='string'?x:`[${(x.time||'').slice(11,19)}] ${x.level||''} ${x.message||''}`)}</div>`).join(''):'Koi log nahi';
  $('upd').textContent='Last update: '+new Date().toLocaleTimeString()+' · auto-refresh 15s';
}
/* ---------- settings ---------- */
function rows(id,list){$(id).innerHTML='';(list.length?list:['']).forEach(v=>addRow(id,v))}
function addRow(id,v=''){const d=document.createElement('div');d.className='row';d.innerHTML=`<input type="text" value="${esc(v)}" placeholder="120363...@newsletter"><button class="btn g sm" type="button" onclick="this.parentNode.remove()">✕</button>`;$(id).appendChild(d)}
const getRows=id=>[...$(id).querySelectorAll('input')].map(i=>i.value.trim()).filter(Boolean);
async function loadSettings(){
  S=await api('settings');
  rows('own',S.channels.own);rows('followIds',S.channels.followIds);rows('arIds',S.autoReact.channels);$('ar_on').checked=!!S.autoReact.enabled;$('ar_emo').value=S.autoReact.emojis.join(' ');
  $('c_sys').checked=S.channels.systemAutoFollow;$('c_af').checked=S.channels.autoFollow;
  $('c_f1').value=S.channels.force1;$('c_f2').value=S.channels.force2;$('c_upd').value=S.channels.updateJid||'';
  $('botForm').innerHTML=`<div class="card"><h2>Mode</h2><select id="b_WORK_TYPE">${S.workTypes.map(w=>`<option ${S.bot.WORK_TYPE===w?'selected':''}>${w}</option>`).join('')}</select></div>
   <div class="card"><h2>Switches</h2>${BOT_SW.map(([k,l])=>`<div class="sw"><span>${l}</span><label class="tg"><input type="checkbox" id="b_${k}" ${String(S.bot[k])==='true'?'checked':''}><span></span></label></div>`).join('')}</div>
   <div class="card"><h2>Text / links</h2>${BOT_TX.map(([k,l])=>`<label>${l}</label><input type="text" id="b_${k}" value="${esc(S.bot[k]??'')}">`).join('')}</div>`;
  $('menuForm').innerHTML=MENU_SW.map(k=>`<div class="sw"><span>${k}</span><label class="tg"><input type="checkbox" id="m_${k}" ${S.menu[k]?'checked':''}><span></span></label></div>`).join('')
   +['LIST_PER_ROW','MAX_CHARS'].map(k=>`<label>${k}</label><input type="number" id="m_${k}" value="${S.menu[k]}">`).join('')
   +MENU_TX.map(k=>`<label>${k}</label><textarea id="m_${k}" rows="${k==='HEADER'?8:1}" oninput="prev()">${esc(S.menu[k]??'')}</textarea>`).join('');
  $('frameForm').innerHTML=FRAME_K.map(k=>`<label>${k}</label><input type="text" id="f_${k}" value="${esc(S.frame[k]??'')}" oninput="prev()">`).join('');
  $('conn').value=S.connectedLines.join('\n');prev();
}
const rep=(t,o)=>String(t).replace(/\{(\w+)\}/g,(m,k)=>k in o?o[k]:m);
let _pt;function prev(){cancelAnimationFrame(_pt);_pt=requestAnimationFrame(prevNow)}
function prevNow(){
  const v=k=>$('m_'+k).value,ph={BOT:$('b_BOT_NAME')?$('b_BOT_NAME').value:'BOT',OWNER:'Owner',PREFIX:'.',UPTIME:'1h 20m',COUNT:'320',MODE:'public',VERSION:'1.0'};
  const cat=(n,t)=>[rep(v('CATEGORY_TOP'),{}),rep(v('CATEGORY_TITLE'),{CAT:t}),rep(v('COMMAND_FIRST'),{CMD:'.play'}),rep(v('COMMAND'),{CMD:'.song'}),rep(v('COMMAND_LAST'),{CMD:'.video'}),v('CATEGORY_BOTTOM')].filter(x=>x!=='').join('\n');
  $('prev').textContent=[rep(v('HEADER'),ph),'',rep(v('ALL_TITLE'),{TITLE:v('ALL_TITLE_TEXT')}),'',cat(1,'DOWNLOAD'),'',v('FOOTER')].join('\n');
  const f=k=>$('f_'+k).value;
  $('fprev').textContent=[f('TOP'),f('HEAD'),f('TITLE_PREFIX')+f('DEFAULT_TITLE')+f('TITLE_SUFFIX'),f('LINE_PREFIX')+'Sample line',f('LINE_EMPTY'),f('FOOT'),f('BOTTOM')].join('\n');
}
function collect(){
  const bot={WORK_TYPE:$('b_WORK_TYPE').value};
  BOT_SW.forEach(([k])=>bot[k]=$('b_'+k).checked?'true':'false');BOT_TX.forEach(([k])=>bot[k]=$('b_'+k).value);
  const menu={};MENU_SW.forEach(k=>menu[k]=$('m_'+k).checked);['LIST_PER_ROW','MAX_CHARS'].forEach(k=>menu[k]=+$('m_'+k).value);MENU_TX.forEach(k=>menu[k]=$('m_'+k).value);
  const frame={};FRAME_K.forEach(k=>frame[k]=$('f_'+k).value);
  return{autoReact:{enabled:$('ar_on').checked,channels:getRows('arIds'),emojis:$('ar_emo').value.split(/\s+/).filter(Boolean)},channels:{own:getRows('own'),followIds:getRows('followIds'),systemAutoFollow:$('c_sys').checked,autoFollow:$('c_af').checked,force1:$('c_f1').value.trim(),force2:$('c_f2').value.trim(),updateJid:$('c_upd').value.trim()},bot,menu,frame,connectedLines:$('conn').value.split('\n')};
}
async function saveAll(){
  try{const r=await api('settings',{method:'POST',body:collect()});toast(demo?'🧪 Demo: change sirf is page par dikhta hai, save nahi hota':r.saved==='mongo+file'?'✅ Save ho gaya (permanent)':'✅ Save hua — par MongoDB connect nahi, redeploy par ja sakta hai');await loadSettings()}
  catch(e){toast('❌ '+e.message)}
}
async function resetAll(){if(!confirm('Saari panel settings default par wapas?'))return;try{await api('reset',{method:'POST',body:{}});toast('♻️ Default restore');await loadSettings()}catch(e){toast('❌ '+e.message)}}
async function followNow(){try{await saveAll();const r=await api('follow',{method:'POST',body:{}});toast(`⚡ ${r.sessions} sessions × ${r.channels} channels`)}catch(e){toast('❌ '+e.message)}}
function renderServers(){
  const cur=$('srv').value,c=customs();
  const item=(v,name,host,custom,i)=>`<div class="row" style="align-items:center"><div style="flex:1;min-width:0"><b>${esc(name)}</b>${v===cur?' <span class="dot"></span>':''}<br><small class="mu">${esc(host)} · ${custom?'Custom (is browser mein)':'Built-in'}</small></div>${v===cur?'':`<button class="btn g sm" type="button" data-pick="${v}">Use</button>`}${custom?`<button class="btn g sm" type="button" data-del="${i}" aria-label="Remove">✕</button>`:''}</div>`;
  $('svList').innerHTML=builtin.map(x=>item(String(x.id),'Server '+(x.id+1),x.host,false)).join('')+c.map((x,i)=>item('c'+i,x.name||'Custom '+(i+1),hostOf(x.url),true,i)).join('');
}
async function addServer(){
  if(demo){toast('🧪 Demo mode mein server add nahi hota');return}
  const name=$('ns_name').value.trim().slice(0,30),url=$('ns_url').value.trim().replace(/\/+$/,'');
  if(!/^https:\/\/[^\s\/?#]+$/i.test(url)){toast('❌ Format: https://domain.com (path nahi)');return}
  const host=hostOf(url).toLowerCase();
  if(builtin.some(x=>x.host.toLowerCase()===host)||customs().some(x=>hostOf(x.url).toLowerCase()===host)){toast('ℹ️ Ye server pehle se hai');return}
  const b=$('svAdd');b.disabled=true;b.textContent='Test ho raha hai…';
  try{
    const r=await fetch('/api/proxy?what=metrics&base='+encodeURIComponent(url),{headers:{'x-panel-token':token}});
    const j=await r.json().catch(()=>({error:'Invalid response'}));
    if(!r.ok)throw new Error(j.error||('HTTP '+r.status));
    const c=customs();c.push({name,url});saveCustoms(c);
    $('ns_name').value='';$('ns_url').value='';
    buildSrv('c'+(c.length-1));await loadAll();renderServers();toast('✅ Server add ho gaya aur select hai');
  }catch(e){toast('❌ Connect nahi hua: '+e.message)}
  b.disabled=false;b.textContent='Test karke add karo';
}
function logout(){ss.del('pt');location.reload()}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)showTab(b.dataset.tab)});
document.addEventListener('click',e=>{const a=e.target.closest('[data-add]');if(a)addRow(a.dataset.add)});
$('loginBtn').onclick=async()=>{const b=$('loginBtn');if(!$('tok').value.trim()){$('err').textContent='Pehle panel token daalo';shk();return}b.classList.add('ld');await doLogin();b.classList.remove('ld');if($('err').textContent)shk()};
function shk(){const f=$('lgField');f.classList.remove('shake');void f.offsetWidth;f.classList.add('shake')}
$('demoBtn')&&($('demoBtn').onclick=()=>{$('tok').value=DEMO_TOKEN;$('loginBtn').click()});
$('eyeBtn').onclick=()=>{const t=$('tok');const s=t.type==='password';t.type=s?'text':'password';$('eyeBtn').textContent=s?'🙈':'👁'};$('outBtn').onclick=logout;$('saveBtn').onclick=saveAll;$('reloadBtn').onclick=()=>loadSettings();$('resetBtn').onclick=resetAll;$('followBtn').onclick=followNow;$('srv').onchange=async()=>{try{await loadAll()}catch(e){toast('❌ '+e.message)}if(tab==='servers')renderServers()};
$('svAdd').onclick=addServer;
$('svList').addEventListener('click',async e=>{
  const p=e.target.closest('[data-pick]'),d=e.target.closest('[data-del]');
  if(p){$('srv').value=p.dataset.pick;$('srv').onchange()}
  if(d){const c=customs(),i=+d.dataset.del;if(!confirm((c[i].name||hostOf(c[i].url))+' ko hata dein? (sirf is browser se)'))return;
    const wasCur=$('srv').value==='c'+i;c.splice(i,1);saveCustoms(c);buildSrv(wasCur?'0':undefined);if(wasCur)try{await loadAll()}catch(_){}renderServers()}
});
if(token){$('tok').value=token;doLogin()}
$('tok').addEventListener('keydown',e=>e.key==='Enter'&&$('loginBtn').click());
