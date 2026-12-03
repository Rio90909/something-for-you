"use strict";
/* Birthday Book admin prototype.
   - Draft: localStorage in this browser.
   - Export/Import: JSON file.
   - Firebase: disabled until window.FIREBASE_CONFIG (firebase-config.js)
     has apiKey + projectId. Then Save/Load use Firestore doc book/content.
   - Photo/music files: names are recorded in the draft; real uploads go
     to Firebase Storage in the next step. Nothing here edits the live book. */

var DRAFT_KEY = "shaheer-book-admin-draft-v1";
var statusEl = document.getElementById("status");
function say(msg){ statusEl.textContent = msg; }

/* Album slots (8) */
var slots = document.getElementById("albumSlots");
for (var i = 1; i <= 8; i++) {
  var d = document.createElement("div");
  d.className = "slot";
  d.innerHTML = "<b>Photo " + i + "</b>" +
    '<label>Caption</label><input type="text" data-field="album.photo' + i + '.caption" value="Her photo">' +
    '<label>Photo file</label><input type="file" accept="image/*" data-file="album.photo' + i + '.file">' +
    '<img alt="">';
  slots.appendChild(d);
}
/* Photo preview (local only, not saved) */
document.querySelectorAll('input[type=file][accept="image/*"]').forEach(function(inp){
  inp.addEventListener("change", function(){
    var img = inp.parentElement.querySelector("img");
    if (img && inp.files[0]) { img.src = URL.createObjectURL(inp.files[0]); img.style.display = "block"; }
  });
});

function collect(){
  var data = { version: 1, savedAt: new Date().toISOString(), fields: {}, files: {} };
  document.querySelectorAll("[data-field]").forEach(function(el){ data.fields[el.dataset.field] = el.value; });
  document.querySelectorAll("[data-file]").forEach(function(el){
    if (el.files && el.files[0]) data.files[el.dataset.file] = el.files[0].name;
  });
  return data;
}
function apply(data){
  if (!data || !data.fields) throw new Error("Not a valid admin JSON");
  document.querySelectorAll("[data-field]").forEach(function(el){
    if (Object.prototype.hasOwnProperty.call(data.fields, el.dataset.field)) el.value = data.fields[el.dataset.field];
  });
}

/* Lock placeholder — NOT security. Real lock = Firebase Auth later. */
document.getElementById("lockContinue").addEventListener("click", function(){
  document.getElementById("lock").classList.add("hidden");
});

/* Draft */
document.getElementById("saveDraft").addEventListener("click", function(){
  localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
  say("Draft saved in this browser.");
});
try {
  var saved = localStorage.getItem(DRAFT_KEY);
  if (saved) { apply(JSON.parse(saved)); say("Draft loaded from this browser."); }
} catch(e) { /* fresh start */ }

/* Export / Import */
document.getElementById("exportJson").addEventListener("click", function(){
  var blob = new Blob([JSON.stringify(collect(), null, 2)], {type:"application/json"});
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "birthday-book-content.json"; a.click();
  URL.revokeObjectURL(a.href); say("JSON exported.");
});
document.getElementById("importFile").addEventListener("change", function(e){
  var f = e.target.files[0]; if (!f) return;
  f.text().then(function(t){ apply(JSON.parse(t)); say("JSON imported. Press Save draft to keep it."); })
   .catch(function(){ say("Import failed — that file is not valid admin JSON."); });
});
document.getElementById("resetAll").addEventListener("click", function(){
  localStorage.removeItem(DRAFT_KEY); location.reload();
});

