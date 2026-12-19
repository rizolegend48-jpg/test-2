/* WA Control (part 4): Scheduled messages. Owner apne account se aage ke time par message bhejta hai.
   Bot side: lib/scheduler.js (owner gate + send time par dobara check), routes /api/panel/schedule.
   admin-wa3.js ke baad load hota hai. */
(function(){
const demoMsg='🧪 Demo mode mein Scheduled messages nahi chalte';
const sess=()=>$('wa_sess').value;

const card=`
<div class="card"><h2>⏰ Scheduled messages</h2>
  <p class="mu">Aage ke time par apne account se message bhejo. Kam se kam 1 minute aur zyada se zyada 30 din aage. Bot restart par bhi jobs rehte hain.</p>
  <label>Kisko (number, group ID ya channel ID)</label>
  <input type="text" id="w4_to" placeholder="923001234567 ya 1203...@g.us" autocapitalize="off" spellcheck="false">
  <label>Message</label><textarea id="w4_txt" rows="3" maxlength="4000" placeholder="Message likho"></textarea>
  <label>Kab bhejna hai (aapke local time mein)</label>
  <input type="datetime-local" id="w4_when">
  <div class="tl-row"><button class="btn sm" id="w4_add" type="button">Schedule karo</button><button class="btn g sm" id="w4_refresh" type="button">↻ List</button></div>
  <div id="w4_list" class="ul" style="margin-top:10px"></div>
</div>`;
const last=$('wa_out').closest('.card');
const wrap=document.createElement('div');wrap.innerHTML=card;
while(wrap.firstChild)$('t-wa').insertBefore(wrap.firstChild,last);

const STATUS={pending:'⏳ Pending',sent:'✅ Sent',failed:'❌ Failed'};
async function loadJobs(){
  if(demo){$('w4_list').innerHTML='<p class="mu">'+demoMsg+'</p>';return}
  try{
    const r=await api('schedlist');
    const jobs=Array.isArray(r.jobs)?r.jobs:[];
    $('w4_list').innerHTML=jobs.length?jobs.map(j=>`<div class="u"><div class="ui"><b>${esc(STATUS[j.status]||j.status)}</b><span class="mu">→ ${esc(j.to)}<br>${esc(new Date(j.runAt).toLocaleString())}${j.error?'<br><small>'+esc(j.error)+'</small>':''}</span></div><div class="ua">${j.status==='pending'?`<button class="btn d sm" type="button" data-w4-cancel="${j.id}">Cancel</button>`:''}</div></div>`).join(''):'<p class="mu">Koi scheduled message nahi.</p>';
  }catch(e){toast('⚠️ '+e.message)}
}
$('w4_add').onclick=async()=>{
  if(demo)return toast(demoMsg);
  if(!sess())return toast('Pehle WA Control mein session choose karo');
  const to=$('w4_to').value.trim(),text=$('w4_txt').value.trim(),when=$('w4_when').value;
  if(!to||!text||!when)return toast('Target, message aur time teeno daalo');
  const d=new Date(when);
  if(isNaN(d))return toast('Time sahi nahi');
  if(!confirm(`${d.toLocaleString()} par bhejna hai?\n\nTo: ${to}\n\n${text.slice(0,200)}`))return;
  try{
    await api('schedcfg',{method:'POST',body:{action:'add',number:sess(),to,text,runAt:d.toISOString()}});
    toast('✅ Schedule ho gaya');$('w4_txt').value='';loadJobs();
  }catch(e){toast('⚠️ '+e.message)}
};
$('w4_refresh').onclick=loadJobs;
document.addEventListener('click',async e=>{
  if(!e.target.closest)return;
  const b=e.target.closest('[data-w4-cancel]');if(!b)return;
  if(!confirm('Ye scheduled message cancel karna hai?'))return;
  try{await api('schedcfg',{method:'POST',body:{action:'cancel',id:Number(b.dataset.w4Cancel)}});toast('Cancel ho gaya');loadJobs()}
  catch(err){toast('⚠️ '+err.message)}
});
const _show9=showTab;
showTab=function(t){_show9(t);if(t==='wa')loadJobs()};
})();
