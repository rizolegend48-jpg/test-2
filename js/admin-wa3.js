/* WA Control (part 3): Lookup card. Profile picture URL, group invite preview, channel info. Read-only.
   Bot side: POST /api/panel/account (owner gate). admin-wa2.js ke baad load hota hai. */
(function(){
const demoMsg='🧪 Demo mode mein WA Control ke actions nahi chalte';
const sess=()=>$('wa_sess').value;
const v=id=>($('w3_'+id)?$('w3_'+id).value.trim():'');

async function call(body){
  if(demo){toast(demoMsg);return null}
  if(!sess()){toast('Pehle WA Control mein session choose karo');return null}
  try{const r=await api('account',{method:'POST',body:Object.assign({number:sess()},body)});$('wa_out').textContent=JSON.stringify(r,null,2);return r}
  catch(e){toast('⚠️ '+e.message);return null}
}

const card=`
<div class="card"><h2>🔍 Lookup <span class="mu">(sirf dekhne ke liye)</span></h2>
  <label>Profile picture (number, group ID ya channel ID)</label>
  <input type="text" id="w3_pjid" placeholder="923001234567 ya 1203...@g.us" autocapitalize="off" spellcheck="false">
  <div class="tl-row"><button class="btn g sm" id="w3_pic" type="button">Picture URL dekho</button><button class="btn g sm" id="w3_prev" type="button">Preview size</button></div>
  <div id="w3_picout" class="mu"></div>
  <label style="margin-top:14px">Group invite link (join se pehle preview)</label>
  <input type="text" id="w3_glink" placeholder="https://chat.whatsapp.com/..." autocapitalize="off" spellcheck="false">
  <button class="btn g sm" id="w3_ginv" type="button" style="margin-top:8px">Group preview dekho</button>
  <label style="margin-top:14px">Channel (link ya @newsletter ID)</label>
  <input type="text" id="w3_chkey" placeholder="https://whatsapp.com/channel/... ya 1203...@newsletter" autocapitalize="off" spellcheck="false">
  <button class="btn g sm" id="w3_chinfo" type="button" style="margin-top:8px">Channel info dekho</button>
</div>`;

const last=$('wa_out').closest('.card');
const wrap=document.createElement('div');wrap.innerHTML=card;
while(wrap.firstChild)$('t-wa').insertBefore(wrap.firstChild,last);

$('w3_pic').onclick=async()=>{
  const j=v('pjid');if(!j)return toast('ID daalo');
  const r=await call({action:'pic_of',jid:j,kind:'image'});
  if(r)$('w3_picout').innerHTML=r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">Picture kholo</a>`:'Picture nahi mili (private ya nahi hai).';
};
$('w3_prev').onclick=async()=>{
  const j=v('pjid');if(!j)return toast('ID daalo');
  const r=await call({action:'pic_of',jid:j,kind:'preview'});
  if(r)$('w3_picout').innerHTML=r.url?`<a href="${esc(r.url)}" target="_blank" rel="noopener">Chhoti picture kholo</a>`:'Preview nahi mila.';
};
$('w3_ginv').onclick=()=>{const l=v('glink');if(!l)return toast('Invite link daalo');call({action:'group_invite_info',link:l})};
$('w3_chinfo').onclick=()=>{const k=v('chkey');if(!k)return toast('Channel link ya ID daalo');call({action:'channel_info',key:k})};

// ---- Group logo card (group ID: upar Group tools wali field, wa_gj) ----
const logoCard=`
<div class="card"><h2>🖼️ Group logo</h2>
  <p class="mu">Group ID upar Group tools wale field se lega. Logo 2 MB se chhota hona chahiye. Logo badalne ke liye aapko group mein admin hona chahiye.</p>
  <input type="file" id="w3_gpic" accept="image/*">
  <div class="tl-row"><button class="btn sm" id="w3_gpicset" type="button">Logo set karo</button><button class="btn d sm" id="w3_gpicrm" type="button">Logo hatao</button></div>
</div>`;
const lastCard=$('wa_out').closest('.card');
const lw=document.createElement('div');lw.innerHTML=logoCard;
while(lw.firstChild)$('t-wa').insertBefore(lw.firstChild,lastCard);
const gjidVal=()=>$('wa_gj')?$('wa_gj').value.trim():'';
$('w3_gpicset').onclick=()=>{
  const j=gjidVal();if(!j)return toast('Upar Group tools mein group ID daalo');
  const f=$('w3_gpic').files[0];if(!f)return toast('Pehle logo image choose karo');
  if(f.size>2*1024*1024)return toast('❌ Logo 2 MB se badi hai');
  if(demo)return toast(demoMsg);
  const rd=new FileReader();
  rd.onload=()=>call({action:'group_pic_set',jid:j,base64:rd.result}).then(r=>{if(r)toast('✅ Group logo set ho gaya')});
  rd.onerror=()=>toast('⚠️ File read nahi hui');
  rd.readAsDataURL(f);
};
$('w3_gpicrm').onclick=async()=>{
  const j=gjidVal();if(!j)return toast('Upar Group tools mein group ID daalo');
  if(!confirm('Is group ka logo hatana hai?'))return;
  const r=await call({action:'group_pic_remove',jid:j,confirm:true});
  if(r)toast('🗑️ Group logo hata diya');
};
})();