/* Firebase (ready, disabled until config is pasted) */
function firebaseReady(){
  var c = window.FIREBASE_CONFIG || {};
  return !!(c.apiKey && c.projectId && c.apiKey.indexOf("FAKE") !== 0 && c.projectId.indexOf("FAKE") !== 0);
}
var fbSave = document.getElementById("firebaseSave");
var fbLoad = document.getElementById("firebaseLoad");
if (firebaseReady()) {
  fbSave.disabled = false; fbLoad.disabled = false;
  say("Firebase config found. Save/Load are on. Real password lock still needs Firebase Auth.");
} else {
  say("Firebase not configured yet — paste config in firebase-config.js to enable Save/Load.");
}
async function firestore(){
  var appMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
  var fsMod = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  var app = appMod.initializeApp(window.FIREBASE_CONFIG);
  var db = fsMod.getFirestore(app);
  var ref = fsMod.doc(db, window.FIREBASE_BOOK_DOC.collection, window.FIREBASE_BOOK_DOC.document);
  return { fsMod: fsMod, ref: ref };
}
function shrinkPicture(file){
  return new Promise(function(resolve, reject){
    var img = new Image();
    var url = URL.createObjectURL(file);
    img.onload = function(){
      URL.revokeObjectURL(url);
      var max = 900;
      var scale = Math.min(1, max / Math.max(img.width, img.height));
      var canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      var quality = 0.72;
      var out = canvas.toDataURL("image/jpeg", quality);
      while (out.length > 150000 && quality > 0.35) {
        quality -= 0.08;
        out = canvas.toDataURL("image/jpeg", quality);
      }
      resolve(out);
    };
    img.onerror = reject;
    img.src = url;
  });
}

fbSave.addEventListener("click", async function(){
  try {
    say("Saving… shrinking pictures and saving to Firestore.");
    var data = collect();
    var inputs = document.querySelectorAll("[data-file]");
    for (var k = 0; k < inputs.length; k++) {
      var el = inputs[k];
      if (el.files && el.files[0]) {
        if (el.files[0].type.indexOf("image/") === 0) {
          data.files[el.dataset.file] = await shrinkPicture(el.files[0]);
        } else {
          say("Note: music/voice files are not stored in Firestore — pictures and text saved.");
        }
      }
    }
    var size = JSON.stringify(data).length;
    if (size > 950000) { say("Too big for Firestore (" + Math.round(size/1000) + " KB). Use fewer/smaller pictures."); return; }
    var f = await firestore(); await f.fsMod.setDoc(f.ref, data);
    say("Saved to Firestore. Pictures stored inside it.");
  } catch(e){ say("Firebase save failed: " + e.message); }
});

fbLoad.addEventListener("click", async function(){
  try {
    var f = await firestore(); var snap = await f.fsMod.getDoc(f.ref);
    if (!snap.exists()) { say("No saved content in Firebase yet."); return; }
    apply(snap.data()); say("Loaded from Firebase.");
  } catch(e){ say("Firebase load failed: " + e.message); }
});

/* Design 1: page cards, tap to edit */
(function(){
  var sections=[].slice.call(document.querySelectorAll("#form section"));
  var cards=document.getElementById("cards"), form=document.getElementById("form"),
      back=document.getElementById("backCards"), savebar=document.getElementById("savebar");
  sections.forEach(function(sec,i){
    var title=sec.querySelector("h2").textContent;
    // editable page name + animation at top of each editor
    var extra=document.createElement("div");
    extra.innerHTML='<label>Page name</label><input type="text" data-field="page'+i+'.name" value="'+title.replace(/"/g,"")+'">'+
      '<label>Animation</label><select data-field="page'+i+'.animation"><option>Smooth</option><option>Fade</option><option>Slide</option><option>Zoom</option><option>None</option></select>';
    sec.insertBefore(extra, sec.children[1]||null);
    var b=document.createElement("button"); b.type="button"; b.className="card";
    b.innerHTML='<span class="num">PAGE '+(i===0?"":i)+'</span><span class="name">'+title+'</span><span class="hint">Tap to edit</span>';
    b.addEventListener("click",function(){
      sections.forEach(function(s){s.classList.add("hidden")});
      sec.classList.remove("hidden");
      cards.classList.add("hidden"); form.classList.remove("hidden");
      back.classList.remove("hidden"); savebar.classList.remove("hidden");
      window.scrollTo(0,0);
    });
    cards.appendChild(b);
    sec.classList.add("hidden");
  });
  back.addEventListener("click",function(){
    form.classList.add("hidden"); back.classList.add("hidden"); savebar.classList.add("hidden");
    cards.classList.remove("hidden"); window.scrollTo(0,0);
  });
  try{var sv=localStorage.getItem(DRAFT_KEY); if(sv) apply(JSON.parse(sv));}catch(e){}
  document.getElementById("bigSave").addEventListener("click",function(){
    localStorage.setItem(DRAFT_KEY, JSON.stringify(collect()));
    if(!fbSave.disabled){ fbSave.click(); } else { say("Saved in this browser."); }
  });
})();
