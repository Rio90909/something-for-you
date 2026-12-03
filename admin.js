"use strict";
/* Birthday Book Admin v2 — schema-driven editor for every book text.
   Storage: Firestore book/content {version, savedAt, fields{}, files{}}.
   Lists are JSON strings inside fields. Pictures are shrunk data URLs in files. */

var FLOWER_DEFAULTS = [
"A rose for you 🌹","And another — because you smiled 💗","The forest keeps giving you flowers ✨","Every flower here knows your name 🦋","One more — it couldn't resist you 🌸","They bloom only for you ☀️","Gathered with love, one by one 💕","This garden loves your visit 🌷","This rose blushed when you touched it 🌹","Picked just for you, with all my heart 💗","Every petal whispers something sweet ✨","You make this whole garden bloom 🌸","A little rose for the prettiest soul 🌷","This one smells like sunshine and you ☀️","I saved the softest rose for you 💕","Your smile makes every flower jealous 🌹","Picked with love, kept with love 💗","This garden was waiting for your touch ✨","One rose, a thousand happy wishes 🌸","The butterflies followed you here 🦋","This bloom opened just for you 🌷","You are the sunshine of this garden ☀️","A rose as lovely as your laugh 💕","Every flower bows a little for you 🌹","This one is extra pink, just like you 💗","Picked slowly, because you deserve the best ✨","The garden sings when you walk through 🌸","A tiny flower with a very big love 🦋","This rose wanted to be yours 🌷","Your touch turns flowers into magic ☀️","One more rose for your beautiful day 💕","The petals fall softly, like happy tears 🌹","This garden keeps your smile in every bloom 💗","A flower that will never fade from my heart ✨","Picked this one while thinking of you 🌸","The roses all agree, you are the best 🦋","This bloom is as sweet as you are 🌷","A little sunshine, wrapped in petals ☀️","Your happiness makes the roses grow 💕","This rose has been dreaming of you 🌹","Every petal carries a little wish 💗","The garden feels alive when you are here ✨","One soft rose for one soft heart 🌸","This flower chose you, not the other way 🦋","A rose for every reason I adore you 🌷","Picked with a smile, just like yours ☀️","The whole forest is smiling at you 💕","This bloom is proof the garden loves you 🌹","A gentle rose for a gentle soul 💗","Your joy is the water these roses drink ✨","This one sparkles a little, like you 🌸","The butterflies say you smell like roses 🦋","A flower that bloomed just to meet you 🌷","This rose will remember your touch ☀️","One more, because one is never enough 💕","The garden gives you its very best 🌹"];

var LETTER_DEFAULTS = [
"My dearest,\nI have started this letter so many times in my head that the words feel worn smooth, like a stone carried in a pocket. So let me keep it simple, the way true things usually are: you are the best part of my ordinary days, and I don't think you have any idea how much light you carry into a room without even trying.",
"Today is your birthday, and everyone will tell you to make a wish. But if I am honest, you are the wish — the one I never said out loud, the one that somehow came true anyway. Every small thing about you — the way you laugh before the joke is even finished, the way you are kind when no one is watching — keeps reminding me how lucky I am that our paths ever crossed.",
"I can't promise you a perfect life. But I can promise you this: on your hard days, you will not carry them alone. On your quiet days, I will sit in the quiet with you. And on your bright days — and I hope there are so many — I will be the one clapping the loudest, probably with tears in my eyes, pretending I am not crying.",
"So keep this little letter somewhere safe, and come back to it whenever the world feels heavy. Nothing in it will ever expire. You are loved — not for anything you do, not only on the days you shine, but simply because you are you. Today, tomorrow, and every ordinary, beautiful day after that."];

function F(key,label,def,type){return{key:key,label:label,def:def||"",type:type||"text"};}
function L(key,label,def,item){return{key:key,label:label,def:def,item:item||"Text"};}
var ANIMS=["Smooth","Fade","Slide","Zoom","None"];

