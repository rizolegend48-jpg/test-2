/* WA Control (part 2): profile picture, privacy, blocklist, chat mute, group extras (ephemeral, add-mode, join approval, join requests),
   channel create/rename, contact about + business profile. Bot side: POST /api/panel/account (owner gate + confirm rules).
   admin-wa.js ke baad load hota hai. Cards WA Control tab mein "Last result" se pehle insert hote hain. */
(function(){
const demoMsg='🧪 Demo mode mein WA Control ke actions nahi chalte';
const sess=()=>$('wa_sess').value;
const v=id=>($('w2_'+id)?$('w2_'+id).value.trim():'');

async function call(body,okMsg){
  if(demo){toast(demoMsg);return null}
  if(!sess()){toast('Pehle WA Control mein session choose karo');return null}
  try{const r=await api('account',{method:'POST',body:Object.assign({number:sess()},body)});$('wa_out').textContent=JSON.stringify(r,null,2);if(okMsg)toast(okMsg);return r}
  catch(e){toast('⚠️ '+e.message);return null}
}
const gjid=()=>$('wa_gj').value.trim();

const PRIV={
  lastSeen:{label:'Last seen',opts:[['all','Sab'],['contacts','Contacts'],['contact_blacklist','Contacts (kuch chhod ke)'],['none','Koi nahi']]},
  online:{label:'Online status',opts:[['all','Sab'],['match_last_seen','Jisko last seen dikhta hai']]},
  profilePic:{label:'Profile picture',opts:[['all','Sab'],['contacts','Contacts'],['contact_blacklist','Contacts (kuch chhod ke)'],['none','Koi nahi']]},
  status:{label:'Status',opts:[['all','Sab'],['contacts','Contacts'],['contact_blacklist','Contacts (kuch chhod ke)'],['none','Koi nahi']]},
  readReceipts:{label:'Read receipts (blue ticks)',opts:[['all','On'],['none','Off']]},
  groupsAdd:{label:'Group mein add karna',opts:[['all','Sab'],['contacts','Contacts'],['contact_blacklist','Contacts (kuch chhod ke)'],['none','Koi nahi']]}
};
const privKeyOpts=Object.entries(PRIV).map(([k,p])=>`<option value="${k}">${p.label}</option>`).join('');

const cards=`
<div class="card"><h2>🖼️ Profile picture</h2>
  <input type="file" id="w2_pic" accept="image/*">
  <div class="tl-row"><button class="btn sm" id="w2_picset" type="button">Picture set karo</button><button class="btn d sm" id="w2_picrm" type="button">Picture hatao</button></div>
  <p class="mu">Image 2 MB se chhoti honi chahiye.</p>
</div>
<div class="card"><h2>🔐 Privacy</h2>
  <label>Setting</label><select id="w2_pkey">${privKeyOpts}</select>
  <label>Value</label><select id="w2_pval"></select>
  <div class="tl-row"><button class="btn sm" id="w2_pset" type="button">Privacy set karo</button><button class="btn g sm" id="w2_pget" type="button">Abhi ki privacy dekho</button></div>
</div>
<div class="card"><h2>⛔ Blocklist</h2>
  <button class="btn g sm" id="w2_blist" type="button">Blocklist load karo</button>
  <div id="w2_blocked" class="ul" style="margin-top:10px"></div>
</div>
<div class="card"><h2>🔇 Chat mute</h2>
  <label>Chat (number ya group ID)</label><input type="text" id="w2_mjid" placeholder="923001234567 ya 1203...@g.us" autocapitalize="off" spellcheck="false">
  <label>Kitne ghante</label><select id="w2_mhours"><option value="0">Unmute</option><option value="1">1 ghanta</option><option value="8">8 ghante</option><option value="24">24 ghante</option><option value="168">1 hafta</option><option value="8760">1 saal</option></select>
  <button class="btn sm" id="w2_mbtn" type="button" style="margin-top:8px">Apply karo</button>
</div>
<div class="card"><h2>👥 Group extras <span class="mu">(upar Group tools ka ID use hota hai)</span></h2>
  <label>Disappearing messages</label>
  <div class="tl-row"><select id="w2_eph"><option value="0">Band</option><option value="86400">24 ghante</option><option value="604800">7 din</option><option value="7776000">90 din</option></select><button class="btn sm" id="w2_ephbtn" type="button">Set karo</button></div>
  <label style="margin-top:12px">Members kisko add kar sakte hain</label>
  <div class="tl-row"><select id="w2_addm"><option value="all_member_add">Sab members</option><option value="admin_add">Sirf admins</option></select><button class="btn sm" id="w2_addbtn" type="button">Set karo</button></div>
  <label style="margin-top:12px">Join approval (naye members ko admin approve kare)</label>
  <div class="tl-row"><select id="w2_japp"><option value="on">On</option><option value="off">Off</option></select><button class="btn sm" id="w2_jabtn" type="button">Set karo</button></div>
  <label style="margin-top:12px">Join requests</label>
  <button class="btn g sm" id="w2_reqs" type="button">Requests load karo</button>
  <div id="w2_reqlist" class="ul" style="margin-top:10px"></div>
</div>
<div class="card"><h2>📣 Channel create / rename</h2>
  <label>Naya channel</label><input type="text" id="w2_cname" maxlength="64" placeholder="Channel ka naam">
  <textarea id="w2_cdesc" rows="2" maxlength="2048" placeholder="Description (optional)" style="margin-top:6px"></textarea>
  <button class="btn sm" id="w2_cbtn" type="button" style="margin-top:8px">Channel banao</button>
  <label style="margin-top:14px">Channel ka naya naam (upar Channels wala ID use hota hai)</label>
  <input type="text" id="w2_rname" maxlength="64"><button class="btn g sm" id="w2_rbtn" type="button" style="margin-top:8px">Rename karo</button>
</div>
<div class="card"><h2>🔎 Contact info</h2>
  <label>Number</label><input type="text" id="w2_cinfo" placeholder="923001234567" inputmode="numeric">
  <div class="tl-row"><button class="btn g sm" id="w2_about" type="button">About dekho</button><button class="btn g sm" id="w2_biz" type="button">Business profile</button></div>
</div>`;

const last=$('wa_out').closest('.card');
const wrap=document.createElement('div');wrap.innerHTML=cards;
while(wrap.firstChild)$('t-wa').insertBefore(wrap.firstChild,last);

function fillPval(){const p=PRIV[$('w2_pkey').value];$('w2_pval').innerHTML=p.opts.map(([k,l])=>`<option value="${k}">${l}</option>`).join('')}
$('w2_pkey').onchange=fillPval;fillPval();

// profile picture
$('w2_picset').onclick=()=>{
  const f=$('w2_pic').files[0];
  if(!f)return toast('Pehle image choose karo');
  if(f.size>2*1024*1024)return toast('❌ Image 2 MB se badi hai');
  if(demo)return toast(demoMsg);
  const rd=new FileReader();
  rd.onload=()=>call({action:'pic_set',base64:rd.result},'✅ Picture set ho gayi');
  rd.onerror=()=>toast('⚠️ File read nahi hui');
  rd.readAsDataURL(f);
};
$('w2_picrm').onclick=async()=>{if(!confirm('Profile picture hatani hai?'))return;call({action:'pic_remove',confirm:true},'🗑️ Picture hata di')};

// privacy
$('w2_pset').onclick=()=>call({action:'privacy_set',key:$('w2_pkey').value,value:$('w2_pval').value},'✅ Privacy set ho gayi');
$('w2_pget').onclick=()=>call({action:'privacy_get'});

// blocklist
$('w2_blist').onclick=async()=>{
  const r=await call({action:'blocklist'});if(!r)return;
  const b=r.blocked||[];
  $('w2_blocked').innerHTML=b.length?b.map(x=>`<div class="u"><div class="ui"><b>+${esc(x.number)}</b></div><div class="ua"><button class="btn g sm" type="button" data-w2="unblock" data-jid="${esc(x.jid)}">Unblock</button></div></div>`).join(''):'<p class="mu">Koi blocked contact nahi.</p>';
};

// mute
$('w2_mbtn').onclick=()=>{const j=v('mjid');if(!j)return toast('Chat ID daalo');call({action:'chat_mute',jid:j,hours:Number($('w2_mhours').value)},'✅ Mute setting lag gayi')};

// group extras (uses Group tools ID)
$('w2_ephbtn').onclick=()=>{if(!gjid())return toast('Group ID daalo (Group tools)');call({action:'group_ephemeral',jid:gjid(),seconds:Number($('w2_eph').value)},'✅ Disappearing setting ho gayi')};
$('w2_addbtn').onclick=()=>{if(!gjid())return toast('Group ID daalo (Group tools)');call({action:'group_add_mode',jid:gjid(),mode:$('w2_addm').value},'✅ Add mode set ho gaya')};
$('w2_jabtn').onclick=()=>{if(!gjid())return toast('Group ID daalo (Group tools)');call({action:'group_join_approval',jid:gjid(),mode:$('w2_japp').value},'✅ Join approval set ho gaya')};
$('w2_reqs').onclick=async()=>{
  if(!gjid())return toast('Group ID daalo (Group tools)');
  const r=await call({action:'group_requests',jid:gjid()});if(!r)return;
  const q=r.requests||[];
  $('w2_reqlist').innerHTML=q.length?q.map(x=>`<div class="u"><div class="ui"><b>+${esc(x.number)}</b></div><div class="ua"><button class="btn sm" type="button" data-w2="approve" data-num="${esc(x.number)}">Approve</button><button class="btn d sm" type="button" data-w2="reject" data-num="${esc(x.number)}">Reject</button></div></div>`).join(''):'<p class="mu">Koi join request nahi.</p>';
};

// channels
$('w2_cbtn').onclick=async()=>{const name=v('cname');if(!name)return toast('Channel ka naam daalo');if(!confirm(`Channel "${name}" banana hai?`))return;const r=await call({action:'newsletter_create',name,description:v('cdesc')},'✅ Channel ban gaya');if(r&&r.jid)toast('Channel ID: '+r.jid)};
$('w2_rbtn').onclick=()=>{const j=$('wa_cjid')?$('wa_cjid').value.trim():'';if(!j)return toast('Upar Channels mein channel ID daalo');const name=v('rname');if(!name)return toast('Naya naam daalo');call({action:'newsletter_rename',jid:j,name},'✅ Rename ho gaya')};

// contact info
$('w2_about').onclick=()=>{const n=v('cinfo').replace(/\D/g,'');if(!n)return toast('Number daalo');call({action:'about_of',jid:n})};
$('w2_biz').onclick=()=>{const n=v('cinfo').replace(/\D/g,'');if(!n)return toast('Number daalo');call({action:'business_profile',jid:n})};

// delegated buttons: unblock, join request approve/reject
document.addEventListener('click',async e=>{
  if(!e.target.closest)return;
  const b=e.target.closest('[data-w2]');if(!b)return;
  const k=b.dataset.w2;
  if(k==='unblock'){if(!confirm('Ye contact unblock karna hai?'))return;const r=await call({action:'unblock',jid:b.dataset.jid},'✅ Unblock ho gaya');if(r)$('w2_blist').click();return}
  if(k==='approve'||k==='reject'){
    if(!gjid())return toast('Group ID daalo (Group tools)');
    if(k==='reject'&&!confirm('Is request ko reject karna hai?'))return;
    const r=await call({action:'group_request_update',jid:gjid(),op:k,numbers:[b.dataset.num],confirm:k==='reject'?true:undefined},k==='approve'?'✅ Approve ho gaya':'❌ Reject ho gaya');
    if(r)$('w2_reqs').click();
  }
});
})();
