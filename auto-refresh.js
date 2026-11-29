/*
 * Rafraîchissement automatique des pages du site.
 *
 * Toutes les 20 secondes, et à chaque retour sur l'onglet, la page demande au
 * serveur la date de sa dernière publication (en-tête Last-Modified). Si elle
 * est plus récente que la version affichée, la page se recharge toute seule,
 * en gardant l'onglet, la position de lecture et les blocs dépliés.
 *
 * GitHub Pages sert les pages à travers un cache qui peut garder l'ancienne
 * version jusqu'à 10 minutes. La vérification et le rechargement passent donc
 * par une adresse unique (?v=…), que le cache ne connaît pas encore.
 *
 * À inclure dans chaque page publiée, juste avant </body> :
 *   <script src="../auto-refresh.js" defer></script>   (adapter le chemin)
 */
(function () {
  if (!/^https?:$/.test(location.protocol)) return; // rien à faire en file://

  var PERIODE = 20000;
  var CLE = 'murmur-auto-refresh';
  var chargee = Date.parse(document.lastModified) || Date.now();
  var enCours = false;

  function lire() {
    try { return JSON.parse(sessionStorage.getItem(CLE)) || {}; } catch (e) { return {}; }
  }
  function ecrire(etat) {
    try { sessionStorage.setItem(CLE, JSON.stringify(etat)); } catch (e) {}
  }

  // Retire le ?v=… laissé par un rechargement automatique, sans recharger.
  function nettoyerAdresse() {
    if (!/[?&]v=\d+/.test(location.search) || !history.replaceState) return;
    var reste = location.search.replace(/([?&])v=\d+&?/, '$1').replace(/[?&]$/, '');
    history.replaceState(null, '', location.pathname + reste + location.hash);
  }

  // Après un rechargement automatique : revenir là où on lisait.
  function restaurer() {
    var etat = lire();
    if (etat.chemin !== location.pathname || typeof etat.y !== 'number') return;
    (etat.ouverts || []).forEach(function (id) {
      var d = document.getElementById(id);
      if (d && 'open' in d) d.open = true;
    });
    var y = etat.y;
    requestAnimationFrame(function () { window.scrollTo(0, y); });
    ecrire({ version: etat.version }); // on garde la version, pas la position
  }

  function verifier() {
    if (document.hidden || enCours) return;
    enCours = true;
    fetch(location.pathname + '?v=' + Date.now(), { method: 'HEAD', cache: 'no-store' })
      .then(function (r) {
        var publiee = r.ok ? Date.parse(r.headers.get('last-modified') || '') : NaN;
        if (!publiee || publiee <= chargee + 1500) return;
        if (document.querySelector('dialog[open]')) return; // une saisie y est peut-être en cours : au prochain passage
        // Garde-fou : une seule tentative par version, pour ne jamais boucler.
        if (lire().version === publiee) return;
        var ouverts = [].slice.call(document.querySelectorAll('details[open][id]'))
          .map(function (d) { return d.id; });
        ecrire({ version: publiee, chemin: location.pathname, y: window.scrollY, ouverts: ouverts });
        location.replace(location.pathname + '?v=' + publiee + location.hash);
      })
      .catch(function () {})
      .then(function () { enCours = false; });
  }

  nettoyerAdresse();
  if (document.readyState === 'complete') restaurer();
  else window.addEventListener('load', restaurer);

  setInterval(verifier, PERIODE);
  document.addEventListener('visibilitychange', verifier);
  window.addEventListener('focus', verifier);
})();
