/* RIZO MD | CREATE OWN BOT : isi page par login */
(function(){
  var $=function(i){return document.getElementById(i)}, CFG=window.RIZO_AUTH||{}, SK='aman_auth', KEY='aman_bot_settings';
  var orig=window.RIZO_SETTINGS, linked=null, mySlug='', B=document.body, msg=$('gMsg'), signup=true, sess=null;
  var ready=!!(CFG.apiKey&&CFG.projectId)&&!/YOUR-/.test(CFG.apiKey+CFG.projectId);
  var canUp=ready&&!!CFG.storageBucket&&!/YOUR-/.test(CFG.storageBucket);
  var FS=ready?'https://firestore.googleapis.com/v1/projects/'+CFG.projectId+'/databases/(default)/documents':'';
  try{sess=JSON.parse(localStorage.getItem(SK)||'null')}catch(_){}

  function say(t,ok){msg.textContent=t||'';msg.className='g-msg'+(ok?' ok':'')}
  /* ---- Firebase (REST, koi SDK nahi) ---- */
  var ERR={EMAIL_EXISTS:'Is email se account pehle se hai. Login tab use karo.',EMAIL_NOT_FOUND:'Email ya password galat hai.',INVALID_PASSWORD:'Email ya password galat hai.',INVALID_LOGIN_CREDENTIALS:'Email ya password galat hai.',
    USER_DISABLED:'Ye account band (ban) hai.',WEAK_PASSWORD:'Password kam az kam 6 characters ka ho.',INVALID_EMAIL:'Sahi email likho.',TOO_MANY_ATTEMPTS_TRY_LATER:'Bohat try ho gaye. Thori der baad koshish karo.',
    OPERATION_NOT_ALLOWED:'Firebase mein Email/Password login on nahi hai (Authentication > Sign-in method).',API_KEY_INVALID:'auth-config.js ki apiKey galat hai.',TOKEN_EXPIRED:'Session khatam. Dobara login karo.',USER_NOT_FOUND:'Session khatam. Dobara login karo.'};
  function fbErr(d,st){
    var m=String((d&&d.error&&(d.error.message||d.error.status))||'');
    var k=Object.keys(ERR).filter(function(x){return m.indexOf(x)>-1})[0];
    var e=new Error(k?ERR[k]:(m||('Error '+st)));e.code=(d&&d.error&&d.error.code)||st;e.status=(d&&d.error&&d.error.status)||'';return e;
  }
  function jx(url,opt){return fetch(url,opt).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok) throw fbErr(d,r.status);return d})})}
  function idt(path,body){return jx('https://identitytoolkit.googleapis.com/v1/'+path+'?key='+CFG.apiKey,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})}
  function toSess(d,old){return {access_token:d.idToken||d.id_token,refresh_token:d.refreshToken||d.refresh_token,exp:Date.now()+(parseInt(d.expiresIn||d.expires_in,10)||3600)*1000,
    user:{id:d.localId||d.user_id||(old&&old.user&&old.user.id),email:d.email||(old&&old.user&&old.user.email)||'',user_metadata:(old&&old.user&&old.user.user_metadata)||{}}}}
  function save(){try{localStorage.setItem(SK,JSON.stringify(sess))}catch(_){}}
  /* id token 1 ghante ka hota hai: zaroorat par naya le leta hai */
  function fresh(){
    if(!(sess&&sess.refresh_token)) return Promise.reject(new Error('Dobara login karo.'));
    if(Date.now()<(sess.exp||0)-60000) return Promise.resolve(sess.access_token);
    return jx('https://securetoken.googleapis.com/v1/token?key='+CFG.apiKey,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token='+encodeURIComponent(sess.refresh_token)})
      .then(function(d){sess=toSess(d,sess);save();return sess.access_token});
  }
  /* ---- Firestore: users/{uid} (apni settings) aur bot_links/{slug} (personal link) ---- */
  function fsGet(path,tok){return fetch(FS+'/'+path+'?key='+CFG.apiKey,{headers:tok?{Authorization:'Bearer '+tok}:{}}).then(function(r){
    if(r.status===404) return null;
    return r.json().catch(function(){return {}}).then(function(d){if(!r.ok) throw fbErr(d,r.status);return d.fields||{}})})}
  function fsSet(path,fields,tok){return jx(FS+'/'+path+'?key='+CFG.apiKey,{method:'PATCH',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({fields:fields})})}
  function sv_(x){return {stringValue:String(x)}}
  function saveProfile(st,slug){return fresh().then(function(t){return fsSet('users/'+sess.user.id,{settings:sv_(JSON.stringify(st||{})),slug:sv_(slug||'')},t)})}
  function loadProfile(){return fresh().then(function(t){return fsGet('users/'+sess.user.id,t)}).then(function(f){
    var md={};if(f){try{md.bot=JSON.parse((f.settings&&f.settings.stringValue)||'{}')}catch(_){}md.slug=(f.slug&&f.slug.stringValue)||''}
    sess.user.user_metadata=md;save();return sess}).catch(function(){return sess})}
  function view(mode,login){
    B.classList.remove('mode-rizo','mode-own','view-login','view-profile');B.classList.add('mode-'+mode);if(login) B.classList.add('view-login');
    window.RIZO_SETTINGS=mode==='own'&&!login?orig:function(){return linked||{}};
    var own=mode==='own';
    var op=document.querySelector('.op-pill');if(op) op.dataset.on=own?'own':'rizo';
    var bs=$('botSettings'),pl=document.querySelector('.op-pill'),nb=$('numBox');
    if(bs&&pl&&nb) (own&&!login?($('profBox')||pl):nb).insertAdjacentElement('afterend',bs);
    $('pRizo').classList.toggle('on',!own);$('pOwn').classList.toggle('on',own);
    $('pRizo').setAttribute('aria-selected',String(!own));$('pOwn').setAttribute('aria-selected',String(own));
  }
  function showLogin(){view('own',true);say(CFG.demo?'Demo login: demo@rizo.md / demo123':(ready?'':'Login abhi available nahi hai. Thori der baad try karo.'),!!CFG.demo)}
  function fill(s){
    if(!s) return;
    var m={bsName:'name',bsPrefix:'prefix',bsMode:'mode',bsEmoji:'emoji',bsImg:'image',bsMusic:'music',bsFooter:'footer',bsChannel:'channel'};
    Object.keys(m).forEach(function(id){var e=$(id);if(e&&s[m[id]]!=null) e.value=s[m[id]]});
    var chip=document.querySelector('.bs-m[data-v="'+(s.mode||'public')+'"]'); if(chip) chip.click();
    document.querySelectorAll('#botSettings .bs-sw').forEach(function(c){c.checked=!!(s.features&&s.features[c.dataset.k]);c.dispatchEvent(new Event('change',{bubbles:true}))});
    try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}
  }
  function enter(s){
    sess=s;try{localStorage.setItem(SK,JSON.stringify(s))}catch(_){}
    $('pfMail').textContent=(s.user&&s.user.email)||'';
    mySlug=(s.user&&s.user.user_metadata&&s.user.user_metadata.slug)||'';$('bsSlug').value=mySlug;
    fill(s.user&&s.user.user_metadata&&s.user.user_metadata.bot);
    view('own',false);pic();
  }
  function out(){sess=null;mySlug='';try{localStorage.removeItem(SK)}catch(_){} view('rizo',false)}

  $('pRizo').onclick=function(){view('rizo',false)};
  $('pOwn').onclick=function(){
    if(sess&&sess.demo&&CFG.demo) return enter(sess);
    if(!(sess&&sess.access_token)) return showLogin();
    if(!ready) return enter(sess);
    loadProfile().then(enter).catch(showLogin);
  };
  function pic(){
    var u=($('bsImg').value||'').trim(),nm=($('bsName').value||'').trim(),em=($('pfMail').textContent||'A'),ok=/^https?:\/\//i.test(u);
    var ini=(nm||em).charAt(0).toUpperCase()||'A';
    ['pfThumb','pfImg'].forEach(function(id){var e=$(id);if(ok){e.src=u;e.hidden=false;e.onerror=function(){e.hidden=true}}else e.hidden=true});
    $('pfIni').textContent=ini;$('pfIni2').textContent=ini;$('pfName').textContent=nm||'My Bot';
    $('pfBtn').hidden=false;
  }
  function prof(on){B.classList.toggle('view-profile',on);pic();window.scrollTo(0,0)}
  $('pfBtn').onclick=function(){prof(!B.classList.contains('view-profile'))};
  $('pfBack').onclick=function(){prof(false)};
  $('pfOut').onclick=out;
  $('gEye').onclick=function(){var t=$('gPass').type==='password'?'text':'password';$('gPass').type=t;$('gPass2').type=t;this.textContent=t==='text'?'🙈':'👁'};
  function pm(t,ok){var e=$('pfMsg');e.textContent=t||'';e.className='g-msg'+(ok?' ok':'')}
  $('pfLink').onclick=function(){var i=$('bsImg');i.scrollIntoView({behavior:'smooth',block:'center'});setTimeout(function(){i.focus()},400)};
  $('pfPic').onclick=function(){
    if(!(sess&&sess.access_token&&ready)) return pm('Upload ke liye asli account se login karo. Demo mein "link se badlo" use karo.');
    pm('');$('pfFile').click();
  };
  function shrink(f){return new Promise(function(res,rej){
    var im=new Image(),u=URL.createObjectURL(f);
    im.onload=function(){URL.revokeObjectURL(u);var m=512,r=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas');
      c.width=Math.round(im.width*r);c.height=Math.round(im.height*r);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      c.toBlob(function(b){b?res(b):rej(new Error('Image process nahi hui'))},'image/jpeg',.85)};
    im.onerror=function(){rej(new Error('Ye image file sahi nahi hai'))};im.src=u})}
  /* bot pic upload: pehle bot (Railway) ke /api/pic par, na mile to site ke /api/pic par */
  function postPic(tok,b){
    function one(u){return fetch(u,{method:'POST',headers:{Authorization:'Bearer '+tok,'Content-Type':'application/octet-stream'},body:b}).then(function(r){return r.json().catch(function(){return {}}).then(function(d){return {ok:r.ok,status:r.status,json:function(){return Promise.resolve(d)}}})})}
    return fetch('/servers.json',{cache:'no-store'}).then(function(x){return x.json()}).catch(function(){return {}}).then(function(sv){
      var base=String(sv.url||(sv.servers&&sv.servers[0]&&sv.servers[0].url)||'').replace(/\/$/,''),list=[];
      if(/^https:\/\//.test(base)) list.push(base+'/api/pic');
      list.push('/api/pic');
      var i=0;
      function next(){return one(list[i]).then(function(x){if(x.ok||i>=list.length-1||[404,405,502,503].indexOf(x.status)<0) return x;i++;return next()},function(e){if(i>=list.length-1) throw e;i++;return next()})}
      return next()});
  }
  /* ---- upload (image / audio, max 3 MB) ---- */
  var MAX=3*1024*1024;
  function upload(kind,f,say2,input,btn){
    if(!f) return;
    if(!(sess&&sess.access_token&&ready)) return say2('Upload ke liye asli account se login karo. Demo mein link use karo.');
    var img=kind==='img';
    if(!canUp&&!img) return say2('Music upload abhi on nahi hai. Link se badlo.');
    var viaApi=img&&!canUp;   /* Storage na ho to image site ke /api/pic se (Firestore mein) */
    if(!new RegExp('^'+(img?'image':'audio')+'/').test(f.type)) return say2(img?'Sirf image chuno.':'Sirf audio file chuno (mp3, ogg, m4a...).');
    if(f.size>MAX) return say2('File 3 MB se choti honi chahiye ('+(f.size/1048576).toFixed(1)+' MB chuni).');
    say2('Upload ho rahi hai...',true);if(btn) btn.disabled=true;
    var uid=(sess.user&&sess.user.id)||'u',bucket=img?'bot-pics':'bot-audio',ext=img?'jpg':((f.name.split('.').pop()||'mp3').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,4)||'mp3');
    var path=bucket+'/'+uid+'/'+(img?'bot-':'music-')+Date.now()+'.'+ext;
    (img?shrink(f):Promise.resolve(f)).then(function(b){
      return fresh().then(function(tok){
        if(viaApi) return postPic(tok,b);
        return fetch('https://firebasestorage.googleapis.com/v0/b/'+CFG.storageBucket+'/o?uploadType=media&name='+encodeURIComponent(path),{method:'POST',headers:{Authorization:'Firebase '+tok,'Content-Type':img?'image/jpeg':(f.type||'audio/mpeg')},body:b})
      });
    }).then(function(r){return r.json().catch(function(){return {}}).then(function(d){if(!r.ok) throw new Error((viaApi&&r.status===404)?'Upload server nahi mila (na bot par, na site par). Bot ka naya zip deploy karo, ya link se badlo.':((d.error&&(d.error.message||(typeof d.error==='string'&&d.error)))||('Upload fail '+r.status+(viaApi?'. Server setup poora nahi, link se badlo.':'. Storage on hai? Na ho to link use karo.'))));return d})})
    .then(function(d){
      input.value=viaApi?(d.url||(location.origin+'/api/pic?id='+d.id)):('https://firebasestorage.googleapis.com/v0/b/'+CFG.storageBucket+'/o/'+encodeURIComponent(path)+'?alt=media');
      input.dispatchEvent(new Event('input',{bubbles:true}));
      $('bsSave').click();say2('Upload ho gayi aur save ho gayi ✓',true);
    }).catch(function(e){say2(e.message)}).then(function(){if(btn) btn.disabled=false});
  }
  function um(id){return function(t,ok){var e=$(id);e.textContent=t||'';e.className='up-msg'+(ok?' ok':'')}}
  $('pfFile').onchange=function(){var f=this.files&&this.files[0];this.value='';upload('img',f,pm,$('bsImg'))};
  [['Img','img','bsImg'],['Mus','aud','bsMusic']].forEach(function(x){
    var b=$('up'+x[0]),f=$('up'+x[0]+'F'),m=um('up'+x[0]+'M');
    b.onclick=function(){if(!(sess&&sess.access_token&&ready)) return m('Upload ke liye asli account se login karo. Demo mein link use karo.');if(!canUp&&x[1]!=='img') return m('Music upload abhi on nahi hai. Link se badlo.');m('');f.click()};
    f.onchange=function(){var file=this.files&&this.files[0];this.value='';upload(x[1],file,m,$(x[2]),b)};
  });
  ['bsImg','bsName'].forEach(function(id){$(id).addEventListener('input',pic)});
  document.querySelectorAll('.g-tab').forEach(function(t){t.onclick=function(){
    signup=t.dataset.t==='up';document.querySelector('.g-tabs').dataset.on=t.dataset.t;document.querySelectorAll('.g-tab').forEach(function(x){x.classList.toggle('on',x===t)});
    $('gGo').textContent=signup?'Create Account':'Login';say('');
    $('gPass2').style.display=signup?'':'none';
    $('gPass').autocomplete=signup?'new-password':'current-password';
    $('gSub').textContent=signup?'Naya account banao, phir apna bot banao.':'Purane account se login karo.';
  }});
  $('gGo').onclick=function(){
    var em=$('gMail').value.trim(), pw=$('gPass').value;
    if(CFG.demo&&em.toLowerCase()==='demo@rizo.md'&&pw==='demo123') return enter({demo:true,user:{email:'demo@rizo.md',user_metadata:{}}});
    if(!ready) return say('Login abhi setup nahi hua (auth-config.js).');
    if(!/^\S+@\S+\.\S+$/.test(em)) return say('Sahi email likho.');
    if(pw.length<6) return say('Password kam az kam 6 characters ka ho.');
    if(signup&&pw!==$('gPass2').value) return say('Dono password match nahi karte.');
    var b=$('gGo');b.disabled=true;say('Please wait...',true);
    idt(signup?'accounts:signUp':'accounts:signInWithPassword',{email:em,password:pw,returnSecureToken:true}).then(function(d){
      sess=toSess(d);save();return loadProfile().then(enter).then(function(){say('')});
    }).catch(function(e){say(e.message)}).then(function(){b.disabled=false});
  };
  var sv=$('bsSave');
  if(sv) sv.addEventListener('click',function(){
    pic();
    if(!sess||!sess.access_token||!B.classList.contains('mode-own')) return;
    pic();setTimeout(function(){var st=orig?orig():{};saveProfile(st,mySlug).catch(function(){});if(mySlug) pushLink(mySlug,st).catch(function(){})},50);
  });
  [$('gMail'),$('gPass'),$('gPass2')].forEach(function(i){i.addEventListener('keydown',function(e){if(e.key==='Enter') $('gGo').click()})});

  /* ---- personal pair link: ?u=naam ---- */
  var SLUG=/^[a-z0-9_-]{3,20}$/;
  function slugify(t){return String(t||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,20)}
  function pushLink(slug,st){
    return fresh().then(function(tok){
      return fsSet('bot_links/'+slug,{user_id:sv_(sess.user.id),settings:sv_(JSON.stringify(st)),updated_at:{timestampValue:new Date().toISOString()}},tok);
    }).catch(function(e){e.taken=(e.code===403||e.status==='PERMISSION_DENIED');throw e});
  }
  function lm(t,ok){var e=$('lkMsg');e.textContent=t||'';e.className='up-msg'+(ok?' ok':'')}
  var lb=$('bsLink'),lb2=lb.cloneNode(true);lb.parentNode.replaceChild(lb2,lb);
  lb2.addEventListener('click',function(){
    if(!(sess&&sess.access_token&&ready)) return lm('Link banane ke liye asli account se login karo (demo mein nahi chalta).');
    var st=orig?orig():{},slug=slugify($('bsSlug').value)||slugify(st.name);
    if(!SLUG.test(slug)){$('bsSlug').focus();return lm('Link name 3 se 20 characters ka likho (a-z, 0-9, - _).')}
    lm('Link ban raha hai...',true);
    pushLink(slug,st).then(function(){
      mySlug=slug;$('bsSlug').value=slug;
      saveProfile(st,slug).catch(function(){});
      var out=$('bsLinkOut'),bx=$('bsLinkBox');out.value=location.origin+'/?u='+slug;bx.hidden=false;bx.style.display='flex';out.select();
      lm('Link tayyar ✓ Isay dosto ko bhejo.',true);
    }).catch(function(e){lm(e.taken?'Ye link name kisi aur ne le liya. Doosra naam likho.':e.message)});
  });
  function cleanLinked(o){
    if(!o||typeof o!=='object') return null;
    var f={};Object.keys(o.features||{}).forEach(function(k){if(/^[A-Za-z0-9_]{1,30}$/.test(k)&&o.features[k]===true) f[k]=true});
    var u=function(x){x=String(x||'');return /^https?:\/\//i.test(x)?x.slice(0,500):''};
    var ch=String(o.channel||'');if(!/^https:\/\/(www\.)?whatsapp\.com\/channel\/[A-Za-z0-9_-]{10,60}\/?(\?.*)?$/i.test(ch)) ch='';
    return {name:String(o.name||'').slice(0,30),prefix:String(o.prefix||'.').slice(0,3),mode:String(o.mode||'public').slice(0,12),emoji:String(o.emoji||'❤️').slice(0,8),image:u(o.image),music:u(o.music),footer:String(o.footer||'').slice(0,60),channel:ch,features:f};
  }
  var qu=slugify((new URLSearchParams(location.search).get('u')||'').toLowerCase());
  if(qu&&ready) fsGet('bot_links/'+encodeURIComponent(qu)).then(function(f){
      var raw=null;try{raw=f&&f.settings&&JSON.parse(f.settings.stringValue)}catch(_){}
      var s=cleanLinked(raw),bn=$('lkBanner');
      if(s){linked=s;bn.textContent='🔗 '+(s.name||qu)+' ka pairing link. Server chuno, number do aur code lo.'}
      else bn.textContent='Ye link nahi mila. Neeche normal RIZO MD pairing chal rahi hai.';
      bn.classList.add('show');
    }).catch(function(){});

  view('rizo',false); /* site khulte hi RIZO MD */
})();