var PAGES=[
{id:"global",num:"",name:"Global",sub:"Used across the whole book.",fields:[
 F("global.sender","Sender name","Someone who adores you"),
 F("global.musicTitle","Music title",""),
 F("global.backLabel","Back button label","← Back"),
 F("global.nextLabel","Next button label","Next →"),
 F("global.coverBackLabel","Page 2 back label","← Cover"),
 F("global.timerEnabled","Birthday timer lock (on/off)","on"),
 F("global.timerTarget","Timer opens at (Pakistan time)","2026-12-04T00:00:00+05:00"),
 F("global.timerTestSeconds","Timer test seconds (0 = off, 30 = test)","0")]},
{id:"cover",num:"PAGE 1",name:"Cover",sub:"The book cover and its open button.",photo:"cover.photo",fields:[
 F("cover.title","Book title","Something for You"),
 F("cover.openText","Open button text","Open Your Surprise"),
 F("cover.envLabel","Envelope label","A sealed letter for you")]},
{id:"dedication",num:"PAGE 2",name:"Dedication",sub:"The golden dedication page.",fields:[
 F("dedication.text","Dedication text","This little book was made\nfor one person only…","area")]},
{id:"belongs",num:"PAGE 3",name:"Belongs to Princess",sub:"Her name page.",fields:[
 F("belongs.small","Small line","This book belongs to"),
 F("belongs.name","Her name","Princess"),
 F("belongs.lines","Lines under name","Made for your birthday —\nbecause today deserved more than a message.","area"),
 F("belongs.turn","Turn line","Turn the page →"),
 F("belongs.fromPrefix","From prefix","From —"),
 F("belongs.year","Year","2026")]},
{id:"flower",num:"PAGE 4",name:"Flower",sub:"The Endless Forest — every rose message is editable.",fields:[
 F("flower.chapter","Chapter label","Chapter Four"),
 F("flower.title","Title","The Endless Forest"),
 F("flower.hint","Hint","Tap the roses to gather them · walk deeper"),
 F("flower.gatheredLabel","Gathered label","🌹 Gathered ·"),
 F("flower.walkLabel","Walk deeper button","Walk deeper"),
 F("flower.stepBackLabel","Step back button","← Step back"),
 F("flower.bouquetText","Bouquet complete message","A whole bouquet — gathered by your own hands 💐","area")],
 lists:[L("flower.spotNames","Place names (5 spots)",["The Rose Path","Among the Roses","Roses by the Water","The Red Field","The Heart of the Forest"],"Place"),
        L("flower.messagesList","Flower messages",FLOWER_DEFAULTS,"Message")]},
{id:"reasons",num:"PAGE 5",name:"Reasons You're Special",sub:"Rub-the-glass reasons.",fields:[
 F("reasons.chapter","Chapter label","· Chapter Five ·"),
 F("reasons.title","Title","Reasons You Are Special"),
 F("reasons.rubLabel","Rub hint","RUB THE GLASS"),
 F("reasons.nextLabel","Next reason button","Next reason →")],
 lists:[L("reasons.list","Reasons",[
  "Because your smile turns an ordinary day into a celebration.",
  "Because you listen with your whole heart — and everyone feels it.",
  "Because your kindness is quiet, and it changes every room you enter.",
  "Because you dream out loud — and you make others believe too.",
  "Because you are you. That is the whole reason."],"Reason")]},
{id:"cake",num:"PAGE 6",name:"Cake",sub:"Happy Birthday cake page.",fields:[
 F("cake.chapter","Chapter label","Chapter Six"),
 F("cake.title","Title","Happy Birthday"),
 F("cake.finaleTitle","Finale big text","HAPPY BIRTHDAY"),
 F("cake.princessName","Princess name (finale)","Princess"),
 F("cake.hint","Wish hint","Make a wish, then blow them out"),
 F("cake.flamesHint","Flames hint","TAP OR SWIPE THE FLAMES"),
 F("cake.letterLine","Line after candles","Now someone has written you real words — go and open your letter.","area"),
 F("cake.turnHint","Turn hint","Turn the page →"),
 F("cake.replayLabel","Replay button","↻ Replay")]},
{id:"album",num:"PAGE 7",name:"Pictures Album",sub:"Upload her pictures — they are stored inside Firebase.",album:true,fields:[
 F("album.title","Title","Pictures of You"),
 F("album.sub","Subtitle","Every picture Shaheer shares will bloom here"),
 F("album.fallback","Empty album text","Pictures of you — her photos will bloom here soon.","area")]},
{id:"letter",num:"PAGE 8",name:"The Letter",sub:"The sealed letter — edit every paragraph.",fields:[
 F("letter.chapter","Chapter label","· Chapter Eight ·"),
 F("letter.whisper","Whisper line","Some words are better kept in a letter."),
 F("letter.sealText","Seal prompt","Tap the seal"),
 F("letter.continueHint","Continue hint","Tap to continue reading"),
 F("letter.readAllLabel","Read-all button","Read full letter"),
 F("letter.signature","Signature","— Someone who adores you."),
 F("blank.text","Write on the blank page after the letter (no character limit)","","area")],
 lists:[L("letter.paragraphs","Letter paragraphs — write as long as you want, no character limit",LETTER_DEFAULTS,"Paragraph")]},
{id:"last",num:"PAGE 9",name:"Last Page",sub:"The ending and the gift pop-up.",fields:[
 F("last.chapter","Chapter label","· Chapter Nine ·"),
 F("last.line0","Line 1","And so, we come to the last page…","area"),
 F("last.line1","Line 2","If this little book could speak, it would say just one thing…","area"),
 F("last.line2","Line 3","That it was never made for the world.","area"),
 F("last.line3","Line 4","Every page, every wish, every rose, every word —","area"),
 F("last.gold","Golden line","Made only for you."),
 F("last.after","After line","Today, tomorrow, and every day after — this little book will be here, waiting for you.","area"),
 F("last.hintTap","Tap hint","tap…"),
 F("last.hintHold","Hold hint","hold the heart…"),
 F("last.hintClose","Close hint","tap to close the book…"),
 F("last.thanks","Thank-you line","Thank you for reading this book.","area"),
 F("last.thanks2","Thank-you line 2","Come back every day — this little book will be waiting for you.","area"),
 F("last.theEnd","The End text","The End"),
 F("last.fromPrefix","From prefix","From —"),
 F("last.year","Year","2026"),
 F("last.gift","Gift pop-up text","Your special gift is waiting"),
 F("last.giftTap","Gift tap text","tap to open it")]},
{id:"angela",num:"PAGE 10",name:"AI Angela",sub:"Angela's words, her AI instructions, and her live log.",angela:true,fields:[
 F("angela.sub","Subtitle","She jumped out of her gift box just to talk with you…","area"),
 F("angela.greeting","Greeting","Hello! It's me — Angela! I jumped out of my gift box just for you. Shall we talk?","area"),
 F("angela.prizeGreeting","Prize greeting","Hello! I'm Angela — your special prize!","area"),
 F("angela.placeholder","Chat placeholder","Talk to Angela…"),
 F("angela.winkLabel","Wink button label","WINK"),
 F("angela.waveLabel","Wave button label","WAVE HELLO"),
 F("angela.wink","Wink message","My wink video is being made — I'll wink for you very soon!","area"),
 F("angela.aiPreview","AI reply preview (check text here)",""),
 F("angela.manualReply","Manual reply (saved for Angela)",""),
 F("angela.aiInstructions","AI instructions for Angela","You are Angela, a sweet friendly cat. Reply warmly in short simple English.","area")]}
];

