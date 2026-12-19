/* 3D Map tab: bot ke sessions aur users ko phone dial code (country code) se country ke hisaab se globe par dikhata hai.
   admin.js, admin-users.js, admin-tools.js ke baad load hota hai. Purane code ko replace nahi kiya, sirf naya tab add kiya hai. */
(function(){
TABS.push(['map','3D Map','🌍']);
const THREE_URL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const REFRESH_MS=15000,R=1,ZOOM_MIN=1.8,ZOOM_MAX=6;

const sec=document.createElement('section');sec.id='t-map';sec.className='hide';
sec.innerHTML=`
<div class="card"><h2>🌍 Bot kahan use ho raha hai</h2>
  <p class="mu">Har number ke dial code (country code) se country pata chalta hai. Marker us country ki capital par approximate hai. Ye number ka country hai, phone ki exact location nahi. SIM roaming ya VPN se fark ho sakta hai.</p>
  <div class="mp-stage"><canvas id="mp_cv"></canvas><div class="mp-msg" id="mp_msg" style="display:none"></div></div>
  <div class="tl-row"><label class="mp-tg"><input type="checkbox" id="mp_rot" checked> Auto rotate</label><button class="btn g sm" id="mp_rf" type="button">↻ Refresh</button><span class="mu" id="mp_upd"></span></div>
  <p class="mu">Drag karke ghumao, scroll se zoom karo. Green marker = connected session hai, blue = sirf known users. Marker ki height aur size count ke saath badhte hain.</p>
</div>
<div class="card"><h2>📍 Countries</h2><div id="mp_list"><p class="mu">Loading…</p></div></div>`;
$('t-servers').insertAdjacentElement('afterend',sec);

/*PURE-START*/
// [dial code, country, capital lat, capital lon]. Ye reference data hai (general knowledge), kisi live source se nahi. Approximate hai.
const DIAL=[
['1','United States / Canada',38.9,-77.04],['7','Russia / Kazakhstan',55.75,37.62],['20','Egypt',30.04,31.24],['27','South Africa',-25.75,28.19],
['30','Greece',37.98,23.73],['31','Netherlands',52.37,4.9],['32','Belgium',50.85,4.35],['33','France',48.86,2.35],['34','Spain',40.42,-3.7],
['36','Hungary',47.5,19.04],['39','Italy',41.9,12.5],['40','Romania',44.43,26.1],['41','Switzerland',46.95,7.45],['43','Austria',48.21,16.37],
['44','United Kingdom',51.5,-0.13],['45','Denmark',55.68,12.57],['46','Sweden',59.33,18.07],['47','Norway',59.91,10.75],['48','Poland',52.23,21.01],
['49','Germany',52.52,13.4],['51','Peru',-12.05,-77.04],['52','Mexico',19.43,-99.13],['54','Argentina',-34.6,-58.38],['55','Brazil',-15.79,-47.88],
['56','Chile',-33.45,-70.67],['57','Colombia',4.71,-74.07],['60','Malaysia',3.14,101.69],['61','Australia',-35.28,149.13],['62','Indonesia',-6.21,106.85],
['63','Philippines',14.6,120.98],['64','New Zealand',-41.29,174.78],['65','Singapore',1.35,103.82],['66','Thailand',13.75,100.5],['81','Japan',35.68,139.69],
['82','South Korea',37.57,126.98],['84','Vietnam',21.03,105.85],['86','China',39.9,116.4],['90','Turkey',39.93,32.86],['91','India',28.61,77.21],
['92','Pakistan',33.69,73.06],['93','Afghanistan',34.53,69.17],['94','Sri Lanka',6.93,79.86],['95','Myanmar',19.76,96.08],['98','Iran',35.69,51.39],
['212','Morocco',34.02,-6.84],['213','Algeria',36.75,3.06],['216','Tunisia',36.81,10.18],['218','Libya',32.89,13.19],['233','Ghana',5.6,-0.19],
['234','Nigeria',9.08,7.4],['251','Ethiopia',9.03,38.74],['254','Kenya',-1.29,36.82],['255','Tanzania',-6.16,35.75],['256','Uganda',0.35,32.58],
['351','Portugal',38.72,-9.14],['353','Ireland',53.35,-6.26],['358','Finland',60.17,24.94],['359','Bulgaria',42.7,23.32],['380','Ukraine',50.45,30.52],
['420','Czechia',50.08,14.44],['421','Slovakia',48.15,17.11],['855','Cambodia',11.56,104.92],['856','Laos',17.97,102.63],['880','Bangladesh',23.81,90.41],
['961','Lebanon',33.89,35.5],['962','Jordan',31.95,35.93],['964','Iraq',33.31,44.36],['965','Kuwait',29.38,47.99],['966','Saudi Arabia',24.71,46.68],
['968','Oman',23.59,58.41],['971','United Arab Emirates',24.45,54.38],['972','Israel',31.77,35.21],['973','Bahrain',26.23,50.59],['974','Qatar',25.29,51.53],
['977','Nepal',27.72,85.32],['998','Uzbekistan',41.3,69.24]
];
const DIAL_SORTED=DIAL.slice().sort((a,b)=>b[0].length-a[0].length);
// Number ke digits ka sabse lamba matching dial code. Nahi mile to null.
function countryOf(number){
  const d=String(number||'').replace(/\D/g,'');
  if(!d)return null;
  for(const c of DIAL_SORTED)if(d.startsWith(c[0]))return {code:c[0],name:c[1],lat:c[2],lon:c[3]};
  return null;
}
// sessions: metrics.sessions.items (sirf connected ginte hain). users: api('users') list (ban wale chhod kar).
function aggregate(sessions,users){
  const m=new Map();
  const add=(n,key)=>{
    const c=countryOf(n),k=c?c.code:'?';
    if(!m.has(k))m.set(k,{code:k,name:c?c.name:'Unknown',lat:c?c.lat:null,lon:c?c.lon:null,sessions:0,users:0});
    m.get(k)[key]++;
  };
  (sessions||[]).forEach(s=>{if(s&&s.connected)add(s.number,'sessions')});
  (users||[]).forEach(u=>{if(u&&!u.banned)add(u.number,'users')});
  return [...m.values()].sort((a,b)=>(b.sessions+b.users)-(a.sessions+a.users));
}
// Lat/lon ko three.js ke sphere coordinates mein badalta hai (y up).
function latLonToVec(lat,lon,r){
  const phi=(90-lat)*Math.PI/180,th=(lon+180)*Math.PI/180;
  return [-r*Math.sin(phi)*Math.cos(th),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(th)];
}
/*PURE-END*/

const THREE_P_HOLDER={p:null};
let st=null,timer=null,data={sessions:[],users:[]};

function setMsg(t){const m=$('mp_msg');m.textContent=t;m.style.display=t?'flex':'none'}
function loadThree(){
  if(window.THREE)return Promise.resolve(window.THREE);
  if(!THREE_P_HOLDER.p)THREE_P_HOLDER.p=new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=THREE_URL;
    s.onload=()=>window.THREE?res(window.THREE):rej(new Error('three.js load hua par object nahi mila'));
    s.onerror=()=>{THREE_P_HOLDER.p=null;rej(new Error('three.js CDN se load nahi hua (network check karo)'))};
    document.head.appendChild(s);
  });
  return THREE_P_HOLDER.p;
}

