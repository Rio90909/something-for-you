"use strict";
/* Birthday Book content loader.
   Reads Firestore book/content (REST, one fetch) and applies admin edits
   to the book DOM. If anything fails, the book stays exactly as built.
   Also logs Angela chat turns to the angelaLog collection (best effort). */
(function(){
  var cfg = window.FIREBASE_CONFIG || {};
  var pid = cfg.projectId;
  if(!pid) return;
  var BASE = "https://firestore.googleapis.com/v1/projects/" + encodeURIComponent(pid) + "/databases/(default)/documents";
  window.BOOK_CONTENT = null;

  function parseValue(v){
    if(!v) return "";
    if(v.stringValue != null) return v.stringValue;
    if(v.integerValue != null) return v.integerValue;
    if(v.booleanValue != null) return v.booleanValue;
    if(v.mapValue) return parseFields(v.mapValue.fields || {});
    if(v.arrayValue) return (v.arrayValue.values || []).map(parseValue);
    return "";
  }
  function parseFields(fields){
    var out = {};
    Object.keys(fields || {}).forEach(function(k){ out[k] = parseValue(fields[k]); });
    return out;
  }
  function list(fields, key){
    try{ var v = JSON.parse(fields[key] || "[]"); return Array.isArray(v) ? v.map(String) : []; }
    catch(e){ return []; }
  }
  function setText(sel, val, br){
    if(val == null || val === "") return;
    document.querySelectorAll(sel).forEach(function(elm){
      if(br){
        elm.innerHTML = "";
        String(val).split("\n").forEach(function(line, i){
          if(i) elm.appendChild(document.createElement("br"));
          elm.appendChild(document.createTextNode(line));
        });
      } else elm.textContent = val;
    });
  }
  function setAttr(sel, attr, val){
    if(!val) return;
    document.querySelectorAll(sel).forEach(function(elm){ elm.setAttribute(attr, val); });
  }

  var PAGE_EL = {global:null, cover:"cover", dedication:"page2", belongs:"page3",
    flower:"page5", reasons:"page10", cake:"page12", album:"pageAlbum",
    letter:"page13", last:"page14", angela:"pageAngela"};
  var SPOT_DEFAULTS = ["The Rose Path","Among the Roses","Roses by the Water","The Red Field","The Heart of the Forest"];

  function applyCustom(fields){
    Object.keys(PAGE_EL).forEach(function(pageId){
      var elmId = PAGE_EL[pageId]; if(!elmId) return;
      var page = document.getElementById(elmId); if(!page) return;
      var blocks = list(fields, "custom." + pageId).filter(Boolean);
      var old = page.querySelector(".book-custom-wrap");
      if(old) old.remove();
      if(!blocks.length) return;
      var wrap = document.createElement("div");
      wrap.className = "book-custom-wrap";
      wrap.style.cssText = "position:absolute;left:50%;bottom:96px;transform:translateX(-50%);width:min(86vw,340px);z-index:40;pointer-events:none;text-align:center;";
      blocks.forEach(function(text){
        var d = document.createElement("div");
        d.textContent = text;
        d.style.cssText = "background:rgba(255,251,244,.94);border:1px solid rgba(178,132,62,.5);color:#7c2d46;border-radius:14px;padding:10px 14px;margin-top:8px;font-family:Georgia,serif;font-style:italic;font-size:15px;line-height:1.45;";
        wrap.appendChild(d);
      });
      page.appendChild(wrap);
    });
  }

  function applyAlbum(fields, files){
    var caps = list(fields, "album.captions");
    var photos = [];
    for(var i = 1; i <= 8; i++){
      var src = files["album.photo" + i];
      if(src) photos.push({src: src, caption: caps[i - 1] || "", cap: caps[i - 1] || "Her photo"});
    }
    /* Set early so the lazy album module builds with the real pictures. */
    window.ALBUM_PHOTOS = photos;
    var page = document.getElementById("pageAlbum");
    if(!page) return;
    /* Never keep a loader-injected gallery: the album module owns title,
       feature photo and filmstrip. A second copy doubles everything. */
    page.querySelectorAll(".book-album-gallery").forEach(function(n){ n.remove(); });
    setText("#alFallback", fields["album.fallback"]);
    var titleEl = page.querySelector(".al-title");
    if(!titleEl) return; /* module not built yet; retry loop applies in place */
    var sig = photos.map(function(p){ return p.src.length + ":" + p.src.slice(0, 64) + ":" + p.caption; }).join("|")
      + "#" + (fields["album.title"] || "") + "#" + (fields["album.sub"] || "") + "#" + (fields["album.fallback"] || "");
    if(page.dataset.albumApplied === sig) return;
    page.dataset.albumApplied = sig;
    if(fields["album.title"]) titleEl.textContent = fields["album.title"];
    var subEl = page.querySelector(".al-sub");
    if(subEl && fields["album.sub"]) subEl.textContent = fields["album.sub"];
    var feat = page.querySelector("#alFeature, .al-feature");
    var strip = page.querySelector("#alStrip, .al-strip");
    var count = page.querySelector("#alCount, .al-count");
    var note = page.querySelector(".al-note");
    if(!feat || !strip) return;
    function showPhoto(idx){
      if(!photos.length) return;
      idx = ((idx % photos.length) + photos.length) % photos.length;
      feat.querySelectorAll(".al-ph,img,.al-empty").forEach(function(n){ n.remove(); });
      var img = document.createElement("img");
      img.src = photos[idx].src;
      img.alt = photos[idx].caption || "Her photo";
      feat.appendChild(img);
      if(count) count.textContent = "\u00b7 " + (idx + 1) + " of " + photos.length + " \u00b7";
      strip.querySelectorAll(".al-thumb").forEach(function(t, ix){ t.classList.toggle("active", ix === idx); });
      if(note) note.textContent = photos[idx].caption || "Tap a photo to see it big.";
    }
    strip.innerHTML = "";
    if(!photos.length){
      /* Beautiful empty state, never a blank page. */
      feat.querySelectorAll(".al-ph,img,.al-empty").forEach(function(n){ n.remove(); });
      var empty = document.createElement("div");
      empty.className = "al-empty";
      empty.style.cssText = "position:absolute;inset:12px;display:grid;place-items:center;text-align:center;padding:24px;border:2px dashed rgba(178,132,62,.55);border-radius:18px;background:rgba(255,251,244,.72);color:#7c4356;font-family:Georgia,serif;font-style:italic;font-size:19px;line-height:1.5;";
      empty.textContent = fields["album.fallback"] || "Pictures of you \u2014 her photos will bloom here soon.";
      feat.appendChild(empty);
      if(count) count.textContent = "";
      if(note) note.textContent = "";
      return;
    }
    photos.forEach(function(ph, idx){
      var t = document.createElement("div");
      t.className = "al-thumb";
      var img = document.createElement("img");
      img.src = ph.src; img.alt = ph.caption || "Her photo";
      t.appendChild(img);
      t.addEventListener("click", function(){ showPhoto(idx); });
      strip.appendChild(t);
    });
    showPhoto(0);
  }

  function applyAngela(fields){
    var page = document.getElementById("pageAngela");
    if(!page) return;
    setAttr("#pageAngela input[type=text], #pageAngela textarea", "placeholder", fields["angela.placeholder"]);
    page.querySelectorAll("button").forEach(function(b){
      var t = (b.textContent || "").trim().toUpperCase();
      if(t.indexOf("WINK") >= 0 && fields["angela.winkLabel"]) b.textContent = fields["angela.winkLabel"];
      if(t.indexOf("WAVE") >= 0 && fields["angela.waveLabel"]) b.textContent = fields["angela.waveLabel"];
    });
    /* Replace known greeting texts wherever the lazy module rendered them. */
    var walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT);
    var node;
    while((node = walker.nextNode())){
      var txt = node.nodeValue || "";
      if(/jumped out of my gift box/i.test(txt) && fields["angela.greeting"]) node.nodeValue = fields["angela.greeting"];
      else if(/special prize/i.test(txt) && fields["angela.prizeGreeting"]) node.nodeValue = fields["angela.prizeGreeting"];
      else if(/wink video is being made/i.test(txt) && fields["angela.wink"]) node.nodeValue = fields["angela.wink"];
      else if(/jumped out of her gift box/i.test(txt) && fields["angela.sub"]) node.nodeValue = fields["angela.sub"];
    }
  }

  function apply(data){
    var fields = data.fields || {}, files = data.files || {};
    window.BOOK_CONTENT = data;
    if(fields["cover.title"]) document.title = fields["cover.title"];
    setAttr("#openBtn", "aria-label", fields["cover.openText"]);
    setAttr("#envBtn", "aria-label", fields["cover.envLabel"]);
    if(files["cover.photo"]){
      var art = document.querySelector("#cover img.art");
      if(art) art.src = files["cover.photo"];
    }
    setText("#page2 .p2script", fields["dedication.text"], true);
    setText("#page3 .belongs", fields["belongs.small"]);
    setText("#page3 .name", fields["belongs.name"]);
    setText("#page3 .lines", fields["belongs.lines"], true);
    setText("#page3 .turn", fields["belongs.turn"]);
    var fromEl = document.querySelector("#page3 .from");
    if(fromEl && (fields["belongs.fromPrefix"] || fields["global.sender"])){
      fromEl.innerHTML = "";
      fromEl.appendChild(document.createTextNode((fields["belongs.fromPrefix"] || "From —") + " "));
      var b = document.createElement("b");
      b.textContent = fields["global.sender"] || "Someone who adores you";
      fromEl.appendChild(b);
      fromEl.appendChild(document.createTextNode(" · " + (fields["belongs.year"] || "2026")));
    }
    setText("#page5 .g5small", fields["flower.chapter"]);
    setText("#page5 .g5head h1", fields["flower.title"]);
    setText("#g5hint", fields["flower.hint"]);
    document.querySelectorAll("#page5 .g5walk").forEach(function(btn){
      var dot = btn.querySelector(".dot");
      btn.textContent = fields["flower.walkLabel"] || btn.textContent;
      if(dot) btn.insertBefore(dot, btn.firstChild);
    });
    setText("#page5 .g5back", fields["flower.stepBackLabel"]);
    var spots = list(fields, "flower.spotNames");
    var spotEl = document.getElementById("g5spotName");
    if(spotEl && spots.length){
      var fixSpot = function(){
        var idx = SPOT_DEFAULTS.indexOf((spotEl.textContent || "").trim());
        if(idx >= 0 && spots[idx] && spotEl.textContent !== spots[idx]) spotEl.textContent = spots[idx];
      };
      fixSpot();
      new MutationObserver(fixSpot).observe(spotEl, {childList: true, characterData: true, subtree: true});
    }
    var msgs = list(fields, "flower.messagesList").filter(Boolean);
    var pill = document.getElementById("g5pill");
    if(pill && msgs.length){
      var mi = 0;
      new MutationObserver(function(){
        var t = (pill.textContent || "").trim();
        if(!t || msgs.indexOf(t) >= 0) return;
        if(/whole bouquet/i.test(t) && fields["flower.bouquetText"]){ pill.textContent = fields["flower.bouquetText"]; return; }
        pill.textContent = msgs[mi % msgs.length]; mi++;
      }).observe(pill, {childList: true, characterData: true, subtree: true});
    }
    setText("#page10 .c10kicker", fields["reasons.chapter"]);
    setText("#page10 .c10title", fields["reasons.title"]);
    setText("#c10hint", fields["reasons.rubLabel"]);
    setText("#c10nextBtn", fields["reasons.nextLabel"]);
    var reasons = list(fields, "reasons.list").filter(Boolean);
    var reasonEl = document.getElementById("c10reason"), idxEl = document.getElementById("c10idx");
    if(reasonEl && reasons.length){
      var fixReason = function(){
        var idx = idxEl ? (parseInt(idxEl.textContent, 10) || 1) - 1 : 0;
        var want = reasons[Math.min(idx, reasons.length - 1)];
        if(want && reasonEl.textContent !== want) reasonEl.textContent = want;
      };
      fixReason();
      new MutationObserver(fixReason).observe(reasonEl, {childList: true, characterData: true, subtree: true});
      if(idxEl) new MutationObserver(fixReason).observe(idxEl, {childList: true, characterData: true, subtree: true});
    }
    setText("#page12 .c12kicker", fields["cake.chapter"]);
    setText("#c12pageHead h1", fields["cake.title"]);
    setText("#page12 .c12whisper", fields["cake.hint"]);
    setText("#c12cakeHint", fields["cake.flamesHint"]);
    setText("#c12letterLine", fields["cake.letterLine"]);
    setText("#c12turnHint", fields["cake.turnHint"]);
    setText("#c12replayBtn", fields["cake.replayLabel"]);
    if(fields["cake.princessName"]) window.__cakePrincessName = fields["cake.princessName"];
    if(fields["cake.finaleTitle"]) window.__cakeFinaleTitle = fields["cake.finaleTitle"];
    setText(".c12tl-pr", fields["cake.princessName"]);
    setText("#blankText", fields["blank.text"]);
    setText("#page13 .l13chaphead", fields["letter.chapter"]);
    setText("#l13whisper", fields["letter.whisper"]);
    setText("#l13tapPrompt", fields["letter.sealText"]);
    setText("#l13hint", fields["letter.continueHint"]);
    setText("#l13readAll", fields["letter.readAllLabel"]);
    setText("#l13sigText", fields["letter.signature"]);
    var paras = list(fields, "letter.paragraphs").filter(Boolean);
    var parasEl = document.getElementById("l13paras");
    if(parasEl && paras.length){
      var fixParas = function(){
        var kids = parasEl.querySelectorAll(".l13para");
        if(!kids.length) return;
        kids.forEach(function(p, i){ if(paras[i] && p.textContent !== paras[i]) p.textContent = paras[i]; });
      };
      fixParas();
      new MutationObserver(fixParas).observe(parasEl, {childList: true, subtree: true});
    }
    setText("#e14chap", fields["last.chapter"]);
    ["line0","line1","line2","line3"].forEach(function(k, i){ setText("#e14l" + i, fields["last." + k]); });
    setText("#e14gold", fields["last.gold"]);
    setText("#e14after", fields["last.after"]);
    setText("#e14thanks", fields["last.thanks"]);
    setText("#e14thanks2", fields["last.thanks2"]);
    setText("#e14theend", fields["last.theEnd"]);
    var giftSpans = document.querySelectorAll("#e14gift span, .e14gift span");
    if(giftSpans[0] && fields["last.gift"]) giftSpans[0].textContent = fields["last.gift"];
    setText(".e14giftTap", fields["last.giftTap"]);
    document.querySelectorAll("button.corner").forEach(function(btn){
      var t = (btn.textContent || "").trim();
      if(btn.id === "backBtn" && fields["global.coverBackLabel"]) btn.textContent = fields["global.coverBackLabel"];
      else if(/Back$/.test(t) && fields["global.backLabel"]) btn.textContent = fields["global.backLabel"];
      else if(/^Next/.test(t) && fields["global.nextLabel"]) btn.textContent = fields["global.nextLabel"];
    });
    Object.keys(PAGE_EL).forEach(function(pageId){
      var elmId = PAGE_EL[pageId]; if(!elmId) return;
      var page = document.getElementById(elmId);
      if(page && fields["page." + pageId + ".animation"]) page.dataset.animation = fields["page." + pageId + ".animation"];
    });
    applyCustom(fields);
    applyAlbum(fields, files);
    applyAngela(fields);
    /* Lazy album/Angela modules render later — short retry window only. */
    var tries = 0;
    var iv = setInterval(function(){
      tries++;
      applyAlbum(fields, files);
      applyAngela(fields);
      if(tries >= 30) clearInterval(iv);
    }, 1000);
  }

  /* Angela chat logging: wrap fetch, never break the chat. */
  var origFetch = window.fetch;
  if(origFetch){
    window.fetch = function(input, init){
      var url = typeof input === "string" ? input : (input && input.url) || "";
      var isChat = url.indexOf("/api/chat") >= 0;
      var visitor = "";
      if(isChat){
        try{
          var body = init && init.body;
          if(typeof body === "string"){
            var parsed = JSON.parse(body);
            visitor = parsed.message || parsed.text || parsed.prompt || "";
            if(!visitor && Array.isArray(parsed.messages)){
              for(var i = parsed.messages.length - 1; i >= 0; i--){
                if(parsed.messages[i] && parsed.messages[i].role === "user"){ visitor = parsed.messages[i].content || ""; break; }
              }
            }
            var content = window.BOOK_CONTENT;
            if(content && content.fields && content.fields["angela.aiInstructions"]){
              if("system" in parsed) parsed.system = content.fields["angela.aiInstructions"];
              if("instructions" in parsed) parsed.instructions = content.fields["angela.aiInstructions"];
              init = Object.assign({}, init, {body: JSON.stringify(parsed)});
            }
          }
        }catch(e){}
      }
      var promise = origFetch.call(window, input, init);
      if(isChat){
        promise.then(function(res){
          try{
            res.clone().text().then(function(text){
              var reply = text;
              try{
                var j = JSON.parse(text);
                reply = j.reply || j.text || j.message || j.response || text;
              }catch(e){}
              origFetch(BASE + "/angelaLog", {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({fields: {
                  visitor: {stringValue: String(visitor || "").slice(0, 1000)},
                  reply: {stringValue: String(reply || "").slice(0, 2000)},
                  createdAt: {timestampValue: new Date().toISOString()},
                  source: {stringValue: "book"}
                }})
              }).catch(function(){});
            }).catch(function(){});
          }catch(e){}
        }).catch(function(){});
      }
      return promise;
    };
  }

  fetch(BASE + "/book/content")
    .then(function(r){ if(!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function(doc){
      var data = parseFields(doc.fields || {});
      if(data.fields && typeof data.fields === "object") apply(data);
    })
    .catch(function(){ /* book stays exactly as built */ });
})();