/* ---------- state ---------- */
var DRAFT_KEY="shaheer-book-admin-v2", OLD_DRAFT_KEY="shaheer-book-admin-draft-v1";
var state={fields:{},files:{},savedAt:""};
function defaults(){
  var f={};
  PAGES.forEach(function(p){
    f["page."+p.id+".name"]=p.name;
    f["page."+p.id+".animation"]="Smooth";
    (p.fields||[]).forEach(function(x){f[x.key]=x.def;});
    (p.lists||[]).forEach(function(x){f[x.key]=JSON.stringify(x.def);});
    f["custom."+p.id]="[]";
  });
  f["album.captions"]="[]";
  return f;
}
function migrate(fields){
  if(!fields) return;
  if(fields["flower.messages"] && !fields["flower.messagesList"]){
    var lines=String(fields["flower.messages"]).split("\n").filter(Boolean);
    if(lines.length) fields["flower.messagesList"]=JSON.stringify(lines);
  }
  var reasons=[];
  for(var i=1;i<=8;i++) if(fields["reasons."+i]) reasons.push(fields["reasons."+i]);
  if(reasons.length && !fields["reasons.list"]) fields["reasons.list"]=JSON.stringify(reasons);
  if(fields["letter.body"] && !fields["letter.paragraphs"]){
    var paras=String(fields["letter.body"]).split(/\n\s*\n/).filter(Boolean);
    if(paras.length) fields["letter.paragraphs"]=JSON.stringify(paras);
  }
  var caps=[];
  for(var j=1;j<=8;j++) caps.push(fields["album.photo"+j+".caption"]||"");
  if(caps.some(Boolean) && !fields["album.captions"]) fields["album.captions"]=JSON.stringify(caps);
}
function applyData(data){
  if(!data||typeof data!=="object") throw new Error("Not valid admin data");
  migrate(data.fields||{});
  state.fields=Object.assign(defaults(),data.fields||{});
  state.files=data.files||{};
  state.savedAt=data.savedAt||"";
  renderAll();
}
function collect(){
  return {version:1,savedAt:new Date().toISOString(),fields:state.fields,files:state.files};
}
function getList(key){
  try{var v=JSON.parse(state.fields[key]||"[]");return Array.isArray(v)?v.map(String):[];}catch(e){return[];}
}
function setList(key,arr){state.fields[key]=JSON.stringify(arr);updateStats();}

