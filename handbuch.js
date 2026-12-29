// ── STORAGE WRAPPER (localStorage mit In-Memory Fallback) ──
const _store = (() => {
  const mem = {};
  let _ls = null;
  function ls() {
    if (_ls !== null) return _ls;
    try {
      localStorage.setItem('__test__', '1');
      localStorage.removeItem('__test__');
      _ls = localStorage;
    } catch(e) { _ls = false; }
    return _ls;
  }
  return {
    getItem(k) { const s=ls(); return s ? s.getItem(k) : (k in mem ? mem[k] : null); },
    setItem(k,v) { const s=ls(); if(s) s.setItem(k,v); else mem[k]=v; },
    removeItem(k) { const s=ls(); if(s) s.removeItem(k); else delete mem[k]; },
    get length() { const s=ls(); return s ? s.length : Object.keys(mem).length; },
    key(i) { const s=ls(); return s ? s.key(i) : Object.keys(mem)[i]; }
  };
})();

// Theme: default light, saved preference wins
(function(){
  var s=null;
  try{s=localStorage.getItem('theme');}catch(e){}
  if(s==='dark'){
    document.body.classList.remove('light-mode');
  } else {
    document.body.classList.add('light-mode');
  }
  document.documentElement.classList.remove('force-dark');
})();

// ── PRINT ──
function doPrint() {
  const main = document.getElementById('main');
  const sidebar = document.getElementById('sidebar');
  const btn = document.getElementById('print-btn');

  // Save state
  const savedBody = { overflow: document.body.style.overflow, display: document.body.style.display, height: document.body.style.height };
  const savedMain = { overflow: main.style.overflow, height: main.style.height, marginLeft: main.style.marginLeft };

  function beforePrint() {
    document.body.style.cssText += ';overflow:visible!important;display:block!important;height:auto!important';
    main.style.cssText += ';overflow:visible!important;height:auto!important;margin-left:0!important';
    if (sidebar) sidebar.style.setProperty('display', 'none', 'important');
    if (btn) btn.style.setProperty('display', 'none', 'important');
  }

  function afterPrint() {
    document.body.style.overflow = savedBody.overflow;
    document.body.style.display = savedBody.display;
    document.body.style.height = savedBody.height;
    main.style.overflow = savedMain.overflow;
    main.style.height = savedMain.height;
    main.style.marginLeft = savedMain.marginLeft;
    if (sidebar) sidebar.style.removeProperty('display');
    if (btn) btn.style.removeProperty('display');
    window.removeEventListener('afterprint', afterPrint);
  }

  window.addEventListener('afterprint', afterPrint);
  beforePrint();
  setTimeout(() => window.print(), 150);
}

// ── NAVIGATION ──
function toggleInhalt(id) {
  const group = document.getElementById(id);
  if (!group) return;
  const offen = group.classList.toggle('open');
  const kopf = group.querySelector('.inhalt-group-header');
  if (kopf) kopf.setAttribute('aria-expanded', String(offen));
}
document.querySelectorAll('.inhalt-group-header').forEach(h => {
  h.tabIndex = 0; h.setAttribute('role', 'button');
  h.setAttribute('aria-expanded', String(h.parentElement.classList.contains('open')));
  h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); h.click(); } });
});