function build(T){
  const cv=$('mp_cv');
  let renderer;
  try{renderer=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true})}
  catch(_){throw new Error('Is browser mein WebGL nahi chal raha')}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  const scene=new T.Scene();
  const cam=new T.PerspectiveCamera(40,1,0.1,100);
  const globe=new T.Group();scene.add(globe);
  globe.add(new T.Mesh(new T.SphereGeometry(R*0.995,48,32),new T.MeshBasicMaterial({color:0x0b1d3a})));
  globe.add(new T.Mesh(new T.SphereGeometry(R,24,16),new T.MeshBasicMaterial({color:0x2a6fdb,wireframe:true,transparent:true,opacity:0.22})));
  globe.add(new T.Mesh(new T.SphereGeometry(R*1.07,32,24),new T.MeshBasicMaterial({color:0x4f8cff,transparent:true,opacity:0.06,side:T.BackSide})));
  const markers=new T.Group();globe.add(markers);
  // rotY 3.49 se Asia (Pakistan/India side) shuru mein samne aata hai, taake markers pehli nazar mein dikhen
  const s={T,cv,renderer,scene,cam,globe,markers,rotY:3.49,rotX:0.3,zoom:3.2,auto:true,drag:null,raf:0,running:false};
  s.size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
  cv.style.touchAction='none';
  cv.addEventListener('pointerdown',e=>{s.drag={x:e.clientX,y:e.clientY};if(cv.setPointerCapture)cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{
    if(!s.drag)return;
    s.rotY+=(e.clientX-s.drag.x)*0.006;
    s.rotX=Math.max(-1.2,Math.min(1.2,s.rotX+(e.clientY-s.drag.y)*0.006));
    s.drag={x:e.clientX,y:e.clientY};
  });
  const up=()=>{s.drag=null};
  cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
  cv.addEventListener('wheel',e=>{e.preventDefault();s.zoom=Math.max(ZOOM_MIN,Math.min(ZOOM_MAX,s.zoom+e.deltaY*0.002))},{passive:false});
  window.addEventListener('resize',()=>{if(s.running)s.size()});
  return s;
}
function loop(s){
  s.raf=requestAnimationFrame(()=>loop(s));
  if(s.auto&&!s.drag)s.rotY+=0.0025;
  s.globe.rotation.set(s.rotX,s.rotY,0);
  s.cam.position.set(0,0,s.zoom);s.cam.lookAt(0,0,0);
  s.renderer.render(s.scene,s.cam);
}
function start(s){if(s.running)return;s.running=true;s.size();loop(s)}
function stop(s){if(!s.running)return;s.running=false;cancelAnimationFrame(s.raf)}
async function ensureGlobe(){
  if(st)return st;
  const T=await loadThree();
  st=build(T);
  $('mp_rot').onchange=()=>{if(st)st.auto=$('mp_rot').checked};
  return st;
}

