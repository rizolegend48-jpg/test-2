/* Users tab: WhatsApp users (bot) + site accounts (Firebase). admin.js ke baad load hota hai. */
(function(){
TABS.splice(1,0,['users','Users','👥']);
const SETK=[['ANTI_CALL','Anti-call'],['AUTO_VIEW_STATUS','Auto view status'],['AUTO_LIKE_STATUS','Auto like status'],['READ_MESSAGE','Auto read'],['AUTO_TYPING','Auto typing']];
const demoWA=[{number:'923001234567',connected:true,banned:false,uptimeSeconds:86400,settings:{PREFIX:'!'}},{number:'923451231205',connected:true,banned:false,uptimeSeconds:52000,settings:{}},{number:'919876543321',connected:false,banned:true,uptimeSeconds:0,settings:{}}];
const demoAC=[{id:'d1',email:'ali@example.com',created:'2026-11-02',last:'2026-11-29',banned:false},{id:'d2',email:'sara@example.com',created:'2026-11-18',last:'2026-11-30',banned:false}];
let WA=[],AC=[],q='';
const sec=document.createElement('section');sec.id='t-users';sec.className='hide';
sec.innerHTML=`<div class="card"><h2>📣 Broadcast</h2><p class="mu">Message saare users ko bhejo. WhatsApp ban se bachne ke liye bot har message ke beech gap rakhta hai, isliye bade list mein time lagega.</p>
<label>Message</label><textarea id="bc_t" rows="3" placeholder="Kya bhejna hai?"></textarea>
<label>Kisko</label><select id="bc_w"><option value="connected">Sirf connected users</option><option value="all">Saare (ban ko chhod kar)</option></select>
<button class="btn" id="bc_go" type="button" style="margin-top:12px">Broadcast bhejo</button></div>
<div class="card"><h2>📱 WhatsApp users <span class="mu" id="wa_n"></span></h2><input type="text" id="u_q" placeholder="Number se dhundo" inputmode="numeric"><div id="wa" class="ul"></div></div>
<div class="card"><h2>🌐 Site accounts <span class="mu" id="ac_n"></span></h2><div id="ac" class="ul"></div></div>`;
$('t-dash').parentNode.insertBefore(sec,$('t-servers'));
const dlg=document.createElement('dialog');dlg.id='uDlg';document.body.appendChild(dlg);
const num=n=>'+'+n.replace(/(\d{2})(\d{3})(\d+)/,'$1 $2 $3');
const ago=s=>s?'Online '+fmt(s):'Offline';
async function waApi(action,n,extra){
  if(demo){await new Promise(r=>setTimeout(r,150));const u=WA.find(x=>x.number===n);
    if(action==='ban')u.banned=true;if(action==='unban')u.banned=false;if(action==='disconnect')u.connected=false;
    if(action==='remove')WA=WA.filter(x=>x!==u);if(action==='settings')u.settings=extra.settings;return{ok:true,sent:WA.length}}
  return api('user',{method:'POST',body:Object.assign({number:n,action},extra||{})});
}
async function acApi(method,body){
  if(demo){await new Promise(r=>setTimeout(r,150));if(body){const u=AC.find(x=>x.id===body.id);if(body.action==='delete')AC=AC.filter(x=>x!==u);else u.banned=body.action==='ban'}return{users:AC}}
  const r=await fetch('/api/accounts',{method,headers:{'x-panel-token':token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const j=await r.json().catch(()=>({error:'Invalid response'}));if(!r.ok)throw new Error(j.error||'HTTP '+r.status);return j;
}
function draw(){
  const f=WA.filter(u=>!q||u.number.includes(q));
  $('wa_n').textContent=`· ${WA.length}`;$('ac_n').textContent=`· ${AC.length}`;
  $('wa').innerHTML=f.length?f.map(u=>`<div class="u"><div class="ui"><b>${esc(num(u.number))}</b><span class="mu"><i class="dot ${u.connected?'':'off'}"></i>${u.banned?'Banned':ago(u.uptimeSeconds)}${Object.keys(u.settings||{}).length?' · custom settings':''}</span></div>
  <div class="ua"><button class="btn g sm" data-a="msg" data-n="${u.number}">Message</button><button class="btn g sm" data-a="set" data-n="${u.number}">Settings</button><button class="btn g sm" data-a="${u.banned?'unban':'ban'}" data-n="${u.number}">${u.banned?'Unban':'Ban'}</button><button class="btn g sm" data-a="disconnect" data-n="${u.number}"${u.connected?'':' disabled'}>Disconnect</button><button class="btn d sm" data-a="remove" data-n="${u.number}">Remove</button></div></div>`).join(''):'<p class="mu">Koi user nahi mila.</p>';
  $('ac').innerHTML=AC.length?AC.map(u=>`<div class="u"><div class="ui"><b>${esc(u.email||u.id)}</b><span class="mu">${u.banned?'Banned · ':''}Joined ${esc(String(u.created||'-').slice(0,10))} · Last login ${esc(String(u.last||'-').slice(0,10))}</span></div>
  <div class="ua"><button class="btn g sm" data-c="${u.banned?'unban':'ban'}" data-id="${esc(u.id)}">${u.banned?'Unban':'Ban'}</button><button class="btn d sm" data-c="delete" data-id="${esc(u.id)}">Delete</button></div></div>`).join(''):'<p class="mu" id="acm">Koi account nahi.</p>';
}
async function loadUsers(){
  try{WA=demo?(WA.length?WA:demoWA.map(x=>({...x}))):(await api('users')).users||[]}catch(e){WA=[];$('wa').innerHTML='<p class="mu">'+esc(e.message)+' — bot mein bot-update/lib/panel-users.js lagao.</p>'}
  try{AC=demo?(AC.length?AC:demoAC.map(x=>({...x}))):(await acApi('GET')).users||[]}catch(e){AC=[];draw();$('ac').innerHTML='<p class="mu">'+esc(e.message)+'</p>';return}
  draw();
}
const ask=(title,body,ok)=>new Promise(res=>{dlg.innerHTML=`<form method="dialog"><h2>${title}</h2>${body}<div class="dact"><button class="btn g" value="x">Cancel</button><button class="btn" value="ok" id="dOk">${ok}</button></div></form>`;
  dlg.onclose=()=>res(dlg.returnValue==='ok');dlg.returnValue='';dlg.showModal()});
document.addEventListener('click',async e=>{
  const b=e.target.closest('#t-users [data-a],#t-users [data-c]');if(!b)return;
  const n=b.dataset.n,a=b.dataset.a,u=WA.find(x=>x.number===n);
  try{
    if(a==='msg'){if(!await ask('Message → '+esc(num(n)),'<textarea id="dm" rows="4" placeholder="Message likho"></textarea>','Bhejo'))return;
      const t=$('dm').value.trim();if(!t)return toast('Message khali hai');await waApi('message',n,{text:t});toast('✅ Message bhej diya')}
    else if(a==='set'){const s=u.settings||{};
      const sel=SETK.map(([k,l])=>`<label>${l}</label><select data-k="${k}"><option value="">Global jaisa</option><option value="true"${s[k]==='true'?' selected':''}>On</option><option value="false"${s[k]==='false'?' selected':''}>Off</option></select>`).join('');
      if(!await ask('Settings · '+esc(num(n)),`<p class="mu">Yeh sirf is user par lagta hai. "Global jaisa" = Bot Settings wali value.</p>${sel}<label>Prefix</label><input type="text" id="dp" maxlength="3" value="${esc(s.PREFIX||'')}" placeholder="Global jaisa"><label>Mode</label><select id="dw">${['','public','private'].map(m=>`<option value="${m}"${(s.WORK_TYPE||'')===m?' selected':''}>${m||'Global jaisa'}</option>`).join('')}</select>`,'Save'))return;
      const ns={};dlg.querySelectorAll('[data-k]').forEach(x=>{if(x.value)ns[x.dataset.k]=x.value});
      if($('dp').value.trim())ns.PREFIX=$('dp').value.trim();if($('dw').value)ns.WORK_TYPE=$('dw').value;
      await waApi('settings',n,{settings:ns});toast('✅ User settings save');}
    else if(a==='remove'||a==='disconnect'||a==='ban'){
      const w={remove:'Session hamesha ke liye hata dein?',disconnect:'Is user ko abhi disconnect karein?',ban:'Is user ko ban karein? Bot ise reply nahi dega.'}[a];
      if(!confirm(w))return;await waApi(a,n);toast('✅ Ho gaya')}
    else if(a==='unban'){await waApi('unban',n);toast('✅ Unban ho gaya')}
    else if(b.dataset.c){const c=b.dataset.c;if(c!=='unban'&&!confirm(c==='delete'?'Account delete karein? Wapas nahi aayega.':'Is account ko ban karein?'))return;
      await acApi('POST',{id:b.dataset.id,action:c});toast('✅ Ho gaya')}
    await loadUsers();
  }catch(err){toast('⚠️ '+err.message)}
});
document.addEventListener('input',e=>{if(e.target.id==='u_q'){q=e.target.value.replace(/\D/g,'');draw()}});
document.addEventListener('click',async e=>{if(e.target.id!=='bc_go')return;
  const t=$('bc_t').value.trim();if(!t)return toast('Message likho');
  if(!confirm('Yeh message '+($('bc_w').value==='all'?'saare':'connected')+' users ko jayega. Pakka?'))return;
  try{const r=demo?{sent:WA.filter(u=>u.connected).length}:await api('broadcast',{method:'POST',body:{text:t,target:$('bc_w').value}});
    toast('✅ Queue mein '+(r.sent??r.queued??'')+' users');$('bc_t').value=''}catch(err){toast('⚠️ '+err.message)}});
const _show=showTab;showTab=function(t){_show(t);if(t==='users'){$('bar').classList.add('hide');loadUsers()}};
})();
