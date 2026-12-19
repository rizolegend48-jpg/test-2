/* Tools tab: live alerts, RAM graph, log viewer, settings backup/restore, unsaved-changes guard.
   admin.js aur admin-users.js ke baad load hota hai. Purane code ko replace nahi kiya, sirf naye features add kiye hain. */
(function(){
TABS.push(['tools','Tools','🧰']);
const HIST_MAX=60,POLL_MS=15000,RAM_KEY='rizo_ram_alert',MAX_IMPORT=1048576;

const sec=document.createElement('section');sec.id='t-tools';sec.className='hide';
sec.innerHTML=`
<div class="card"><h2>🔔 Live alerts</h2>
  <p class="mu">Har 15 second mein session status check hota hai. Jab koi session connect ya disconnect hota hai, ya RAM limit cross hoti hai, to yahan aur toast mein dikhta hai.</p>
  <label>RAM alert limit (MB, 0 = off)</label><input type="number" id="tl_ram" min="0" step="16" placeholder="0">
  <div class="tl-ev" id="tl_ev"></div>
</div>
<div class="card"><h2>📈 RAM graph</h2>
  <canvas id="tl_cv" class="tl-cv"></canvas>
  <p class="mu" id="tl_leg"></p>
</div>
<div class="card"><h2>📜 Log viewer</h2>
  <div class="tl-row"><select id="tl_lv"><option value="">Sab levels</option><option>INFO</option><option>WARN</option><option>ERROR</option><option>DEBUG</option></select>
  <select id="tl_lim"><option value="50">50 lines</option><option value="100">100 lines</option></select></div>
  <input type="text" id="tl_q" placeholder="Log mein dhundo">
  <div class="tl-row"><button class="btn g sm" id="tl_lr" type="button">↻ Refresh</button><button class="btn g sm" id="tl_lc" type="button">Copy</button><button class="btn g sm" id="tl_ld" type="button">Download .txt</button></div>
  <pre id="tl_logs" class="tl-pre">-</pre>
</div>
<div class="card"><h2>💾 Settings backup / restore</h2>
  <p class="mu">Export: current settings ek .json file mein download hongi. Import: file se settings padh kar server par save hongi (confirm ke baad). Import ke baad bhi purani settings wali file safe rakho.</p>
  <div class="tl-row"><button class="btn g sm" id="tl_ex" type="button">⬇ Export JSON</button><label class="btn g sm tl-file">⬆ Import JSON<input type="file" id="tl_im" accept="application/json,.json" hidden></label></div>
</div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

/*PURE-START*/
const KEYS=['autoReact','channels','bot','menu','frame','connectedLines'];
// prev: Map(number -> connected bool), items: metrics.sessions.items. Naye, gaayab aur status-badle sessions ke events.
function diffSessions(prev,items){
  const out=[];
  items.forEach(s=>{
    const on=!!s.connected;
    if(!prev.has(s.number))out.push({msg:`Naya session ${s.number}: ${on?'connected':'offline'}`,warn:!on});
    else if(prev.get(s.number)!==on)out.push({msg:`Session ${s.number} ${on?'connected':'disconnect ho gaya'}`,warn:!on});
  });
  prev.forEach((_,n)=>{if(!items.some(s=>s.number===n))out.push({msg:`Session ${n} list se hat gaya`,warn:true})});
  return out;
}
const logLevel=x=>typeof x==='string'?((x.match(/\b(INFO|WARN|ERROR|DEBUG)\b/)||[])[1]||''):String((x&&x.level)||'').toUpperCase();
const logText=x=>typeof x==='string'?x:`[${String((x&&x.time)||'').slice(11,19)}] ${(x&&x.level)||''} ${(x&&x.message)||''}`;
function filterLogs(list,level,q){const s=(q||'').toLowerCase();return list.filter(x=>(!level||logLevel(x)===level)&&(!s||logText(x).toLowerCase().includes(s)))}
const ramOver=(rss,limit)=>limit>0&&rss>limit;
// Import file ka shape check. Sirf wahi keys jo Save ke time bheji jati hain.
function importError(o){
  if(!o||typeof o!=='object'||Array.isArray(o))return 'File JSON object nahi hai';
  const miss=KEYS.filter(k=>!(k in o));
  if(miss.length)return 'Ye settings file nahi lagti (missing: '+miss.join(', ')+')';
  const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  if(!obj(o.bot)||!obj(o.menu)||!obj(o.frame)||!obj(o.channels)||!obj(o.autoReact)||!Array.isArray(o.connectedLines))return 'Settings ka format galat hai';
  return '';
}
/*PURE-END*/

let prevMap=null,prevSrv=null,hist=[],events=[],ramWas=false,logLines=[],base=null,pollBusy=false;
const ramLimit=()=>{try{return +localStorage.getItem(RAM_KEY)||0}catch(_){return 0}};
const stamp=()=>new Date().toISOString().slice(0,19).replace(/[:T]/g,'-');
const nowT=()=>new Date().toTimeString().slice(0,8);
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}

/* ---------- live alerts ---------- */
function renderEvents(){$('tl_ev').innerHTML=events.length?events.map(e=>`<div class="log${e.warn?' tl-warn':''}">[${e.t}] ${esc(e.msg)}</div>`).join(''):'<p class="mu">Abhi koi event nahi.</p>'}
function addEvent(msg,warn){events.unshift({t:nowT(),msg,warn});events=events.slice(0,50);renderEvents();toast((warn?'⚠️ ':'🔔 ')+msg)}
async function poll(){
  if(pollBusy||document.hidden||$('app').classList.contains('hide'))return;
  pollBusy=true;
  try{
    const cur=$('srv').value;
    if(cur!==prevSrv){prevSrv=cur;prevMap=null;hist=[];ramWas=false}
    const m=await api('metrics');
    const items=(m&&m.sessions&&m.sessions.items)||[];
    const mem=m.memory||{};
    hist.push({rss:+mem.rssMB||0,heap:+mem.heapUsedMB||0,total:+mem.heapTotalMB||0});
    if(hist.length>HIST_MAX)hist.shift();
    if(prevMap)diffSessions(prevMap,items).forEach(e=>addEvent(e.msg,e.warn));
    prevMap=new Map(items.map(s=>[s.number,!!s.connected]));
    const L=hist[hist.length-1],lim=ramLimit(),over=ramOver(L.rss,lim);
    if(over&&!ramWas)addEvent(`RAM ${L.rss} MB, limit ${lim} MB se upar`,true);
    ramWas=over;
    drawChart();
  }catch(_){/* network ya bot down: agla poll dobara try karega */}
  finally{pollBusy=false}
}

/* ---------- RAM graph ---------- */
function drawChart(){
  const cv=$('tl_cv');if(!cv||$('t-tools').classList.contains('hide'))return;
  const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;
  if(!w||!h)return;
  cv.width=w*dpr;cv.height=h*dpr;
  const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);
  g.font='12px system-ui,sans-serif';g.fillStyle=getComputedStyle(cv).color;
  if(hist.length<2){g.globalAlpha=.7;g.fillText('Data aa raha hai (har 15 sec mein ek point)',10,20);g.globalAlpha=1;$('tl_leg').textContent='';return}
  const pad=10,max=Math.max(16,...hist.map(p=>Math.max(p.rss,p.total)))*1.1;
  const x=i=>pad+i*(w-2*pad)/(HIST_MAX-1),y=v=>h-pad-(v/max)*(h-2*pad);
  const line=(key,color)=>{g.strokeStyle=color;g.lineWidth=2;g.beginPath();hist.forEach((p,i)=>i?g.lineTo(x(i),y(p[key])):g.moveTo(x(i),y(p[key])));g.stroke()};
  line('total','#6b7280');line('rss','#4f8cff');line('heap','#34d399');
  const L=hist[hist.length-1];
  $('tl_leg').textContent=`Neeli = RSS ${L.rss} MB · Hari = Heap used ${L.heap} MB · Grey = Heap total ${L.total} MB · scale 0 se ${Math.round(max)} MB`;
}

/* ---------- log viewer ---------- */
function currentLogText(){return filterLogs(logLines,$('tl_lv').value,$('tl_q').value.trim()).map(logText).join('\n')}
function renderLogs(){
  const t=currentLogText();
  $('tl_logs').textContent=t||(logLines.length?'Koi log match nahi':'Koi log nahi');
}
async function loadLogs(){
  try{const r=await api('logs',{extra:'&limit='+$('tl_lim').value});logLines=Array.isArray(r.logs)?r.logs:[];renderLogs()}
  catch(e){toast('⚠️ '+e.message)}
}
async function copyLogs(){
  const t=currentLogText();if(!t)return toast('Copy karne ke liye log nahi');
  try{await navigator.clipboard.writeText(t);toast('✅ Logs copy ho gaye')}catch(_){toast('⚠️ Clipboard band hai, text select karke copy karo')}
}
function downloadLogs(){
  const t=currentLogText();if(!t)return toast('Download ke liye log nahi');
  download(new Blob([t],{type:'text/plain'}),`rizo-logs-${stamp()}.txt`);
}

/* ---------- settings backup / restore ---------- */
async function exportSettings(){
  try{
    const s=await api('settings');
    const out={};KEYS.forEach(k=>{if(k in s)out[k]=s[k]});
    download(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}),`rizo-settings-${stamp()}.json`);
    toast('✅ Settings export ho gayi');
  }catch(e){toast('⚠️ '+e.message)}
}
async function importSettings(e){
  const f=e.target.files[0];e.target.value='';if(!f)return;
  if(demo)return toast('🧪 Demo mode mein import nahi hota');
  if(f.size>MAX_IMPORT)return toast('❌ File 1 MB se badi hai');
  let o;try{o=JSON.parse(await f.text())}catch(_){return toast('❌ JSON parse nahi hua')}
  const err=importError(o);if(err)return toast('❌ '+err);
  if(!confirm('Ye settings server par save ho jayengi aur current settings badal jayengi. Pakka?'))return;
  const body={};KEYS.forEach(k=>body[k]=o[k]);
  try{await api('settings',{method:'POST',body});toast('✅ Settings import + save ho gayi');await loadSettings()}
  catch(err2){toast('❌ '+err2.message)}
}

/* ---------- unsaved changes guard ---------- */
const snapshot=()=>{try{base=JSON.stringify(collect())}catch(_){base=null}};
const isDirty=()=>{if(base===null||demo)return false;try{return JSON.stringify(collect())!==base}catch(_){return false}};
function paintDirty(){const b=$('saveBtn');if(!b)return;const d=isDirty();b.classList.toggle('dirty',d);b.textContent=d?'💾 Save ●':'💾 Save'}
const _loadSettings=loadSettings;
loadSettings=async function(){await _loadSettings();snapshot();paintDirty()};
document.addEventListener('input',paintDirty);
document.addEventListener('change',paintDirty);
window.addEventListener('beforeunload',e=>{if(isDirty()){e.preventDefault();e.returnValue=''}});
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('#outBtn,#reloadBtn');
  if(!b||!isDirty())return;
  const ok=b.id==='outBtn'
    ?confirm('Save nahi hue changes hain. Phir bhi logout karein?')
    :confirm('Save nahi hue changes discard ho jayenge aur server ki settings wapas aayengi. Pakka?');
  if(!ok){e.stopPropagation();e.preventDefault()}
},true);

/* ---------- wiring ---------- */
$('tl_ram').value=ramLimit()||'';
$('tl_ram').addEventListener('change',()=>{
  const v=Math.max(0,Math.floor(+$('tl_ram').value)||0);
  try{localStorage.setItem(RAM_KEY,String(v))}catch(_){}
  ramWas=false;$('tl_ram').value=v||'';
  toast(v?`✅ RAM alert ${v} MB par`:'RAM alert off');
});
$('tl_lv').addEventListener('change',renderLogs);
$('tl_lim').addEventListener('change',loadLogs);
$('tl_q').addEventListener('input',renderLogs);
$('tl_lr').onclick=loadLogs;$('tl_lc').onclick=copyLogs;$('tl_ld').onclick=downloadLogs;
$('tl_ex').onclick=exportSettings;
$('tl_im').addEventListener('change',importSettings);
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey)||(e.key!=='s'&&e.key!=='S'))return;
  if($('app').classList.contains('hide')||$('bar').classList.contains('hide'))return;
  e.preventDefault();$('saveBtn').click();
});
const _show2=showTab;
showTab=function(t){
  _show2(t);
  if(t==='tools'){$('bar').classList.add('hide');renderEvents();setTimeout(()=>{drawChart();if(!logLines.length)loadLogs();poll()},0)}
};
window.addEventListener('resize',drawChart);
renderEvents();
setInterval(poll,POLL_MS);
})();
