/* WA Control tab: owner apne paired WhatsApp account ko panel se poori tarah control karta hai.
   Bot side: POST /api/panel/account (panel token + owner number gate: OWNER_NUMBER config/env). Destructive actions par confirm.
   Bot Settings ke baad wali tab. admin.js, admin-users.js, admin-tools.js, admin-map.js, admin-live.js, admin-account.js ke baad load hota hai. */
(function(){
const bi=TABS.findIndex(t=>t[0]==='bot');
TABS.splice(bi>=0?bi+1:TABS.length,0,['wa','WA Control','📲']);

const sec=document.createElement('section');sec.id='t-wa';sec.className='hide';
sec.innerHTML=`
<div class="card"><h2>📲 Mera WhatsApp account</h2>
  <p class="mu">Session choose karo. Panel sirf wahi session control karta hai jiska number OWNER_NUMBER (config ya env) mein hai.</p>
  <label>Session</label><select id="wa_sess"></select>
  <div class="tl-row"><button class="btn g sm" id="wa_check" type="button">🔍 Owner check</button><button class="btn g sm" id="wa_sessref" type="button">↻ Sessions</button></div>
  <div id="wa_badge" class="mu"></div>
</div>
<div class="card"><h2>👤 Profile</h2>
  <label>Status (bio)</label><input type="text" id="wa_status" maxlength="139" placeholder="Nayi status">
  <button class="btn sm" id="wa_setstatus" type="button" style="margin-top:8px">Status set karo</button>
  <label style="margin-top:12px">Naam</label><input type="text" id="wa_name" maxlength="25" placeholder="Naya naam">
  <button class="btn sm" id="wa_setname" type="button" style="margin-top:8px">Naam set karo</button>
  <div class="tl-row"><button class="btn g sm" id="wa_on" type="button">🟢 Online dikhao</button><button class="btn g sm" id="wa_off" type="button">⚪ Offline dikhao</button></div>
</div>
<div class="card"><h2>✉️ Message & status</h2>
  <label>Kisko (number, group ID ya channel ID)</label><input type="text" id="wa_to" placeholder="923001234567 ya 1203...@g.us" autocapitalize="off" autocorrect="off" spellcheck="false">
  <label>Message</label><textarea id="wa_txt" rows="3" placeholder="Message likho"></textarea>
  <button class="btn" id="wa_send" type="button" style="margin-top:8px">Bhejo</button>
  <label style="margin-top:14px">Status post (sab contacts ko dikhega)</label><textarea id="wa_stxt" rows="2" placeholder="Status text"></textarea>
  <button class="btn g sm" id="wa_spost" type="button" style="margin-top:8px">Status post karo</button>
  <label style="margin-top:14px">Number check karo (WhatsApp par hai?)</label><input type="text" id="wa_chk" placeholder="923001234567" inputmode="numeric">
  <button class="btn g sm" id="wa_chkbtn" type="button" style="margin-top:8px">Check</button>
</div>
<div class="card"><h2>👥 Groups <span class="mu" id="wa_gn"></span></h2>
  <button class="btn g sm" id="wa_gl" type="button">Groups load karo</button>
  <div id="wa_groups" class="ul" style="margin-top:10px"></div>
</div>
<div class="card"><h2>🛠️ Group tools</h2>
  <p class="mu">Upar list se "Select" dabao ya group ID paste karo.</p>
  <label>Group ID</label><input type="text" id="wa_gj" placeholder="120363...@g.us" autocapitalize="off" autocorrect="off" spellcheck="false">
  <div class="tl-row"><button class="btn g sm" id="wa_ginfo" type="button">ℹ️ Group info</button><button class="btn g sm" id="wa_glink" type="button">🔗 Invite link</button><button class="btn d sm" id="wa_grevoke" type="button">Link revoke</button></div>
  <label>Naam (subject)</label><input type="text" id="wa_gsub" maxlength="25"><button class="btn sm" id="wa_gsubbtn" type="button" style="margin-top:8px">Naam badlo</button>
  <label style="margin-top:12px">Description</label><textarea id="wa_gdesc" rows="2" maxlength="512"></textarea><button class="btn sm" id="wa_gdescbtn" type="button" style="margin-top:8px">Description badlo</button>
  <div class="tl-row"><button class="btn g sm" id="wa_lock" type="button">🔒 Lock (sirf admins bolein)</button><button class="btn g sm" id="wa_unlock" type="button">🔓 Unlock (sab bolein)</button></div>
  <label style="margin-top:12px">Members (number, comma ya new line se)</label><textarea id="wa_mem" rows="2" placeholder="923001234567, 923009999999"></textarea>
  <div class="tl-row"><button class="btn sm" id="wa_madd" type="button">＋ Add</button><button class="btn g sm" id="wa_mpro" type="button">⬆ Admin banao</button><button class="btn g sm" id="wa_mdem" type="button">⬇ Admin hatao</button><button class="btn d sm" id="wa_mrem" type="button">✕ Remove</button></div>
  <label style="margin-top:12px">Link se group join karo</label><input type="text" id="wa_jl" placeholder="https://chat.whatsapp.com/..." autocapitalize="off" autocorrect="off" spellcheck="false"><button class="btn sm" id="wa_jbtn" type="button" style="margin-top:8px">Join karo</button>
  <label style="margin-top:12px">Naya group banao</label><input type="text" id="wa_cname" maxlength="25" placeholder="Group ka naam"><textarea id="wa_cmem" rows="2" placeholder="Members numbers (comma se)" style="margin-top:6px"></textarea><button class="btn sm" id="wa_cbtn" type="button" style="margin-top:8px">Group banao</button>
</div>
<div class="card"><h2>🚫 Contacts</h2>
  <label>Number</label><input type="text" id="wa_bnum" placeholder="923001234567" inputmode="numeric">
  <div class="tl-row"><button class="btn d sm" id="wa_block" type="button">Block</button><button class="btn g sm" id="wa_unblock" type="button">Unblock</button></div>
</div>
<div class="card"><h2>📣 Channels</h2>
  <p class="mu">Bot ki saved channel list. Koi aur channel follow ya chhodna ho to ID daalo.</p>
  <button class="btn g sm" id="wa_cl" type="button">Channels load karo</button>
  <div id="wa_channels" class="ul" style="margin-top:10px"></div>
  <label style="margin-top:12px">Channel ID</label><input type="text" id="wa_cjid" placeholder="120363...@newsletter" autocapitalize="off" autocorrect="off" spellcheck="false">
  <div class="tl-row"><button class="btn sm" id="wa_cfollow" type="button">＋ Follow</button><button class="btn d sm" id="wa_cleave" type="button">Unfollow / Leave</button></div>
</div>
<div class="card"><h2>📋 Last result</h2><pre id="wa_out" class="tl-pre">-</pre></div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

const demoMsg='🧪 Demo mode mein WA Control ke actions nahi chalte';
const sess=()=>$('wa_sess').value;
const val=id=>$('wa_'+id)?$('wa_'+id).value.trim():'';
const nums=s=>String(s||'').split(/[\s,]+/).map(x=>x.replace(/\D/g,'')).filter(Boolean);
const show=o=>{$('wa_out').textContent=JSON.stringify(o,null,2)};
async function call(body,okMsg){
  if(demo){toast(demoMsg);return null}
  if(!sess()){toast('Pehle session choose karo');return null}
  try{const r=await api('account',{method:'POST',body:Object.assign({number:sess()},body)});show(r);if(okMsg)toast(okMsg);return r}
  catch(e){toast('⚠️ '+e.message);return null}
}
async function ask(msg){return confirm(msg)}

async function loadSessions(){
  if(demo){$('wa_sess').innerHTML='<option value="">Demo session</option>';return}
  try{
    const r=await api('users');
    const list=(r.users||[]).filter(u=>u.connected&&!u.banned);
    $('wa_sess').innerHTML=list.length?list.map(u=>`<option value="${esc(u.number)}">+${esc(u.number)}</option>`).join(''):'<option value="">Koi connected session nahi</option>';
  }catch(e){toast('⚠️ '+e.message)}
}
async function ownerCheck(){
  const r=await call({action:'info'});
  if(!r)return;
  $('wa_badge').innerHTML=r.ownerVerified
    ?`<b>✅ Owner verified.</b> Ye number OWNER_NUMBER list mein hai. Name: ${esc(r.name||'-')}`
    :`<b>⛔ Owner verified nahi.</b> Ye number OWNER_NUMBER (config/env) mein nahi hai, isliye actions band hain.`;
}
async function loadGroups(){
  const r=await call({action:'groups'});
  if(!r)return;
  const g=r.groups||[];
  $('wa_gn').textContent=`· ${g.length}`;
  $('wa_groups').innerHTML=g.length?g.map(x=>`<div class="u"><div class="ui"><b>${esc(x.name)}</b><span class="mu">${x.size} members${x.announce?' · sirf admins bolte':''}<br><small>${esc(x.jid)}</small></span></div><div class="ua"><button class="btn g sm" data-wa="select" data-jid="${esc(x.jid)}">Select</button><button class="btn g sm" data-wa="msg" data-jid="${esc(x.jid)}">Message</button><button class="btn g sm" data-wa="info" data-jid="${esc(x.jid)}">Info</button><button class="btn d sm" data-wa="leave" data-jid="${esc(x.jid)}" data-name="${esc(x.name)}">Leave</button></div></div>`).join(''):'<p class="mu">Koi group nahi.</p>';
}
async function loadChannels(){
  const r=await call({action:'channels'});
  if(!r)return;
  const c=r.channels||[];
  $('wa_channels').innerHTML=c.length?c.map(x=>`<div class="u"><div class="ui"><b>Channel</b><span class="mu"><small>${esc(x.jid)}</small></span></div><div class="ua"><button class="btn g sm" data-wa="cmsg" data-jid="${esc(x.jid)}">Message</button><button class="btn d sm" data-wa="cleave" data-jid="${esc(x.jid)}">Leave</button></div></div>`).join(''):'<p class="mu">Saved list mein koi channel nahi.</p>';
}
async function leaveChannel(jid){
  if(!jid)return toast('Channel ID daalo');
  if(!await ask(`Pakka is channel se nikalna hai?\n\n${jid}`))return;
  const r=await call({action:'leave_channel',jid,confirm:true},'✅ Channel se nikal gaye');
  if(r)loadChannels();
}
async function leaveGroup(jid,name){
  if(!await ask(`Pakka group "${name||jid}" se nikalna hai?`))return;
  const r=await call({action:'leave_group',jid,confirm:true},'✅ Group se nikal gaye');
  if(r)loadGroups();
}

$('wa_sessref').onclick=loadSessions;
$('wa_check').onclick=ownerCheck;
$('wa_setstatus').onclick=()=>{const t=val('status');if(!t)return toast('Status likho');call({action:'set_status',text:t},'✅ Status set ho gaya')};
$('wa_setname').onclick=()=>{const t=val('name');if(!t)return toast('Naam likho');call({action:'set_name',name:t},'✅ Naam set ho gaya')};
$('wa_on').onclick=()=>call({action:'presence',state:'available'},'🟢 Online');
$('wa_off').onclick=()=>call({action:'presence',state:'unavailable'},'⚪ Offline');
$('wa_send').onclick=async()=>{const to=val('to'),text=val('txt');if(!to||!text)return toast('Target aur message dono daalo');if(!await ask(`Ye message bhejna hai?\n\nTo: ${to}\n\n${text.slice(0,200)}`))return;const r=await call({action:'send',to,text},'✅ Message chala gaya');if(r)$('wa_txt').value=''};
$('wa_spost').onclick=async()=>{const text=val('stxt');if(!text)return toast('Status text likho');if(!await ask('Ye status post karna hai? Sab contacts dekhenge.'))return;const r=await call({action:'status_post',text},'✅ Status post ho gaya');if(r)$('wa_stxt').value=''};
$('wa_chkbtn').onclick=()=>call({action:'check_number',target:val('chk')});
$('wa_gl').onclick=loadGroups;
$('wa_ginfo').onclick=()=>call({action:'group_info',jid:val('gj')});
$('wa_glink').onclick=()=>call({action:'group_invite',jid:val('gj')});
$('wa_grevoke').onclick=async()=>{if(!await ask('Purana invite link band ho jayega. Pakka?'))return;call({action:'group_revoke',jid:val('gj'),confirm:true},'🔄 Link revoke ho gaya')};
$('wa_gsubbtn').onclick=()=>call({action:'group_subject',jid:val('gj'),text:val('gsub')},'✅ Naam badal gaya');
$('wa_gdescbtn').onclick=()=>call({action:'group_desc',jid:val('gj'),text:$('wa_gdesc').value.trim()},'✅ Description badal gaya');
$('wa_lock').onclick=()=>call({action:'group_settings',jid:val('gj'),announce:true},'🔒 Lock ho gaya');
$('wa_unlock').onclick=()=>call({action:'group_settings',jid:val('gj'),announce:false},'🔓 Unlock ho gaya');
const memberOp=(op,label,needConfirm)=>async()=>{const list=nums($('wa_mem').value);if(!list.length)return toast('Number daalo');if(needConfirm&&!await ask(`${label}: ${list.length} member(s). Pakka?`))return;call({action:'group_members',jid:val('gj'),op,numbers:list,confirm:needConfirm?true:undefined},`✅ ${label} ho gaya`)};
$('wa_madd').onclick=memberOp('add','Add',false);
$('wa_mpro').onclick=memberOp('promote','Admin banaya',false);
$('wa_mdem').onclick=memberOp('demote','Admin hataya',false);
$('wa_mrem').onclick=memberOp('remove','Remove',true);
$('wa_jbtn').onclick=async()=>{const link=val('jl');if(!link)return toast('Link daalo');call({action:'group_join',link},'✅ Group join ho gaya')};
$('wa_cbtn').onclick=async()=>{const name=val('cname');const list=nums($('wa_cmem').value);if(!name)return toast('Group ka naam daalo');if(!list.length)return toast('Kam se kam ek member number daalo');if(!await ask(`Naya group "${name}" banana hai?`))return;const r=await call({action:'group_create',name,numbers:list},'✅ Group ban gaya');if(r&&r.jid)$('wa_gj').value=r.jid};
$('wa_block').onclick=async()=>{const n=nums(val('bnum'))[0];if(!n)return toast('Number daalo');if(!await ask(`+${n} ko block karna hai?`))return;call({action:'block',jid:n,confirm:true},'🚫 Block ho gaya')};
$('wa_unblock').onclick=()=>{const n=nums(val('bnum'))[0];if(!n)return toast('Number daalo');call({action:'unblock',jid:n},'✅ Unblock ho gaya')};
$('wa_cl').onclick=loadChannels;
$('wa_cfollow').onclick=()=>{const j=val('cjid');if(!j)return toast('Channel ID daalo');call({action:'channel_follow',jid:j},'✅ Follow ho gaya')};
$('wa_cleave').onclick=()=>leaveChannel(val('cjid'));

document.addEventListener('click',e=>{
  if(!e.target.closest)return;
  const b=e.target.closest('[data-wa]');if(!b)return;
  const jid=b.dataset.jid,act=b.dataset.wa;
  if(act==='select'){$('wa_gj').value=jid;$('wa_gj').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(act==='msg'){$('wa_to').value=jid;$('wa_to').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(act==='cmsg'){$('wa_to').value=jid;$('wa_to').scrollIntoView({behavior:'smooth',block:'center'});return}
  if(act==='info'){$('wa_gj').value=jid;call({action:'group_info',jid});return}
  if(act==='leave')return leaveGroup(jid,b.dataset.name);
  if(act==='cleave')return leaveChannel(jid);
});

const _show7=showTab;
showTab=function(t){
  _show7(t);
  if(t==='wa'){$('bar').classList.add('hide');loadSessions()}
};
})();
