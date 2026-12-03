/* Angela — page 10 of the Shaheer gift book (lazy-loaded with angela.css).
   Full-screen: the video IS the page, edge-to-edge, no box. The sitting
   picture is background-removed (angela-pic-sitting-cut-slim.png) so she
   blends into the pink page instead of looking pasted.
   - AI: Vercel serverless function (PRIMARY) + Cloudflare Worker (BACKUP).
     The Gemini API key is NEVER in this file. Vercel: api/chat.js reads it
     from process.env.GEMINI_API_KEY (Rio pastes it in Vercel Settings ->
     Environment Variables, then redeploys). Cloudflare: the key lives as a
     secret called GEMINI_API_KEY in the Worker dashboard.
     POST {message, history:[{role,text}]} -> {reply}
   - VERCEL URL IS UNCONFIRMED: the deployment at
     something-for-you.vercel.app currently serves a different page (a flower
     page, not the book), so the Vercel project may not be linked to
     Rio90909/something-for-you. Confirm the real function URL with Rio
     before trusting live chat; until then the page falls back to the
     Cloudflare Worker, and if both fail it shows its gentle fallback line.
   - Memory: localStorage key angela_chat_history (last 40 kept, last 20 sent).
   - Voice: phone speech, Sweet settings pitch 1.62 / rate 0.95 (same as Mimi;
     Angela's own voice was never separately decided).
   - NOTE: if the Worker still returns the retired-model 404, the page shows
     its gentle fallback line — fix = re-paste angela-worker.js in the
     Cloudflare dashboard and redeploy (Rio's job, on his phone).
   Exposes window.__angela = { enter, exit, setMuted }.
*/
(function(){
"use strict";
/* Vercel function URL — UNCONFIRMED placeholder (see header). The deployment
   at something-for-you.vercel.app currently serves a different page (a flower
   page, not the book), so the Vercel project may not be linked to
   Rio90909/something-for-you. Set this to the real function URL once Rio
   confirms it, e.g. https://<his-vercel-domain>/api/chat. */
var VERCEL_URL="https://something-for-you-theta.vercel.app/api/chat";
/* Gemini voice endpoint — same Vercel project, /api/tts (see api/tts.js). */
var TTS_URL="https://something-for-you-theta.vercel.app/api/tts";
/* Cloudflare Worker — BACKUP. Do not delete it or its secret. */
var WORKER_URL="https://angela-sea-a8af.rio12345647.workers.dev";
var LS_KEY="angela_chat_history";
/* Media base: this file is lazy-loaded from angela/ by the book AND by the
   demo page. The 4 videos already live at the repo ROOT (uploaded with the
   first demo), so BASE is the script's folder with a trailing "angela/"
   stripped off — media resolves to the root, wherever the page sits. */
var BASE="";
(function(){
  var s=document.currentScript;
  if(!s){
    var all=document.getElementsByTagName("script");
    for(var i=all.length-1;i>=0;i--){ if(/angela\.js(\?|$)/.test(all[i].src||"")){ s=all[i]; break; } }
  }
  if(s && s.src) BASE=s.src.replace(/[^\/]*$/,"").replace(/angela\/$/,"");
})();

var VID={
  giftbox:BASE+"angela-vid-giftbox.mp4",
  waving:BASE+"angela-vid-waving.mp4",
  idle:BASE+"angela-vid-1.mp4"   /* Rio's pick (2026-11-29): the one video — she sits on this clip forever, it IS the idle */
};
var STILL=BASE+"angela-pic-sitting-cut-slim.png";
var FALLBACK="Mew! My words got a little tangled just now \u2014 can you say that again, please?";
var GREETING="Hello! It\u2019s me \u2014 Angela! I jumped out of my gift box just for you. Shall we talk?";
var PRIZE_GREETING="Hello! I\u2019m Angela \u2014 your special prize!";
var TEST=!!window.__ANGELA_TEST;

var page=document.getElementById("pageAngela");
if(!page) return;   /* the book stub was not added yet */

var built=false, vid, still, bubble, typing, openTap, chatIn, sendBtn, muteBtn, waveBtn, winkBtn, heartsCv;
var $=function(id){return document.getElementById(id);};

function build(){
  if(built) return; built=true;
  var h='';
  h+='<div class="ag-wash"></div><div class="ag-vig"></div>';
  h+='<canvas class="ag-hearts" id="agHeartsCv"></canvas>';
  h+='<div class="ag-head"><div class="ag-kick">Page Ten &middot; AI Angela</div><h1>Angela</h1><div class="ag-sub">She jumped out of her gift box just to talk with you&hellip;</div>'+(TEST?'<div class="ag-test">Test page &middot; not the live book yet</div>':'')+'</div>';
  h+='<button class="ag-mute" id="agMuteBtn" type="button">SOUND ON</button>';
  h+='<div class="ag-bubble" id="agBubble"></div>';
  h+='<div class="ag-typing" id="agTyping"><span>Angela is thinking<i></i><i></i><i></i></span></div>';
  h+='<img class="ag-still" id="agStillImg" src="'+STILL+'" alt="Angela sitting">';
  h+='<video class="ag-vid" id="agVid" muted playsinline preload="auto" poster="'+STILL+'"></video>';
  h+='<div class="ag-open" id="agOpenTap"><span>TAP TO OPEN THE BOX</span></div>';
  h+='<button class="ag-wave" id="agWaveBtn" type="button">WAVE HELLO</button>';
  h+='<button class="ag-wink" id="agWinkBtn" type="button">WINK</button>';
  h+='<div class="ag-chat"><input class="ag-in" id="agChatIn" type="text" placeholder="Talk to Angela&hellip;" autocomplete="off" maxlength="500"><button class="ag-send" id="agSendBtn" type="button">SEND</button></div>';
  page.insertAdjacentHTML("beforeend", h);

  vid=$("agVid"); still=$("agStillImg"); bubble=$("agBubble"); typing=$("agTyping");
  openTap=$("agOpenTap"); chatIn=$("agChatIn"); sendBtn=$("agSendBtn");
  muteBtn=$("agMuteBtn"); waveBtn=$("agWaveBtn"); winkBtn=$("agWinkBtn"); heartsCv=$("agHeartsCv");

  vid.addEventListener("ended", onEnded);
  vid.addEventListener("error", function(){ still.classList.add("show"); });
  vid.addEventListener("click", function(){
    if(stageName==="giftbox"){
      playStage("idle");
      if(!greeted) setTimeout(greet,700);
    }
  });
  openTap.addEventListener("click", function(){
    openTap.classList.remove("show");
    unlockAudio();
    vid.play().catch(function(){});
  });
  waveBtn.addEventListener("click", function(){
    unlockAudio();
    if(stageName!=="waving") playStage("waving");
  });
  winkBtn.addEventListener("click", function(){
    unlockAudio();
    bubble.textContent="My wink video is being made \u2014 I\u2019ll wink for you very soon! \uD83D\uDE09";
    bubble.classList.add("show");
  });
  sendBtn.addEventListener("click", function(){ unlockAudio(); sendMsg(chatIn.value); });
  chatIn.addEventListener("keydown", function(e){ if(e.key==="Enter"){ unlockAudio(); sendMsg(chatIn.value); } });
  muteBtn.addEventListener("click", function(){
    soundOn=!soundOn;
    muteBtn.textContent=soundOn?"SOUND ON":"SOUND OFF";
    if(!soundOn) stopSpeech();
  });
  document.addEventListener("pointerdown", unlockAudio, {once:false});
  window.addEventListener("pagehide", stopSpeech);
  document.addEventListener("visibilitychange", function(){ if(document.hidden) stopSpeech(); });
  hearts.start();
}

/* ---------- memory: localStorage, last 40 kept, last 20 sent ---------- */
var history=[];
try{ history=JSON.parse(localStorage.getItem(LS_KEY)||"[]"); if(!Array.isArray(history)) history=[]; }catch(e){ history=[]; }
function saveHistory(){
  try{ localStorage.setItem(LS_KEY,JSON.stringify(history.slice(-40))); }catch(e){}
  guestSave();
}
/* Guest login: automatic anonymous Firebase identity, remembered on phone.
   Angela memory syncs to guests/{uid} so she remembers her always. */
var guestUid="", guestToken="";
function guestSave(){
  if(!guestUid || !guestToken || !window.FIREBASE_CONFIG) return;
  var cfg=window.FIREBASE_CONFIG;
  fetch("https://firestore.googleapis.com/v1/projects/"+cfg.projectId+"/databases/(default)/documents/guests/"+guestUid+"?key="+cfg.apiKey,{
    method:"PATCH",headers:{"Content-Type":"application/json","Authorization":"Bearer "+guestToken},
    body:JSON.stringify({fields:{history:{stringValue:JSON.stringify(history.slice(-40))},updatedAt:{timestampValue:new Date().toISOString()}}})
  }).catch(function(){});
}
function guestLoad(){
  if(!guestUid || !guestToken || !window.FIREBASE_CONFIG) return;
  var cfg=window.FIREBASE_CONFIG;
  fetch("https://firestore.googleapis.com/v1/projects/"+cfg.projectId+"/databases/(default)/documents/guests/"+guestUid+"?key="+cfg.apiKey,{
    headers:{"Authorization":"Bearer "+guestToken}
  }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    var hv=d && d.fields && d.fields.history && d.fields.history.stringValue;
    if(hv){ var remote=JSON.parse(hv); if(Array.isArray(remote) && remote.length>history.length){ history=remote; try{ localStorage.setItem(LS_KEY,JSON.stringify(history.slice(-40))); }catch(e){} } }
  }).catch(function(){});
}
function guestLogin(){
  if(!window.FIREBASE_CONFIG) return;
  var cfg=window.FIREBASE_CONFIG;
  try{
    var saved=JSON.parse(localStorage.getItem("bookGuest")||"null");
    if(saved && saved.uid && saved.refreshToken){
      fetch("https://securetoken.googleapis.com/v1/token?key="+cfg.apiKey,{
        method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},
        body:"grant_type=refresh_token&refresh_token="+encodeURIComponent(saved.refreshToken)
      }).then(function(r){ return r.ok ? r.json() : Promise.reject(); }).then(function(d){
        guestUid=d.user_id; guestToken=d.access_token; guestLoad();
      }).catch(function(){ localStorage.removeItem("bookGuest"); guestLogin(); });
      return;
    }
  }catch(e){}
  fetch("https://identitytoolkit.googleapis.com/v1/accounts:signUp?key="+cfg.apiKey,{
    method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({returnSecureToken:true})
  }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
    if(!d) return;
    guestUid=d.localId; guestToken=d.idToken;
    try{ localStorage.setItem("bookGuest",JSON.stringify({uid:guestUid,refreshToken:d.refreshToken})); }catch(e){}
    guestLoad(); guestSave();
  }).catch(function(){});
}
guestLogin();


