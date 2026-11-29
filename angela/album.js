/* Pictures album — page 7, Royal Gallery (lazy-loaded with album.css).
   One BIG feature photo on top, filmstrip below with the purple ribbon
   weaving through it. Tap a filmstrip photo to feature it; tap the big
   photo for a heart burst. Soft pink wash behind the photos, rose petals
   drifting — a breeze stirs them when you scroll the strip or pick a photo.
   Photos come from window.ALBUM_PHOTOS (set by the admin panel later) or
   from the PHOTOS list below — any count, all shown. Until Shaheer uploads,
   every frame is an honest placeholder: her photo will bloom here.
   Exposes window.__album = { enter, exit }.
*/
(function(){
"use strict";
var page=document.getElementById("pageAlbum");
if(!page) return;

var PHOTOS = window.ALBUM_PHOTOS || [
  {cap:"Her photo"},
  {cap:"Her photo"},
  {cap:"Her photo"},
  {cap:"Her photo"},
  {cap:"Her photo"}
];
var built=false, petals=null, featEl=null, countEl=null, stripEl=null, cur=0;

function flowerSVG(size){
  /* a layered rose: outer pink petals, inner deeper petals, rose-red heart */
  var p="";
  for(var i=0;i<5;i++){
    p+='<ellipse cx="32" cy="17" rx="10" ry="14" transform="rotate('+(i*72)+' 32 32)" fill="#f7a8c4"/>';
  }
  for(var j=0;j<5;j++){
    p+='<ellipse cx="32" cy="22" rx="6.5" ry="9.5" transform="rotate('+(j*72+36)+' 32 32)" fill="#f28bb4"/>';
  }
  return '<svg viewBox="0 0 64 64" aria-hidden="true" stroke="#b2843e" stroke-width="2">'+p+'<circle cx="32" cy="32" r="5.5" fill="#e95d8f" stroke="#b2843e"/><circle cx="32" cy="32" r="2" fill="#f7c6d9" stroke="none"/></svg>';
}
function phHTML(cap, big){
  return '<div class="al-ph">'+flowerSVG(big?64:22)+'<div class="al-cap">'+(big?"Her photo<br>will bloom here":cap)+'</div></div>';
}
function photoHTML(ph, big){
  if(ph && ph.src) return '<img src="'+ph.src+'" alt="Her photo">';
  return phHTML(ph?ph.cap:"Her photo", big);
}

function build(){
  if(built) return; built=true;
  var h='<canvas class="al-petals" id="alPetalsCv"></canvas>';
  h+='<div class="al-head"><div class="al-kick">&middot; Page Seven &middot; Her Album</div>';
  h+='<div class="al-title">Pictures of You</div>';
  h+='<div class="al-sub">Every picture Shaheer shares will bloom here</div></div>';
  h+='<div class="al-feature" id="alFeature"><div class="al-ribbon"><span class="al-bow"><i></i><i></i><b></b><span class="al-rose">'+flowerSVG()+'</span></span></div></div>';
  h+='<div class="al-count" id="alCount"></div>';
  h+='<div class="al-strip" id="alStrip"></div>';
  h+='<div class="al-note">Tap a photo to see it big.</div>';
  h+='<div class="al-from">&mdash; Someone who adores you</div>';
  page.insertAdjacentHTML("beforeend", h);
  featEl=document.getElementById("alFeature");
  countEl=document.getElementById("alCount");
  stripEl=document.getElementById("alStrip");
  for(var i=0;i<PHOTOS.length;i++){
    var t=document.createElement("div");
    t.className="al-thumb";
    t.innerHTML=photoHTML(PHOTOS[i], false);
    (function(idx, el){
      el.addEventListener("click", function(){ show(idx, true); if(petals&&petals.breeze) petals.breeze(.6); });
    })(i, t);
    stripEl.appendChild(t);
  }
  /* scrolling the filmstrip stirs a breeze through the petals */
  var lastSL=0;
  stripEl.addEventListener("scroll", function(){
    var d=stripEl.scrollLeft-lastSL; lastSL=stripEl.scrollLeft;
    if(d&&petals&&petals.breeze) petals.breeze(d*.06);
  }, {passive:true});
  featEl.addEventListener("click", function(e){
    featEl.classList.remove("swap"); void featEl.offsetWidth;
    if(window.burst) window.burst(e.clientX, e.clientY, 10);
  });
  show(0, false);
}

/* ---------- soft drifting rose petals (canvas, transform-free draw) ---------- */
var petals=(function(){
  var cv=null, ctx=null, W=0, H=0, parts=[], raf=0, running=false, wasRunning=false, wind=0;
  var PRM=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COLS=["#f7a8c4","#f28bb4","#e95d8f","#c58ce0","#9b59b6"];
  function resize(){ if(!cv) return; var r=page.getBoundingClientRect(); W=cv.width=Math.max(1,Math.round(r.width)); H=cv.height=Math.max(1,Math.round(r.height)); }
  function spawn(anywhere){ return { x:Math.random()*Math.max(1,W), y:anywhere?Math.random()*Math.max(1,H):-14,
    s:8+Math.random()*10, v:.25+Math.random()*.4, ph:Math.random()*6.283, sw:.3+Math.random()*.7,
    a:.35+Math.random()*.35, rot:Math.random()*6.283, vr:(Math.random()-.5)*.01,
    col:COLS[(Math.random()*COLS.length)|0] }; }
  function frame(ts){
    if(!running) return;
    ctx.clearRect(0,0,W,H);
    wind*=.94; if(Math.abs(wind)<.01) wind=0;
    for(var i=0;i<parts.length;i++){ var p=parts[i];
      p.y+=p.v; p.x+=Math.sin(ts/1600+p.ph)*p.sw*.4+wind; p.rot+=p.vr;
      if(p.y>H+16){ parts[i]=spawn(false); continue; }
      ctx.save(); ctx.globalAlpha=p.a; ctx.translate(p.x,p.y); ctx.rotate(p.rot);
      ctx.fillStyle=p.col; ctx.beginPath(); ctx.ellipse(0,0,p.s*.55,p.s,0,0,6.283); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha=1;
    raf=requestAnimationFrame(frame);
  }
  function start(){
    if(running||PRM) return;
    if(!cv){ cv=document.getElementById("alPetalsCv"); if(!cv||!cv.getContext) return; ctx=cv.getContext("2d"); }
    resize();
    if(!parts.length){ for(var i=0;i<16;i++) parts.push(spawn(true)); }
    running=true; raf=requestAnimationFrame(frame);
  }
  function stop(){ running=false; if(raf) cancelAnimationFrame(raf); if(ctx) ctx.clearRect(0,0,W,H); }
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){ wasRunning=running; stop(); }
    else if(wasRunning){ wasRunning=false; start(); }
  });
  return { start:start, stop:stop,
    breeze:function(d){ wind=Math.max(-2,Math.min(2,wind+d)); } };
})();

function show(i, animate){
  if(!PHOTOS.length) return;
  cur=((i%PHOTOS.length)+PHOTOS.length)%PHOTOS.length;
  var apply=function(){
    featEl.querySelectorAll(".al-ph,img").forEach(function(n){ n.remove(); });
    featEl.insertAdjacentHTML("beforeend", photoHTML(PHOTOS[cur], true));
    countEl.textContent="\u00b7 "+(cur+1)+" of "+PHOTOS.length+" \u00b7";
    stripEl.querySelectorAll(".al-thumb").forEach(function(t,ix){ t.classList.toggle("active", ix===cur); });
  };
  if(animate){
    featEl.classList.add("swap");
    setTimeout(function(){ apply(); featEl.classList.remove("swap"); }, 180);
  } else apply();
}

function enter(){
  build();
  if(page.style.display==="none"||!page.style.display) page.style.display="flex";
  petals.start();
}
function exit(){
  petals.stop();
}

window.__album={ enter:enter, exit:exit };
})();
