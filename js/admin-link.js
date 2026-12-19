// Secret ways to open /admin (public ko dikhta nahi):
//  1) Top-left avatar / hero logo par 7 baar jaldi tap (4 sec ke andar)
//  2) Avatar ko 1.5 second dabaye rakho (long-press)
//  3) Keyboard: Ctrl + Shift + A
(function(){
  var go=function(){location.href='/admin'};
  var targets=document.querySelectorAll('.mini-av,.hx-orb,.hx-logo');
  var n=0,t0=0,timer;
  targets.forEach(function(el){
    el.addEventListener('click',function(){
      var now=Date.now(); if(now-t0>4000)n=0; t0=now; if(++n>=7)go();
    });
    var down=function(){timer=setTimeout(go,1500)},up=function(){clearTimeout(timer)};
    el.addEventListener('touchstart',down,{passive:true});el.addEventListener('mousedown',down);
    ['touchend','touchcancel','mouseup','mouseleave','touchmove'].forEach(function(ev){el.addEventListener(ev,up,{passive:true})});
    el.addEventListener('contextmenu',function(e){e.preventDefault()});
  });
  document.addEventListener('keydown',function(e){if(e.ctrlKey&&e.shiftKey&&(e.key==='A'||e.key==='a')){e.preventDefault();go()}});
})();