/* ---------- voice: phone speech, Sweet settings (same as Mimi) ---------- */
var soundOn=true;
/* Gemini voice (Rio's pick 2026-11-29): Angela speaks with Gemini
   text-to-speech through the Vercel middleman (/api/tts, voice "Kore" —
   a warm girl-cat voice). Free tier is about 10 spoken replies a day;
   when the quota is out (or anything fails) she just shows her words
   as text — no crash, no weird phone voice. The phone's built-in
   speech is gone completely. */
var gemAudio=null;
function stopGeminiVoice(){ if(gemAudio){ try{ gemAudio.pause(); }catch(e){} gemAudio=null; } }

function pcmToWavUri(b64, mime){
  var rate=24000; var m=/rate=(\d+)/.exec(mime||""); if(m) rate=parseInt(m[1],10);
  var bin=atob(b64), len=bin.length, buf=new ArrayBuffer(44+len), v=new DataView(buf);
  function ws(o,str){ for(var i=0;i<str.length;i++) v.setUint8(o+i,str.charCodeAt(i)); }
  ws(0,"RIFF"); v.setUint32(4,36+len,true); ws(8,"WAVEfmt "); v.setUint32(16,16,true);
  v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,rate,true);
  v.setUint32(28,rate*2,true); v.setUint16(32,2,true); v.setUint16(34,16,true);
  ws(36,"data"); v.setUint32(40,len,true);
  for(var i=0;i<len;i++) v.setUint8(44+i,bin.charCodeAt(i));
  var bytes=new Uint8Array(buf), out="";
  for(var j=0;j<bytes.length;j+=8192) out+=String.fromCharCode.apply(null,bytes.subarray(j,j+8192));
  return "data:audio/wav;base64,"+btoa(out);
}
function playGeminiVoice(text, seq){
  if(!soundOn) return;
  stopGeminiVoice();
  fetch(TTS_URL,{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({text:text})})
  .then(function(r){ if(!r.ok) throw new Error("tts "+r.status); return r.json(); })
  .then(function(d){
    if(!d || !d.audio || seq!==speakSeq) return;
    var a=new Audio(/pcm|L16/i.test(d.mime||"") ? pcmToWavUri(d.audio,d.mime) : "data:"+(d.mime||"audio/wav")+";base64,"+d.audio);
    gemAudio=a;
    a.onended=function(){ gemAudio=null; endSpeak(seq); };
    a.onerror=function(){ gemAudio=null; playPhoneVoice(text, seq); };
    var p=a.play(); if(p && p.catch) p.catch(function(){ gemAudio=null; });
  })
  .catch(function(){ if(seq===speakSeq) playPhoneVoice(text, seq); });
}