/* ---------- helpers ---------- */
function $(id){return document.getElementById(id);}
function el(tag,cls,text){var e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;}
function say(msg,err){var s=$("status");s.textContent=msg;s.className="status"+(err?" err":"");}
function firebaseReady(){
  var c=window.FIREBASE_CONFIG||{};
  return !!(c.apiKey&&c.projectId&&String(c.apiKey).indexOf("FAKE")!==0);
}
function shrinkPicture(file){
  return new Promise(function(resolve,reject){
    var img=new Image(),url=URL.createObjectURL(file);
    img.onload=function(){
      URL.revokeObjectURL(url);
      var max=900,scale=Math.min(1,max/Math.max(img.width,img.height));
      var canvas=document.createElement("canvas");
      canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);
      canvas.getContext("2d").drawImage(img,0,0,canvas.width,canvas.height);
      var q=0.72,out=canvas.toDataURL("image/jpeg",q);
      while(out.length>150000&&q>0.35){q-=0.08;out=canvas.toDataURL("image/jpeg",q);}
      resolve(out);
    };
    img.onerror=reject;img.src=url;
  });
}
function updateStats(){
  var texts=0;
  Object.keys(state.fields).forEach(function(k){
    var v=state.fields[k];
    if(!v) return;
    if(k.indexOf("custom.")===0||/List$|list$|paragraphs$|spotNames$|captions$/.test(k)){
      try{texts+=JSON.parse(v).filter(Boolean).length;}catch(e){}
    }else texts++;
  });
  var pics=Object.keys(state.files).filter(function(k){return String(state.files[k]).indexOf("data:image")===0;}).length;
  $("statTexts").textContent=texts;$("statPics").textContent=pics;
  $("savedPill").textContent="Last saved: "+(state.savedAt?new Date(state.savedAt).toLocaleString():"—");
  var pill=$("fbPill");
  if(firebaseReady()){pill.textContent="Firebase: connected";pill.className="pill";}
  else{pill.textContent="Firebase: not connected";pill.className="pill off";}
}