// Nur eine Gruppe offen halten: die des aktuellen Kapitels (null = alle zu)
function _navOnlyGroup(groupId) {
  try {
    document.querySelectorAll('#sidebar .nav-group[id^="ng-"]').forEach(function (g) {
      var open = g.id === groupId;
      g.classList.toggle('open', open);
      var h = g.querySelector('.nav-group-header');
      if (h) h.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  } catch (e) {}
}
function toggleGroup(id) {
  const group = document.getElementById(id);
  if (!group) return;
  group.classList.toggle('open');
  // Accessibility: aria-expanded auf dem Header aktualisieren
  const header = group.querySelector('.nav-group-header');
  if (header) {
    header.setAttribute('aria-expanded', group.classList.contains('open') ? 'true' : 'false');
  }
}

// Initial: Aria-Status auf alle nav-group-header setzen
(function _initNavGroupAria(){
  document.querySelectorAll('.nav-group').forEach(function(g){
    const header = g.querySelector('.nav-group-header');
    if (!header) return;
    header.setAttribute('role', 'button');
    header.setAttribute('tabindex', '0');
    header.setAttribute('aria-controls', g.id + '-body');
    header.setAttribute('aria-expanded', g.classList.contains('open') ? 'true' : 'false');
    // Body kriegt eine ID die das Header referenziert
    const body = g.querySelector('.nav-group-body');
    if (body && !body.id) body.id = g.id + '-body';
    // Keyboard: Enter und Space sollen toggleGroup auslösen
    header.addEventListener('keydown', function(e){
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleGroup(g.id);
      }
    });
  });
})();


// ── ACTIVE NAV ON SCROLL ──

const _navGroupMap = {
    'abc-schutz': 'ng-l3c2',
    'alleinstehende-krise': 'ng-l3c2',
'gasausfall-szenario': 'ng-l3c1',
    'lieferketten-ausfall': 'ng-l3c1',
    'behinderung-krise': 'ng-l3c2',
    'medizintechnik-strom': 'ng-l3c2',
    'senioren-krise': 'ng-l3c2',
    'recovery-nachkrise': 'ng-l3c2',
    'haustier-krise': 'ng-l3c2',
    'solarsturm-szenario': 'ng-l3c1',
    'anbau-konservierung': 'ng-l3b',
    'ausruestungspflege': 'ng-alltag',
    'bartering': 'ng-alltag',
    'blackout-matrix': 'ng-l3c1',
    'blackout-stufenplan': 'ng-l3c1',
    'brand-notfall': 'ng-alltag',
    'budget-krisenvorsorge': 'ng-zusatz2',
    'versicherungen-krise': 'ng-zusatz2',
    'vorsorgevollmacht': 'ng-zusatz2',
    'standard-rucksack': 'ng-l1',
    'bug-out-bag': 'ng-l1',
    'chest-pack': 'ng-l1',
    'cyberangriff': 'ng-l3c1',
    'dach-besonderheiten': 'ng-zusatz2',
    'desinformation-krise': 'ng-zusatz2',
    'digitale-vorbereitung': 'ng-l2',
    'drohnen-schutz': 'ng-l3c1',
    'einkaufsliste': 'ng-l1b',
    'energie-strom': 'ng-l2',
    'epidemiologie-krise': 'ng-l3c2',
    'ernaehrungs-biochemie': 'ng-zusatz1',
    'essensplan': 'ng-l1b',
    'fahrzeug-krise': 'ng-l3a',
    'familiennotfallplan': 'ng-l3c2',
    'feldkueche': 'ng-l1b',
    'feuer-bedingungen': 'ng-l3b',
    'finanzen-dokumente': 'ng-l2',
    'finanzkrise': 'ng-l2',
    'fluessigkeiten-bob': 'ng-l1',
    'freie-waffen': 'ng-l3a',
    'gasaustritt': 'ng-alltag',
    'gefahrenerkennung': 'ng-zusatz2',
    'haushalts-ressourcen': 'ng-l2',
    'heizung-waerme': 'ng-l3b',
    'hitzewelle': 'ng-l3c2',
    'waldbrand-starkregen': 'ng-l3c2',
    'hygiene-sanitaer': 'ng-l2',
    'infrastruktur-karte': 'ng-zusatz2',
    'jagd-nahrung': 'ng-l3b',
    'druckluftwaffen-pcp': 'ng-l3b',
    'kinder-krise': 'ng-alltag',
    'kleidung-ausruestung': 'ng-l1',
    'koerperliche-fitness': 'ng-zusatz1',
    'kommunikation-krise': 'ng-l2',
    'krieg-unruhen': 'ng-l3c2',
    'unruhen-ausschreitungen': 'ng-l3c2',
    'krisenkueche': 'ng-alltag',
    'langzeitlager': 'ng-l3b',
    'medikamente-vorrat': 'ng-l2',
    'medizin-erstehilfe': 'ng-l2',
    'medizin-ohne-arzt': 'ng-l2',
    'mental-staerke': 'ng-zusatz1',
    'mietrecht-krise': 'ng-zusatz2',
    'arbeit-krise': 'ng-zusatz2',
    'mobilitaet-krise': 'ng-l3a',
    'nahrung-konzept': 'ng-l1b',
    'nahrung-lagerung': 'ng-l1b',
    'nahrung-naehrstoffe': 'ng-l1b',
    'naturgefahren': 'ng-l3c2',
    'navigation-krise': 'ng-l2',
    'offline-bibliothek': 'ng-zusatz1',
    'pandemie-biobedrohung': 'ng-l3c2',
    'quellen': 'ng-anhang',
    'recht-krisenfall': 'ng-l3c2',
    'reparieren-krise': 'ng-zusatz1',
    'saisonale-anpassung': 'ng-l3b',
    'sanitaer-notfall': 'ng-alltag',
    'schlaf-krise': 'ng-zusatz1',
    'selbstverteidigung': 'ng-l3a',
    'shelter-evakuierung': 'ng-l3a',
    'extremwetter-unterwegs': 'ng-l3a',
    'shops': 'ng-anhang',
    'sicherheit-lager': 'ng-l3a',
    'signalisierung': 'ng-l3b',
    'soziales-netzwerk': 'ng-l2',
    'staat-planung': 'ng-zusatz2',
    'szenarien': 'ng-zusatz2',
    'tarp-aufbau': 'ng-l3b',
    'technik-field': 'ng-l2',
    'tiere-fruehwarnung': 'ng-l3b',
    'tools-hacks': 'ng-l1',
    'typische-fehler': 'ng-zusatz2',
    'probelauf-ueben': 'ng-zusatz2',
    'urban-mietwohnung': 'ng-l3a',
    'urban-wohnen': 'ng-l3a',
    'warnmeldungen': 'ng-zusatz2',
    'wasservorrat': 'ng-l3a',
    'werkzeug-zuhause': 'ng-l3a',
    'wildnis-bushcraft': 'ng-l3b',
    'wohnung-absichern': 'ng-l3a',
  };

const _allSections = Array.from(document.querySelectorAll('section[id]'));
let _activeNavId = null;
let _scrollTicking = false;

function _updateActiveNav() {
  var scrollY = window.scrollY;
  var vh = window.innerHeight;
  var docH = document.documentElement.scrollHeight;
  var atBottom = scrollY + vh >= docH - 40;
  var skip = ['cover','inhalt','changelog','checklist','shops','quellen'];
  var trigger = Math.min(120, vh * 0.35);

  var best = null;
  var bestScore = -1;

  if (atBottom) {
    for (var i = _allSections.length - 1; i >= 0; i--) {
      if (skip.indexOf(_allSections[i].id) === -1) { best = _allSections[i]; break; }
    }
  } else {
    for (var j = 0; j < _allSections.length; j++) {
      var sec = _allSections[j];
      if (skip.indexOf(sec.id) !== -1) continue;
      var rect = sec.getBoundingClientRect();
      if (rect.top > vh) break;
      if (rect.bottom < 0) continue;
      var visTop = Math.max(rect.top, 0);
      var visBot = Math.min(rect.bottom, vh * 0.67);
      var score = Math.max(0, visBot - visTop);
      if (rect.top <= 0) score += Math.min(Math.abs(rect.top) * 0.1, 40); // gedeckelt, sonst gewinnt ein langes Vorkapitel nach einem Sprung
      if (score > bestScore) { bestScore = score; best = sec; }
    }
    if (!best) {
      for (var k = 0; k < _allSections.length; k++) {
        if (skip.indexOf(_allSections[k].id) === -1 && _allSections[k].getBoundingClientRect().bottom > 0) {
          best = _allSections[k]; break;
        }
      }
    }
  }

  // Solange die Startseite den Bildschirm füllt, ist sie markiert und nicht das erste Kapitel darunter
  var start = document.getElementById('cover');
  if (start && start.getBoundingClientRect().bottom > vh * 0.5) best = start;
  if (!best) return;
  var id = best.id;
  if (id === _activeNavId) return;
  _activeNavId = id;
  if (typeof _mbarSetTitle === 'function' && !window.__mbarCover) _mbarSetTitle(id);

  // Gruppe öffnen -- Sidebar ist position:fixed, kein Seitenreflow
  var groupId = _navGroupMap[id];
  if (groupId) {
    var grp = document.getElementById(groupId);
    if (grp && !grp.classList.contains('open')) _navOnlyGroup(groupId);
  }

  // Nav-Link markieren
  document.querySelectorAll('.nav-link').forEach(function(l) { l.classList.remove('active'); });
  var link = document.querySelector('.nav-link[data-id="' + id + '"]') ||
             document.querySelector('.nav-link[href="#' + id + '"]');
  if (link) {
    link.classList.add('active');
    // Sidebar-Scroll: NUR sidebar.scrollTop, KEIN scrollIntoView (das scrollt die ganze Seite)
    var sidebar = document.getElementById('sidebar');
    if (sidebar) {
      var lr = link.getBoundingClientRect();
      var sr = sidebar.getBoundingClientRect();
      if (id === 'cover') sidebar.scrollTop = 0;
      else if (lr.top < sr.top + 60 || lr.bottom > sr.bottom - 60) {
        sidebar.scrollTop = sidebar.scrollTop + lr.top - sr.top - (sidebar.clientHeight / 2);
      }
    }
  }
}

// Ausweichsuche (übernommen aus dem früheren Krisenberater): Fragen auf das stärkste Stichwort
// zurückführen und Alltagswörter über Synonyme auf Handbuchbegriffe abbilden.
var _SEARCH_STOP = new Set("der die das den dem des ein eine einer eines einem einen und oder aber auch als am an auf aus bei bin bis bist da damit dann für hab habe haben hat hatte hier ich ihr im in ist ja kann kein keine man mit nach nicht noch nun nur ob oder sein sind so um uns unter vom von vor war was wenn wer wie wird wir wo zu zum zur über wegen muss soll sollte könnte welche welcher mich mir mein meine viel viele vielen brauche braucht brauchen brauch mache machen macht tun tue gibt geht gehen lange genug wann eigentlich etwas alles sich mehr sollen werden wird worden sind sei wieviel wirklich denn mal bitte diese dieser dieses jetzt".split(" "));
var _SEARCH_SYN = {
  klo:["toilette","sanitär"],wc:["toilette","sanitär"],toilette:["sanitär","hygiene"],toilettenpapier:["hygiene","sanitär"],klopapier:["hygiene","sanitär"],duschen:["hygiene","sanitär"],waschen:["hygiene"],handy:["mobilfunk","kommunikation","powerbank"],telefon:["kommunikation","mobilfunk"],internet:["kommunikation","offline"],radio:["kurbelradio","kommunikation"],licht:["taschenlampe","kerzen"],lampe:["taschenlampe","stirnlampe"],auto:["fahrzeug","tanken"],benzin:["tanken","treibstoff"],kochen:["kocher","feldküche"],frieren:["heizung","wärme"],kalt:["heizung","wärme"],gas:["gasausfall","gasaustritt"],oma:["senioren"],opa:["senioren"],rentner:["senioren"],pillen:["medikamente"],tabletten:["medikamente"],bluten:["blutung"],blutet:["blutung"],
  vollmacht:["vorsorgevollmacht","patientenverfügung","betreuung"],patientenverfügung:["vorsorgevollmacht","vollmacht"],notar:["vorsorgevollmacht","vollmacht"],betrug:["phishing","betrug","enkeltrick"],hitzschlag:["hitzewelle","hitze"],
  hochwasser:["naturgefahren","flut","überschwemmung","starkregen"],flut:["naturgefahren","hochwasser","überschwemmung"],
  stromausfall:["blackout","strom","energie"],blackout:["stromausfall","strom","energie"],
  erdbeben:["naturgefahren"],sturm:["naturgefahren","extremwetter"],atomar:["abc","strahlung","nuklear"],
  strahlung:["abc","nuklear","jod"],krieg:["krieg","zivilschutz","bunker"],angriff:["krieg","cyber"],
  krank:["medizin","hilfe","gesundheit"],verletzt:["hilfe","medizin"],kälte:["heizung","wärme","hitze"],
  heizen:["heizung","wärme"],essen:["nahrung","vorrat","lebensmittel"],trinken:["wasser","wasservorrat"],
  geld:["finanzen","bargeld"],kind:["kinder","familie"],baby:["kinder","familie"],
  hund:["haustier","tiere"],katze:["haustier","tiere"],flucht:["evakuierung","shelter"],krawall:["unruhen","ausschreitungen"],krawalle:["unruhen","ausschreitungen"],krawallen:["unruhen","ausschreitungen"],ausschreitung:["unruhen","ausschreitungen"],unruhe:["unruhen","ausschreitungen"],proteste:["unruhen","ausschreitungen"],protesten:["unruhen","ausschreitungen"],demonstrationen:["unruhen","ausschreitungen"],randalierer:["unruhen","ausschreitungen"],aufstand:["unruhen","ausschreitungen"],randale:["unruhen","ausschreitungen"],ausschreitungen:["unruhen"],protest:["unruhen","ausschreitungen"],demonstration:["unruhen","ausschreitungen"],demo:["unruhen","ausschreitungen"],pfefferspray:["unruhen","reizgas"],tränengas:["unruhen","reizgas"],gedränge:["unruhen","menge"],massenpanik:["unruhen","menge"],luftgewehr:["druckluftwaffen","pcp"],luftdruckwaffe:["druckluftwaffen","pcp"],luftdruckwaffen:["druckluftwaffen","pcp"],druckluft:["druckluftwaffen","pcp"],pcp:["druckluftwaffen"],airgun:["druckluftwaffen","pcp"],diabolo:["druckluftwaffen","geschosse"],diabolos:["druckluftwaffen","geschosse"],joule:["druckluftwaffen","pcp"],luftpistole:["druckluftwaffen","pcp"],notfallrucksack:["standard","rucksack"],notgepäck:["standard","rucksack"],kaufliste:["standard","rucksack"],packliste:["standard","rucksack"],equipment:["standard","rucksack","ausrüstung"],anfänger:["standard","rucksack"],einsteiger:["standard","rucksack"],gehalt:["arbeitsrecht","betriebsrisiko","lohn"],lohn:["arbeitsrecht","betriebsrisiko"],arbeit:["arbeitsrecht","wegerisiko"],arbeitgeber:["arbeitsrecht","betriebsrisiko"],chef:["arbeitsrecht","arbeitgeber"],job:["arbeitsrecht","wegerisiko"],betrieb:["arbeitsrecht","betriebsrisiko"],übe:["probelauf","üben"],üben:["probelauf"],übung:["probelauf","üben"],testen:["probelauf","üben"],heimbeatmung:["medizintechnik","stromabhängige"],beatmung:["medizintechnik","heimbeatmung"],beatmungsgerät:["medizintechnik","heimbeatmung"],dialyse:["medizintechnik","stromabhängige"],sauerstoffkonzentrator:["medizintechnik","stromabhängige"],sauerstoffgerät:["medizintechnik","stromabhängige"],versicherung:["versicherungen","elementarschutz"],elementarschadenversicherung:["versicherungen","elementarschutz"],hausratversicherung:["versicherungen","elementarschutz"],waldbrände:["waldbrand"],sturzflut:["starkregen","waldbrand"],evakuieren:["evakuierung","shelter","flucht"]
};
// ── SUCHE: alle Wörter zählen gemeinsam, Wortanfänge zuerst, kleine Tippfehler werden verziehen ──
var _suchIndex = null, _suchWoerter = null;
function _suchBauen() {
  if (_suchIndex) return _suchIndex;
  _suchIndex = [];
  document.querySelectorAll('section[id]').forEach(function (sec) {
    if (sec.id === 'cover' || sec.id === 'inhalt') return;
    var h = sec.querySelector('.section-banner-title') || sec.querySelector('h2') || sec.querySelector('h3');
    var title = h ? _titelText(h) : sec.id;
    var nl = document.querySelector('#sidebar .nav-link[data-id="' + sec.id + '"]');
    var label = nl ? nl.textContent.trim() : title, text = '', kopf = '';
    sec.querySelectorAll('.body-text, .bullet-item, .eh-sofort li, .eh-sofort h4, td, th, .info-box, .tip-box, .warn-box, .warning-box, .subsection').forEach(function (el) {
      if (el.closest('.no-search')) return; // Änderungsprotokoll nicht durchsuchen
      text += ' ' + el.textContent;
      if (el.classList.contains('subsection')) kopf += ' ' + el.textContent;
    });
    text = text.replace(/\s+/g, ' ');
    _suchIndex.push({ id: sec.id, label: label, text: text, klein: text.toLowerCase(), kopf: kopf.toLowerCase(), titel: (title + ' ' + label + ' ' + sec.id.replace(/-/g, ' ')).toLowerCase() });
  });
  return _suchIndex;
}
// Zählt Fundstellen: [am Wortanfang, irgendwo im Wort]
function _suchZahl(t, w) {
  var a = 0, n = 0, p = t.indexOf(w);
  while (p !== -1 && n < 60) { n++; if (p === 0 || !/[a-zäöüß0-9]/.test(t[p - 1])) a++; p = t.indexOf(w, p + w.length); }
  return [a, n];
}
// Abstand zweier Wörter in Tippfehlern (vertauschte Nachbarn zählen als einer)
function _tippAbstand(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return 9;
  var v2 = [], v1 = [], v = [], i, j;
  for (j = 0; j <= b.length; j++) v1[j] = j;
  for (i = 1; i <= a.length; i++) {
    v = [i]; var min = i;
    for (j = 1; j <= b.length; j++) {
      var g = a[i - 1] === b[j - 1] ? 0 : 1;
      v[j] = Math.min(v1[j] + 1, v[j - 1] + 1, v1[j - 1] + g);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v[j] = Math.min(v[j], v2[j - 2] + 1);
      if (v[j] < min) min = v[j];
    }
    if (min > max) return 9;
    v2 = v1; v1 = v;
  }
  return v1[b.length];
}
function _suchKorrektur(w) {
  if (w.length < 4) return '';
  if (!_suchWoerter) {
    _suchWoerter = new Map();
    _suchBauen().forEach(function (s) { (s.titel + ' ' + s.klein).split(/[^a-zäöüß]+/).forEach(function (x) { if (x.length > 3) _suchWoerter.set(x, (_suchWoerter.get(x) || 0) + 1); }); });
    Object.keys(_SEARCH_SYN).forEach(function (x) { if (!_suchWoerter.has(x)) _suchWoerter.set(x, 1); });
  }
  var max = w.length > 7 ? 2 : 1, best = '', bw = 0;
  _suchWoerter.forEach(function (n, x) {
    var d = _tippAbstand(w, x, max); if (d > max) return;
    var g = (3 - d) * 1000 + Math.min(n, 900) + (x[0] === w[0] ? 500 : 0);
    if (g > bw) { bw = g; best = x; }
  });
  return best;
}
function _suchFormen(w) {
  var f = [[w, 1]];
  if (w.length > 5 && /(en|er|e|n|s)$/.test(w)) f.push([w.replace(/(en|er|e|n|s)$/, ''), 0.8]);
  (_SEARCH_SYN[w] || []).forEach(function (x, i) { f.push([x, Math.max(0.6, 0.95 - i * 0.15)]); });
  return f;
}
function _suche(raw) {
  var q = raw.toLowerCase().replace(/\s+/g, ' ').trim(), idx = _suchBauen();
  var alle = q.split(/[^a-zäöüß0-9]+/).filter(Boolean);
  var woerter = alle.filter(function (w) { return w.length > 1 && !_SEARCH_STOP.has(w); });
  if (!woerter.length) woerter = alle.slice(0, 3);
  woerter = woerter.filter(function (w, i) { return woerter.indexOf(w) === i; }).slice(0, 8);
  var korrigiert = false;
  woerter = woerter.map(function (w) {
    if (_SEARCH_SYN[w] || idx.some(function (s) { return s.klein.indexOf(w) !== -1 || s.titel.indexOf(w) !== -1; })) return w;
    var k = _suchKorrektur(w); if (k) korrigiert = true;
    return k || w;
  });
  var formen = woerter.map(_suchFormen), treffer = [];
  idx.forEach(function (s) {
    var punkte = 0, passt = 0, imTitel = false, marken = [], n = 0;
    formen.forEach(function (fs) {
      var best = 0, marke = '', zahl = 0;
      fs.forEach(function (f) {
        var w = f[0], p = 0, t = _suchZahl(s.titel, w);
        if (t[0]) p = 100; else if (t[1]) p = w.length > 2 ? 60 : 0;
        if (p) imTitel = true;
        if (w.length > 2) {
          var k = _suchZahl(s.kopf, w), x = _suchZahl(s.klein, w);
          if (k[0]) p += 25;
          p += x[0] ? 10 + Math.min(x[0], 25) : x[1] ? 3 : 0;
          if (x[1] && (!marke || p * f[1] > best)) { marke = w; zahl = x[0] || x[1]; }
        }
        if (p * f[1] > best) best = p * f[1];
      });
      if (best) { passt++; punkte += best; n += zahl; if (marke) marken.push(marke); }
    });
    if (!passt) return;
    if (alle.length > 1 && s.klein.indexOf(q) !== -1) punkte += 60;
    if (alle.length > 1 && s.titel.indexOf(q) !== -1) punkte += 150;
    if (alle.length > 1 && s.label.toLowerCase().indexOf(q) !== -1) punkte += 80;
    treffer.push({ id: s.id, label: s.label, s: s, count: n, marken: marken, titel: imTitel, score: punkte + 80 * (passt - 1) });
  });
  treffer.sort(function (a, b) { return b.score - a.score; });
  return { woerter: woerter, korrigiert: korrigiert, treffer: treffer };
}
// Textstelle, an der die meisten gesuchten Wörter beisammen stehen
function _suchStelle(s, marken) {
  var best = -1, bw = 0;
  marken.forEach(function (m) {
    var p = s.klein.indexOf(m), n = 0;
    while (p !== -1 && n++ < 60) {
      var um = s.klein.substring(Math.max(0, p - 60), p + 90), w = 0;
      marken.forEach(function (x) { if (um.indexOf(x) !== -1) w += 10; });
      if (p === 0 || !/[a-zäöüß0-9]/.test(s.klein[p - 1])) w += 3;
      if (w > bw) { bw = w; best = p; }
      p = s.klein.indexOf(m, p + m.length);
    }
  });
  if (best < 0) return '';
  var a = Math.max(0, best - 25), z = Math.min(s.text.length, best + 85);
  return (a > 0 ? '...' : '') + s.text.substring(a, z).trim() + '...';
}

function navSearch(val) {
  var inputEl = document.getElementById('nav-search');
  var res = document.getElementById('nav-search-results');
  if (!res) return;
  var raw = (val !== undefined ? val : (inputEl ? inputEl.value : '')).trim();
  if (!raw) { res.innerHTML = ''; res.classList.remove('active'); return; }
  var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var e = _suche(raw);
  if (!e.treffer.length) {
    res.innerHTML = '<div style="padding:8px 14px;color:var(--text3);font-size:12px;">Keine Treffer im Handbuch. Besser klappt ein einzelnes Stichwort, etwa „Wasser“ oder „Stromausfall“.</div>';
    res.classList.add('active');
    return;
  }
  function marke(t, w, staerke) {
    if (!w.length) return esc(t);
    var re = new RegExp('(' + w.map(function (x) { return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + ')', 'gi');
    return t.split(re).map(function (x, i) {
      return i % 2 ? '<mark style="background:rgba(200,146,10,' + staerke + ');color:inherit;border-radius:2px;padding:0 1px;">' + esc(x) + '</mark>' : esc(x);
    }).join('');
  }
  function zeile(r, mitText) {
    var w = r.marken.length ? r.marken : e.woerter;
    return '<a class="search-result-item nav-search-hit" data-target="' + r.id + '"' + (mitText ? ' data-q="' + esc(w.join('|')) + '"' : '') + ' href="#' + r.id + '">'
      + '<span class="search-result-title">' + marke(r.label, w, 0.4)
      + (mitText ? ' <span style="color:var(--text3);font-size:11px;">(' + r.count + 'x)</span>' : '') + '</span>'
      + (mitText ? '<span class="search-result-snippet">' + marke(_suchStelle(r.s, r.marken), w, 0.25) + '</span>' : '') + '</a>';
  }
  var titel = e.treffer.filter(function (r) { return r.titel; }).slice(0, 6);
  var text = e.treffer.filter(function (r) { return !r.titel && r.marken.length; }).slice(0, 4);
  var html = e.korrigiert ? '<div style="padding:8px 14px;color:var(--text2);font-size:12px;">Ergebnisse für „' + esc(e.woerter.join(' ')) + '“:</div>' : '';
  if (titel.length) html += '<div style="padding:6px 14px 3px;font-size:11px;letter-spacing:1px;color:var(--amber);font-weight:700;text-transform:uppercase;opacity:0.9;">▸ Kapitel</div>' + titel.map(function (r) { return zeile(r, false); }).join('');
  if (text.length) html += '<div style="padding:6px 14px 3px;font-size:11px;letter-spacing:1px;color:var(--text2);font-weight:700;text-transform:uppercase;border-top:1px solid var(--border);margin-top:6px;opacity:0.8;">Auch erwähnt in</div>' + text.map(function (r) { return zeile(r, true); }).join('');
  res.innerHTML = html;
  res.classList.add('active');
  var sb = document.getElementById('sidebar'); if (sb && document.activeElement === inputEl) sb.scrollTop = 0;

  res.querySelectorAll('.nav-search-hit').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var sbx = document.getElementById('sidebar'); if (sbx && window.innerWidth <= 1024) sbx.classList.remove('open');
      searchGo(this.dataset.target, this.dataset.q);
      res.classList.remove('active');
      if (inputEl) inputEl.value = '';
    });
  });
}