function playPhoneVoice(text, seq){
  if(!soundOn || !window.speechSynthesis) return;
  try{
    speechSynthesis.cancel();
    var u=new SpeechSynthesisUtterance(text);
    u.lang="en-US"; u.pitch=1.3; u.rate=.95; u.volume=1;
    var vs=speechSynthesis.getVoices()||[];
    var en=vs.filter(function(v){ return /^en([-_]|$)/i.test(v.lang||""); });
    var fem=en.filter(function(v){ return /female|zira|samantha|google uk english female|aria|jenny/i.test(v.name||""); });
    if(fem[0]) u.voice=fem[0]; else if(en[0]) u.voice=en[0];
    u.onend=function(){ endSpeak(seq); };
    u.onerror=function(){ endSpeak(seq); };
    speechSynthesis.speak(u);
  }catch(e){}
}
var speaking=false, talkTimer=null, speakSeq=0;
function endSpeak(seq){
  if(seq!==speakSeq) return;
  speaking=false;
}
function speak(text){
  bubble.textContent=text; bubble.classList.add("show");
  speaking=true;
  var seq=++speakSeq;
  clearTimeout(talkTimer);
  var dur=Math.min(9500,Math.max(1700,text.length*80));
  talkTimer=setTimeout(function(){ endSpeak(seq); },dur);
  playGeminiVoice(text, seq);
}
function stopSpeech(){ stopGeminiVoice(); if(window.speechSynthesis) try{ speechSynthesis.cancel(); }catch(e){} speaking=false; }