/* ---------- rendering ---------- */
var currentPage=null;
function renderCards(){
  var nav=$("cards");nav.innerHTML="";
  PAGES.forEach(function(p){
    var b=el("button","card");b.type="button";
    b.appendChild(el("span","num",p.num||"ALL PAGES"));
    b.appendChild(el("span","name",state.fields["page."+p.id+".name"]||p.name));
    b.appendChild(el("span","hint","Tap to edit everything"));
    b.addEventListener("click",function(){openPage(p.id);});
    nav.appendChild(b);
  });
}
function fieldRow(f){
  var wrap=el("div","field");wrap.dataset.search=(f.label+" "+(state.fields[f.key]||"")).toLowerCase();
  wrap.appendChild(el("label",null,f.label));
  var row=el("div","row"),input;
  if(f.type==="area"){input=el("textarea");}else{input=el("input");input.type="text";}
  input.value=state.fields[f.key]||"";
  input.addEventListener("input",function(){state.fields[f.key]=input.value;updateStats();});
  var clear=el("button","small clearbtn","Delete text");clear.type="button";
  clear.addEventListener("click",function(){input.value="";state.fields[f.key]="";updateStats();input.focus();});
  row.appendChild(input);row.appendChild(clear);wrap.appendChild(row);
  return wrap;
}
function listEditor(list){
  var box=el("div");
  var head=el("div","listhead");head.appendChild(el("h3",null,list.label));
  var add=el("button","small primary","+ Add");add.type="button";
  head.appendChild(add);box.appendChild(head);
  var items=getList(list.key);
  function draw(){
    box.querySelectorAll(".item,.addbtn").forEach(function(n){n.remove();});
    items.forEach(function(val,i){
      var item=el("div","item");
      var meta=el("div","meta");meta.appendChild(el("span",null,list.item+" "+(i+1)+" of "+items.length));
      var acts=el("div","acts");
      [["↑",-1],["↓",1]].forEach(function(pair){
        var b=el("button",null,pair[0]);b.type="button";b.title=pair[1]<0?"Move up":"Move down";
        b.addEventListener("click",function(){
          var j=i+pair[1];if(j<0||j>=items.length)return;
          var t=items[i];items[i]=items[j];items[j]=t;setList(list.key,items);draw();
        });acts.appendChild(b);
      });
      var del=el("button",null,"Delete");del.type="button";
      del.addEventListener("click",function(){items.splice(i,1);setList(list.key,items);draw();});
      acts.appendChild(del);meta.appendChild(acts);item.appendChild(meta);
      var ta=el("textarea");ta.value=val;if(list.key==="letter.paragraphs"){ta.style.minHeight="220px";ta.removeAttribute("maxlength");}
      ta.addEventListener("input",function(){items[i]=ta.value;setList(list.key,items);});
      item.appendChild(ta);box.appendChild(item);
    });
    var add2=el("button","addbtn","+ Add new "+list.item.toLowerCase());add2.type="button";
    add2.addEventListener("click",function(){items.push("");setList(list.key,items);draw();});
    box.appendChild(add2);
  }
  add.addEventListener("click",function(){items.push("");setList(list.key,items);draw();});
  draw();
  return box;
}
function photoEditor(page){
  var box=el("div");
  var head=el("div","listhead");head.appendChild(el("h3",null,page.album?"Album pictures — 8 slots":"Cover picture"));
  box.appendChild(head);
  var help=el("p","help",page.album
    ?"Tap an empty slot to upload. Picture 1 shows first in the book. Use Move earlier / Move later to change the order. Then press Save everything."
    :"Tap Upload to choose the cover picture. Then press Save everything.");
  box.appendChild(help);
  function photos(){
    if(!page.album) return state.files[page.photo]?[state.files[page.photo]]:[];
    var arr=[];for(var i=1;i<=8;i++) if(state.files["album.photo"+i]) arr.push(state.files["album.photo"+i]);
    return arr;
  }
  function savePhotos(arr,caps){
    if(!page.album){if(arr[0])state.files[page.photo]=arr[0];else delete state.files[page.photo];}
    else{
      for(var i=1;i<=8;i++) delete state.files["album.photo"+i];
      arr.slice(0,8).forEach(function(src,i){state.files["album.photo"+(i+1)]=src;});
      state.fields["album.captions"]=JSON.stringify((caps||[]).slice(0,8));
    }
    updateStats();
  }
  function draw(){
    box.querySelectorAll(".slot").forEach(function(n){n.remove();});
    var arr=photos(),caps=getList("album.captions");
    var total=page.album?8:1;
    for(var slot=0;slot<total;slot++){
      (function(i){
        var filled=i<arr.length;
        var item=el("div","slot"+(filled?" filled":" empty"));
        var meta=el("div","slotmeta");
        meta.appendChild(el("span","slotnum",page.album?("Picture "+(i+1)+" of 8"):"Cover picture"));
        meta.appendChild(el("span","slotstate",filled?(i===0&&page.album?"Shows first":"In the book"):"Empty"));
        item.appendChild(meta);
        if(filled){
          var img=el("img");img.src=arr[i];img.alt="";item.appendChild(img);
          if(page.album){
            var cap=el("input");cap.type="text";cap.placeholder="Caption for picture "+(i+1)+" (optional)";cap.value=caps[i]||"";
            cap.addEventListener("input",function(){caps[i]=cap.value;savePhotos(arr,caps);});
            item.appendChild(cap);
          }
          var acts=el("div","acts");
          var rep=el("label","filebtn","Replace picture");var repIn=el("input","hidden");repIn.type="file";repIn.accept="image/*";
          repIn.addEventListener("change",async function(){
            if(!repIn.files[0])return;
            arr[i]=await shrinkPicture(repIn.files[0]);savePhotos(arr,caps);draw();say("Picture "+(i+1)+" replaced. Press Save everything.");
          });
          rep.appendChild(repIn);acts.appendChild(rep);
          if(page.album){
            [["Move earlier",-1],["Move later",1]].forEach(function(pair){
              var b=el("button","small",pair[0]);b.type="button";
              var j=i+pair[1];
              if(j<0||j>=arr.length)b.disabled=true;
              b.addEventListener("click",function(){
                if(j<0||j>=arr.length)return;
                var t=arr[i];arr[i]=arr[j];arr[j]=t;var c=caps[i];caps[i]=caps[j];caps[j]=c;
                savePhotos(arr,caps);draw();say("Order changed. Press Save everything.");
              });acts.appendChild(b);
            });
          }
          var del=el("button","small danger","Delete picture");del.type="button";
          del.addEventListener("click",function(){arr.splice(i,1);caps.splice(i,1);savePhotos(arr,caps);draw();say("Picture deleted. Press Save everything.");});
          acts.appendChild(del);item.appendChild(acts);
        }else{
          var up=el("label","filebtn slotup",(page.album?("Upload picture "+(i+1)):"Upload cover picture"));
          var inp=el("input","hidden");inp.type="file";inp.accept="image/*";
          inp.addEventListener("change",async function(){
            if(!inp.files[0])return;
            arr.push(await shrinkPicture(inp.files[0]));caps.push("");
            savePhotos(arr,caps);draw();say("Picture added. Press Save everything to store it in Firebase.");
          });
          up.appendChild(inp);item.appendChild(up);
          if(page.album&&i>arr.length)item.appendChild(el("p","slotnote","Upload picture "+(arr.length+1)+" first — pictures fill in order."));
        }
        box.appendChild(item);
      })(slot);
    }
  }
  draw();
  return box;
}
function angelaLogBox(){
  var box=el("div");
  var head=el("div","listhead");head.appendChild(el("h3",null,"Angela live log — what she is saying"));
  var btn=el("button","small primary","Refresh log");btn.type="button";
  head.appendChild(btn);box.appendChild(head);
  var list=el("div");box.appendChild(list);
  async function load(){
    list.innerHTML="";list.appendChild(el("p","note","Loading Angela's conversations…"));
    if(!firebaseReady()){list.innerHTML="";list.appendChild(el("p","note","Firebase is not connected, so the log cannot load."));return;}
    try{
      var pid=window.FIREBASE_CONFIG.projectId;
      var url="https://firestore.googleapis.com/v1/projects/"+encodeURIComponent(pid)+"/databases/(default)/documents/angelaLog?pageSize=50&orderBy=createdAt%20desc";
      var r=await fetch(url);
      var data=await r.json();
      if(!r.ok) throw new Error((data.error&&data.error.message)||("HTTP "+r.status));
      var docs=data.documents||[];
      list.innerHTML="";
      if(!docs.length){list.appendChild(el("p","note","No Angela conversations logged yet. When a visitor talks to Angela in the book, it will appear here."));return;}
      docs.forEach(function(d){
        var f=d.fields||{};
        function val(k){var v=f[k]||{};return v.stringValue||v.timestampValue||"";}
        var item=el("div","logitem");
        item.appendChild(el("div","when",val("createdAt")?new Date(val("createdAt")).toLocaleString():""));
        var p1=el("div");p1.appendChild(el("span","who","Visitor: "));p1.appendChild(document.createTextNode(val("visitor")));
        var p2=el("div");p2.appendChild(el("span","who","Angela: "));p2.appendChild(document.createTextNode(val("reply")));
        item.appendChild(p1);item.appendChild(p2);list.appendChild(item);
      });
    }catch(e){
      list.innerHTML="";
      list.appendChild(el("p","note","Angela log cannot load yet: "+e.message+" — the angelaLog database rules still need to be published."));
    }
  }
  btn.addEventListener("click",load);
  load();
  return box;
}
function openPage(id){
  var page=PAGES.filter(function(p){return p.id===id;})[0];if(!page)return;
  currentPage=page;
  $("cards").classList.add("hidden");$("searchView").classList.add("hidden");
  $("editor").classList.remove("hidden");
  $("editorTitle").textContent=(page.num?page.num+" — ":"")+(state.fields["page."+page.id+".name"]||page.name);
  $("editorSub").textContent=page.sub;
  var body=$("editorBody");body.innerHTML="";
  body.appendChild(fieldRow(F("page."+page.id+".name","Page name (admin)",page.name)));
  var animWrap=el("div","field");animWrap.appendChild(el("label",null,"Animation"));
  var sel=el("select");
  ANIMS.forEach(function(a){var o=el("option",null,a);o.value=a;sel.appendChild(o);});
  sel.value=state.fields["page."+page.id+".animation"]||"Smooth";
  sel.addEventListener("change",function(){state.fields["page."+page.id+".animation"]=sel.value;});
  animWrap.appendChild(sel);body.appendChild(animWrap);
  (page.fields||[]).forEach(function(f){body.appendChild(fieldRow(f));});
  (page.lists||[]).forEach(function(l){body.appendChild(listEditor(l));});
  if(page.album||page.photo) body.appendChild(photoEditor(page));
  if(page.angela) body.appendChild(angelaLogBox());
  body.appendChild(listEditor(L("custom."+page.id,"Add new text on this page",[],"Text block")));
  window.scrollTo(0,0);
}
function showCards(){
  currentPage=null;
  $("editor").classList.add("hidden");$("searchView").classList.add("hidden");
  $("cards").classList.remove("hidden");renderCards();window.scrollTo(0,0);
}
function renderAll(){renderCards();updateStats();if(currentPage)openPage(currentPage.id);}