function openGroupForSection(sectionId) {
  const map = {
    'abc-schutz': 'ng-l3c2',
    'alleinstehende-krise': 'ng-l3c2',
'gasausfall-szenario': 'ng-l3c1',
    'lieferketten-ausfall': 'ng-l3c1',
    'behinderung-krise': 'ng-l3c2',
    'medizintechnik-strom': 'ng-l3c2',
    'senioren-krise': 'ng-l3c2',
    'recovery-nachkrise': 'ng-l3c2',
    'haustier-krise': 'ng-l3c2',
    'solarsturm-szenario': 'ng-l3c1',
    'anbau-konservierung': 'ng-l3b',
    'ausruestungspflege': 'ng-alltag',
    'bartering': 'ng-alltag',
    'blackout-matrix': 'ng-l3c1',
    'blackout-stufenplan': 'ng-l3c1',
    'brand-notfall': 'ng-alltag',
    'budget-krisenvorsorge': 'ng-zusatz2',
    'versicherungen-krise': 'ng-zusatz2',
    'vorsorgevollmacht': 'ng-zusatz2',
    'standard-rucksack': 'ng-l1',
    'bug-out-bag': 'ng-l1',
    'chest-pack': 'ng-l1',
    'cyberangriff': 'ng-l3c1',
    'dach-besonderheiten': 'ng-zusatz2',
    'desinformation-krise': 'ng-zusatz2',
    'digitale-vorbereitung': 'ng-l2',
    'drohnen-schutz': 'ng-l3c1',
    'einkaufsliste': 'ng-l1b',
    'energie-strom': 'ng-l2',
    'epidemiologie-krise': 'ng-l3c2',
    'ernaehrungs-biochemie': 'ng-zusatz1',
    'essensplan': 'ng-l1b',
    'fahrzeug-krise': 'ng-l3a',
    'familiennotfallplan': 'ng-l3c2',
    'feldkueche': 'ng-l1b',
    'feuer-bedingungen': 'ng-l3b',
    'finanzen-dokumente': 'ng-l2',
    'finanzkrise': 'ng-l2',
    'fluessigkeiten-bob': 'ng-l1',
    'freie-waffen': 'ng-l3a',
    'gasaustritt': 'ng-alltag',
    'gefahrenerkennung': 'ng-zusatz2',
    'haushalts-ressourcen': 'ng-l2',
    'heizung-waerme': 'ng-l3b',
    'hitzewelle': 'ng-l3c2',
    'waldbrand-starkregen': 'ng-l3c2',
    'hygiene-sanitaer': 'ng-l2',
    'infrastruktur-karte': 'ng-zusatz2',
    'jagd-nahrung': 'ng-l3b',
    'druckluftwaffen-pcp': 'ng-l3b',
    'kinder-krise': 'ng-alltag',
    'kleidung-ausruestung': 'ng-l1',
    'koerperliche-fitness': 'ng-zusatz1',
    'kommunikation-krise': 'ng-l2',
    'krieg-unruhen': 'ng-l3c2',
    'unruhen-ausschreitungen': 'ng-l3c2',
    'krisenkueche': 'ng-alltag',
    'langzeitlager': 'ng-l3b',
    'medikamente-vorrat': 'ng-l2',
    'medizin-erstehilfe': 'ng-l2',
    'medizin-ohne-arzt': 'ng-l2',
    'mental-staerke': 'ng-zusatz1',
    'mietrecht-krise': 'ng-zusatz2',
    'arbeit-krise': 'ng-zusatz2',
    'mobilitaet-krise': 'ng-l3a',
    'nahrung-konzept': 'ng-l1b',
    'nahrung-lagerung': 'ng-l1b',
    'nahrung-naehrstoffe': 'ng-l1b',
    'naturgefahren': 'ng-l3c2',
    'navigation-krise': 'ng-l2',
    'offline-bibliothek': 'ng-zusatz1',
    'pandemie-biobedrohung': 'ng-l3c2',
    'quellen': 'ng-anhang',
    'recht-krisenfall': 'ng-l3c2',
    'reparieren-krise': 'ng-zusatz1',
    'saisonale-anpassung': 'ng-l3b',
    'sanitaer-notfall': 'ng-alltag',
    'schlaf-krise': 'ng-zusatz1',
    'selbstverteidigung': 'ng-l3a',
    'shelter-evakuierung': 'ng-l3a',
    'extremwetter-unterwegs': 'ng-l3a',
    'shops': 'ng-anhang',
    'sicherheit-lager': 'ng-l3a',
    'signalisierung': 'ng-l3b',
    'soziales-netzwerk': 'ng-l2',
    'staat-planung': 'ng-zusatz2',
    'szenarien': 'ng-zusatz2',
    'tarp-aufbau': 'ng-l3b',
    'technik-field': 'ng-l2',
    'tiere-fruehwarnung': 'ng-l3b',
    'tools-hacks': 'ng-l1',
    'typische-fehler': 'ng-zusatz2',
    'probelauf-ueben': 'ng-zusatz2',
    'urban-mietwohnung': 'ng-l3a',
    'urban-wohnen': 'ng-l3a',
    'warnmeldungen': 'ng-zusatz2',
    'wasservorrat': 'ng-l3a',
    'werkzeug-zuhause': 'ng-l3a',
    'wildnis-bushcraft': 'ng-l3b',
    'wohnung-absichern': 'ng-l3a',
  };
  const groupId = map[sectionId];
  if (groupId) {
    const group = document.getElementById(groupId);
    if (group && !group.classList.contains('open')) _navOnlyGroup(groupId);
  }
}

function saveLastRead(id, title) {
  if (id === 'cover') return;
  try {
    localStorage.setItem('greif_lastRead', JSON.stringify({id: id, title: title, ts: Date.now()}));
  } catch(e) {}
}

// ── V45.29: Notfall-Übersicht als eigene Ansicht über allem ──
var _nfFocus = null, _nfStelle = 0;
function _nfShow(on) {
  var p = document.getElementById('notfall-triage'); if (!p) return;
  p.hidden = !on; document.body.classList.toggle('nf-open', on);
  if (on) { p.scrollTop = 0; p.querySelectorAll('details[open]').forEach(function (d) { d.open = false; }); document.getElementById('nf-close').focus({ preventScroll: true }); }
  else if (_nfFocus && _nfFocus.focus) { _nfFocus.focus({ preventScroll: true }); _nfFocus = null; }
}
function notfallAuf() {
  var p = document.getElementById('notfall-triage'); if (!p || !p.hidden) return;
  _nfFocus = document.activeElement; _navFixCancel(); _nfStelle = window.scrollY; _stelleMerken(); _nfShow(true);
  try { history.pushState({ nf: 1 }, ''); } catch (e) {}
}
function notfallZu() {
  _nfShow(false);
  try { if (history.state && history.state.nf) history.back(); } catch (e) {}
}
function notfallGo(id) {
  _nfStelle = 0;
  _nfFocus = null; _nfShow(false);
  try { if (history.state && history.state.nf) history.replaceState({ sprung: 1 }, ''); } catch (e) {}
  navTo(id, document.querySelector('.nav-link[data-id="' + id + '"]'), true);
}
window.addEventListener('popstate', function () {
  var p = document.getElementById('notfall-triage'), offen = p && !p.hidden;
  if (offen) { _nfShow(false); _nfHalten(); return; }
  _nfStelle = 0;
  if (!_stelleZeigen(history.state) && location.hash && !(history.state && history.state.nf)) navigateToHash();
});
// Der Browser springt beim Zurückgehen sonst an den Anfang des Kapitels, das in der Adresse steht
function _nfHalten() {
  if (!_nfStelle) return;
  var y = _nfStelle; _nfStelle = 0;
  var hin = function () { window.scrollTo({ top: y, behavior: 'instant' }); };
  hin(); requestAnimationFrame(function () { hin(); requestAnimationFrame(hin); });
}
document.addEventListener('keydown', function (e) {
  var p = document.getElementById('notfall-triage'); if (!p || p.hidden) return;
  if (e.key === 'Escape') { e.stopPropagation(); notfallZu(); return; }
  if (e.key === '/') { e.stopPropagation(); return; }
  if (e.key !== 'Tab') return;
  var f = Array.prototype.filter.call(p.querySelectorAll('a, button, summary'), function (x) { return x.getClientRects().length; });
  if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
}, true);