/* ---------- soft floating hearts (Mimi's engine, 14 sprites) ---------- */
var hearts=(function(){
  var cv=null, ctx=null;
  var W=0,H=0,parts=[],raf=0,running=false,wasRunning=false;
  var PRM=window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var COLS=["#f7a8c4","#f28bb4","#e95d8f"];
  var sprites=COLS.map(function(col){
    var c=document.createElement("canvas"); c.width=c.height=48; var g=c.getContext("2d");
    g.fillStyle=col; g.beginPath(); g.moveTo(24,42);
    g.bezierCurveTo(6,28,3,18,8,10); g.bezierCurveTo(12,4,21,6,24,14);
    g.bezierCurveTo(27,6,36,4,40,10); g.bezierCurveTo(45,18,42,28,24,42); g.fill();
    return c;
  });
  function resize(){ if(!cv) return; var r=page.getBoundingClientRect(); W=cv.width=Math.max(1,Math.round(r.width)); H=cv.height=Math.max(1,Math.round(r.height)); }
  function spawn(anywhere){ return { x:Math.random()*Math.max(1,W), y:anywhere?Math.random()*Math.max(1,H):H+18,
    s:9+Math.random()*13, v:.22+Math.random()*.35, ph:Math.random()*6.283, sw:.3+Math.random()*.7,
    a:.32+Math.random()*.4, sp:sprites[(Math.random()*sprites.length)|0] }; }
  function frame(ts){
    if(!running) return;
    ctx.clearRect(0,0,W,H);
    for(var i=0;i<parts.length;i++){ var p=parts[i];
      p.y-=p.v; p.x+=Math.sin(ts/1700+p.ph)*p.sw*.4;
      if(p.y<-22){ parts[i]=spawn(false); continue; }
      ctx.globalAlpha=p.a; ctx.drawImage(p.sp,p.x-p.s/2,p.y-p.s/2,p.s,p.s);
    }
    ctx.globalAlpha=1;
    raf=requestAnimationFrame(frame);
  }
  function start(){
    if(running||PRM) return;
    if(!cv){ cv=$("agHeartsCv"); if(!cv||!cv.getContext) return; ctx=cv.getContext("2d"); }
    resize();
    if(!parts.length){ for(var i=0;i<14;i++) parts.push(spawn(true)); }
    running=true; raf=requestAnimationFrame(frame);
  }
  function stop(){ running=false; if(raf) cancelAnimationFrame(raf); if(ctx) ctx.clearRect(0,0,W,H); }
  document.addEventListener("visibilitychange",function(){
    if(document.hidden){ wasRunning=running; stop(); }
    else if(wasRunning){ wasRunning=false; start(); }
  });
  return { start:start, stop:stop, resize:resize };
})();

