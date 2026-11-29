// ===== Chaîne d'énergie : espace de travail (bac à sable) =====
// Pièces : sources (encadrés), convertisseurs (ovales), formes d'énergie (flèches vers la droite).
// Chaque chaîne est un arbre : une source ou une flèche « consommée » au départ, puis
// flèche → convertisseur → flèche(s)… Un bloc produit au plus 2 flèches (fourche).
(function () {
  'use strict';

  var D = window.CHAINE_DATA;
  var FORMES = D.FORMES;
  var REF = {};
  D.SOURCES.forEach(function (s) { REF['source:' + s.id] = s; });
  D.CONVERTISSEURS.forEach(function (c) { REF['conv:' + c.id] = c; });

  // Dimensions dans le plan (px à zoom 1)
  var SIZE = { source: { w: 128, h: 100 }, conv: { w: 156, h: 104 } };
  var LX = 172;          // longueur horizontale d'une flèche
  var ARROW_H = 46;      // épaisseur d'une flèche
  var GAP = 22;          // écart vertical entre deux branches
  var FORK_MIN = 50;     // écart minimal du bout d'une branche par rapport à l'axe
  var SNAP_PX = 48;      // rayon d'aimantation (px écran)
  var Z_MIN = 0.3, Z_MAX = 2.2;
  var STORE_KEY = 'energie.chaine.v1';

  var nodes = {}, nextId = 1;
  var view = { x: 0, y: 0, z: 1 };
  var started = false;
  var screen, stage, ws, world, layerA, layerB, palette, hint, marker, tip, zoomLabel;

  // ---------- Outils ----------
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function icon(svg) { return '<svg viewBox="0 0 64 64" aria-hidden="true"><g filter="url(#pastel)">' + svg + '</g></svg>'; }
  function isBlock(n) { return n.kind !== 'fleche'; }
  function def(n) { return REF[n.kind + ':' + n.ref]; }
  function dims(n) { return SIZE[n.kind]; }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function each(fn) { Object.keys(nodes).forEach(function (k) { fn(nodes[k]); }); }
  function isRoot(n) { return n.kind === 'fleche' ? !n.from : !n.inp; }
  function store(v) {
    try { if (v === undefined) return localStorage.getItem(STORE_KEY); localStorage.setItem(STORE_KEY, v); } catch (e) { return null; }
  }

  // Corps d'une flèche de longueur L (pointe à droite)
  function arrowPath(L) {
    var b = L - 24;
    return 'M4 12H' + b + 'V2L' + L + ' 23L' + b + ' 44V34H4Q1 34 1 31V15Q1 12 4 12Z';
  }

  // ---------- Création / suppression ----------
  function addNode(kind, ref, x, y) {
    var n = { id: 'p' + (nextId++), kind: kind, ref: ref, x: x, y: y, from: null, to: null, inp: null, outs: [] };
    nodes[n.id] = n;
    buildEl(n);
    return n;
  }

  function buildEl(n) {
    var e = el('div', 'piece piece--' + n.kind);
    e.dataset.id = n.id;
    var inner = el('div', 'piece__in');
    if (n.kind === 'fleche') {
      var f = FORMES[n.ref];
      inner.innerHTML = '<svg class="fl-svg" height="' + ARROW_H + '" aria-hidden="true"><g filter="url(#pastel)"><path class="fl-path" fill="' + f.fill + '" stroke="' + f.stroke + '" stroke-width="2.2" stroke-linejoin="round"/></g></svg>' +
        '<span class="fl-label" style="color:' + f.ink + '">' + f.nom + '</span>';
      layerA.appendChild(e);
    } else {
      var d = def(n), s = dims(n);
      e.style.width = s.w + 'px'; e.style.height = s.h + 'px';
      inner.innerHTML = '<span class="piece__ico">' + icon(d.icon) +
        (n.kind === 'conv' ? '<button type="button" class="q-btn" data-q="' + d.id + '" aria-label="Rôle : ' + d.nom + '">?</button>' : '') +
        '</span><span class="piece__name">' + d.nom + '</span>';
      layerB.appendChild(e);
    }
    e.appendChild(inner);
    n.el = e; n.inner = inner;
  }

  function subtree(n, acc) {
    acc = acc || {};
    acc[n.id] = n;
    if (n.kind === 'fleche') { if (n.to) subtree(nodes[n.to], acc); }
    else n.outs.forEach(function (id) { subtree(nodes[id], acc); });
    return acc;
  }

  function detach(n) {
    if (n.kind === 'fleche' && n.from) {
      var b = nodes[n.from];
      b.outs = b.outs.filter(function (id) { return id !== n.id; });
      n.from = null; n.x = n.tx; n.y = n.ty;
    } else if (n.kind === 'conv' && n.inp) {
      nodes[n.inp].to = null; n.inp = null; n.x = n.cx; n.y = n.cy;
    }
  }

  function removeTree(n) {
    detach(n);
    var sub = subtree(n);
    Object.keys(sub).forEach(function (id) { sub[id].el.remove(); delete nodes[id]; });
  }

  // ---------- Placement (arbres) ----------
  function subH(n) {
    if (n.kind === 'fleche') return n.to ? subH(nodes[n.to]) : ARROW_H;
    var h = dims(n).h, o = n.outs;
    if (o.length === 1) return Math.max(h, subH(nodes[o[0]]));
    if (o.length === 2) return Math.max(h, subH(nodes[o[0]]) + GAP + subH(nodes[o[1]]));
    return h;
  }

  function placeBlock(b, cx, cy) {
    b.cx = cx; b.cy = cy;
    var w = dims(b).w, o = b.outs;
    if (o.length === 1) {
      placeArrow(nodes[o[0]], cx + w / 2 - 2, cy, cx + w / 2 - 2 + LX, cy);
    } else if (o.length === 2) {
      var a1 = nodes[o[0]], a2 = nodes[o[1]];
      var h1 = subH(a1), h2 = subH(a2), tot = h1 + GAP + h2;
      var c1 = Math.min(cy - tot / 2 + h1 / 2, cy - FORK_MIN);
      var c2 = Math.max(cy + tot / 2 - h2 / 2, cy + FORK_MIN);
      var tx = cx + w / 2 - 9;
      placeArrow(a1, tx, cy - 15, tx + LX, c1);
      placeArrow(a2, tx, cy + 15, tx + LX, c2);
    }
  }

  function placeArrow(a, tx, ty, hx, hy) {
    a.tx = tx; a.ty = ty; a.hx = hx; a.hy = hy;
    a.len = Math.hypot(hx - tx, hy - ty);
    a.ang = Math.atan2(hy - ty, hx - tx);
    if (a.to) { var c = nodes[a.to]; placeBlock(c, hx + dims(c).w / 2 - 3, hy); }
  }

  function layout() {
    each(function (n) {
      if (!isRoot(n)) return;
      if (n.kind === 'fleche') placeArrow(n, n.x, n.y, n.x + LX, n.y);
      else placeBlock(n, n.x, n.y);
    });
  }

  // ---------- Cohérence (vert) ----------
  function okFrom(a) { return !!a.from && def(nodes[a.from]).out.indexOf(a.ref) >= 0; }
  function okTo(a) { return !!a.to && def(nodes[a.to]).in === a.ref; }
  function blockOk(b) {
    var anyOut = b.outs.some(function (id) { return okFrom(nodes[id]); });
    if (b.kind === 'source') return anyOut;
    return !!b.inp && okTo(nodes[b.inp]) && anyOut;
  }
  function nodeOk(n) {
    if (isBlock(n)) return blockOk(n);
    return (okFrom(n) && blockOk(nodes[n.from])) || (okTo(n) && blockOk(nodes[n.to]));
  }

  // ---------- Rendu ----------
  function render() {
    each(function (n) {
      var e = n.el;
      if (n.kind === 'fleche') {
        var L = Math.max(40, n.len);
        e.style.width = L + 'px';
        e.style.transform = 'translate(' + n.tx + 'px,' + (n.ty - ARROW_H / 2) + 'px) rotate(' + n.ang + 'rad)';
        if (n._L !== L) {
          n._L = L;
          var svg = n.inner.firstChild;
          svg.setAttribute('width', L); svg.setAttribute('viewBox', '0 0 ' + L + ' ' + ARROW_H);
          svg.querySelector('path').setAttribute('d', arrowPath(L));
          n.inner.lastChild.style.width = (L - 26) + 'px';
        }
      } else {
        var s = dims(n);
        e.style.transform = 'translate(' + (n.cx - s.w / 2) + 'px,' + (n.cy - s.h / 2) + 'px)';
      }
      e.classList.toggle('is-ok', nodeOk(n));
    });
    hint.hidden = Object.keys(nodes).length > 0;
  }

  function refresh() { layout(); render(); }

  // ---------- Vue : déplacement et zoom ----------
  function applyView() {
    world.style.transform = 'translate(' + view.x + 'px,' + view.y + 'px) scale(' + view.z + ')';
    var g = 28 * view.z;
    ws.style.backgroundSize = g + 'px ' + g + 'px';
    ws.style.backgroundPosition = view.x + 'px ' + view.y + 'px';
    zoomLabel.textContent = Math.round(view.z * 100) + ' %';
  }
  var settleTimer;
  function moving() {
    // Pendant un geste, on laisse le navigateur déplacer une image (fluide), puis on redessine net.
    world.classList.add('is-moving');
    clearTimeout(settleTimer);
    settleTimer = setTimeout(function () { world.classList.remove('is-moving'); saveSoon(); }, 160);
  }
  function wsRect() { return ws.getBoundingClientRect(); }
  function toWorld(sx, sy) { var r = wsRect(); return { x: (sx - r.left - view.x) / view.z, y: (sy - r.top - view.y) / view.z }; }
  function visibleBox() {
    var r = wsRect(), pw = palette.getBoundingClientRect().width;
    return { left: r.left, top: r.top, w: r.width - pw, h: r.height };
  }
  function zoomAt(z, sx, sy) {
    z = Math.max(Z_MIN, Math.min(Z_MAX, z));
    var w = toWorld(sx, sy), r = wsRect();
    view.z = z;
    view.x = sx - r.left - w.x * z;
    view.y = sy - r.top - w.y * z;
    applyView(); moving();
  }
  function zoomCenter(f) { var v = visibleBox(); zoomAt(view.z * f, v.left + v.w / 2, v.top + v.h / 2); }

  function bounds() {
    var b = null;
    function grow(x1, y1, x2, y2) {
      if (!b) b = { x1: x1, y1: y1, x2: x2, y2: y2 };
      else { b.x1 = Math.min(b.x1, x1); b.y1 = Math.min(b.y1, y1); b.x2 = Math.max(b.x2, x2); b.y2 = Math.max(b.y2, y2); }
    }
    each(function (n) {
      if (n.kind === 'fleche') grow(Math.min(n.tx, n.hx), Math.min(n.ty, n.hy) - ARROW_H / 2, Math.max(n.tx, n.hx), Math.max(n.ty, n.hy) + ARROW_H / 2);
      else { var s = dims(n); grow(n.cx - s.w / 2, n.cy - s.h / 2, n.cx + s.w / 2, n.cy + s.h / 2); }
    });
    return b;
  }
  function fit() {
    var v = visibleBox(), r = wsRect(), b = bounds();
    if (!b) { view.z = 1; view.x = v.w / 2; view.y = v.h / 2; applyView(); return; }
    var pad = 60;
    var z = Math.min((v.w - pad * 2) / (b.x2 - b.x1), (v.h - pad * 2) / (b.y2 - b.y1), 1.2);
    view.z = Math.max(Z_MIN, z);
    view.x = (v.left - r.left) + v.w / 2 - (b.x1 + b.x2) / 2 * view.z;
    view.y = (v.top - r.top) + v.h / 2 - (b.y1 + b.y2) / 2 * view.z;
    applyView(); moving();
  }

  // ---------- Aimantation ----------
  function rightPort(b) { return { x: b.cx + dims(b).w / 2, y: b.cy }; }
  function leftPort(b) { return { x: b.cx - dims(b).w / 2, y: b.cy }; }

  // Cherche l'accroche la plus proche pour la pièce p (racine de son arbre). side : 'gauche', 'droite' ou les deux.
  function findSnap(p, side) {
    var sub = subtree(p), R = SNAP_PX / view.z, best = null;
    function consider(d, s) { if (d < R && (!best || d < best.d)) { s.d = d; best = s; } }
    each(function (n) {
      if (sub[n.id]) return;
      if (p.kind === 'fleche') {
        if (side !== 'droite' && !p.from && isBlock(n) && n.outs.length < 2) {
          var rp = rightPort(n);
          consider(dist(p.tx, p.ty, rp.x, rp.y), { type: 'queue', target: n, port: rp });
        }
        if (side !== 'gauche' && !p.to && isBlock(n) && isRoot(n)) {
          var lp = leftPort(n);
          consider(dist(p.hx, p.hy, lp.x, lp.y), { type: n.kind === 'source' ? 'refus' : 'pointe', target: n, port: lp });
        }
      } else if (n.kind === 'fleche') {
        if (side !== 'droite' && !p.inp && !n.to) {
          var lp2 = leftPort(p);
          consider(dist(lp2.x, lp2.y, n.hx, n.hy), { type: p.kind === 'source' ? 'refus' : 'entree', target: n, port: { x: n.hx, y: n.hy } });
        }
        if (side !== 'gauche' && p.outs.length < 2 && isRoot(n)) {
          var rp2 = rightPort(p);
          consider(dist(rp2.x, rp2.y, n.tx, n.ty), { type: 'sortie', target: n, port: { x: n.tx, y: n.ty } });
        }
      }
    });
    return best;
  }

  // Range une nouvelle flèche a dans les sorties du bloc b (en haut ou en bas selon l'endroit du lâcher)
  function addOut(b, a, refY) {
    a.from = b.id;
    if (b.outs.length === 1) {
      var o = nodes[b.outs[0]];
      if (refY < (o.ty + o.hy) / 2) b.outs.unshift(a.id); else b.outs.push(a.id);
    } else b.outs.push(a.id);
  }

  // Applique l'accroche ; renvoie la liste des flèches nouvellement reliées (pour vérifier leur cohérence)
  function applySnap(p, s) {
    var t = s.target, w;
    if (s.type === 'queue') { addOut(t, p, (p.ty + p.hy) / 2); return [{ a: p, cote: 'from' }]; }
    if (s.type === 'pointe') {
      p.to = t.id; t.inp = p.id;
      if (isRoot(p)) { w = dims(t).w; p.x = t.cx - w / 2 + 3 - LX; p.y = t.cy; }
      return [{ a: p, cote: 'to' }];
    }
    if (s.type === 'entree') { t.to = p.id; p.inp = t.id; return [{ a: t, cote: 'to' }]; }
    if (s.type === 'sortie') {
      if (isRoot(p) && p.outs.length === 0) { w = dims(p).w; p.x = t.tx - w / 2 + 2; p.y = t.ty; }
      addOut(p, t, t.ty);
      return [{ a: t, cote: 'from' }];
    }
    return [];
  }

  function shake(n) {
    var i = n.inner; i.classList.remove('shake', 'pop'); void i.offsetWidth; i.classList.add('shake');
  }
  function pop(n) {
    var i = n.inner; i.classList.remove('shake', 'pop'); void i.offsetWidth; i.classList.add('pop');
  }

  function drop(p) {
    var s = findSnap(p);
    if (!s) return;
    if (s.type === 'refus') { shake(p); return; }
    var links = applySnap(p, s);
    refresh();
    // Deuxième accroche possible de l'autre côté (ex. : flèche glissée entre deux blocs)
    var other = (s.type === 'queue' || s.type === 'entree') ? 'droite' : 'gauche';
    var s2 = findSnap(p, other);
    if (s2 && s2.type !== 'refus') {
      // la pièce déjà accrochée ne bouge plus : c'est l'autre morceau qui vient à elle
      if (s2.type === 'pointe') { p.to = s2.target.id; s2.target.inp = p.id; links.push({ a: p, cote: 'to' }); }
      else if (s2.type === 'sortie') { addOut(p, s2.target, s2.target.ty); links.push({ a: s2.target, cote: 'from' }); }
      else links = links.concat(applySnap(p, s2));
      refresh();
    }
    var bad = links.some(function (l) { return l.cote === 'from' ? !okFrom(l.a) : !okTo(l.a); });
    if (bad) shake(p); else pop(p);
  }

  // ---------- Glisser-déposer ----------
  var drag = null, pan = null;

  function overPalette(ev) {
    var r = palette.getBoundingClientRect();
    return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
  }

  function startDrag(n, ev, fromPalette) {
    closeTip();
    detach(n);
    refresh();
    var w = toWorld(ev.clientX, ev.clientY);
    drag = { n: n, ox: n.x - w.x, oy: n.y - w.y, sx: ev.clientX, sy: ev.clientY, moved: false, fromPalette: fromPalette, pid: ev.pointerId };
    world.classList.add('is-dragging');
    Object.keys(subtree(n)).forEach(function (id) { nodes[id].el.classList.add('is-lifted'); });
  }

  function moveDrag(ev) {
    if (!drag || ev.pointerId !== drag.pid) return;
    if (!drag.moved && dist(ev.clientX, ev.clientY, drag.sx, drag.sy) < 5) return;
    drag.moved = true;
    var w = toWorld(ev.clientX, ev.clientY), n = drag.n;
    n.x = w.x + drag.ox; n.y = w.y + drag.oy;
    refresh();
    var del = overPalette(ev);
    palette.classList.toggle('is-trash', del);
    var s = del ? null : findSnap(n);
    if (s && s.type !== 'refus') {
      marker.hidden = false;
      marker.style.transform = 'translate(' + s.port.x + 'px,' + s.port.y + 'px)';
    } else marker.hidden = true;
  }

  function endDrag(ev) {
    if (!drag || ev.pointerId !== drag.pid) return;
    var d = drag, n = d.n;
    drag = null;
    marker.hidden = true;
    palette.classList.remove('is-trash');
    world.classList.remove('is-dragging');
    each(function (x) { x.el.classList.remove('is-lifted'); });
    if (d.fromPalette && !d.moved) {
      // simple clic dans le menu : la pièce apparaît au milieu de l'espace visible
      var v = visibleBox(), c = toWorld(v.left + v.w / 2, v.top + v.h / 2);
      var k = Object.keys(nodes).length % 6;
      n.x = c.x + (n.kind === 'fleche' ? -LX / 2 : 0) + k * 14; n.y = c.y + k * 14;
      refresh(); pop(n);
    } else if (overPalette(ev)) {
      removeTree(n); refresh();
    } else if (d.moved || !d.fromPalette) {
      drop(n);
    }
    refresh(); save();
  }

  function onWsDown(ev) {
    if (ev.button !== undefined && ev.button > 1) return;
    if (ev.target.closest('.q-btn')) return;
    var pe = ev.target.closest('.piece');
    if (pe && nodes[pe.dataset.id] && ev.button === 0) {
      ev.preventDefault();
      startDrag(nodes[pe.dataset.id], ev, false);
      return;
    }
    closeTip();
    pan = { sx: ev.clientX, sy: ev.clientY, vx: view.x, vy: view.y, pid: ev.pointerId };
    ws.classList.add('is-panning');
  }
  function onMove(ev) {
    if (drag) return moveDrag(ev);
    if (pan && ev.pointerId === pan.pid) {
      view.x = pan.vx + ev.clientX - pan.sx; view.y = pan.vy + ev.clientY - pan.sy;
      applyView(); moving();
    }
  }
  function onUp(ev) {
    if (drag) return endDrag(ev);
    if (pan && ev.pointerId === pan.pid) { pan = null; ws.classList.remove('is-panning'); saveSoon(); }
  }

  // ---------- Menu de droite ----------
  function buildPalette() {
    var colS = $('pal-sources'), colC = $('pal-convs'), colF = $('pal-formes');
    D.SOURCES.forEach(function (s) {
      var it = el('div', 'pal-item pal-item--source', '<span class="pal-item__ico">' + icon(s.icon) + '</span><span class="pal-item__name">' + s.nom + '</span>');
      it.dataset.kind = 'source'; it.dataset.ref = s.id; colS.appendChild(it);
    });
    D.CONVERTISSEURS.forEach(function (c) {
      var it = el('div', 'pal-item pal-item--conv', '<span class="pal-item__ico">' + icon(c.icon) +
        '<button type="button" class="q-btn" data-q="' + c.id + '" aria-label="Rôle : ' + c.nom + '">?</button></span><span class="pal-item__name">' + c.nom + '</span>');
      it.dataset.kind = 'conv'; it.dataset.ref = c.id; colC.appendChild(it);
    });
    D.ORDRE_FORMES.forEach(function (id) {
      var f = FORMES[id];
      var it = el('div', 'pal-item pal-item--fleche',
        '<svg viewBox="0 0 112 46" aria-hidden="true"><g filter="url(#pastel)"><path d="' + arrowPath(112) + '" fill="' + f.fill + '" stroke="' + f.stroke + '" stroke-width="2.2" stroke-linejoin="round"/></g></svg>' +
        '<span class="pal-item__label" style="color:' + f.ink + '">' + f.court + '</span>');
      it.dataset.kind = 'fleche'; it.dataset.ref = id; colF.appendChild(it);
    });

    palette.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0 || ev.target.closest('.q-btn')) return;
      var it = ev.target.closest('.pal-item');
      if (!it) return;
      ev.preventDefault();
      var w = toWorld(ev.clientX, ev.clientY), k = it.dataset.kind;
      var n = k === 'fleche' ? addNode(k, it.dataset.ref, w.x - LX / 2, w.y) : addNode(k, it.dataset.ref, w.x, w.y);
      startDrag(n, ev, true);
    });
  }

  // ---------- Bulle « ? » ----------
  function openTip(btn) {
    var c = REF['conv:' + btn.dataset.q];
    if (!c) return;
    if (tip.dataset.for === btn.dataset.q && !tip.hidden) { closeTip(); return; }
    tip.innerHTML = '<strong>' + c.nom + '</strong><span>' + c.aide + '</span>';
    tip.dataset.for = c.id;
    tip.hidden = false;
    var r = btn.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    var x = r.left + r.width / 2 - tw / 2, y = r.top - th - 10, below = false;
    if (y < 8) { y = r.bottom + 10; below = true; }
    x = Math.max(8, Math.min(window.innerWidth - tw - 8, x));
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.classList.toggle('tip--below', below);
    tip.style.setProperty('--arrow-x', (r.left + r.width / 2 - x) + 'px');
  }
  function closeTip() { if (tip) { tip.hidden = true; tip.dataset.for = ''; } }

  // ---------- Sauvegarde ----------
  function save() {
    var list = [];
    each(function (n) { list.push({ id: n.id, kind: n.kind, ref: n.ref, x: n.x, y: n.y, from: n.from, to: n.to, inp: n.inp, outs: n.outs }); });
    store(JSON.stringify({ v: 1, next: nextId, view: view, nodes: list }));
  }
  var saveTimer;
  function saveSoon() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 300); }

  function restore() {
    var raw = store(), data;
    try { data = JSON.parse(raw); } catch (e) { data = null; }
    if (!data || !data.nodes) return false;
    data.nodes.forEach(function (o) {
      if (o.kind === 'fleche' ? !FORMES[o.ref] : !REF[o.kind + ':' + o.ref]) return;
      nodes[o.id] = { id: o.id, kind: o.kind, ref: o.ref, x: o.x, y: o.y, from: o.from, to: o.to, inp: o.inp, outs: (o.outs || []).slice() };
    });
    // on retire les liens vers des pièces disparues
    each(function (n) {
      if (n.from && !nodes[n.from]) n.from = null;
      if (n.to && !nodes[n.to]) n.to = null;
      if (n.inp && !nodes[n.inp]) n.inp = null;
      n.outs = n.outs.filter(function (id) { return nodes[id]; }).slice(0, 2);
    });
    nextId = Math.max(data.next || 1, Object.keys(nodes).length + 1);
    each(buildEl);
    if (data.view && isFinite(data.view.z)) view = { x: +data.view.x, y: +data.view.y, z: Math.max(Z_MIN, Math.min(Z_MAX, +data.view.z)) };
    return true;
  }

  function clearAll() {
    if (!Object.keys(nodes).length) return;
    if (!window.confirm('Effacer toutes les pièces de l\'espace de travail ?')) return;
    each(function (n) { n.el.remove(); });
    nodes = {};
    refresh(); fit(); save();
  }

  // ---------- Démarrage ----------
  function init() {
    screen = $('screen-chaine'); stage = $('ch-stage'); ws = $('ch-ws'); world = $('ch-world');
    layerA = $('ch-layer-fleches'); layerB = $('ch-layer-blocs'); palette = $('ch-palette');
    hint = $('ch-hint'); marker = $('ch-marker'); tip = $('ch-tip'); zoomLabel = $('ch-zoom-val');

    buildPalette();
    var had = restore();

    ws.addEventListener('pointerdown', onWsDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    ws.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      var dy = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY;
      zoomAt(view.z * Math.exp(-dy * 0.0015), ev.clientX, ev.clientY);
    }, { passive: false });

    screen.addEventListener('click', function (ev) {
      var q = ev.target.closest('.q-btn');
      if (q) { ev.stopPropagation(); openTip(q); return; }
      if (!ev.target.closest('.tip')) closeTip();
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeTip(); });
    palette.addEventListener('scroll', closeTip, true);

    $('ch-zoom-in').addEventListener('click', function () { zoomCenter(1.2); });
    $('ch-zoom-out').addEventListener('click', function () { zoomCenter(1 / 1.2); });
    $('ch-fit').addEventListener('click', fit);
    $('ch-clear').addEventListener('click', clearAll);
    window.addEventListener('resize', function () { closeTip(); });

    refresh();
    if (had && Object.keys(nodes).length) applyView(); else fit();
  }

  window.Chaine = {
    open: function () {
      if (!started) { started = true; init(); }
      else { refresh(); applyView(); }
    },
    close: function () { closeTip(); save(); }
  };
})();