// ── V45.29: Suchtreffer springen zur Fundstelle ──
var _hits = [], _hitPos = 0;
function _hitsZu() {
  _clearSearchHighlights(); _hits = [];
  var b = document.getElementById('hit-bar'); if (b) b.hidden = true;
  document.body.classList.remove('hits-open');
}
function _hitShow(i) {
  if (!_hits.length) return;
  _hits[_hitPos] && _hits[_hitPos].classList.remove('on');
  _hitPos = (i + _hits.length) % _hits.length;
  var m = _hits[_hitPos]; m.classList.add('on');
  for (var d = m.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
  _kapitelAuf(m);
  var off = Math.round(window.innerHeight * 0.3);
  window.scrollTo({ top: m.getBoundingClientRect().top + window.scrollY - off, behavior: 'instant' });
  _navFixTarget(m, off);
  document.getElementById('hit-txt').textContent = 'Treffer ' + (_hitPos + 1) + ' von ' + _hits.length;
}
function searchGo(id, q) {
  _hitsZu();
  navTo(id, document.querySelector('.nav-link[data-id="' + id + '"]'));
  if (!q) return;
  var sec = document.getElementById(id); if (!sec) return;
  _applySearchHighlight(sec, q);
  // Tabellenköpfe sind am Handy ausgeblendet, dorthin kann kein Treffer springen
  _hits = Array.prototype.filter.call(sec.querySelectorAll('mark.search-hl'), function (m) {
    var kopf = m.closest('thead'); return !kopf || getComputedStyle(kopf).display !== 'none';
  });
  if (!_hits.length) return;
  document.getElementById('hit-bar').hidden = false; document.body.classList.add('hits-open');
  // Bei mehreren Wörtern an der Stelle anfangen, an der die meisten davon beisammen stehen
  var start = 0, viel = 0;
  _hits.forEach(function (m, i) {
    var b = m.closest('tr, li, p, .bullet-item, .info-box, .tip-box, .warn-box, .warning-box, .subsection'), t = b ? b.textContent.toLowerCase() : '';
    var n = q.split('|').filter(function (x) { return t.indexOf(x) !== -1; }).length;
    if (n > viel) { viel = n; start = i; }
  });
  _hitPos = start; _hitShow(start);
}
// Suchbegriff-Highlight beim Springen in Kapitel
var _lastSearchQuery = '';
function _applySearchHighlight(el, query) {
  if (!query || !el) return;
  var terme = query.toLowerCase().split('|').filter(Boolean), nodes = [];
  // Früheste Fundstelle eines der Wörter, bei Gleichstand das längere
  function naechste(t) {
    var p = -1, l = 0;
    terme.forEach(function (x) { var i = t.indexOf(x); if (i !== -1 && (p === -1 || i < p || (i === p && x.length > l))) { p = i; l = x.length; } });
    return p === -1 ? null : [p, l];
  }
  var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
  while (walker.nextNode()) {
    var p = walker.currentNode.parentElement;
    if (!naechste(walker.currentNode.nodeValue.toLowerCase())) continue;
    if (!p || p.closest('svg, script, style, button, select, .no-search, .section-banner, .chapter-nav-box, .chapter-prev-next')) continue;
    nodes.push(walker.currentNode);
  }
  nodes.forEach(function (node) {
    var pos;
    while ((pos = naechste(node.nodeValue.toLowerCase()))) {
      var hit = node.splitText(pos[0]), rest = hit.splitText(pos[1]), m = document.createElement('mark');
      m.className = 'search-hl'; hit.parentNode.replaceChild(m, hit); m.appendChild(hit); node = rest;
    }
  });
  // V45.16: Treffer nur in einem zugeklappten Länderkasten? Dann aufklappen.
  try {
    var ms = el.querySelectorAll('mark.search-hl'), outside = false;
    for (var i = 0; i < ms.length; i++) if (!ms[i].closest('details.land-box')) { outside = true; break; }
    if (!outside && ms.length && window._openLand) window._openLand(ms[0]);
  } catch(e) {}
}
function _clearSearchHighlights() {
  document.querySelectorAll('mark.search-hl').forEach(function(m) {
    var t = document.createTextNode(m.textContent);
    m.parentNode.replaceChild(t, m);
  });
  // Normalize text nodes
  try { document.getElementById('main').normalize(); } catch(e) {}
}

// V45.18: Nachkorrektur nach einem Sprung, falls sich Kapitelhöhen beim Rendern geändert haben.
// V45.29: Nur der letzte Sprung zählt. Wer selbst scrollt oder woanders hinspringt, wird nicht zurückgezogen.
// V45.58: Ein noch nicht gezeichnetes Kapitel hat nur eine geschätzte Höhe. Eine Stelle tief darin läge
// rechnerisch in einem späteren Kapitel. Darum das Zielkapitel vor dem Messen ganz aufbauen.
function _kapitelAuf(el) {
  var sec = el && el.closest && el.closest('section.chapter');
  if (sec) sec.style.contentVisibility = 'visible';
  // Zugeklappte Abschnitte öffnen, sonst gibt es kein Ziel zum Hinspringen
  var acc = sec && el.closest('.acc-body:not(.open)');
  if (acc) {
    acc.classList.add('open');
    var pfeil = acc.previousElementSibling && acc.previousElementSibling.querySelector('.acc-arrow');
    if (pfeil) pfeil.style.transform = 'rotate(90deg)';
  }
}
var _navFixRun = 0;
function _navFixCancel() { _navFixRun++; }
['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, _navFixCancel, { passive: true }); });
function _navFixTarget(el, offset) {
  var n = 0, run = ++_navFixRun;
  function fix() {
    if (run !== _navFixRun) return;
    var d = el.getBoundingClientRect().top - offset;
    if (Math.abs(d) > 3) window.scrollTo({ top: window.scrollY + d, behavior: 'instant' });
    if (++n < 6) setTimeout(fix, n < 3 ? 120 : 400);
  }
  setTimeout(fix, 80);
}

function navTo(id, link, ohneEintrag) {
  if (!ohneEintrag) _sprungMerken(id);
  if (_hits.length) _hitsZu();
  // Save last read -- resolve readable title even when no link element
  try {
    var t = link ? link.textContent.trim() : null;
    if (!t) {
      var navEl = document.querySelector('.nav-link[data-id="' + id + '"]');
      if (navEl) t = navEl.textContent.trim();
    }
    if (!t) {
      var secEl = document.getElementById(id);
      if (secEl) {
        var h = secEl.querySelector('h2');
        if (h) t = _titelText(h).replace(/^(L[123]|HW|Langzeit|Zusatz|Urban)\s*\/\/\s*/, '').trim();
      }
    }
    if (!t) t = id;
    saveLastRead(id, t);
  } catch(e) {}
  const el = document.getElementById(id);
  if (el) {
    _kapitelAuf(el);
    const offset = (window.innerWidth <= 1024 ? 60 : 32);
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    // V45.18: Bei weiten Sprüngen direkt springen. Kapitel dazwischen werden erst beim Anzeigen
    // vermessen, ein weicher Lauf über viele Kapitel würde sonst daneben landen.
    const far = Math.abs(top - window.scrollY) > window.innerHeight * 3;
    window.scrollTo({ top: top, behavior: far ? 'instant' : 'smooth' });
    _navFixTarget(el, offset);
  }
  _activeNavId = id;
  _titelZeigen(id);
  adresseSetzen(id);
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  if (link) {
    openGroupForSection(id);
    setTimeout(() => {
      link.classList.add('active');
      link.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, 60);
  }
}

// ── ZURÜCK-TASTE: jeder bewusste Sprung legt einen Eintrag an, Zurück führt an die verlassene Stelle ──
// Gemerkt wird das Kapitel und der Abstand zu seinem Anfang, weil Kapitelhöhen erst beim Anzeigen feststehen.
function _stelleMerken() {
  const linie = window.innerWidth <= 1024 ? 130 : 110;
  const sec = _allSections.filter(s => s.getClientRects().length).find(s => s.getBoundingClientRect().bottom > linie);
  if (!sec) return;
  try { history.replaceState(Object.assign({}, history.state, { sek: sec.id, ab: Math.round(-sec.getBoundingClientRect().top) }), ''); } catch(e) {}
}
function _sprungMerken(id) {
  _stelleMerken();
  const ziel = document.getElementById(id);
  if (ziel && location.hash === '#' + id && Math.abs(ziel.getBoundingClientRect().top) < 150) return;
  try { history.pushState({ sprung: 1 }, '', id === 'cover' ? location.pathname + location.search : '#' + id); } catch(e) {}
}
function _stelleZeigen(st) {
  const sec = st && st.sek && document.getElementById(st.sek);
  if (!sec) return false;
  if (_hits.length) _hitsZu();
  _adrFrei = true;
  _kapitelAuf(sec);
  const hin = () => window.scrollTo({ top: sec.getBoundingClientRect().top + window.scrollY + st.ab, behavior: 'instant' });
  hin(); requestAnimationFrame(hin);
  _navFixTarget(sec, -st.ab);
  _activeNavId = null;
  setTimeout(_updateActiveNav, 60);
  return true;
}
// Sprungmarken innerhalb eines Kapitels, bevor ihr eigener Klick den Bildschirm bewegt
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a.chapter-nav-link[onclick*="scrollIntoView"]');
  const m = a && a.getAttribute('onclick').match(/getElementById\('([^']+)'\)/);
  if (m) _sprungMerken(m[1]);
}, true);

// ── ADRESSE IM BROWSER: zeigt immer das Kapitel, das gerade zu sehen ist ──
// Beim Scrollen wird nur der Eintrag ersetzt. Neue Einträge legt allein _sprungMerken an.
let _adrZeit = null, _adrFrei = !location.hash;
function adresseSetzen(id) {
  _adrFrei = true;
  const ziel = id === 'cover' ? '' : '#' + id;
  if (location.hash === ziel) return;
  try { history.replaceState(history.state, '', ziel || location.pathname + location.search); } catch(e) {}
}
function _adresseFolgen() {
  if (!_adrFrei || document.body.classList.contains('nf-open')) return;
  const linie = window.innerWidth <= 1024 ? 130 : 110;
  const sec = _allSections.find(s => { const r = s.getBoundingClientRect(); return r.top <= linie && r.bottom > linie; });
  if (!sec) return;
  // Zeigt die Adresse schon auf eine Stelle in diesem Kapitel, bleibt sie so genau
  const jetzt = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (jetzt && sec.contains(jetzt)) return;
  adresseSetzen(sec.id);
}
window.addEventListener('scroll', () => { clearTimeout(_adrZeit); _adrZeit = setTimeout(() => { _adresseFolgen(); if (_adrFrei && !document.body.classList.contains('nf-open')) _stelleMerken(); }, 250); }, { passive: true });
// Beim Öffnen über einen Direktlink erst folgen, wenn wirklich gescrollt oder geklickt wird
['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(e => window.addEventListener(e, () => { _adrFrei = true; }, { passive: true, once: true }));

// Titel in der Leiste am Handy sofort setzen, auch bei Zielen mitten im Kapitel
function _titelZeigen(id) {
  const el = document.getElementById(id), sec = el && el.closest('section[id]');
  if (!sec || typeof _mbarSetTitle !== 'function') return;
  window.__mbarCover = sec.id === 'cover';
  _mbarSetTitle(sec.id);
}

function navigateToHash() {
  if (history.state && history.state.sek && _stelleZeigen(history.state)) return;
  const hash = window.location.hash.replace('#', '');
  if (!hash) return;
  const el = document.getElementById(hash);
  if (!el) return;
  _kapitelAuf(el);
  const offset = (window.innerWidth <= 1024 ? 60 : 32);
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: top, behavior: 'instant' });
  _navFixTarget(el, offset);
  _activeNavId = hash;
  _titelZeigen(hash);
  openGroupForSection(hash);
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const navLink = document.querySelector(`.nav-link[data-id="${hash}"]`);
  if (navLink) {
    navLink.classList.add('active');
    navLink.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (window.location.hash) {
    setTimeout(navigateToHash, 120);
    setTimeout(navigateToHash, 500);
    setTimeout(navigateToHash, 1200);
  }
});
window.addEventListener('load', () => {
  if (window.location.hash) setTimeout(navigateToHash, 250);
});

