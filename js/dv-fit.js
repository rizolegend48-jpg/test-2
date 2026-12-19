/* shayari ki 4 lines: font itna bara ki har line ek hi row mein poori aaye */
(function(){
  function fit(){
    var p=document.querySelector('.dv-quote p'); if(!p) return;
    var L=p.querySelectorAll('.ql'); if(!L.length) return;
    var lo=8, hi=24;
    function ok(x){ for(var i=0;i<L.length;i++){ L[i].style.setProperty('font-size',x+'px','important'); } for(var j=0;j<L.length;j++){ if(L[j].scrollWidth>L[j].clientWidth+1) return false; } return true; }
    for(var k=0;k<10;k++){ var m=(lo+hi)/2; if(ok(m)) lo=m; else hi=m; }
    ok(Math.floor(lo*10)/10);
  }
  var t; function later(){ clearTimeout(t); t=setTimeout(fit,60); }
  window.addEventListener('load',later); window.addEventListener('resize',later);
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(later);
  if(document.readyState!=='loading') later(); else document.addEventListener('DOMContentLoaded',later);
})();
