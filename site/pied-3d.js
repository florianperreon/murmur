// Pied de page : la vue aérienne de fond-pied.svg se couche en perspective quand le pied apparaît.
// Le sol, les routes et les parcelles basculent, les maisons et les arbres prennent du volume autour
// du bien (toit orange, anneaux de la marque). 2 s, rejouée chaque fois que le pied réapparaît. Si le
// visiteur réduit les animations (prefers-reduced-motion), la vue finale s'affiche sans mouvement.
// Sans JavaScript, l'image reste.
// Dessin en canvas 2D, sans bibliothèque : la géométrie vient de pied-3d-donnees.js (scripts/pied-3d.py).

const DUREE = 2000;   // ms
const ATTENTE = 300;  // ms : le pied se montre d'abord tel quel, vu du dessus
const FINAL = { inclinaison: 58, rotation: -22, zoom: 1.85, ancre: 0.54 }; // degrés ; ancre : hauteur du bien à l'écran
const LUMIERE = normer([-0.55, 0.3, 0.78]); // vient du nord-ouest, en hauteur

// --- Géométrie, une fois -----------------------------------------------------------

function normer(v) { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }

// Chemin SVG (M, L, C, Z absolus) en lignes brisées ; les courbes de Bézier sont échantillonnées.
function lireChemin(d, pas = 3) {
  const jetons = d.match(/[MLCZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || [];
  const traces = [];
  let trace = null, cmd = '', i = 0, x = 0, y = 0;
  const n = () => +jetons[i++];
  while (i < jetons.length) {
    if (/[a-z]/i.test(jetons[i])) cmd = jetons[i++].toUpperCase();
    if (cmd === 'M') { x = n(); y = n(); trace = { pts: [x, y], ferme: false }; traces.push(trace); cmd = 'L'; }
    else if (cmd === 'L') { x = n(); y = n(); trace.pts.push(x, y); }
    else if (cmd === 'C') {
      const x1 = n(), y1 = n(), x2 = n(), y2 = n(), x3 = n(), y3 = n();
      for (let k = 1; k <= pas; k++) {
        const u = k / pas, v = 1 - u, a = v * v * v, b = 3 * v * v * u, c = 3 * v * u * u, e = u * u * u;
        trace.pts.push(a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3);
      }
      x = x3; y = y3;
    } else if (cmd === 'Z') { trace.ferme = true; cmd = ''; }
    else i++; // jeton inattendu : on l'ignore plutôt que de boucler
  }
  return traces;
}

// Pointillés découpés sur le terrain : ils raccourcissent avec la distance, comme le sol.
function tirets(traces, [plein, vide]) {
  const segs = [];
  for (const { pts, ferme } of traces) {
    const p = ferme ? [...pts, pts[0], pts[1]] : pts;
    let reste = plein, trace = true;
    for (let k = 0; k + 3 < p.length; k += 2) {
      let ax = p[k], ay = p[k + 1], l = Math.hypot(p[k + 2] - ax, p[k + 3] - ay);
      while (l > 1e-9) {
        const u = Math.min(reste, l) / l, bx = ax + (p[k + 2] - ax) * u, by = ay + (p[k + 3] - ay) * u;
        if (trace) segs.push(ax, ay, bx, by);
        reste -= Math.min(reste, l); l -= Math.hypot(bx - ax, by - ay); ax = bx; ay = by;
        if (reste <= 1e-9) { trace = !trace; reste = trace ? plein : vide; }
      }
    }
  }
  return Float32Array.from(segs);
}

// Ruban d'une route, bouts arrondis : sa largeur suit la perspective, un trait épais ne le ferait pas.
function ruban(pts, largeur) {
  const r = largeur / 2, n = pts.length / 2, gauche = [], droite = [];
  const dir = (i) => normer([pts[2 * i + 2] - pts[2 * i], pts[2 * i + 3] - pts[2 * i + 1]]); // segment i → i + 1
  const tangente = (k) => (k === 0 ? dir(0) : k === n - 1 ? dir(n - 2) : normer(dir(k - 1).map((c, j) => c + dir(k)[j])));
  for (let k = 0; k < n; k++) {
    const [tx, ty] = tangente(k), x = pts[2 * k], y = pts[2 * k + 1];
    gauche.push([x - ty * r, y + tx * r]);
    droite.push([x + ty * r, y - tx * r]);
  }
  const arrondi = (k, [tx, ty]) => Array.from({ length: 7 }, (_, j) => {
    const a = (j + 1) / 8 * Math.PI, c = Math.cos(a), s = Math.sin(a);
    return [pts[2 * k] + (-ty * c + tx * s) * r, pts[2 * k + 1] + (tx * c + ty * s) * r];
  });
  return [...gauche, ...arrondi(n - 1, tangente(n - 1)), ...droite.reverse(), ...arrondi(0, tangente(0).map((c) => -c))].flat();
}

// Une maison : quatre murs et un toit à deux pans, faîtage dans la longueur.
function volume(coins, h, pente) {
  let [a, b, c, d] = coins;
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < Math.hypot(c[0] - b[0], c[1] - b[1])) [a, b, c, d] = [b, c, d, a];
  const montee = Math.hypot(c[0] - b[0], c[1] - b[1]) / 2 * pente;
  const mi = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, h + montee];
  const bas = (p) => [p[0], p[1], 0], haut = (p) => [p[0], p[1], h];
  const r1 = mi(d, a), r2 = mi(b, c);
  const faces = [
    { mur: true, v: [bas(a), bas(b), haut(b), haut(a)] },
    { mur: true, v: [bas(b), bas(c), haut(c), r2, haut(b)] },
    { mur: true, v: [bas(c), bas(d), haut(d), haut(c)] },
    { mur: true, v: [bas(d), bas(a), haut(a), r1, haut(d)] },
    { mur: false, v: [haut(a), haut(b), r2, r1] },
    { mur: false, v: [haut(c), haut(d), r1, r2] },
  ];
  const centre = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (h + montee) / 2];
  for (const f of faces) { // sommets dans le sens qui fait pointer la normale vers l'extérieur
    const n = normale(f.v), m = f.v.reduce((s, p) => s.map((x, i) => x + p[i] / f.v.length), [0, 0, 0]);
    if (n[0] * (m[0] - centre[0]) + n[1] * (m[1] - centre[1]) + n[2] * (m[2] - centre[2]) < 0) f.v.reverse();
  }
  return { faces, x: centre[0], y: centre[1], z: centre[2] };
}