// ── CHECKLIST DATA ──
const lists = {
  cl1: [
    "Konserven vollständig beschafft und geprüft",
    "Trockenware in luftdichte Behälter umgefüllt",
    "Würze & Fette komplett",
    "Trinkwasser für vier Wochen gesichert (56 Liter pro Person)",
    "Wasserfilter vorhanden (Sawyer Mini / GRAYL / Bachgold)",
    "Zeckenschutz vorhanden: Antibrumm Forte / DEET 50% + Zeckenzange",
    "Lagerort: kühl, dunkel, trocken identifiziert",
    "Alle Produkte mit Kaufdatum & MHD beschriftet",
    "FIFO-Ordnung hergestellt (ältestes vorne)",
    "Kocher vorhanden und getestet (Hobokocher / Esbit / Gaskocher)",
    "Brennstoff vorhanden: Esbit / Holz / Gaskartuschen (mind. eine Option vollständig)",
    "Dosenöffner vorhanden (groß im Lager + klein im BOB/Chest Pack)",
  ],
  cl2: [
    "Rucksack (min. 50L) beschafft und getestet",
    "Beil + Klappsäge vorhanden (alternativ: Machete + Faltmesser)",
    "Alle Klingen geschärft. Schärfwerkzeug eingepackt",
    "Shelter vorhanden und funktionsfähig: Zelt / Tarp / Biwaksack (mind. eine Option)",
    "Schlafsack auf Temperaturbereich geprüft",
    "Isomatte vorhanden und dicht",
    "Wasserfilter vorhanden und getestet (Sawyer Mini / GRAYL / Bachgold)",
    "Lampen geladen: Stirnlampe + Taschenlampe + Ersatzbatterien",
    "Powerbank geladen (min. 80%)",
    "Erste-Hilfe-Set vollständig im BOB (IFAK, Druckverband, Desinfektion)",
    "Hygiene-Beutel vollständig (Zahnbürste, Seife, Feuchttücher, TP)",
    "Nähset vorhanden",
    "Müllbeutel (5 Stk.) eingepackt",
    "Medikamente vorhanden und nicht abgelaufen",
    "Bargeld eingelegt",
    "Wanderstiefel eingelaufen",
    "Rucksack einmal probeweise 3h getragen",
    "BOB griffbereit: Abmarsch in unter 10 Minuten möglich",
  ],
  cl3: [
    "Kleines Taschenmesser vorhanden (Böker Atlas / Victorinox o.ä.)",
    "Multitool vorhanden (Leatherman / Victorinox Huntsman o.ä.)",
    "Festes Outdoormesser in Scheide gesichert (Morakniv / ESEE o.ä.)",
    "Alle Klingen geschärft",
    "Feuerzeug gefüllt / Ferro-Stab vorhanden",
    "Stirnlampe geladen / Batterien ok",
    "Taschenlampe geladen / Batterien ok",
    "Powerbank geladen (min. 80%)",
    "EH-Paket vollständig, nichts abgelaufen",
    "Alkohol-Pads vorhanden (min. 5 Stk.)",
    "Medikamente vollständig (Tagesbedarf)",
    "Bargeld vorhanden",
    "Karte eingelegt",
    "Tierabwehrspray einsatzbereit und nicht abgelaufen",
  ],
  cl4: [
    "Erweitertes EH-Set vollständig (Tourniquet, IFAK, Druckverband)",
    "Wundnahtstreifen / Steri-Strips vorhanden",
    "Wundspüllösung NaCl 0,9% vorhanden",
    "Desinfektionsmittel vorhanden (Octenisept / Betaisodona / Isopropanol 70%)",
    "Schmerzmittel (Ibuprofen + Paracetamol) 28-Tage Vorrat",
    "Elektrolytpulver vorhanden (10+ Beutel)",
    "Kohletabletten vorhanden",
    "Zeckenzange am Mann vorhanden",
    "Rettungsdecken (2 Stk.) vorhanden",
    "Persönliche Dauermedikation 28-Tage Vorrat sichergestellt",
  ],
  cl5: [
    "Radio vorhanden und getestet: Kurbelradio / Solar / batteriebetrieben",
    "PMR-Funkgerät vorhanden (optional: Kanal mit Familie vereinbart)",
    "Wichtige Frequenzen notiert (Deutschlandfunk, Lokalsender)",
    "Mit Familie besprochen: wer ruft wen an, wo trifft man sich",
    "Eine Kontaktperson außerhalb der eigenen Region benannt",
    "Ersatzbatterien AA/AAA (20+ Stk.) vorhanden",
    "Offline-Karten fürs Handy heruntergeladen (Maps.me / OsmAnd)",
  ],
  cl6: [
    "Strom-Backup vorhanden: Powerstation / Solarpanel / KFZ-Inverter (mind. eine Option)",
    "Powerstation geladen und getestet",
    "Wichtige Dokumente kopiert und sicher aufbewahrt (digital + Papier)",
    "Wichtige Telefonnummern auf Papier notiert",
    "Bargeld vorhanden (200 EUR pro Person, kleine Scheine)",
    "Medikamentenliste im BOB",
    "Nachbarn kennen und wissen was sie können",
  ],
  cl7: [
    "Tank niemals unter halbe Füllung",
    "Reservekanister (10–20L) vorhanden und frisch",
    "Starthilfe vorhanden: Kabel / Starthilfe-Powerbank",
    "Abschleppseil / Bergegurt im Fahrzeug",
    "Reifenpannenset / Ersatzrad vorhanden",
    "Grundwerkzeug im Kofferraum",
    "Wasservorrat 2–4L im Fahrzeug (regelmäßig tauschen)",
    "Snacks / Riegel für 1–2 Tage im Fahrzeug (regelmäßig tauschen)",
    "Taschenlampe + Batterien im Fahrzeug",
    "Schneeketten / Winterreifen (Saisonal)",
  ],
  cl8: [
    "Wasser für vier Wochen vorhanden (112 Liter pro Person, davon 56 zum Trinken und Kochen)",
    "Behälter lebensmittelecht und beschriftet",
    "Sofortlösung vorhanden: AquaBob / WaterBOB / große Kanister",
    "Haushaltsbleiche unparfümiert vorhanden (Wasserkonservierung)",
    "Wasserfilter einsatzbereit (Sawyer / GRAYL / Bachgold)",
    "Wasseraufbereitungstabletten vorhanden",
    "Warmwasserspeicher / Boiler als Notreserve bekannt",
    "Rotation: Datum auf allen Behältern",
    "Möglichkeit zum Abkochen vorhanden (Kocher + Topf)",
    "Regensammlung möglich (Tonne / Plane + Eimer)",
  ],
  cl9: [
    "Papier-Karte der eigenen Region vorhanden",
    "Kompass vorhanden und Grundbedienung bekannt",
    "Offline-Karten aufs Handy geladen (Maps.me / OsmAnd)",
    "Heimatadresse und ein Ausweichziel auf der Karte einmal gesucht",
    "Grober Fluchtweg bekannt: zu Fuß und mit Auto",
    "Einen Treffpunkt vereinbart, den alle kennen",
    "Karte laminiert: 1x im BOB, 1x im Fahrzeug",
  ],
  cl10: [
    "Hygiene-Beutel vollständig (Zahnbürste, Seife, Feuchttücher, Toilettenpapier)",
    "Seife vorhanden: Flüssig / Fest / Seifenblätter",
    "Desinfektionsmittel für Hände vorhanden",
    "Wechselwäsche vorhanden (Merino oder Synthetik, kein Baumwolle)",
    "Wäscheleine vorhanden (Paracord o.ä.)",
    "Wasserarme Waschmethode bekannt (Eimer-Wäsche)",
    "Damenhygiene-Produkte vorhanden (falls relevant)",
    "Zeckenzange dabei (Chest Pack oder Schlüsselanhänger)",
  ],
  cl11: [
    "Einen konkreten Ort festgelegt wohin man im Krisenfall geht",
    "Den Weg dorthin kennen: zu Fuß und mit Auto",
    "Einen Treffpunkt in der Nähe vereinbart, den alle Familienmitglieder kennen",
    "BOB steht bereit: Aufbruch in unter 10 Minuten möglich",
  ],
  cl12: [
    "Heizungsalternative vorhanden: Kaminofen / Petroleumofen / Gasheizung (mind. eine Option)",
    "CO-Warner vorhanden, geprüft und mit Batterie bestückt",
    "Brennstoff für gewählte Heizung vorhanden: Holz / Petroleum / Gaskartuschen",
    "Kleinstes Innenzimmer als Wärme-Rückzugsort identifiziert",
    "Folie + Klebeband vorhanden (Fensterabdichtung)",
    "Wärmflaschen vorhanden (mind. 2)",
    "Kerzenvorrat vorhanden (mind. 50 Stk.)",
    "Licht-Backup vorhanden: Petroleum-Lampe / Solar-Gartenlichter / Stirnlampe",
  ],
  cl13: [
    "Tierabwehrspray / Pfefferspray vorhanden und nicht abgelaufen",
    "Weitere Defensivmittel nach persönlicher Entscheidung vorhanden und geprüft",
    "Umgang damit geübt: nicht nur besitzen, auch können",
    "Lagerort: sicher, aber im Ernstfall schnell erreichbar",
  ]
};

// ── RENDER CHECKLISTS ──
var _wfmItems = [
  // Kategorie, Name, Priorität (1=kritisch/2=wichtig/3=sinnvoll), Link
  // WASSER
  {cat:'Wasser', name:'Trinkwasser: 28 Liter pro Person für zwei Wochen', prio:1, id:'wasservorrat'},
  {cat:'Wasser', name:'Wasserfilter', prio:1, id:'wasservorrat'},
  {cat:'Wasser', name:'Wasserbehälter (Kanister/Faltbeutel)', prio:2, id:'wasservorrat'},
  // NAHRUNG
  {cat:'Nahrung & Vorrat', name:'7-Tage Grundvorrat (Reis, Nudeln, Konserven)', prio:1, id:'nahrung-konzept'},
  {cat:'Nahrung & Vorrat', name:'28-Tage Vorrat', prio:2, id:'nahrung-konzept'},
  {cat:'Nahrung & Vorrat', name:'Campingkocher + Gaskartuschen', prio:1, id:'krisenkueche'},
  {cat:'Nahrung & Vorrat', name:'Manueller Dosenöffner', prio:1, id:'krisenkueche'},
  {cat:'Nahrung & Vorrat', name:'Mehrtages-Essensplan vorhanden', prio:2, id:'essensplan'},
  // ENERGIE & LICHT
  {cat:'Energie & Licht', name:'Taschenlampe + Ersatzbatterien', prio:1, id:'energie-strom'},
  {cat:'Energie & Licht', name:'Powerstation oder Powerbank (10.000+ mAh)', prio:1, id:'energie-strom'},
  {cat:'Energie & Licht', name:'Kurbelradio oder Batterieradio', prio:1, id:'kommunikation-krise'},
  {cat:'Energie & Licht', name:'Kerzen und Feuerzeuge', prio:2, id:'energie-strom'},
  {cat:'Energie & Licht', name:'CO-Melder', prio:1, id:'krisenkueche'},
  // MEDIZIN
  {cat:'Medizin', name:'Hausapotheke vollständig', prio:1, id:'medizin-erstehilfe'},
  {cat:'Medizin', name:'Dauermedikamente: 3-Monats-Vorrat', prio:1, id:'medizin-erstehilfe'},
  {cat:'Medizin', name:'Erste-Hilfe-Kurs absolviert', prio:2, id:'medizin-erstehilfe'},
  {cat:'Medizin', name:'Verbandsmaterial (Tourniquet, Druckverband)', prio:2, id:'medizin-erstehilfe'},
  // DOKUMENTE & FINANZEN
  {cat:'Dokumente & Finanzen', name:'Wichtige Dokumente kopiert und sicher verwahrt', prio:1, id:'finanzen-dokumente'},
  {cat:'Dokumente & Finanzen', name:'Bargeld zuhause (200 EUR pro Person, kleine Scheine)', prio:1, id:'finanzen-dokumente'},
  {cat:'Dokumente & Finanzen', name:'Notfallkontakte analog aufgeschrieben', prio:1, id:'familiennotfallplan'},
  // KOMMUNIKATION & WARNUNG
  {cat:'Kommunikation & Warnung', name:'NINA-App installiert und eingerichtet', prio:1, id:'warnmeldungen'},
  {cat:'Kommunikation & Warnung', name:'PMR-Funkgeräte vorhanden', prio:2, id:'kommunikation-krise'},
  {cat:'Kommunikation & Warnung', name:'Sammelplatz mit Familie vereinbart', prio:1, id:'familiennotfallplan'},
  // AUSRÜSTUNG & BOB
  {cat:'Ausrüstung & BOB', name:'Bug-Out-Bag gepackt und griffbereit', prio:2, id:'bug-out-bag'},
  {cat:'Ausrüstung & BOB', name:'Schlafsack und Isomatte', prio:2, id:'bug-out-bag'},
  {cat:'Ausrüstung & BOB', name:'Messer (fest, rostfrei)', prio:2, id:'bug-out-bag'},
  {cat:'Ausrüstung & BOB', name:'Regenponcho oder wasserdichte Jacke', prio:2, id:'kleidung-ausruestung'},
  // WOHNEN & HEIZUNG
  {cat:'Wohnen & Heizung', name:'Alternativer Heizplan für Blackout', prio:1, id:'heizung-waerme'},
  {cat:'Wohnen & Heizung', name:'Wärmedecken oder Schlafsack für zuhause', prio:2, id:'heizung-waerme'},
  {cat:'Wohnen & Heizung', name:'Rauchmelder funktionsfähig', prio:1, id:'brand-notfall'},
  // WISSEN & PLAN
  {cat:'Wissen & Plan', name:'Familiennotfallplan erstellt', prio:1, id:'familiennotfallplan'},
  {cat:'Wissen & Plan', name:'Evakuierungsroute bekannt', prio:2, id:'shelter-evakuierung'},
  {cat:'Wissen & Plan', name:'Nachbarn/Netzwerk für gegenseitige Hilfe', prio:2, id:'soziales-netzwerk'},
];

// ── PUNKTE: ein Modell für alle Listen ──
// Kennung cl2_6 = Checkliste, p05 = Standard-Rucksack, m01 = Mikronährstoffe, w1 = „Was fehlt mir noch?“
const CL_NAMEN = { cl2: 'Bug-Out-Bag', cl4: 'Medizin', cl6: 'Energie und Dokumente', cl7: 'Fahrzeug', cl8: 'Wasservorrat', cl13: 'Defensivmittel (optional)' };
const JSON_LAGER = { p: 'greif_pack72', m: 'greif_mikro', w: 'wfm' };

// Gleiche Sache in mehreren Listen: ein Haken gilt überall und zählt einmal.
// Im Lager vorhanden und im Rucksack verstaut bleibt bewusst getrennt.
const GLEICH = [
  ['cl8_4', 'cl1_4', 'w1'], ['p05', 'cl2_6'], ['p10', 'cl2_5'], ['p27', 'cl2_12'], ['p20', 'cl2_10', 'cl10_0'],
  ['cl9_2', 'cl5_6'], ['cl11_2', 'cl9_5', 'w22'], ['cl11_1', 'cl9_4', 'w31'], ['cl2_17', 'cl11_3', 'w23'],
  ['cl6_2', 'w17'], ['cl6_4', 'w18'], ['cl6_3', 'w19'], ['cl6_6', 'w32'], ['cl5_0', 'w10'], ['cl5_1', 'w21'],
  ['cl12_1', 'w12'], ['cl12_0', 'w27'], ['cl4_0', 'w16'], ['cl4_7', 'cl10_7'], ['cl1_9', 'w5'], ['cl1_11', 'w6']
];
// Wasserstufen: 112 Liter schließen 56 ein, 56 schließen 28 ein. Wer die große Menge hat, hat auch die kleine.
const STUFEN = ['cl8_0', 'cl1_3', 'w0'];
const _gruppe = {};
GLEICH.forEach(g => g.forEach(k => { _gruppe[k] = g; }));

// Themen der Sammelliste. Doppelte Punkte stehen nur beim ersten Thema.
const _cl = (id, von, bis) => lists[id].map((_, i) => id + '_' + i).slice(von, bis);
const _dom = (sel, attr) => Array.from(document.querySelectorAll(sel)).map(e => e.getAttribute(attr));
const _w = (...n) => n.map(i => 'w' + i);
const THEMEN = [
  ['Wasser', 'wasservorrat', [..._cl('cl8'), ..._w(0, 1, 2)]],
  ['Essen und Vorrat', 'nahrung-konzept', [..._cl('cl1'), ..._w(3, 4, 5, 6, 7)]],
  ['Mikronährstoffe', 'mikro-list', _dom('#mikro-list .mikro-cb', 'data-mikro')],
  ['Standard-Rucksack', 'standard-rucksack', _dom('#pack-list .pack-cb', 'data-pack')],
  ['Bug-Out-Bag', 'bug-out-bag', [..._cl('cl2'), ..._w(23, 24, 25, 26)]],
  ['Chest Pack', 'chest-pack', _cl('cl3')],
  ['Medizin', 'medizin-erstehilfe', [..._cl('cl4'), ..._w(13, 14, 15, 16)]],
  ['Hygiene und Kleidung', 'kleidung-ausruestung', _cl('cl10')],
  ['Kommunikation und Warnung', 'kommunikation-krise', [..._cl('cl5'), ..._w(10, 20, 21)]],
  ['Energie, Licht und Dokumente', 'energie-strom', [..._cl('cl6'), ..._w(8, 9, 11, 17, 18, 19, 32)]],
  ['Heizung, Wärme und Brandschutz', 'heizung-waerme', [..._cl('cl12'), ..._w(12, 27, 28, 29)]],
  ['Fahrzeug', 'fahrzeug-krise', _cl('cl7')],
  ['Fluchtwege und Familienplan', 'familiennotfallplan', [..._cl('cl11'), ..._cl('cl9'), ..._w(22, 30, 31)]],
  ['Defensivmittel (optional)', 'freie-waffen', _cl('cl13')]
];
const PUNKTE = [];
(function () {
  const da = new Set();
  THEMEN.forEach(t => {
    t[2] = t[2].filter(k => {
      if (da.has(k)) return false;
      (_gruppe[k] || [k]).forEach(x => da.add(x));
      PUNKTE.push(k);
      return true;
    });
  });
})();

