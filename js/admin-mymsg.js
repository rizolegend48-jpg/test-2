/* My Messages tab: owner ke apne bheje hue text messages (opt-in, default OFF).
   Features: enable/disable, stats (aaj, 7 din, top chats), chat filter, search, date range, single delete, clear all, TXT/CSV export.
   Sirf fromMe messages. Purane messages WhatsApp se nahi aate: enable hone ke baad ke hi dikhte hain.
   admin.js ... admin-wa2.js ke baad load hota hai. */
(function(){
TABS.push(['mymsg','My Messages','📝']);

const sec=document.createElement('section');sec.id='t-mymsg';sec.className='hide';
sec.innerHTML=`
<div class="card"><h2>📝 Mere bheje hue messages</h2>
  <p class="mu">Sirf aapke apne bheje hue text messages (dusron ke nahi). Enable karne ke baad ke messages save hote hain, purane WhatsApp se nahi aate. Data bot ke disk par save hota hai.</p>
  <div class="lv-bar"><span class="lv-dot" id="mm_dot"></span><span class="mu" id="mm_st">Loading…</span></div>
  <div class="tl-row">
    <button class="btn sm" id="mm_toggle" type="button">Enable karo</button>
    <button class="btn d sm" id="mm_clear" type="button">Sab delete karo</button>
    <button class="btn g sm" id="mm_refresh" type="button">↻ Refresh</button>
  </div>
</div>
<div class="card"><h2>📊 Stats</h2>
  <div class="mm-stats">
    <div class="mm-stat"><b id="mm_s_total">0</b><span class="mu">Total</span></div>
    <div class="mm-stat"><b id="mm_s_today">0</b><span class="mu">Aaj</span></div>
    <div class="mm-stat"><b id="mm_s_week">0</b><span class="mu">Pichle 7 din</span></div>
  </div>
  <div id="mm_days" class="mm-days"></div>
  <p class="mu" style="margin-top:12px">Top chats</p>
  <div id="mm_top" class="ul"></div>
</div>
<div class="card"><h2>🔎 Filter</h2>
  <div class="mm-filters">
    <div><label>Chat</label><select id="mm_chat_sel"><option value="">Sab chats</option></select></div>
    <div><label>Search (text ya chat naam)</label><input type="text" id="mm_q" placeholder="Kuch likho" maxlength="200"></div>
    <div><label>Se (date)</label><input type="date" id="mm_from"></div>
    <div><label>Tak (date)</label><input type="date" id="mm_to"></div>
  </div>
  <div class="tl-row"><button class="btn sm" id="mm_apply" type="button">Apply karo</button><button class="btn g sm" id="mm_reset" type="button">Filter reset</button></div>
</div>
<div class="card"><h2>💬 Messages <span class="mu" id="mm_count"></span></h2>
  <div class="tl-row">
    <button class="btn g sm" id="mm_more" type="button">Purane load karo</button>
    <button class="btn g sm" id="mm_copy" type="button">Copy</button>
    <button class="btn g sm" id="mm_dl" type="button">Download .txt</button>
    <button class="btn g sm" id="mm_csv" type="button">Download .csv</button>
  </div>
  <div class="lv-chat" id="mm_chat"></div>
</div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

const demoMsg='🧪 Demo mode mein My Messages ka data nahi milta';
const EXPORT_MAX=5000;
let enabled=false,items=[],oldestId=0,hasMore=false,total=0,allCount=0,lastTotal=-1,busy=false,timer=null;
let chatsCache=[];
const filt=()=>({chat:$('mm_chat_sel').value,q:$('mm_q').value.trim(),from:$('mm_from').value,to:$('mm_to').value});
const qs=(f,extra)=>{const p=new URLSearchParams();Object.entries(Object.assign({},f,extra||{})).forEach(([k,v])=>{if(v!==''&&v!==undefined&&v!==null)p.set(k,String(v))});const s=p.toString();return s?'&'+s:''};
const hhmm=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleString()};
function setStatus(ok,txt){$('mm_dot').className='lv-dot '+(ok?'ok':'off');$('mm_st').textContent=txt}
function paintToggle(){$('mm_toggle').textContent=enabled?'Band karo':'Enable karo';$('mm_toggle').className='btn sm'+(enabled?' g':'')}

function renderList(stick){
  const box=$('mm_chat');
  box.innerHTML='';
  $('mm_count').textContent=`· ${items.length} / ${total}`;
  if(!items.length){box.innerHTML='<p class="mu" style="text-align:center">'+(allCount?'Is filter mein koi message nahi.':'Abhi koi message save nahi hua.')+'</p>';$('mm_more').style.display='none';return}
  items.forEach(it=>{
    const row=document.createElement('div');row.className='lv-row';
    row.innerHTML=`<div class="lv-b">${esc(it.text)}<div class="lv-meta">${it.chatType==='group'?'👥 ':'👤 '}${esc(it.chatName||'')} · ${esc(hhmm(it.time))} <button class="mm-del" type="button" data-mm-del="${it.id}" title="Delete">🗑</button></div></div>`;
    box.appendChild(row);
  });
  $('mm_more').style.display=hasMore?'':'none';
  if(stick)box.scrollTop=box.scrollHeight;
}
function renderStats(s){
  $('mm_s_total').textContent=s.total||0;
  $('mm_s_today').textContent=s.today||0;
  $('mm_s_week').textContent=s.last7||0;
  const max=Math.max(1,...(s.days||[]).map(d=>d.count));
  $('mm_days').innerHTML=(s.days||[]).map(d=>`<div class="mm-dayrow"><span class="mu">${esc(d.day.slice(5))}</span><div class="mm-bar"><i style="width:${Math.round(d.count/max*100)}%"></i></div><b>${d.count}</b></div>`).join('');
  $('mm_top').innerHTML=(s.topChats||[]).length?(s.topChats).map(c=>`<div class="u"><div class="ui"><b>${esc(c.chatName||c.chatKey)}</b><span class="mu">${c.chatType==='group'?'Group':'Private'}</span></div><div class="ua"><b>${c.count}</b></div></div>`).join(''):'<p class="mu">Abhi koi chat nahi.</p>';
}
function renderChatSel(){
  const cur=$('mm_chat_sel').value;
  $('mm_chat_sel').innerHTML='<option value="">Sab chats</option>'+chatsCache.map(c=>`<option value="${esc(c.chatKey)}">${esc(c.chatName||c.chatKey)} (${c.count})</option>`).join('');
  if([...$('mm_chat_sel').options].some(o=>o.value===cur))$('mm_chat_sel').value=cur;
}

async function loadStatsAndChats(){
  const [st,ch]=await Promise.all([api('mymsglist',{extra:'&view=stats'}),api('mymsglist',{extra:'&view=chats'})]);
  enabled=!!st.enabled;paintToggle();
  allCount=st.total||0;
  chatsCache=Array.isArray(ch.chats)?ch.chats:[];
  renderStats(st);renderChatSel();
  setStatus(enabled,enabled?`Recording ON · total ${allCount}`:'Recording OFF');
}
async function loadLatest(){
  if(demo){setStatus(true,'Demo');$('mm_chat').innerHTML='<p class="mu" style="text-align:center">'+demoMsg+'</p>';return}
  if(busy)return;busy=true;
  try{
    await loadStatsAndChats();
    const r=await api('mymsglist',{extra:'&limit=50'+qs(filt())});
    items=(Array.isArray(r.items)?r.items:[]).slice().reverse();
    oldestId=items.length?items[0].id:0;hasMore=!!r.hasMore;total=Number(r.total)||0;
    lastTotal=allCount;
    renderList(true);
  }catch(e){setStatus(false,'⚠️ '+e.message)}
  finally{busy=false}
}
async function loadOlder(){
  if(!oldestId||!hasMore)return toast('Aur purane messages nahi hain');
  try{
    const r=await api('mymsglist',{extra:'&limit=50&before='+oldestId+qs(filt())});
    const older=(Array.isArray(r.items)?r.items:[]).slice().reverse();
    if(!older.length){hasMore=false;return renderList(false)}
    items=older.concat(items);oldestId=items[0].id;hasMore=!!r.hasMore;total=Number(r.total)||total;
    renderList(false);
  }catch(e){toast('⚠️ '+e.message)}
}
// poore filtered result (export ke liye) — max EXPORT_MAX
async function fetchAllFiltered(){
  const out=[];let before=0;
  while(out.length<EXPORT_MAX){
    const r=await api('mymsglist',{extra:'&limit=100'+(before?'&before='+before:'')+qs(filt())});
    const page=Array.isArray(r.items)?r.items:[];
    if(!page.length)break;
    out.push(...page);before=page[page.length-1].id;
    if(!r.hasMore)break;
  }
  return out.reverse();
}
async function exportFile(kind){
  if(demo)return toast(demoMsg);
  toast('⏳ Export ban raha hai…');
  try{
    const all=await fetchAllFiltered();
    if(!all.length)return toast('Export ke liye kuch nahi');
    let text,type,ext;
    if(kind==='csv'){
      const cell=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
      text=['id,time,chat_type,chat,text'].concat(all.map(x=>[x.id,x.time,x.chatType,x.chatName,x.text].map(cell).join(','))).join('\r\n');
      type='text/csv';ext='csv';
    }else{
      text=all.map(x=>`[${new Date(x.time).toISOString()}] (${x.chatType}) ${x.chatName}: ${x.text}`).join('\n');
      type='text/plain';ext='txt';
    }
    const u=URL.createObjectURL(new Blob([text],{type}));
    const a=document.createElement('a');a.href=u;a.download='my-messages-'+new Date().toISOString().slice(0,10)+'.'+ext;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(u),4000);
    toast(`✅ ${all.length} messages export ho gaye`);
  }catch(e){toast('⚠️ '+e.message)}
}
async function cfg(body){
  if(demo)return toast(demoMsg);
  try{const r=await api('mymsgcfg',{method:'POST',body});enabled=!!r.enabled;paintToggle();return r}
  catch(e){toast('⚠️ '+e.message);return null}
}

$('mm_toggle').onclick=async()=>{
  const want=!enabled;
  if(!want&&!confirm('Recording band karni hai? Naye messages save nahi honge (purane rahenge).'))return;
  const r=await cfg({action:want?'enable':'disable'});
  if(r){toast(want?'✅ Recording ON':'Recording OFF');loadLatest()}
};
$('mm_clear').onclick=async()=>{
  if(!confirm('Saare saved messages hamesha ke liye delete ho jayenge. Pakka?'))return;
  const r=await cfg({action:'clear',confirm:true});
  if(r){toast('🗑️ Sab delete ho gaya');loadLatest()}
};
$('mm_refresh').onclick=loadLatest;
$('mm_apply').onclick=loadLatest;
$('mm_reset').onclick=()=>{$('mm_chat_sel').value='';$('mm_q').value='';$('mm_from').value='';$('mm_to').value='';loadLatest()};
$('mm_q').addEventListener('keydown',e=>{if(e.key==='Enter')loadLatest()});
$('mm_more').onclick=loadOlder;
$('mm_copy').onclick=async()=>{
  const t=items.map(x=>`[${hhmm(x.time)}] ${x.chatName}: ${x.text}`).join('\n');
  if(!t)return toast('Copy karne ke liye kuch nahi');
  try{await navigator.clipboard.writeText(t);toast('✅ Copy ho gaya')}catch(_){toast('⚠️ Clipboard band hai')}
};
$('mm_dl').onclick=()=>exportFile('txt');
$('mm_csv').onclick=()=>exportFile('csv');

// delete single message (delegated)
document.addEventListener('click',async e=>{
  if(!e.target.closest)return;
  const b=e.target.closest('[data-mm-del]');if(!b)return;
  if(!confirm('Ye message delete karna hai?'))return;
  const r=await cfg({action:'delete',id:Number(b.dataset.mmDel)});
  if(r){toast('🗑️ Delete ho gaya');loadLatest()}
});

// har 15 sec: total badla to reload
async function tick(){
  if(demo||document.hidden||busy||tab!=='mymsg')return;
  try{
    const st=await api('mymsglist',{extra:'&view=stats'});
    enabled=!!st.enabled;paintToggle();
    if((st.total||0)!==lastTotal)loadLatest();
    else setStatus(enabled,enabled?`Recording ON · total ${st.total||0}`:'Recording OFF');
  }catch(_){}
}

const _show8=showTab;
showTab=function(t){
  _show8(t);
  if(t==='mymsg'){$('bar').classList.add('hide');loadLatest();if(!timer)timer=setInterval(tick,15000)}
};
})();