function normale(v, g = 1) { // Newell : marche pour un polygone plan quelconque
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < v.length; i++) {
    const p = v[i], q = v[(i + 1) % v.length], pz = p[2] * g, qz = q[2] * g;
    nx += (p[1] - q[1]) * (pz + qz); ny += (pz - qz) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]);
  }
  return [nx, ny, nz];
}

export function preparer(D) {
  const plat = (traces) => traces.map((t) => Float32Array.from(t.ferme ? [...t.pts, t.pts[0], t.pts[1]] : t.pts));
  const bien = lireChemin(D.bien.d)[0].pts, coinsBien = [0, 2, 4, 6].map((k) => [bien[k], bien[k + 1]]);
  const centre = [coinsBien.reduce((s, p) => s + p[0], 0) / 4, coinsBien.reduce((s, p) => s + p[1], 0) / 4];
  const objets = [];
  for (const { pts } of lireChemin(D.maisons.d)) {
    const coins = [0, 2, 4, 6].map((k) => [pts[k], pts[k + 1]]);
    const cx = coins.reduce((s, p) => s + p[0], 0) / 4, cy = coins.reduce((s, p) => s + p[1], 0) / 4;
    if (Math.hypot(cx - centre[0], cy - centre[1]) < 4) continue; // le bien est dessiné à part
    const long = Math.max(Math.hypot(pts[2] - pts[0], pts[3] - pts[1]), Math.hypot(pts[4] - pts[2], pts[5] - pts[3]));
    const [h, pente] = long > 70 ? [17, 0.47] : long < 31 ? [10, 0.7] : [15, 0.78]; // grange, annexe, maison
    objets.push({ type: 'maison', ...volume(coins, h, pente) });
  }
  objets.push({ type: 'bien', ...volume(coinsBien, 16, 0.78) });
  const a = D.arbres.xyr;
  for (let k = 0; k < a.length; k += 3) objets.push({ type: 'arbre', x: a[k], y: a[k + 1], r: a[k + 2], z: a[k + 2] * 1.9 });
  const cercle = (c) => Float32Array.from({ length: 73 * 2 }, (_, j) => {
    const u = Math.floor(j / 2) / 72 * 2 * Math.PI;
    return j % 2 ? c.cy + Math.sin(u) * c.r : c.cx + Math.cos(u) * c.r;
  });
  return {
    D, centre, objets,
    courbes: plat(lireChemin(D.courbes.d)),
    maitresses: plat(lireChemin(D.maitresses.d)),
    parcelles: tirets(lireChemin(D.parcelles.d), D.parcelles.tirets),
    routes: D.routes.map((r) => {
      const pts = lireChemin(r.d)[0].pts;
      return { bord: Float32Array.from(ruban(pts, r.bord.epaisseur)), fond: Float32Array.from(ruban(pts, r.fond.epaisseur)) };
    }),
    axe: tirets(lireChemin(D.axe.d), D.axe.tirets),
    anneaux: D.bien.anneaux.map((c) => ({ ...c, pts: cercle(c) })),
  };
}