/* ---------- search ---------- */
$("search").addEventListener("input",function(){
  var q=$("search").value.trim().toLowerCase();
  if(!q){showCards();return;}
  $("cards").classList.add("hidden");$("editor").classList.add("hidden");
  $("searchView").classList.remove("hidden");
  var box=$("searchResults");box.innerHTML="";var found=0;
  PAGES.forEach(function(p){
    (p.fields||[]).forEach(function(f){
      var val=state.fields[f.key]||"";
      if((f.label+" "+val+" "+p.name).toLowerCase().indexOf(q)<0)return;
      found++;
      var b=el("button","result");b.type="button";
      b.appendChild(el("span","where",p.name+" · "+f.label));
      b.appendChild(el("span","val",val||"(empty)"));
      b.addEventListener("click",function(){$("search").value="";openPage(p.id);});
      box.appendChild(b);
    });
    (p.lists||[]).forEach(function(l){
      getList(l.key).forEach(function(val,i){
        if((l.label+" "+val).toLowerCase().indexOf(q)<0)return;
        found++;
        var b=el("button","result");b.type="button";
        b.appendChild(el("span","where",p.name+" · "+l.label+" "+(i+1)));
        b.appendChild(el("span","val",val));
        b.addEventListener("click",function(){$("search").value="";openPage(p.id);});
        box.appendChild(b);
      });
    });
  });
  if(!found) box.appendChild(el("p","note","No text matches your search."));
});