function _lager(k) {
  try { return JSON.parse(_store.getItem(JSON_LAGER[k[0]]) || '{}') || {}; } catch(e) { return {}; }
}
function _feld(k) { return k[0] === 'w' ? k.slice(1) : k; }
function _roh(k) {
  if (k[0] === 'c') { try { return _store.getItem('v3_' + k) === '1'; } catch(e) { return false; } }
  return !!_lager(k)[_feld(k)];
}
function punktAn(k) {
  const i = STUFEN.indexOf(k);
  return (i < 0 ? _gruppe[k] || [k] : STUFEN.slice(0, i + 1)).some(_roh);
}
function punktSetzen(k, an) {
  const i = STUFEN.indexOf(k);
  (i < 0 ? _gruppe[k] || [k] : an ? STUFEN.slice(i) : STUFEN.slice(0, i + 1)).forEach(x => {
    try {
      if (x[0] === 'c') { _store.setItem('v3_' + x, an ? '1' : '0'); return; }
      const st = _lager(x);
      st[_feld(x)] = an;
      _store.setItem(JSON_LAGER[x[0]], JSON.stringify(st));
    } catch(e) {}
  });
}
// Alle Ansichten auf denselben Stand bringen
function punkteZeigen() {
  document.querySelectorAll('.cl-block[data-liste]').forEach(b => _clZeigen(b));
  if (window.packLaden) packLaden();
  wfmRender();
  sammelZeigen();
  updateTotalProgress();
}
function punktUm(k) {
  punktSetzen(k, !punktAn(k));
  punkteZeigen();
  bereitMelden();
}

function bereitschaft() {
  const total = PUNKTE.length, done = PUNKTE.filter(punktAn).length;
  return { total, done, pct: total ? Math.round(done / total * 100) : 0 };
}

// Kurze Meldung am unteren Rand nach jedem Haken, damit die Wirkung überall zu sehen ist
let _meldZeit = null;
function bereitMelden() {
  let m = document.getElementById('bereit-meldung');
  if (!m) {
    m = document.createElement('div');
    m.id = 'bereit-meldung';
    m.setAttribute('role', 'status');
    m.innerHTML = '<div class="bm-t"><b></b><span></span></div><div class="cl-progress-bar-bg"><div class="cl-progress-bar"></div></div>';
    document.body.appendChild(m);
    m.querySelector('.cl-progress-bar').style.width = '0%';
    m.getBoundingClientRect();
  }
  const b = bereitschaft();
  m.querySelector('b').textContent = `Bereitschaftsgrad ${b.pct}%`;
  m.querySelector('span').textContent = `${b.done} von ${b.total} Punkten`;
  m.querySelector('.cl-progress-bar').style.width = (b.done / b.total * 100) + '%';
  m.classList.add('an');
  clearTimeout(_meldZeit);
  _meldZeit = setTimeout(() => m.classList.remove('an'), 3000);
}

function updateTotalProgress() {
  const b = bereitschaft();
  const el = document.getElementById('total-count');
  const bar = document.getElementById('total-bar');
  if (el) el.textContent = `${b.done} / ${b.total} erledigt (${b.pct}%)`;
  if (bar) bar.style.width = b.pct + '%';
  document.querySelectorAll('.cl-gesamt').forEach(g => { g.textContent = `Bereitschaftsgrad ${b.pct}%`; });
  const np = document.getElementById('nav-bereit-pct'), nb = document.getElementById('nav-bereit-bar');
  if (np) np.textContent = b.pct + '%';
  if (nb) nb.style.width = (b.done / b.total * 100) + '%';
  document.querySelectorAll('.bereit-pct').forEach(e => {
    e.textContent = b.pct + '%';
    e.parentNode.setAttribute('aria-label', `Bereitschaftsgrad ${b.pct}%, Checklisten öffnen`);
  });
  updateReadinessBar();
}

function bereitZeigen() {
  navTo('checklist', document.querySelector('.nav-link[data-id=checklist]'));
}

// ── EINZELNE ZEILE, in den Kapiteln und in der Sammelliste gleich ──
function _zeile(k, html) {
  const div = document.createElement('div');
  div.className = 'check-item';
  div.setAttribute('data-punkt', k);
  div.setAttribute('role', 'checkbox');
  div.tabIndex = 0;
  div.innerHTML = `<div class="check-box"></div><div class="check-text">${html}</div>`;
  div.addEventListener('click', () => punktUm(k));
  div.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); punktUm(k); } });
  return div;
}
function _zeileZeigen(div) {
  const an = punktAn(div.getAttribute('data-punkt'));
  div.classList.toggle('done', an);
  div.setAttribute('aria-checked', an ? 'true' : 'false');
  div.querySelector('.check-box').textContent = an ? '✓' : '';
  return an;
}

// ── CHECKLISTE IM KAPITEL ──
function _clZeigen(block) {
  const zeilen = Array.from(block.querySelectorAll('.check-item'));
  const done = zeilen.filter(_zeileZeigen).length;
  block.querySelector('.cl-count').textContent = `${done} von ${zeilen.length} erledigt`;
  block.querySelector('.cl-progress-bar').style.width = Math.round(done / zeilen.length * 100) + '%';
}

function renderAllInlineChecklists() {
  Object.entries({ 'icl-bob': 'cl2', 'icl-medizin': 'cl4', 'icl-energie': 'cl6', 'icl-wasser': 'cl8', 'icl-fahrzeug': 'cl7', 'icl-sicherheit': 'cl13' }).forEach(([box, id]) => {
    const el = document.getElementById(box);
    if (!el) return;
    el.classList.add('cl-block');
    el.setAttribute('data-liste', id);
    el.innerHTML = `<div class="cl-titel">Checkliste ${CL_NAMEN[id]}</div>`
      + '<div class="cl-progress-wrap"><div class="cl-kopf"><span class="cl-count"></span><span class="cl-gesamt"></span>'
      + '<button type="button" class="cl-reset">Zurücksetzen</button></div>'
      + '<div class="cl-progress-bar-bg"><div class="cl-progress-bar"></div></div></div><div class="cl-liste"></div>';
    el.querySelector('.cl-reset').addEventListener('click', () => resetList(id));
    lists[id].forEach((text, i) => el.querySelector('.cl-liste').appendChild(_zeile(id + '_' + i, text)));
    _clZeigen(el);
  });
}

// ── SAMMELLISTE: alle Punkte aller Listen, mit Filter ──
let _sammelFilter = 'alle', _sammelZeit = null;

function _punktText(k) {
  if (k[0] === 'c') { const [id, i] = k.split('_'); return lists[id][i]; }
  if (k[0] === 'w') return _wfmItems[_feld(k)].name;
  const cb = document.querySelector(`[data-pack="${k}"],[data-mikro="${k}"]`);
  return cb.closest('.pack-row').querySelector('.pack-main').innerHTML;
}
function _punktListe(k) {
  const n = { cl1: 'Essen und Vorrat', cl2: 'Bug-Out-Bag', cl4: 'Medizin', cl5: 'Kommunikation', cl6: 'Dokumente', cl8: 'Wasser', cl9: 'Navigation', cl10: 'Hygiene', cl11: 'Fluchtwege', cl12: 'Heizung' };
  return { p: 'Standard-Rucksack', m: 'Mikronährstoffe', w: 'Was fehlt mir noch?' }[k[0]] || n[k.split('_')[0]];
}

function renderChecklists() {
  const el = document.getElementById('sammelliste');
  if (!el) return;
  el.innerHTML = '';
  THEMEN.forEach(([name, ziel, punkte]) => {
    const d = document.createElement('details');
    d.className = 'sl-thema';
    d.open = true;
    d.innerHTML = `<summary><span class="sl-name">${name}</span><span class="cl-count"></span></summary><div class="cl-liste"></div>`
      + `<a class="sl-link" href="#${ziel}">Zum Kapitel</a>`;
    d.querySelector('.sl-link').addEventListener('click', e => {
      e.preventDefault();
      const sec = document.getElementById(ziel).closest('section');
      navTo(ziel, document.querySelector('.nav-link[data-id="' + sec.id + '"]'));
    });
    punkte.forEach(k => {
      const auch = [...new Set((_gruppe[k] || []).filter(x => x !== k).map(_punktListe))].filter(n => n !== name && n);
      d.querySelector('.cl-liste').appendChild(_zeile(k, _punktText(k) + (auch.length ? `<span class="sl-auch">Zählt auch für ${auch.join(', ')}</span>` : '')));
    });
    el.appendChild(d);
  });
  sammelZeigen(true);
}

// Nach einem Haken bleibt die Zeile kurz stehen, bevor der Filter sie ausblendet
function sammelZeigen(sofort) {
  const el = document.getElementById('sammelliste');
  if (!el || !el.children.length) return;
  let done = 0, total = 0;
  el.querySelectorAll('.sl-thema').forEach(d => {
    const z = Array.from(d.querySelectorAll('.check-item')), n = z.filter(_zeileZeigen).length;
    done += n; total += z.length;
    d.querySelector('.cl-count').textContent = `${n} von ${z.length}`;
    d.classList.toggle('voll', n === z.length);
  });
  const zahl = { alle: total, offen: total - done, erledigt: done };
  document.querySelectorAll('#sl-filter button[data-f]').forEach(b => {
    const f = b.getAttribute('data-f');
    b.querySelector('b').textContent = zahl[f];
    b.setAttribute('aria-pressed', f === _sammelFilter ? 'true' : 'false');
  });
  clearTimeout(_sammelZeit);
  if (sofort) _sammelFiltern(); else _sammelZeit = setTimeout(_sammelFiltern, 900);
}
function _sammelFiltern() {
  let sichtbar = 0;
  document.querySelectorAll('#sammelliste .sl-thema').forEach(d => {
    let n = 0;
    d.querySelectorAll('.check-item').forEach(z => {
      const an = z.classList.contains('done');
      z.hidden = (_sammelFilter === 'offen' && an) || (_sammelFilter === 'erledigt' && !an);
      if (!z.hidden) n++;
    });
    d.hidden = !n;
    sichtbar += n;
  });
  const leer = document.getElementById('sl-leer');
  leer.hidden = sichtbar > 0;
  leer.textContent = _sammelFilter === 'erledigt' ? 'Noch nichts abgehakt.' : 'Nichts mehr offen. Alles erledigt.';
}
function sammelFilter(f) { _sammelFilter = f; sammelZeigen(true); }
function sammelKlappen(btn) {
  const alle = Array.from(document.querySelectorAll('#sammelliste .sl-thema')), auf = !alle.some(d => d.open);
  alle.forEach(d => { d.open = auf; });
  btn.textContent = auf ? 'Alle einklappen' : 'Alle ausklappen';
}
function sammelReset() {
  if (!confirm('Alle Häkchen in allen Listen löschen?')) return;
  PUNKTE.forEach(k => punktSetzen(k, false));
  punkteZeigen();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', function(){ renderChecklists(); renderAllInlineChecklists(); });
} else {
  renderChecklists();
  renderAllInlineChecklists();
}

const _sicherbar = k => k.startsWith('v3_') || Object.values(JSON_LAGER).includes(k);
function exportChecklist() {
  const data = { version: 'greif-v3', exported: new Date().toISOString(), items: {} };
  try {
    for (let i = 0; i < _store.length; i++) {
      const k = _store.key(i);
      if (k && _sicherbar(k)) data.items[k] = _store.getItem(k);
    }
    const plan = localStorage.getItem('greif_fnp');
    if (plan && plan !== '{}') data.items.greif_fnp = plan;
  } catch(e) {}
  const total = Object.keys(data.items).length;
  if (total === 0) { alert('Noch nichts abgehakt und kein Familienplan ausgefüllt. Nichts zu speichern.'); return; }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'greif_checklisten_' + new Date().toISOString().slice(0,10) + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
}