// --- Dessin d'une image, t de 0 (vue du dessus) à 1 (perspective) ------------------

const lisse = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const sortie = (t) => 1 - (1 - t) ** 3;
const borne = (t) => Math.min(1, Math.max(0, t));
// Couleur assombrie d'un facteur : pour ce qui doit sortir du filtre brightness() à sa vraie couleur.
function ton(c, f) {
  if (f === 1) return c;
  const v = c.startsWith('#') ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).map(Number);
  return `rgba(${v.slice(0, 3).map((x) => Math.round(x * f)).join(',')},${v[3] ?? 1})`;
}
function teinte(a, b, k) { // mélange de deux couleurs #rrggbb
  const c = (h, i) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `rgb(${[0, 1, 2].map((i) => Math.round(c(a, i) + (c(b, i) - c(a, i)) * k)).join(',')})`;
}

// repere : anneaux et bien mis en avant (faux : le bien est une maison comme les autres).
// attenue : facteur appliqué à leurs couleurs. etiquette : texte posé au-dessus du toit du bien.
export function dessiner(ctx, S, t, W, H, { repere = true, attenue = 1, etiquette = null } = {}) {
  const { D } = S, e = lisse(borne(t)), g = sortie(borne((t - 0.1) / 0.8));
  const [Tx, Ty] = S.centre;
  // Au départ, exactement l'image : object-fit: cover d'un dessin de 1600 × 1000.
  const s0 = Math.max(W / 1600, H / 1000), s = s0 * (1 + (FINAL.zoom - 1) * e);
  const ax0 = W / 2 + (Tx - 800) * s0, ay0 = H / 2 + (Ty - 500) * s0;
  const ax = ax0 + (Math.min(ax0, W - 95) - ax0) * e, ay = ay0 + (H * FINAL.ancre - ay0) * e; // sur mobile, les anneaux restent dans le cadre
  const p = e * s0 * FINAL.zoom / Math.max(W * 0.75, H * 1.6, 700); // 1 / distance de la caméra
  const phi = FINAL.inclinaison * e * Math.PI / 180, psi = FINAL.rotation * e * Math.PI / 180;
  const cp = Math.cos(phi), sp = Math.sin(phi), cr = Math.cos(psi), sr = Math.sin(psi);
  const versCamera = [-sp * sr, sp * cr, cp];
  let X = 0, Y = 0, k = 1;
  const proj = (x, y, z) => {
    const vx = x - Tx, vy = y - Ty, xr = vx * cr + vy * sr, yr = -vx * sr + vy * cr;
    const prof = -(yr * sp + z * cp);
    k = s / Math.max(0.05, 1 + p * prof); X = ax + xr * k; Y = ay + (yr * cp - z * sp) * k;
    return prof;
  };
  const lignes = (liste) => { for (const pts of liste) { proj(pts[0], pts[1], 0); ctx.moveTo(X, Y); for (let i = 2; i < pts.length; i += 2) { proj(pts[i], pts[i + 1], 0); ctx.lineTo(X, Y); } } };
  const segments = (pts) => { for (let i = 0; i < pts.length; i += 4) { proj(pts[i], pts[i + 1], 0); ctx.moveTo(X, Y); proj(pts[i + 2], pts[i + 3], 0); ctx.lineTo(X, Y); } };
  const trait = (st, quoi) => { ctx.beginPath(); quoi(); ctx.strokeStyle = st.couleur; ctx.lineWidth = st.epaisseur * s; ctx.stroke(); };

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = D.fond; ctx.fillRect(0, 0, W, H);
  trait(D.courbes, () => lignes(S.courbes));
  trait(D.maitresses, () => lignes(S.maitresses));
  trait(D.parcelles, () => segments(S.parcelles));
  for (const cle of ['bord', 'fond']) {
    ctx.beginPath();
    for (const r of S.routes) lignes([r[cle]]), ctx.closePath();
    ctx.fillStyle = D.routes[0][cle].couleur; ctx.fill();
  }
  trait(D.axe, () => segments(S.axe));
  ctx.lineWidth = 1.4 * s;
  for (const c of repere ? S.anneaux : []) { ctx.globalAlpha = c.opacite; ctx.strokeStyle = ton(c.couleur, attenue); ctx.beginPath(); lignes([c.pts]); ctx.stroke(); }
  ctx.globalAlpha = 1;

  // Arbres et maisons, du plus loin au plus proche.
  const ordre = S.objets.map((o) => [proj(o.x, o.y, o.z * g), o]).sort((a, b) => b[0] - a[0]);
  for (const [, o] of ordre) {
    if (o.type === 'arbre') {
      proj(o.x, o.y, 0); const x0 = X, y0 = Y;
      proj(o.x, o.y, o.z * g); const r = o.r * k;
      ctx.strokeStyle = D.arbres.couleur; ctx.lineWidth = D.arbres.epaisseur * k;
      if (g > 0) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(X, Y + r); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(X, Y, r, 0, 2 * Math.PI);
      ctx.fillStyle = D.arbres.fond; ctx.fill(); ctx.stroke();
      continue;
    }
    const bien = repere && o.type === 'bien';
    for (const f of o.faces) {
      const n = normale(f.v, g), q = f.v[0];
      const vue = p * (n[0] * (Tx - q[0]) + n[1] * (Ty - q[1]) - n[2] * q[2] * g) + n[0] * versCamera[0] + n[1] * versCamera[1] + n[2] * versCamera[2];
      if (!(vue > 1e-6)) continue; // face de dos, ou mur encore à plat
      ctx.beginPath();
      f.v.forEach((v, i) => { proj(v[0], v[1], v[2] * g); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.closePath();
      const u = normer(n), clair = Math.max(0, u[0] * LUMIERE[0] + u[1] * LUMIERE[1] + u[2] * LUMIERE[2]) * e;
      proj(o.x, o.y, o.z * g); // échelle au centre de la maison, pour les traits
      if (bien && f.mur) {
        ctx.fillStyle = teinte('#0b1423', '#22324f', clair);
        ctx.strokeStyle = ton(`rgba(235,239,245,${0.85 * e})`, attenue); ctx.lineWidth = 1.5 * k;
      } else if (bien) {
        ctx.fillStyle = ton(teinte('#402a27', '#7a4128', clair), attenue);
        ctx.strokeStyle = ton(D.bien.couleur, attenue); ctx.lineWidth = D.bien.epaisseur * k;
      } else {
        ctx.fillStyle = teinte(D.maisons.fond, f.mur ? '#22334f' : '#1e2e4a', clair);
        ctx.strokeStyle = D.maisons.couleur; ctx.lineWidth = D.maisons.epaisseur * k;
      }
      ctx.fill(); ctx.stroke();
    }
  }

  // Le lointain se fond dans la nuit : on ne voit jamais le bord du dessin.
  if (e > 0) {
    const brume = ctx.createLinearGradient(0, 0, 0, H * 0.55);
    brume.addColorStop(0, `rgba(11,20,35,${0.92 * e})`); brume.addColorStop(1, 'rgba(11,20,35,0)');
    ctx.fillStyle = brume; ctx.fillRect(0, 0, W, H * 0.55);
  }

  // L'étiquette du bien suit son toit ; elle apparaît avec le volume.
  if (repere && etiquette && e > 0) {
    const b = S.objets.find((o) => o.type === 'bien');
    proj(b.x, b.y, b.z * 2 * g);
    const y = Y - 10 * s0, l = 23 * s0;
    ctx.globalAlpha = e * etiquette.opaciteTrait; ctx.strokeStyle = ton(etiquette.trait, attenue); ctx.lineWidth = 1.2 * s0;
    ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(X, y - l); ctx.stroke();
    ctx.globalAlpha = e; ctx.fillStyle = ton(etiquette.couleur, attenue); ctx.textAlign = 'center';
    ctx.font = `${etiquette.style} ${etiquette.taille * s0}px ${etiquette.famille}`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${etiquette.espace * s0}px`;
    ctx.fillText(etiquette.texte, X, y - l - 12 * s0);
    ctx.globalAlpha = 1;
  }
}

// --- Mise en route sur la page -----------------------------------------------------

function demarrer() {
  // Le fond est une image du pied ; un calque SVG peut dessiner par-dessus le repère du bien (anneaux, onde, étiquette).
  const pied = document.querySelector('footer.pied-nuit'), image = pied?.querySelector('img.pied-fond, .pied-carte > img');
  if (!image || !('IntersectionObserver' in window) || !('ResizeObserver' in window)) return;
  const calque = image.parentElement.querySelector(':scope > svg');
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scene = null, canvas = null, ctx = null, t = calme ? 1 : 0, W = 0, H = 0, pret = null;

  const visible = (el) => !!el && getComputedStyle(el).display !== 'none';
  const options = () => {
    if (!calque) return {};
    // Le calque n'est pas filtré, le canvas l'est comme l'image : ses couleurs sont donc assombries d'autant.
    const eclat = +(getComputedStyle(canvas).filter.match(/brightness\(([\d.]+)\)/)?.[1] || 1);
    const texte = calque.querySelector('text'), trait = calque.querySelector('.trait');
    let etiquette = null;
    if (visible(texte)) {
      const st = getComputedStyle(texte);
      etiquette = { texte: texte.textContent.trim(), couleur: st.fill, style: `${st.fontStyle} ${st.fontWeight}`, taille: parseFloat(st.fontSize),
        famille: st.fontFamily, espace: parseFloat(st.letterSpacing) || 0, trait: trait ? getComputedStyle(trait).stroke : st.fill,
        opaciteTrait: trait ? +getComputedStyle(trait).opacity : 1 };
    }
    return { repere: visible(calque), attenue: 1 / eclat, etiquette };
  };
  const peindre = () => {
    if (!ctx || !W || !H) return;
    const r = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(W * r) || canvas.height !== Math.round(H * r)) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    dessiner(ctx, scene, t, W, H, options());
  };
  // Les données (67 ko) ne viennent qu'à l'approche du pied.
  const charger = () => pret ??= import('./pied-3d-donnees.js').then(({ default: donnees }) => {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d');
    if (!ctx) return false;
    scene = preparer(donnees);
    canvas.className = image.className;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = `position:absolute;inset:0;width:100%;height:100%;filter:${getComputedStyle(image).filter}`;
    canvas.style.opacity = calme ? '1' : '0';
    if (calque) { calque.style.transition = 'opacity .2s'; if (calme) calque.style.opacity = '0'; }
    image.after(canvas);
    new ResizeObserver(() => { W = image.clientWidth; H = image.clientHeight; peindre(); }).observe(image);
    return true;
  }).catch(() => false); // sans les données, l'image fixe reste

  // Jouer : de la vue du dessus à la perspective. Revenir : le pied a quitté l'écran, il repart du dessus.
  // Chaque sortie change de tour : une animation d'un tour précédent s'arrête d'elle-même.
  let attente = 0, boucle = 0, tour = 0;
  const jouer = (sien) => charger().then((ok) => {
    if (!ok || calme || sien !== tour) return;
    canvas.style.transition = 'opacity .2s'; canvas.style.opacity = '1';
    if (calque) calque.style.opacity = '0'; // le canvas redessine le repère, en volume
    let debut = null;
    const pas = (maintenant) => {
      if (sien !== tour) return;
      debut ??= maintenant;
      t = Math.min(1, (maintenant - debut) / DUREE);
      peindre();
      if (t < 1) boucle = requestAnimationFrame(pas);
    };
    boucle = requestAnimationFrame(pas);
  });
  const revenir = () => {
    tour++; clearTimeout(attente); cancelAnimationFrame(boucle);
    if (calme || t === 0) return;
    t = 0; canvas.style.opacity = '0';
    if (calque) calque.style.opacity = '';
    peindre();
  };

  new IntersectionObserver(([entree], obs) => {
    if (entree.isIntersecting) { obs.disconnect(); charger(); }
  }, { rootMargin: '0px 0px 800px 0px' }).observe(pied);
  // Le pied apparaît comme avant, vu du dessus, puis bascule ; une fois sorti de l'écran, il est prêt à rejouer.
  let arme = true;
  new IntersectionObserver(([entree]) => {
    if (!entree.isIntersecting) { arme = true; revenir(); }
    else if (arme && entree.intersectionRatio >= 0.35) { arme = false; const sien = tour; attente = setTimeout(() => jouer(sien), ATTENTE); }
  }, { threshold: [0, 0.35] }).observe(pied);
}

if (typeof document !== 'undefined') demarrer();
