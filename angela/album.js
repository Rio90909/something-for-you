/* Pictures album — page 7 of the Shaheer gift book (lazy-loaded with album.css).
   Five beautiful placeholder frames, waiting for Shaheer's photos.
   Tap a frame: a soft heart burst + a gentle lift. No photos are faked —
   each frame honestly says her photo will live there.
   Exposes window.__album = { enter, exit }.
*/
(function(){
"use strict";
var page=document.getElementById("pageAlbum");
if(!page) return;

var built=false, hearts=null;
var TINTS=[
  "linear-gradient(160deg,#fdeef3,#f8dce6)",
  "linear-gradient(160deg,#fdf6ea,#f6e8d2)",
  "linear-gradient(160deg,#fbe3ec,#f9d2de)",
  "linear-gradient(160deg,#fef3e2,#fbe8c8)",
  "linear-gradient(160deg,#f3e8f7,#ead9f2)"
];
var HEART='<svg class="al-heart" viewBox="0 0 120 116" aria-hidden="true"><path d="M60 108 C30 84 8 62 8 38 C8 18 22 6 38 6 C50 6 58 12 60 20 C62 12 70 6 82 6 C98 6 112 18 112 38 C112 62 90 84 60 108Z" fill="none" stroke="#b2843e" stroke-width="4"/></svg>';

function build(){
  if(built) return; built=true;
  var h='<canvas class="al-hearts" id="alHeartsCv"></canvas>';
  h+='<div class="al-head"><div class="al-kick">&middot; Chapter Seven &middot;</div>';
  h+='<div class="al-title">Pictures of You</div>';
  h+='<div class="al-sub">Five little windows &mdash; waiting for her photos</div></div>';
  h+='<div class="al-grid" id="alGrid"></div>';
  h+='<div class="al-note">Tap a frame &mdash; her pictures will bloom here soon.</div>';
  page.insertAdjacentHTML("beforeend", h);
  var grid=document.getElementById("alGrid");
  for(var i=0;i<5;i++){
    var f=document.createElement("div");
    f.className="al-frame"+(i===4?" wide":"");
    f.style.background=TINTS[i];
    f.innerHTML='<div class="al-num">&middot; '+(i+1)+' &middot;</div>'+HEART+'<div class="al-cap">Your photo<br>will live here</div>';
    (function(fr){
      fr.addEventListener("click", function(e){
        fr.classList.add("lift");
        setTimeout(function(){ fr.classList.remove("lift"); }, 320);
        if(window.burst) window.burst(e.clientX, e.clientY, 8);
      });
    })(f);
    grid.appendChild(f);
  }
}

function enter(){
  build();
  if(page.style.display==="none"||!page.style.display) page.style.display="flex";
  if(window.makeHearts && !hearts){
    try{ hearts=window.makeHearts(document.getElementById("alHeartsCv")); }catch(e){ hearts=null; }
  }
  if(hearts) hearts.start();
}
function exit(){
  if(hearts) hearts.stop();
}

window.__album={ enter:enter, exit:exit };
})();