function importChecklist(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (!data.version || !data.version.startsWith('greif')) {
        alert('Ungültige Datei. Bitte eine gespeicherte GREIF-Datei laden.');
        return;
      }
      let count = 0;
      Object.entries(data.items || {}).forEach(([k, v]) => {
        try {
          if (_sicherbar(k)) { _store.setItem(k, v); count++; }
          else if (k === 'greif_fnp') { localStorage.setItem(k, v); count++; if (window.fnpFuellen) fnpFuellen(); }
        } catch(err) {}
      });
      punkteZeigen();
      alert(count + ' Einträge geladen.');
    } catch(err) {
      alert('Fehler beim Lesen der Datei: ' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function resetList(id) {
  if (!confirm('Alle Häkchen in dieser Liste zurücksetzen?')) return;
  lists[id].forEach((_, i) => punktSetzen(id + '_' + i, false));
  punkteZeigen();
}

// ── SIDEBAR COLLAPSE (DESKTOP) ──
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const body = document.body;
  const btn = document.getElementById('sidebar-collapse-btn');
  sidebar.classList.toggle('collapsed');
  body.classList.toggle('sidebar-collapsed');
  const closeBtn = document.getElementById('sidebar-collapse-btn');
  if (closeBtn) closeBtn.textContent = sidebar.classList.contains('collapsed') ? '' : '✕ Schließen';
  try { _store.setItem('sidebar-open', sidebar.classList.contains('collapsed') ? '0' : '1'); } catch(e) {}
}
// Restore sidebar state (desktop only)
try {
  if (_store.getItem('sidebar-open') === '0' && window.innerWidth > 1024) {
    document.getElementById('sidebar').classList.add('collapsed');
    document.body.classList.add('sidebar-collapsed');
  }
} catch(e) {}

// Desktop: nur erste Nav-Gruppe standardmäßig offen
if (window.innerWidth > 700) {
  const firstGroup = document.querySelector('.nav-group');
  if (firstGroup) firstGroup.classList.add('open');
}

// ── THEME TOGGLE ──
function toggleTheme() {
  const isLight = document.body.classList.toggle('light-mode');
  const btn = document.getElementById('light-mode-btn');
  if (btn) btn.textContent = isLight ? 'Dunkel' : 'Hell';
  try { _store.setItem('theme', isLight ? 'light' : 'dark'); _store.setItem('greif_theme', isLight ? 'light' : 'dark'); } catch(e) {}
}

// ── FONT SIZE TOGGLE ──
function toggleFontSize(size) {
  document.body.classList.remove('fz-large', 'fz-xlarge');
  if (size === 'large') document.body.classList.add('fz-large');
  if (size === 'xlarge') document.body.classList.add('fz-xlarge');
  // Active-Status der Buttons setzen
  var buttons = document.querySelectorAll('#fontsize-toggle button');
  buttons.forEach(function(b){
    b.classList.remove('active');
    b.setAttribute('aria-pressed', 'false');
  });
  var idx = (size === 'large') ? 1 : (size === 'xlarge') ? 2 : 0;
  if (buttons[idx]) {
    buttons[idx].classList.add('active');
    buttons[idx].setAttribute('aria-pressed', 'true');
  }
  try { _store.setItem('fontsize', size); } catch(e) {}
}
// Init: gespeicherte Schriftgröße wiederherstellen
(function _initFontSize(){
  try {
    var saved = _store.getItem('fontsize');
    toggleFontSize(saved || 'normal');
  } catch(e) { toggleFontSize('normal'); }
})();
// Theme init: handled above

// ── TOTAL CHECKLIST PROGRESS ──


// ── SCROLL TO TOP BUTTON ──
const mainEl = document.getElementById('main');

function accToggle(btn) {
  var body = btn.nextElementSibling;
  var arr = btn.querySelector('.acc-arrow');
  var isOpen = body.classList.contains('open');
  body.classList.toggle('open');
  if (arr) arr.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(90deg)';
}

function secToggle(id) {
  var body = document.getElementById(id);
  var arr = document.getElementById('arr-' + id);
  var btn = body.previousElementSibling;
  var isCollapsed = body.classList.contains('collapsed');
  if (isCollapsed) {
    body.style.maxHeight = body.scrollHeight + 'px';
    body.classList.remove('collapsed');
    if (arr) arr.style.transform = 'rotate(90deg)';
    if (btn) btn.querySelector('span').textContent = 'ZUKLAPPEN';
    btn.setAttribute('aria-expanded', 'true');
    // After transition set to none to allow dynamic content
    setTimeout(function(){ body.style.maxHeight = '9999px'; }, 350);
  } else {
    body.style.maxHeight = body.scrollHeight + 'px';
    requestAnimationFrame(function(){
      body.style.maxHeight = '0';
      body.classList.add('collapsed');
      if (arr) arr.style.transform = 'rotate(0deg)';
      if (btn) btn.querySelector('span').textContent = 'AUFKLAPPEN';
      btn.setAttribute('aria-expanded', 'false');
    });
  }
}

// ── DRUCKANSICHT PRO KAPITEL ──
function printSection(sectionId) {
  var sec = document.getElementById(sectionId);
  if (!sec) return;
  var titleEl = sec.querySelector('.section-banner-title') || sec.querySelector('h2') || sec.querySelector('h3');
  var title = titleEl ? _titelText(titleEl) : sectionId;
  var win = window.open('', '_blank');
  win.document.write('<!DOCTYPE html><html><head><meta charset="utf-8"><title>' + title + '</title>');
  win.document.write('<style>button{display:none;}body{font-family:Georgia,serif;max-width:800px;margin:40px auto;padding:0 20px;color:#1c1a16;line-height:1.6;} table{width:100%;border-collapse:collapse;margin:12px 0;} th{background:#e0d8c8;padding:8px;text-align:left;} td{padding:8px;border-bottom:1px solid #ccc;} .warning-box{border-left:4px solid #c0402a;padding:10px;background:#fdecea;margin:12px 0;} .tip-box{border-left:4px solid #5a8a30;padding:10px;background:#e8f0dc;margin:12px 0;} .info-box{border-left:4px solid #8a6000;padding:10px;background:#e8e4d8;margin:12px 0;} .section-banner{background:#f0ebe0;padding:12px;margin-bottom:16px;} @media print{body{margin:0;}}</style>');
  win.document.write('</head><body>');
  win.document.write(sec.innerHTML);
  win.document.write('</body></html>');
  win.document.close();
  win.print();
}

// ── PERSONA CARDS COLLAPSE ──


// ── CLOSE SIDEBAR ON MOBILE (link click + main content click) ──
// Bis 1024px liegt die Leiste über dem Text und klappt beim Klick in den Text oder auf ein Kapitel zu (Wunsch Tom, 26.12.2026)
document.querySelectorAll('.nav-link').forEach(l => l.addEventListener('click', () => {
  if (window.innerWidth <= 1024) document.getElementById('sidebar').classList.remove('open');
}));
document.getElementById('main').addEventListener('click', () => {
  if (window.innerWidth <= 1024) document.getElementById('sidebar').classList.remove('open');
});

// ── BEREITSCHAFTSGRAD (Cover) ──
function updateReadinessBar() {
  const { total, done, pct } = bereitschaft();
  const fill = document.getElementById('readiness-fill');
  const label = document.getElementById('readiness-pct');
  const sub = document.getElementById('readiness-label');
  if (fill) fill.style.width = pct + '%';
  if (label) label.textContent = done + ' / ' + total + ' Punkte (' + pct + '%)';
  if (sub) {
    let lvl = pct < 20 ? 'Kurzfristig anfangen, mit Wasser, Rucksack und Familienplan.'
            : pct < 40 ? 'Die Grundlage steht. Weiter mit Medizin und Kommunikation.'
            : pct < 60 ? 'Solide Basis. Jetzt Vorrat, Fahrzeug und Sicherheit ausbauen.'
            : pct < 80 ? 'Gut vorbereitet: Feinschliff und Übung fehlen noch.'
            : pct < 100 ? 'Sehr gut: Letzte Punkte schließen und regelmäßig prüfen.'
            : 'Vollständig: Alles abgehakt. Regelmäßig aktuell halten.';
    sub.textContent = lvl;
    if (fill) fill.style.background = pct < 30 ? 'linear-gradient(90deg,#c0402a,#e05030)'
      : pct < 60 ? 'linear-gradient(90deg,var(--amber),var(--amber2))'
      : 'linear-gradient(90deg,#3a9a5a,#5aba7a)';
  }
}
// Open specific tool in accordion and scroll to its HEADER (button)
function openTool(sid) {
  if (sid === 'notfall-triage') { notfallAuf(); return; }
  _navFixCancel();
  var body = document.getElementById(sid);
  if (!body) return;
  var btn = body.previousElementSibling;
  if (!body.classList.contains('open')) {
    body.classList.add('open');
    if (btn) {
      var arr = btn.querySelector('.acc-arrow');
      if (arr) arr.style.transform = 'rotate(90deg)';
    }
  }
  // Scroll to the BUTTON (header) so user sees the title
  var scrollTarget = btn || body;
  _kapitelAuf(scrollTarget);
  setTimeout(function() {
    scrollTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 100);
}

// Handle URL hash on page load - open correct accordion item
(function() {
  var hash = window.location.hash.replace('#', '');
  var toolIds = ['vorratsplaner', 'notfall-triage', 'erste-10-minuten', 'einstieg-faq', 'was-fehlt'];
  if (hash && toolIds.indexOf(hash) > -1) {
    setTimeout(function() { openTool(hash); }, 500);
  }
})();

// ── WAS FEHLT MIR NOCH? ──

var _wfmShowOnlyMissing = false;

function wfmReset() {
  if (!confirm('Alle Häkchen in dieser Liste zurücksetzen?')) return;
  _wfmShowOnlyMissing = false;
  _wfmItems.forEach(function(_, i) { punktSetzen('w' + i, false); });
  punkteZeigen();
}

function wfmShowMissing() {
  _wfmShowOnlyMissing = !_wfmShowOnlyMissing;
  wfmRender();
}

function wfmRender() {
  var wrap = document.getElementById('wfm-categories');
  if (!wrap) return;
  wrap.innerHTML = '';

  // Group by category
  var cats = {};
  _wfmItems.forEach(function(item, idx) {
    if (!cats[item.cat]) cats[item.cat] = [];
    cats[item.cat].push({item:item, idx:idx});
  });

  var total = _wfmItems.length;
  var done = _wfmItems.filter(function(_, i) { return punktAn('w' + i); }).length;
  var pct = Math.round(done / total * 100);

  // Update progress
  var bar = document.getElementById('wfm-bar');
  var pctEl = document.getElementById('wfm-pct');
  if (bar) bar.style.width = pct + '%';
  if (bar) bar.style.background = pct < 30 ? '#c0402a' : pct < 60 ? 'var(--amber)' : '#3a9a5a';
  if (pctEl) pctEl.textContent = pct + '% (' + done + '/' + total + ')';

  // Render categories
  Object.keys(cats).forEach(function(catName) {
    var entries = cats[catName];
    var catDiv = document.createElement('div');
    catDiv.className = 'wfm-cat';

    var catTitle = document.createElement('div');
    catTitle.className = 'wfm-cat-title';
    catTitle.textContent = catName;
    catDiv.appendChild(catTitle);

    entries.forEach(function(entry) {
      var isDone = punktAn('w' + entry.idx);
      if (_wfmShowOnlyMissing && isDone) return;

      var row = document.createElement('div');
      row.className = 'wfm-item' + (isDone ? ' done' : '');
      row.tabIndex = 0;
      row.setAttribute('role', 'checkbox');
      row.setAttribute('aria-checked', String(isDone));
      row.dataset.w = entry.idx;
      row.onkeydown = function(e) {
        if (e.target !== row || (e.key !== ' ' && e.key !== 'Enter')) return;
        e.preventDefault(); row.click();
        var neu = document.querySelector('.wfm-item[data-w="' + entry.idx + '"]'); if (neu) neu.focus();
      };
      row.onclick = (function(i) { return function() { punktUm('w' + i); }; })(entry.idx);

      var box = document.createElement('div');
      box.className = 'wfm-box';
      box.textContent = isDone ? '✓' : '';

      var name = document.createElement('div');
      name.className = 'wfm-name';
      name.textContent = entry.item.name;

      var prio = document.createElement('div');
      prio.className = 'wfm-prio wfm-prio-' + entry.item.prio;
      prio.textContent = entry.item.prio === 1 ? 'Kritisch' : entry.item.prio === 2 ? 'Wichtig' : 'Sinnvoll';

      var link = document.createElement('a');
      link.className = 'wfm-link';
      link.href = '#' + entry.item.id;
      link.textContent = '→';
      link.title = 'Zum Kapitel';
      link.setAttribute('aria-label', 'Zum Kapitel ' + entry.item.name);
      link.onclick = function(e) {
        e.preventDefault(); e.stopPropagation();
        navTo(entry.item.id, link);
      };

      row.appendChild(box);
      row.appendChild(name);
      row.appendChild(prio);
      row.appendChild(link);
      catDiv.appendChild(row);
    });

    wrap.appendChild(catDiv);
  });
}

// Init when accordion opens
document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-acc]');
  if (btn && btn.nextElementSibling && btn.nextElementSibling.id === 'was-fehlt') {
    setTimeout(wfmRender, 50);
  }
});var _kkDone = {};
var _kkMonth = new Date().getMonth();

// Init krisenkalender when section scrolls into view


// Accordion toggle
document.addEventListener('click', function(e) {
  var btn = e.target.closest('[data-acc]');
  if (!btn) return;
  var body = btn.nextElementSibling;
  var arr = btn.querySelector('.acc-arrow');
  if (!body) return;
  var isOpen = body.classList.contains('open');
  body.classList.toggle('open');
  if (arr) arr.style.transform = isOpen ? 'rotate(0deg)' : 'rotate(90deg)';
});

window.addEventListener('scroll', () => {
  if (!_scrollTicking) {
    _scrollTicking = true;
    requestAnimationFrame(() => {
      _updateActiveNav();
      _updateReadingUx();
      // Scroll-to-top button
      var btn = document.getElementById('scroll-top');
      if (btn) btn.classList.toggle('visible', window.scrollY > 400);
      _scrollTicking = false;
    });
  }
}, { passive: true });

function _updateReadingUx() {
  // Vereinfacht: Nur noch Read-Tracking für Sidebar-Häkchen.
  // Reading-Progress, Mini-Header, Resume-Banner sind entfernt.
  if (_allSections.length === 0) return;
  var scrolled = window.scrollY;

  // Aktuelle Section finden
  var currentSection = null;
  var currentSectionTop = 0;
  var currentSectionEnd = 0;
  for (var i = 0; i < _allSections.length; i++) {
    var sec = _allSections[i];
    var rect = sec.getBoundingClientRect();
    if (rect.top <= 100) {
      currentSection = sec;
      currentSectionTop = scrolled + rect.top;
      currentSectionEnd = currentSectionTop + sec.offsetHeight;
    } else {
      break;
    }
  }

  if (!currentSection || currentSection.id === 'cover' || currentSection.id === 'inhalt') return;

  // Progress innerhalb der Section
  var secTotal = currentSectionEnd - currentSectionTop;
  var secScrolled = scrolled - currentSectionTop;
  var secPct = secTotal > 0 ? Math.min(100, Math.max(0, (secScrolled / secTotal) * 100)) : 0;

  // Read-Tracking: ab 80% gilt Section als gelesen
  if (secPct >= 80) {
    _markSectionRead(currentSection.id);
  }
}