/* ---------- video flow: giftbox -> idle loop (angela-vid-1, always sitting) ----------
   NO fades any more: the old fade set the video to opacity 0 on every stage
   change and every 10 s when the idle video looped — she vanished each
   time, which is the "cutting off" Rio saw. Now the idle video loops
   natively (loop=true) so she keeps moving her head all the time, and
   stage changes cut straight from one video to the next with no gap.
   A small watchdog restarts the video if it ever stalls while her page
   is open. The idle clip is angela-vid-1.mp4 (Rio's pick, 2026-11-29):
   she sits and looks at you, looping forever with no zoom reset.
   There is no intermediate sitting clip any more — after the gift box
   she goes straight onto the angela-vid-1 loop and stays there.
   Option buttons (wave hello, wink) play their little action on top
   of the loop, then she is straight back to sitting, like Talking Tom. */
var stageName="giftbox", greeted=false, audioUnlocked=false;
function playStage(name){
  var src=VID[name];
  if(stageName===name && !vid.paused) return;
  vid.src=src;
  vid.loop=(name==="idle");
  vid.play().catch(function(){});
  stageName=name;
}
function onEnded(){
  if(stageName==="giftbox"){
    playStage("idle");                   /* straight onto the sitting loop */
    setTimeout(greet,700);               /* her hello, once, on the idle loop */
    return;
  }
  if(stageName==="waving"){ playStage("idle"); return; }
  /* idle: native loop=true, so ended should not fire; if it ever does,
     restart at once with no fade. */
  if(stageName==="idle"){ try{ vid.currentTime=0; }catch(e){} vid.play().catch(function(){}); }
}
/* watchdog: if the video ever stalls while her page is open, restart it */
setInterval(function(){
  if(!vid || !window.__angelaOn || document.hidden) return;
  if(stageName==="giftbox") return;      /* not started yet — tap opens the box */
  if(vid.paused) vid.play().catch(function(){});
},2000);
document.addEventListener("visibilitychange", function(){
  if(!document.hidden && vid && window.__angelaOn && stageName!=="giftbox" && vid.paused) vid.play().catch(function(){});
});
function greet(){
  if(greeted) return; greeted=true;
  var text=GREETING;
  if(window.__angelaPrize){ text=PRIZE_GREETING; window.__angelaPrize=false; }
  playStage("waving");                    /* she waves her hello, then back to idle */
  if(audioUnlocked){ speak(text); }
  else{
    bubble.textContent=text; bubble.classList.add("show");
    window.__angelaPendingGreet=true; window.__angelaPendingText=text;     /* spoken on the first tap, once audio is unlocked */
  }
}
function unlockAudio(){
  if(audioUnlocked) return; audioUnlocked=true;
  if(window.__angelaPendingGreet){ window.__angelaPendingGreet=false; speak(window.__angelaPendingText||GREETING); window.__angelaPendingText=""; }
}

