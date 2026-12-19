/* Account tab: owner panel se apne paired WhatsApp account ko control karo (message bhejna, groups list aur leave, channels leave).
   Bot side: POST /api/panel/account (panel token). Leave actions server par confirm:true maangte hain.
   admin.js, admin-users.js, admin-tools.js, admin-map.js, admin-live.js ke baad load hota hai. Purane code ko replace nahi kiya. */
(function(){
TABS.push(['account','Account','📱']);

const sec=document.createElement('section');sec.id='t-account';sec.className='hide';
sec.innerHTML=`
<div class="card"><h2>📱 Mera WhatsApp account</h2>
  <p class="mu">Connected session choose karo. Neeche ke sab actions isi account se honge.</p>
  <label>Session</label><select id="ac_sess"></select>
  <button class="btn g sm" id="ac_refresh" type="button" style="margin-top:10px">↻ Sessions refresh</button>
</div>
<div class="card"><h2>✉️ Message bhejo</h2>
  <label>Kisko (number, group ID ya channel ID)</label>
  <input type="text" id="ac_to" placeholder="923001234567 ya 1203...@g.us" autocapitalize="off" autocorrect="off" spellcheck="false">
  <label>Message</label><textarea id="ac_txt" rows="3" placeholder="Message likho"></textarea>
  <button class="btn" id="ac_send" type="button" style="margin-top:10px">Bhejo</button>
</div>
<div class="card"><h2>👥 Groups <span class="mu" id="ac_gn"></span></h2>
  <p class="mu">Group chhodne par account us group se nikal jayega. Wapas aane ke liye koi aur add karega.</p>
  <button class="btn g sm" id="ac_gl" type="button">Groups load karo</button>
  <div id="ac_groups" class="ul" style="margin-top:10px"></div>
</div>
<div class="card"><h2>📣 Channels</h2>
  <p class="mu">Bot ki saved channel list yahan dikhti hai. Koi aur channel chhodna ho to uska ID neeche daal do.</p>
  <button class="btn g sm" id="ac_cl" type="button">Channels load karo</button>
  <div id="ac_channels" class="ul" style="margin-top:10px"></div>
  <label style="margin-top:12px">Channel ID (chhodne ke liye)</label>
  <input type="text" id="ac_chjid" placeholder="120363...@newsletter" autocapitalize="off" autocorrect="off" spellcheck="false">
  <button class="btn d sm" id="ac_chleave" type="button" style="margin-top:8px">Is channel se nikal jao</button>
</div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

const sess=()=>$('ac_sess').value;
const demoMsg='🧪 Demo mode mein account actions nahi chalte';
async function act(body){return api('account',{method:'POST',body:Object.assign({number:sess()},body)})}

async function loadSessions(){
  if(demo){$('ac_sess').innerHTML='<option value="">Demo session</option>';return}
  try{
    const r=await api('users');
    const list=(r.users||[]).filter(u=>u.connected&&!u.banned);
    $('ac_sess').innerHTML=list.length
      ?list.map(u=>`<option value="${esc(u.number)}">+${esc(u.number)}</option>`).join('')
      :'<option value="">Koi connected session nahi</option>';
  }catch(e){toast('⚠️ '+e.message)}
}

$('ac_refresh').onclick=loadSessions;

$('ac_send').onclick=async()=>{
  if(demo)return toast(demoMsg);
  const to=$('ac_to').value.trim(),text=$('ac_txt').value.trim();
  if(!sess())return toast('Pehle session choose karo');
  if(!to||!text)return toast('Target aur message dono daalo');
  if(!confirm(`Ye message bhejna hai?\n\nTo: ${to}\n\n${text.slice(0,200)}`))return;
  try{await act({action:'send',to,text});toast('✅ Message chala gaya');$('ac_txt').value=''}
  catch(e){toast('⚠️ '+e.message)}
};

async function loadGroups(){
  if(demo)return toast(demoMsg);
  if(!sess())return toast('Pehle session choose karo');
  try{
    const r=await act({action:'groups'});
    const g=r.groups||[];
    $('ac_gn').textContent=`· ${g.length}`;
    $('ac_groups').innerHTML=g.length
      ?g.map(x=>`<div class="u"><div class="ui"><b>${esc(x.name)}</b><span class="mu">${x.size} members${x.announce?' · sirf admins bhej sakte':''}<br><small>${esc(x.jid)}</small></span></div><div class="ua"><button class="btn g sm" type="button" data-ac-msg="${esc(x.jid)}">Message</button><button class="btn d sm" type="button" data-ac-leave="group" data-jid="${esc(x.jid)}" data-name="${esc(x.name)}">Leave</button></div></div>`).join('')
      :'<p class="mu">Koi group nahi mila.</p>';
  }catch(e){toast('⚠️ '+e.message)}
}
$('ac_gl').onclick=loadGroups;

async function loadChannels(){
  if(demo)return toast(demoMsg);
  if(!sess())return toast('Pehle session choose karo');
  try{
    const r=await act({action:'channels'});
    const c=r.channels||[];
    $('ac_channels').innerHTML=c.length
      ?c.map(x=>`<div class="u"><div class="ui"><b>Channel</b><span class="mu"><small>${esc(x.jid)}</small></span></div><div class="ua"><button class="btn g sm" type="button" data-ac-msg="${esc(x.jid)}">Message</button><button class="btn d sm" type="button" data-ac-leave="channel" data-jid="${esc(x.jid)}" data-name="channel">Leave</button></div></div>`).join('')
      :'<p class="mu">Bot ki saved list mein koi channel nahi.</p>';
  }catch(e){toast('⚠️ '+e.message)}
}
$('ac_cl').onclick=loadChannels;

async function leave(kind,jid,name){
  if(!sess())return toast('Pehle session choose karo');
  const what=kind==='group'?`group "${name}"`:'ye channel';
  if(!confirm(`Pakka ${what} se nikalna hai?\n\n${jid}`))return;
  try{
    await act({action:kind==='group'?'leave_group':'leave_channel',jid,confirm:true});
    toast('✅ Nikal gaye');
    if(kind==='group')loadGroups();else loadChannels();
  }catch(e){toast('⚠️ '+e.message)}
}
$('ac_chleave').onclick=()=>{
  if(demo)return toast(demoMsg);
  const jid=$('ac_chjid').value.trim();
  if(!jid)return toast('Channel ID daalo');
  leave('channel',jid,'channel');
};

// Delegated: group/channel row buttons
document.addEventListener('click',e=>{
  if(!e.target.closest)return;
  const m=e.target.closest('[data-ac-msg]');
  if(m){$('ac_to').value=m.dataset.acMsg;$('ac_to').scrollIntoView({behavior:'smooth',block:'center'});return}
  const l=e.target.closest('[data-ac-leave]');
  if(l){if(demo)return toast(demoMsg);leave(l.dataset.acLeave,l.dataset.jid,l.dataset.name)}
});

const _show6=showTab;
showTab=function(t){
  _show6(t);
  if(t==='account'){$('bar').classList.add('hide');loadSessions()}
};
})();