// Read-Tracking via localStorage
function _getReadSet() {
  try {
    var raw = _store.getItem('readSections') || '[]';
    return new Set(JSON.parse(raw));
  } catch(e) {
    return new Set();
  }
}
function _saveReadSet(set) {
  try {
    _store.setItem('readSections', JSON.stringify(Array.from(set)));
  } catch(e) {}
}

// Fortschrittsanzeige
function _updateReadProgress() {
  var skip = ['cover','inhalt','changelog','checklist','shops','quellen','einstieg-accordion','was-fehlt'];
  var validIds = _allSections.filter(function(s) { return skip.indexOf(s.id) === -1; }).map(function(s) { return s.id; });
  var total = validIds.length;
  var readSet = _getReadSet();
  var done = 0;
  validIds.forEach(function(id) { if (readSet.has(id)) done++; });
  var pct = total > 0 ? Math.round((done / total) * 100) : 0;
  var bar = document.getElementById('read-progress-bar');
  var label = document.getElementById('read-progress-text');
  var pctEl = document.getElementById('read-progress-pct');
  if (bar) bar.style.width = pct + '%';
  if (label) label.textContent = done + ' von ' + total + ' Kapiteln gelesen';
  if (pctEl) pctEl.textContent = pct + '%';
  // Animate SVG ring
  var ringFill = document.getElementById('read-progress-ring-fill');
  var ringPct = document.getElementById('read-progress-ring-pct');
  if (ringFill) ringFill.setAttribute('stroke-dasharray', pct + ' ' + (100 - pct));
  if (ringPct) ringPct.textContent = pct + '%';
}

function _markSectionRead(sid) {
  var set = _getReadSet();
  if (set.has(sid)) return;
  set.add(sid);
  _saveReadSet(set);
  // Nav-Link markieren (Hauptliste UND Favoriten)
  document.querySelectorAll('.nav-link[data-id="' + sid + '"], .nav-link[data-fav-id="' + sid + '"]').forEach(function(link){
    link.classList.add('read');
  });
  _updateReadProgress();
}
function _initReadMarkers() {
  var set = _getReadSet();
  document.querySelectorAll('.nav-link[data-id]').forEach(function(link){
    if (set.has(link.getAttribute('data-id'))) link.classList.add('read');
  });
  document.querySelectorAll('.nav-link[data-fav-id]').forEach(function(link){
    if (set.has(link.getAttribute('data-fav-id'))) link.classList.add('read');
  });
}
_initReadMarkers();
  _updateReadProgress();

// ── BOOKMARKS ──
function _getBookmarks() {
  try {
    var raw = _store.getItem('bookmarks') || '[]';
    return JSON.parse(raw);
  } catch(e) { return []; }
}
function _saveBookmarks(arr) {
  try { _store.setItem('bookmarks', JSON.stringify(arr)); } catch(e) {}
}
function _titelText(el) {
  var k = el.cloneNode(true);
  k.querySelectorAll('.new-badge').forEach(function (b) { b.remove(); });
  return k.textContent.trim();
}
function toggleBookmark(sid) {
  var bm = _getBookmarks();
  var idx = bm.indexOf(sid);
  if (idx >= 0) bm.splice(idx, 1); else bm.push(sid);
  _saveBookmarks(bm);
  _refreshBookmarkUI();
}
function _refreshBookmarkUI() {
  var bm = _getBookmarks();
  var bmSet = new Set(bm);
  // Stern-Buttons updaten
  document.querySelectorAll('.bookmark-btn').forEach(function(btn){
    var sid = btn.getAttribute('data-bookmark');
    var isFav = bmSet.has(sid);
    if (isFav) btn.classList.add('active'); else btn.classList.remove('active');
    btn.setAttribute('title', isFav ? 'Aus Favoriten entfernen' : 'Zu Favoriten hinzufügen');
    btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
  });
  // Sidebar-Liste neu rendern
  var grp = document.getElementById('favorites-group');
  var lst = document.getElementById('favorites-list');
  if (!grp || !lst) return;
  if (bm.length === 0) {
    grp.classList.remove('has-items');
    lst.innerHTML = '';
    return;
  }
  grp.classList.add('has-items');
  var html = '';
  for (var i = 0; i < bm.length; i++) {
    var sid = bm[i];
    var sec = document.getElementById(sid);
    if (!sec) continue;
    var h = sec.querySelector('h1, h2, h3');
    var title = h ? _titelText(h) : sid;
    if (title.length > 32) title = title.substring(0, 30) + '...';
    html += '<a class="nav-link fav-link" data-fav-id="' + sid + '" href="#' + sid + '" onclick="favClick(\'' + sid + '\');return false;">' + title + '</a>';
  }
  lst.innerHTML = html;
  // Read-Marker auch für Favoriten setzen
  var readSet = _getReadSet();
  lst.querySelectorAll('.nav-link[data-fav-id]').forEach(function(link){
    if (readSet.has(link.getAttribute('data-fav-id'))) link.classList.add('read');
  });
}

// Eigener Click-Handler für Favoriten-Links: navTo + Mobile-Auto-Close
function favClick(sid) {
  // Original-Sidebar-Link finden (data-id, nicht data-fav-id)
  var origLink = document.querySelector('.nav-link[data-id="' + sid + '"]');
  navTo(sid, origLink);
  if (window.innerWidth <= 1024) {
    var sb = document.getElementById('sidebar');
    if (sb) sb.classList.remove('open');
  }
}

_refreshBookmarkUI();

// Externe Links in neuem Tab öffnen
(function _setupExternalLinks(){
  var links = document.querySelectorAll('a[href^="http"]');
  for (var i = 0; i < links.length; i++) {
    var l = links[i];
    var href = l.getAttribute('href') || '';
    if (href.indexOf('greif-xpedition') >= 0 || href.indexOf('subvrsv') >= 0) continue;
    if (!l.hasAttribute('target')) l.setAttribute('target', '_blank');
    if (!l.hasAttribute('rel')) l.setAttribute('rel', 'noopener noreferrer');
  }
})();

// Keyboard-Shortcut: "/" fokussiert die Suche, "Esc" schließt
document.addEventListener('keydown', function(e) {
  // Ignorieren wenn User bereits in einem Input/Textarea tippt
  var tag = (e.target.tagName || '').toLowerCase();
  var isInInput = tag === 'input' || tag === 'textarea' || e.target.isContentEditable;

  if (e.key === '/' && !isInInput && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    var search = document.getElementById('nav-search');
    if (search) {
      // Sidebar bei Mobile öffnen
      if (window.innerWidth <= 1024) {
        var sb = document.getElementById('sidebar');
        if (sb) sb.classList.add('open');
      }
      setTimeout(function(){ search.focus(); search.select(); }, 50);
    }
  }
  if (e.key === 'Escape') {
    var search = document.getElementById('nav-search');
    if (search && document.activeElement === search) {
      search.blur();
      search.value = '';
      var results = document.getElementById('nav-search-results');
      if (results) results.classList.remove('active');
    }
  }
});

// Vor/Nächstes-Navigation in alle Kapitel-Sections injizieren
function _injectChapterNav() {
  var sections = _allSections.filter(function(s){
    return s.id !== 'cover' && s.id !== 'inhalt' && s.id !== 'checklist';
  });
  for (var i = 0; i < sections.length; i++) {
    var sec = sections[i];
    if (sec.querySelector('.chapter-prev-next')) continue;
    var prev = i > 0 ? sections[i-1] : null;
    var next = i < sections.length - 1 ? sections[i+1] : null;
    if (!prev && !next) continue;
    var nav = document.createElement('div');
    nav.className = 'chapter-prev-next';
    var html = '';
    if (prev) {
      var pH = prev.querySelector('h1, h2, h3');
      var pTitle = pH ? pH.textContent.trim() : prev.id;
      html += '<a href="#' + prev.id + '" onclick="event.preventDefault();navTo(\'' + prev.id + '\');return false;">' +
              '<span class="pn-arrow">←</span>' +
              '<span><span class="pn-label">Vorheriges</span><span class="pn-title">' + pTitle + '</span></span>' +
              '</a>';
    } else {
      html += '<span class="pn-spacer"></span>';
    }
    if (next) {
      var nH = next.querySelector('h1, h2, h3');
      var nTitle = nH ? nH.textContent.trim() : next.id;
      html += '<a class="pn-next" href="#' + next.id + '" onclick="event.preventDefault();navTo(\'' + next.id + '\');return false;">' +
              '<span><span class="pn-label">Nächstes</span><span class="pn-title">' + nTitle + '</span></span>' +
              '<span class="pn-arrow">→</span>' +
              '</a>';
    } else {
      html += '<span class="pn-spacer"></span>';
    }
    nav.innerHTML = html;
    sec.appendChild(nav);
  }
}
_injectChapterNav();

// Aktions-Box (Favorit, Link kopieren, Drucken) in alle section-banner einfügen
function _kopfIcon(pfad) {
  return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + pfad + '</svg>';
}
var KOPF_ICONS = {
  favorit: _kopfIcon('<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.6 9.7l5.8-.8z"/>'),
  link: _kopfIcon('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
  drucken: _kopfIcon('<path d="M7 9V4h10v5"/><path d="M7 17H4v-7h16v7h-3"/><path d="M7 14h10v6H7z"/>'),
  fertig: _kopfIcon('<path d="M5 12.5l4.5 4.5L19 7.5"/>')
};
(function() {
  document.querySelectorAll('section[id]').forEach(function(sec) {
    if (sec.id === 'cover' || sec.id === 'inhalt' || sec.id === 'checklist') return;
    var banner = sec.querySelector('.section-banner');
    if (!banner) return;
    if (banner.querySelector('.banner-actions')) return;

    var box = document.createElement('div');
    box.className = 'banner-actions';

    // Favoriten-Stern
    var favBtn = document.createElement('button');
    favBtn.className = 'bookmark-btn';
    favBtn.setAttribute('data-bookmark', sec.id);
    favBtn.setAttribute('aria-label', 'Zu Favoriten hinzufügen oder entfernen');
    favBtn.setAttribute('aria-pressed', 'false');
    favBtn.setAttribute('title', 'Zu Favoriten hinzufügen');
    favBtn.innerHTML = KOPF_ICONS.favorit;
    favBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      toggleBookmark(sec.id);
    });

    // Link kopieren
    var linkBtn = document.createElement('button');
    linkBtn.className = 'copy-link-btn';
    linkBtn.setAttribute('title', 'Link zu diesem Kapitel kopieren');
    linkBtn.setAttribute('aria-label', 'Link zu diesem Kapitel kopieren');
    linkBtn.innerHTML = KOPF_ICONS.link;
    linkBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      var url = window.location.origin + window.location.pathname + '#' + sec.id;
      function done() {
        linkBtn.innerHTML = KOPF_ICONS.fertig;
        linkBtn.classList.add('copied');
        setTimeout(function() {
          linkBtn.innerHTML = KOPF_ICONS.link;
          linkBtn.classList.remove('copied');
        }, 1800);
      }
      try {
        navigator.clipboard.writeText(url).then(done, function() {
          var ta = document.createElement('textarea'); ta.value = url;
          document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch(ex){}
          document.body.removeChild(ta); done();
        });
      } catch(ex) {
        var ta = document.createElement('textarea'); ta.value = url;
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch(e2){}
        document.body.removeChild(ta); done();
      }
    });

    box.appendChild(favBtn);
    box.appendChild(linkBtn);

    // Drucken
    var printBtn = document.createElement('button');
    printBtn.className = 'print-section-btn';
    printBtn.setAttribute('title', 'Kapitel drucken');
    printBtn.setAttribute('aria-label', 'Kapitel drucken');
    printBtn.innerHTML = KOPF_ICONS.drucken;
    printBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      printSection(sec.id);
    });
    box.appendChild(printBtn);
    banner.appendChild(box);
  });
})();

// Robustes Event-Delegation-Fallback fuer Favoriten (greift nur falls direkter Listener fehlt,
// da der direkte Listener stopPropagation aufruft und dieses Handler dann nie erreicht)
document.addEventListener('click', function(e) {
  if (!e.target.closest) return;
  var favBtn = e.target.closest('.bookmark-btn');
  if (favBtn && favBtn.getAttribute('data-bookmark')) {
    e.preventDefault();
    toggleBookmark(favBtn.getAttribute('data-bookmark'));
  }
}, false);


setTimeout(_updateActiveNav, 300);

// lastRead banner -- Zuletzt gelesen Resume
(function() {
  try {
    var lr = localStorage.getItem('greif_lastRead');
    if (!lr) return;
    var d = JSON.parse(lr);
    if (!d || !d.id || !d.title) return;
    // Dont show if already on that section
    if (window.location.hash === '#' + d.id) return;
    var age = Date.now() - (d.ts || 0);
    // Only show if visited in last 30 days
    if (age > 30 * 24 * 3600 * 1000) return;
    var banner = document.createElement('div');
    banner.id = 'resume-banner';
    banner.innerHTML = '<span class="resume-icon">📖</span><span class="resume-text">Zuletzt gelesen: <strong>' + d.title + '</strong></span><button class="resume-btn" onclick="navTo(\'' + d.id + '\',null);document.getElementById(\'resume-banner\').remove()">Weiterlesen</button><button class="resume-close" onclick="this.parentNode.remove()" title="Schließen">✕</button>';
    // Insert at top of main
    var main = document.getElementById('main');
    if (main) main.insertBefore(banner, main.firstChild);
  } catch(e) {}
})();
