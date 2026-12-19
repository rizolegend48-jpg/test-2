/* Live tab: owner ke commands ka WhatsApp-jaisa live view. Har 3 second mein naye events aate hain.
   Bot side par sirf owner (paired account) ke commands record hote hain. Message text ya args kabhi nahi aate.
   admin.js, admin-users.js, admin-tools.js, admin-map.js ke baad load hota hai. Purane code ko replace nahi kiya. */
(function(){
TABS.push(['live','Live','💬']);
const POLL_MS=3000,MAX_BUBBLES=200;

const sec=document.createElement('section');sec.id='t-live';sec.className='hide';
sec.innerHTML=`
<div class="card lv-card"><h2>💬 Owner commands · Live</h2>
  <p class="mu">Jab aap apne WhatsApp se koi command chalate ho, wo yahan turant dikhta hai. Sirf command ka naam, chat (group ka naam ya private) aur time. Message ka text nahi dikhta.</p>
  <div class="lv-bar"><span class="lv-dot" id="lv_dot"></span><span class="mu" id="lv_st">Connecting…</span><button class="btn g sm" id="lv_clr" type="button">Screen clear</button><label class="mp-tg"><input type="checkbox" id="lv_sc" checked> Auto scroll</label></div>
  <div class="lv-chat" id="lv_chat"></div>
</div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

let lastId=0,pollBusy=false,demoSeq=0,demoAt=0;
const DEMO_EVENTS=[['menu','Family Group','group'],['ping','+92•••4567','private'],['alive','Study Circle','group']];
const hhmm=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleTimeString()};

function setStatus(ok,text){$('lv_dot').className='lv-dot '+(ok?'ok':'err');$('lv_st').textContent=text}
function sysBubble(text){
  const row=document.createElement('div');row.className='lv-row lv-sys';
  row.innerHTML=`<div class="lv-b">${esc(text)}</div>`;
  $('lv_chat').appendChild(row);
}
function bubble(it){
  const row=document.createElement('div');row.className='lv-row lv-me';
  const chat=it.chatType==='group'?'👥 '+esc(it.chatName||'Group'):'👤 '+esc(it.chatName||'Private');
  row.innerHTML=`<div class="lv-b"><div class="lv-cmd">${esc(it.command||'?')}</div><div class="lv-meta">${chat} · ${esc(hhmm(it.time))}</div></div>`;
  return row;
}
function append(items){
  const box=$('lv_chat');
  items.forEach(it=>box.appendChild(bubble(it)));
  while(box.children.length>MAX_BUBBLES)box.removeChild(box.firstChild);
  if($('lv_sc').checked)box.scrollTop=box.scrollHeight;
}

async function pull(){
  if(pollBusy||document.hidden||$('app').classList.contains('hide')||tab!=='live')return;
  pollBusy=true;
  try{
    if(demo){
      // Demo mode: bot se connection nahi, isliye kuch fake events banate hain sirf dikhane ke liye
      if(Date.now()-demoAt>6000){
        demoAt=Date.now();
        const [command,chatName,chatType]=DEMO_EVENTS[demoSeq%DEMO_EVENTS.length];
        append([{id:++demoSeq,time:new Date().toISOString(),command,chatName,chatType}]);
      }
      setStatus(true,'Demo · fake events');
      return;
    }
    const r=await api('ownercmds',{extra:'&since='+lastId});
    const latest=Number(r.latestId)||0;
    if(latest<lastId){
      // Bot restart hua hai: ids dobara 1 se shuru hote hain
      lastId=0;sysBubble('Bot restart hua, feed reset ho gaya');
      setStatus(true,'Live · reset');
      return;
    }
    const items=Array.isArray(r.items)?r.items:[];
    if(items.length){append(items);lastId=items[items.length-1].id}
    setStatus(true,'Live · har 3 sec mein refresh');
  }catch(e){
    setStatus(false,'⚠️ '+e.message);
  }finally{pollBusy=false}
}

$('lv_clr').onclick=()=>{$('lv_chat').innerHTML=''};

const _show5=showTab;
showTab=function(t){
  _show5(t);
  if(t==='live'){$('bar').classList.add('hide');pull()}
};
setInterval(pull,POLL_MS);
})();
