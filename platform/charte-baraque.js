// Previo : animation des trois risques en fond du haut de page, et légende calée sur son déroulé.
// Déroulé de animation-trois-risques.html (en s) : sol 0 à 14, métamorphose 14 à 16,6, chaleur 16,6 à 32,6,
// eau 32,6 à 48,6, métamorphose 48,6 à 51,2. La légende change au milieu de chaque métamorphose.
{
  const scene = document.querySelector(".scene-anim");
  const lecteur = document.getElementById("lecteur");
  if (scene && lecteur) {
    const TOTAL = 51.2;
    const LEG = [{ debut: -1.3, d: 16.6 }, { debut: 15.3, d: 17.3 }, { debut: 32.6, d: 17.3 }];
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const items = [...lecteur.querySelectorAll(".scene")];
    const barres = items.map((li) => li.querySelector(".barre"));
    const btnPause = document.getElementById("pause");
    const icone = document.getElementById("icone");
    if (calme) lecteur.classList.add("calme");

    let cadre = null, debut = null, tFige = 0, enPause = false, figeeParRechargement = false, actif = -1;

    function charger(extra) {
      const f = document.createElement("iframe");
      f.title = "La maison et ses trois risques : le sol, la chaleur, l’humidité";
      f.tabIndex = -1;
      // « version » change à chaque nouvelle animation : le navigateur ne garde pas l'ancienne en cache
      f.src = "animation-trois-risques.html?version=36&fond=transparent&theme=nuit" + (extra || "");
      // à chaque chargement (y compris le rechargement automatique après un déploiement), le déroulé repart de zéro
      f.addEventListener("load", () => {
        if (cadre !== f) return;
        for (const vieux of scene.querySelectorAll("iframe")) if (vieux !== f) vieux.remove();
        debut = performance.now();
      });
      cadre = f;
      scene.appendChild(f);
    }

    function legende(T) {
      let k = 0, u = 0;
      LEG.forEach((l, i) => { const x = (((T - l.debut) % TOTAL) + TOTAL) % TOTAL; if (x < l.d) { k = i; u = x / l.d; } });
      if (k !== actif) {
        items.forEach((li, i) => { li.classList.toggle("actif", i === k); if (i === k) li.setAttribute("aria-current", "true"); else li.removeAttribute("aria-current"); });
        actif = k;
      }
      barres[k].style.transform = `scaleX(${u.toFixed(4)})`;
    }
    const temps = (now) => (debut === null ? 0 : ((now - debut) / 1000) % TOTAL);
    function boucle(now) {
      if (!enPause) legende(temps(now));
      requestAnimationFrame(boucle);
    }

    // pause : clic sur la toile de l'animation ; si le navigateur refuse l'accès au cadre, image fixe
    function basculerToile() {
      try { cadre.contentDocument.querySelector("canvas").click(); return true; } catch (e) { return false; }
    }
    function afficherPause() {
      btnPause.setAttribute("aria-pressed", String(enPause));
      btnPause.setAttribute("aria-label", enPause ? "Relancer l’animation" : "Mettre l’animation en pause");
      icone.setAttribute("d", enPause ? "M5 3l10 6-10 6z" : "M4 3h3v12H4zM11 3h3v12h-3z");
    }
    btnPause.addEventListener("click", () => {
      enPause = !enPause;
      if (enPause) {
        tFige = temps(performance.now());
        if (!basculerToile()) { figeeParRechargement = true; charger("&pause=1"); legende(7); }
      } else if (figeeParRechargement) {
        figeeParRechargement = false; debut = null; charger();
      } else {
        basculerToile();
        debut = performance.now() - tFige * 1000;
      }
      afficherPause();
    });

    charger();
    if (calme) legende(7); else requestAnimationFrame(boucle);
  }
}