/* ---------- save / load ---------- */
async function firestoreRef(){
  var appMod=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js");
  var fsMod=await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  var app;
  try{app=appMod.initializeApp(window.FIREBASE_CONFIG);}catch(e){app=appMod.getApp();}
  var db=fsMod.getFirestore(app);
  var docInfo=window.FIREBASE_BOOK_DOC||{collection:"book",document:"content"};
  return {fsMod:fsMod,ref:fsMod.doc(db,docInfo.collection,docInfo.document)};
}
async function saveFirebase(){
  if(!firebaseReady()){say("Firebase is not connected yet.",true);return;}
  var data=collect();
  var size=JSON.stringify(data).length;
  if(size>950000){say("Too big for Firebase ("+Math.round(size/1000)+" KB). Use fewer or smaller pictures.",true);return;}
  say("Saving everything to Firebase…");
  try{
    var f=await firestoreRef();
    await f.fsMod.setDoc(f.ref,data);
    state.savedAt=data.savedAt;
    localStorage.setItem(DRAFT_KEY,JSON.stringify(data));
    updateStats();
    say("Saved to Firebase. The book now uses these texts and pictures.");
  }catch(e){say("Firebase save failed: "+e.message,true);}
}
async function loadFirebase(silent){
  if(!firebaseReady()){if(!silent)say("Firebase is not connected yet.",true);return false;}
  try{
    var f=await firestoreRef();
    var snap=await f.fsMod.getDoc(f.ref);
    if(!snap.exists()){if(!silent)say("No saved content in Firebase yet.");return false;}
    applyData(snap.data());
    say("Loaded from Firebase.");
    return true;
  }catch(e){if(!silent)say("Firebase load failed: "+e.message,true);return false;}
}
$("bigSave").addEventListener("click",saveFirebase);
$("firebaseLoad").addEventListener("click",function(){loadFirebase(false);});
$("saveDraft").addEventListener("click",function(){
  localStorage.setItem(DRAFT_KEY,JSON.stringify(collect()));
  say("Draft saved in this browser.");
});
$("exportJson").addEventListener("click",function(){
  var blob=new Blob([JSON.stringify(collect(),null,2)],{type:"application/json"});
  var a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download="birthday-book-content.json";a.click();URL.revokeObjectURL(a.href);
  say("Exported.");
});
$("importFile").addEventListener("change",function(e){
  var file=e.target.files[0];if(!file)return;
  file.text().then(function(t){applyData(JSON.parse(t));say("Imported. Press Save everything to store it in Firebase.");})
   .catch(function(){say("Import failed — that file is not valid admin data.",true);});
});
$("resetAll").addEventListener("click",function(){
  if(!confirm("Reset every text back to the book's original words?"))return;
  applyData({fields:defaults(),files:{},savedAt:""});
  say("Reset to the book's original texts. Press Save everything to store it.");
});
$("backCards").addEventListener("click",showCards);

/* ---------- start ---------- */
(function start(){
  state.fields=defaults();
  var draft=null;
  try{draft=localStorage.getItem(DRAFT_KEY)||localStorage.getItem(OLD_DRAFT_KEY);}catch(e){}
  if(draft){try{applyData(JSON.parse(draft));}catch(e){renderAll();}}
  else renderAll();
  loadFirebase(true).then(function(ok){
    if(!ok) say(firebaseReady()?"Ready. Edit anything, then Save everything.":"Firebase is not connected — draft saving still works.",!firebaseReady());
  });
})();