/* ---------- chat: Vercel (primary) + Cloudflare Worker (backup) + memory ---------- */
var busy=false;
function showTyping(on){ typing.classList.toggle("show",!!on); }

/* POST one chat turn to one endpoint. Returns the reply text, or "" on any
   failure (network, non-200, empty reply). Never throws, never leaks the
   raw error to the screen. */
async function callChat(url, text, prior){
  if(!url) return "";
  try{
    var ctl=new AbortController();
    var to=setTimeout(function(){ ctl.abort(); },25000);
    var res=await fetch(url,{
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body:JSON.stringify({ message:text, history:prior }),
      signal:ctl.signal
    });
    clearTimeout(to);
    var data={};
    try{ data=await res.json(); }catch(e){}
    if(res.ok && data && typeof data.reply==="string" && data.reply.trim()) return data.reply.trim();
    console.warn("Angela chat non-OK", url, res.status, data);
  }catch(e){
    console.warn("Angela chat error", url, e && e.name ? e.name : e);
  }
  return "";
}

async function sendMsg(text){
  text=(text||"").trim();
  if(!text||busy) return;
  busy=true; sendBtn.disabled=true; chatIn.disabled=true;
  showTyping(true);
  history.push({role:"user",text:text}); saveHistory();
  var prior=history.slice(0,history.length-1).slice(-20);   /* Worker appends the new message itself */
  var reply="";
  reply = await callChat(VERCEL_URL, text, prior);          /* primary: Vercel */
  if(!reply && WORKER_URL && WORKER_URL!==VERCEL_URL) reply = await callChat(WORKER_URL, text, prior);  /* backup: Cloudflare Worker */
  if(!reply) reply=FALLBACK;
  history.push({role:"model",text:reply}); saveHistory();
  showTyping(false);
  busy=false; sendBtn.disabled=false; chatIn.disabled=false; chatIn.value=""; chatIn.focus();
  speak(reply);
}

/* ---------- awake / asleep (book module API, like __ch10 / __ch12) ---------- */
function enter(){
  build();
  if(page.style.display==="none"||!page.style.display) page.style.display="block";
  window.__angelaOn=true;
  /* fresh visit, fresh box: she jumps out of the gift box every time */
  stopSpeech();
  bubble.classList.remove("show");
  greeted=false; audioUnlocked=false;
  stageName="giftbox";
  still.classList.remove("show");
  vid.classList.remove("fading");
  vid.src=VID.giftbox;
  vid.loop=false;   /* fresh box must play once, never loop — loop is idle-only */
  var p=vid.play();
  if(p && p.catch) p.catch(function(){ openTap.classList.add("show"); });
  hearts.start();
}
function exit(){
  window.__angelaOn=false; window.__angelaPrize=false;
  stopSpeech();
  if(vid){ try{ vid.pause(); }catch(e){} }
  hearts.stop();
}
function setMuted(m){
  soundOn=!m;
  if(muteBtn) muteBtn.textContent=soundOn?"SOUND ON":"SOUND OFF";
  if(m) stopSpeech();
}

window.__angela={
  enter:enter,
  exit:exit,
  setMuted:setMuted,
  get stage(){ return stageName; },
  get history(){ return history.slice(); },
  get busy(){ return busy; },
  vercelUrl:VERCEL_URL,
  workerUrl:WORKER_URL,
  chatUrl:VERCEL_URL,
  send:function(t){ return sendMsg(t); },
  playStage:playStage
};
})();