function paintMarkers(s,rows){
  const T=s.T;
  while(s.markers.children.length){
    const o=s.markers.children.pop();
    if(o.geometry)o.geometry.dispose();
    if(o.material)o.material.dispose();
  }
  rows.filter(c=>c.lat!==null).forEach(c=>{
    const total=c.sessions+c.users;
    const p=latLonToVec(c.lat,c.lon,R);
    const pos=new T.Vector3(p[0],p[1],p[2]);
    const dot=new T.Mesh(new T.SphereGeometry(0.018+0.006*Math.sqrt(total),12,8),new T.MeshBasicMaterial({color:c.sessions>0?0x34d399:0x4f8cff}));
    dot.position.copy(pos.clone().multiplyScalar(1.005));
    const h=0.05+0.02*Math.sqrt(total);
    const line=new T.Line(new T.BufferGeometry().setFromPoints([pos,pos.clone().multiplyScalar(1+h)]),new T.LineBasicMaterial({color:0xfbbf24}));
    s.markers.add(dot,line);
  });
}
function paintList(rows,n){
  $('mp_list').innerHTML=rows.length
    ?rows.map(c=>`<div class="u"><div class="ui"><b>${esc(c.name)}${c.code!=='?'?` <small class="mu">+${esc(c.code)}</small>`:''}</b><span class="mu">Connected sessions: ${c.sessions} · Known users: ${c.users}${c.lat===null?' · map par nahi (country pata nahi)':''}</span></div></div>`).join('')
    :'<p class="mu">Abhi koi number nahi mila.</p>';
  $('mp_upd').textContent=`Last update ${new Date().toLocaleTimeString()} · ${n} numbers · auto-refresh 15s`;
}
async function fetchData(){
  const m=await api('metrics');
  const sessions=(m&&m.sessions&&m.sessions.items)||[];
  let users=[];
  try{const u=await api('users');users=u.users||[]}catch(_){/* users route na ho to sirf sessions dikhenge */}
  return {sessions,users};
}
async function refresh(){
  if($('app').classList.contains('hide'))return;
  try{
    data=await fetchData();
    const rows=aggregate(data.sessions,data.users);
    if(st)paintMarkers(st,rows);
    paintList(rows,data.sessions.length+data.users.length);
  }catch(e){toast('⚠️ Map data: '+e.message)}
}
async function openMap(){
  setMsg('Globe load ho raha hai…');
  try{
    const s=await ensureGlobe();
    if(tab!=='map')return stop(s);
    start(s);
    setMsg('');
  }catch(e){setMsg('⚠️ '+e.message)}
  await refresh();
  if(!timer)timer=setInterval(()=>{if(tab==='map')refresh()},REFRESH_MS);
}

const _show3=showTab;
showTab=function(t){
  _show3(t);
  if(t==='map'){$('bar').classList.add('hide');openMap()}
  else if(st)stop(st);
};
$('mp_rf').onclick=refresh;
})();
