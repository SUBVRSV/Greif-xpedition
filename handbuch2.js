function updateOnlineStatus() {
  document.getElementById('offline-banner').style.display = navigator.onLine ? 'none' : 'block';
}
window.addEventListener('online', updateOnlineStatus);
window.addEventListener('offline', updateOnlineStatus);
updateOnlineStatus();

// Preisdatum-Hinweis bei EUR-Tabellen
(function() {
  var NOTE = 'Grobe Preisklassen, Stand September 2026.';
  document.querySelectorAll('.table-wrap').forEach(function(tw) {
    // Nur bei Produktpreisen: Preisspalte oder mehrere Zeilen mit ungefährem Preis. Bargeld- und Rechtstabellen bleiben ohne Hinweis.
    if (tw.closest('#finanzen-dokumente, #finanzkrise, #versicherungen-krise, #recht-krisenfall, #mietrecht-krise, #arbeit-krise, #changelog, #quellen')) return;
    var kopf = Array.prototype.some.call(tw.querySelectorAll('th'), function(h) { return /preis|kosten/i.test(h.textContent); });
    var zeilen = Array.prototype.filter.call(tw.querySelectorAll('tbody tr'), function(r) { return /(etwa|ca\.|ab|unter|~)\s*[\d.,]+(\s*(-|–|bis)\s*[\d.,]+)?\s*EUR/.test(r.textContent); }).length;
    if (tw.textContent.indexOf('EUR') < 0 || !(kopf || zeilen > 1)) return;
    if (tw.querySelector('.price-note')) return;
    var note = document.createElement('p');
    note.className = 'price-note';
    note.textContent = NOTE;
    tw.appendChild(note);
  });
})();

// Krisenplan-Generator
var _kpgAnswers = {};

// ── FAMILIENNOTFALLPLAN: Persistenz & Aktionen ──
// Bis V45.53 gab es dieselben Angaben in zwei Feldern. Alte Einträge ziehen in das verbliebene Feld um, Abweichendes wird angehängt.
var _FNP_ALT = { 'treff-a-ort': 'tab-a-ort', 'treff-a-gps': 'tab-a-gps', 'treff-b-ort': 'tab-b-ort', 'treff-b-gps': 'tab-b-gps', 'kontakt-name': 'tab-c-ort', 'kontakt-tel': 'tab-c-tel', 'koord-name': 'rolle-koord', 'koord-backup': 'rolle-stellv' };
function _fnpDaten() {
  var d = {};
  try { d = JSON.parse(localStorage.getItem('greif_fnp') || '{}') || {}; } catch(e) {}
  var um = false;
  Object.keys(_FNP_ALT).forEach(function(alt) {
    if (!(alt in d)) return;
    var neu = _FNP_ALT[alt], a = (d[alt] || '').trim(), n = (d[neu] || '').trim();
    if (a && n.indexOf(a) === -1) d[neu] = !n || a.indexOf(n) !== -1 ? a : n + ' / ' + a;
    delete d[alt]; um = true;
  });
  if (um) try { localStorage.setItem('greif_fnp', JSON.stringify(d)); } catch(e) {}
  return d;
}
window.fnpFuellen = function() {
  var d = _fnpDaten();
  document.querySelectorAll('.fnp-fld').forEach(function(inp) { inp.value = d[inp.getAttribute('data-fnp')] || ''; });
};
(function() {
  function fnpInit() {
    var inputs = document.querySelectorAll('.fnp-fld');
    if (!inputs.length) return;
    fnpFuellen();
    inputs.forEach(function(inp) {
      inp.addEventListener('input', function() {
        try {
          var d = JSON.parse(localStorage.getItem('greif_fnp') || '{}');
          d[inp.getAttribute('data-fnp')] = inp.value;
          localStorage.setItem('greif_fnp', JSON.stringify(d));
          var st = document.getElementById('fnp-status');
          if (st) {
            st.textContent = 'Gespeichert';
            st.classList.add('saved');
            clearTimeout(st._t);
            st._t = setTimeout(function() {
              st.textContent = 'Eingaben werden in diesem Browser gespeichert';
              st.classList.remove('saved');
            }, 1600);
          }
        } catch(e) {}
      });
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fnpInit);
  } else {
    fnpInit();
  }
})();

window.fnpReset = function() {
  if (!confirm('Alle Eingaben im Familiennotfallplan löschen?')) return;
  try { localStorage.removeItem('greif_fnp'); } catch(e) {}
  document.querySelectorAll('.fnp-fld').forEach(function(inp) { inp.value = ''; });
  var st = document.getElementById('fnp-status');
  if (st) { st.textContent = 'Zurückgesetzt'; st.classList.remove('saved'); }
};

window.fnpPrint = function() {
  // Nur das Familienplan-Kapitel drucken: andere Sections temporär ausblenden
  var fnpSection = document.getElementById('familiennotfallplan');
  if (!fnpSection) { window.print(); return; }
  // Save inline display of all other sections, hide them
  var allSecs = document.querySelectorAll('section[id]');
  var prevDisplay = [];
  allSecs.forEach(function(sec) {
    prevDisplay.push([sec, sec.style.display]);
    if (sec.id !== 'familiennotfallplan') sec.style.display = 'none';
  });
  // Also hide sidebar action bar (already hidden in print-CSS, but be safe)
  var sidebar = document.getElementById('sidebar');
  var prevSidebar = sidebar ? sidebar.style.display : '';
  if (sidebar) sidebar.style.display = 'none';
  var main = document.getElementById('main');
  var prevMain = main ? main.style.marginLeft : '';
  if (main) main.style.marginLeft = '0';

  // Trigger print
  window.print();

  // Restore after a tick
  setTimeout(function() {
    prevDisplay.forEach(function(p) { p[0].style.display = p[1]; });
    if (sidebar) sidebar.style.display = prevSidebar;
    if (main) main.style.marginLeft = prevMain;
  }, 100);
};

function _fnpBuildText() {
  var data = _fnpDaten();
  var lines = [
    'FAMILIENNOTFALLPLAN',
    '===================',
    'Erstellt mit GREIF XPEDITION Krisenhandbuch',
    'Stand: ' + new Date().toLocaleDateString('de-DE'),
    '',
    '-- TREFFPUNKTE --',
    'A (Nah):    ' + (data['tab-a-ort'] || '(leer)') + (data['tab-a-gps'] ? '   GPS: ' + data['tab-a-gps'] : ''),
    'B (Weit):   ' + (data['tab-b-ort'] || '(leer)') + (data['tab-b-gps'] ? '   GPS: ' + data['tab-b-gps'] : ''),
    'C (Notfall):' + (data['tab-c-ort'] || '(leer)') + (data['tab-c-tel'] ? '   Tel: ' + data['tab-c-tel'] : ''),
    '',
    '-- ROLLEN --',
    'Koordinator:     ' + (data['rolle-koord'] || '(leer)'),
    'Stellvertreter:  ' + (data['rolle-stellv'] || '(leer)'),
    'Logistik:        ' + (data['rolle-logistik'] || '(leer)'),
    'Kommunikation:   ' + (data['rolle-komm'] || '(leer)'),
    'Care:            ' + (data['rolle-care'] || '(leer)'),
    '',
    '-- KOMMUNIKATION --',
    'Codewort:                ' + (data['codewort'] || '(leer)'),
    'PMR-Kanal:               ' + (data['pmr-kanal'] || '(leer)') + (data['pmr-ctcss'] ? '  CTCSS: ' + data['pmr-ctcss'] : ''),
    '',
    'Abholberechtigung Schule/Kita: ' + (data['abhol'] || '(leer)'),
    '',
    '----',
    'Plan regelmäßig (mind. 1x/Jahr) überprüfen und mit allen besprechen.'
  ];
  return lines.join('\n');
}

window.fnpDownload = function() {
  var text = _fnpBuildText();
  var blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  var d = new Date();
  var datestr = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  a.href = url;
  a.download = 'Familiennotfallplan_' + datestr + '.txt';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
  var st = document.getElementById('fnp-status');
  if (st) {
    st.textContent = 'Heruntergeladen: Familiennotfallplan_' + datestr + '.txt';
    st.classList.add('saved');
    clearTimeout(st._t);
    st._t = setTimeout(function() {
      st.textContent = 'Eingaben werden in diesem Browser gespeichert';
      st.classList.remove('saved');
    }, 3000);
  }
};

window.fnpExport = function() {
  var text = _fnpBuildText();
  function done() {
    var st = document.getElementById('fnp-status');
    if (st) {
      st.textContent = 'In Zwischenablage kopiert (Strg+V einfügen)';
      st.classList.add('saved');
      clearTimeout(st._t);
      st._t = setTimeout(function() {
        st.textContent = 'Eingaben werden in diesem Browser gespeichert';
        st.classList.remove('saved');
      }, 3000);
    }
  }
  try {
    navigator.clipboard.writeText(text).then(done, function() {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch(e){}
      document.body.removeChild(ta);
      done();
    });
  } catch(e) {
    var ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch(e2){}
    document.body.removeChild(ta);
    done();
  }
};


// ── NEU-KENNZEICHNUNG ──
// Eine Quelle für alles: NEU-Marker in Sidebar, Inhaltsverzeichnis und Kapitelkopf,
// Block "Neu im Handbuch" in der Sidebar, Sprunglinks auf der Startseite.
// Neues Kapitel veröffentlicht? Hier eine Zeile oben eintragen (id, since, ver).
// Nach NEW_DAYS Tagen (45) verschwindet die Kennzeichnung von selbst.
var NEW_CHAPTERS = [
  { id: 'vorsorgevollmacht', since: '2026-11-24', ver: 'V45.15' },
  { id: 'standard-rucksack', since: '2026-11-15', ver: 'V45.11' },
  { id: 'versicherungen-krise', since: '2026-11-15', ver: 'V45.7' },
  { id: 'arbeit-krise', since: '2026-11-15', ver: 'V45.7' },
  { id: 'medizintechnik-strom', since: '2026-11-15', ver: 'V45.7' },
  { id: 'waldbrand-starkregen', since: '2026-11-15', ver: 'V45.7' },
  { id: 'probelauf-ueben', since: '2026-11-15', ver: 'V45.7' },
  { id: 'druckluftwaffen-pcp', since: '2026-12-18', ver: 'V45.19' },
  { id: 'freie-waffen', since: '2026-12-18', ver: 'V45.19' },
  { id: 'unruhen-ausschreitungen', since: '2026-12-30', ver: 'V45.61' },
  { id: 'senioren-krise', since: '2026-12-30', ver: 'V45.61' }
];
// Geänderte Kapitel (inhaltlich aktualisiert, nicht neu): Marker AKT in Seitenleiste und Kapitelkopf
var UPDATED_CHAPTERS = [
  { id: 'drohnen-schutz', since: '2026-12-30', ver: 'V45.61' },
  { id: 'bug-out-bag', since: '2026-12-30', ver: 'V45.61' },
  { id: 'chest-pack', since: '2026-12-30', ver: 'V45.60' },
  { id: 'tools-hacks', since: '2026-12-30', ver: 'V45.61' },
  { id: 'fluessigkeiten-bob', since: '2026-12-30', ver: 'V45.60' },
  { id: 'medizin-erstehilfe', since: '2026-12-30', ver: 'V45.60' },
  { id: 'medikamente-vorrat', since: '2026-12-30', ver: 'V45.60' },
  { id: 'haushalts-ressourcen', since: '2026-12-30', ver: 'V45.60' },
  { id: 'shelter-evakuierung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'sicherheit-lager', since: '2026-12-30', ver: 'V45.60' },
  { id: 'selbstverteidigung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'freie-waffen', since: '2026-12-30', ver: 'V45.60' },
  { id: 'wildnis-bushcraft', since: '2026-12-30', ver: 'V45.61' },
  { id: 'tiere-fruehwarnung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'anbau-konservierung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'jagd-nahrung', since: '2026-12-30', ver: 'V45.61' },
  { id: 'saisonale-anpassung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'pandemie-biobedrohung', since: '2026-12-30', ver: 'V45.60' },
  { id: 'epidemiologie-krise', since: '2026-12-30', ver: 'V45.60' },
  { id: 'kinder-krise', since: '2026-12-30', ver: 'V45.60' },
  { id: 'mental-staerke', since: '2026-12-30', ver: 'V45.61' },
  { id: 'schlaf-krise', since: '2026-12-30', ver: 'V45.60' },
  { id: 'dach-besonderheiten', since: '2026-12-30', ver: 'V45.60' },
  { id: 'ernaehrungs-biochemie', since: '2026-12-30', ver: 'V45.60' },
  { id: 'szenarien', since: '2026-12-30', ver: 'V45.60' },
  { id: 'shops', since: '2026-12-29', ver: 'V45.56' },
  { id: 'feuer-bedingungen', since: '2026-12-29', ver: 'V45.56' },
  { id: 'tarp-aufbau', since: '2026-12-29', ver: 'V45.56' },
  { id: 'hygiene-sanitaer', since: '2026-12-29', ver: 'V45.56' },
  { id: 'desinformation-krise', since: '2026-12-29', ver: 'V45.56' },
  { id: 'cyberangriff', since: '2026-12-29', ver: 'V45.56' },
  { id: 'budget-krisenvorsorge', since: '2026-12-30', ver: 'V45.61' },
  { id: 'bartering', since: '2026-12-30', ver: 'V45.61' },
  { id: 'koerperliche-fitness', since: '2026-12-29', ver: 'V45.56' },
  { id: 'langzeitlager', since: '2026-12-29', ver: 'V45.56' },
  { id: 'nahrung-konzept', since: '2026-12-28', ver: 'V45.54' },
  { id: 'einkaufsliste', since: '2026-12-28', ver: 'V45.54' },
  { id: 'feldkueche', since: '2026-12-28', ver: 'V45.54' },
  { id: 'kommunikation-krise', since: '2026-12-30', ver: 'V45.61' },
  { id: 'energie-strom', since: '2026-12-30', ver: 'V45.61' },
  { id: 'technik-field', since: '2026-12-30', ver: 'V45.61' },
  { id: 'finanzen-dokumente', since: '2026-12-28', ver: 'V45.54' },
  { id: 'soziales-netzwerk', since: '2026-12-28', ver: 'V45.54' },
  { id: 'mobilitaet-krise', since: '2026-12-30', ver: 'V45.61' },
  { id: 'urban-wohnen', since: '2026-12-28', ver: 'V45.54' },
  { id: 'urban-mietwohnung', since: '2026-12-28', ver: 'V45.54' },
  { id: 'wohnung-absichern', since: '2026-12-29', ver: 'V45.56' },
  { id: 'heizung-waerme', since: '2026-12-28', ver: 'V45.54' },
  { id: 'naturgefahren', since: '2026-12-30', ver: 'V45.61' },
  { id: 'blackout-stufenplan', since: '2026-12-28', ver: 'V45.54' },
  { id: 'blackout-matrix', since: '2026-12-29', ver: 'V45.56' },
  { id: 'familiennotfallplan', since: '2026-12-29', ver: 'V45.56' },
  { id: 'alleinstehende-krise', since: '2026-12-28', ver: 'V45.54' },
  { id: 'gasausfall-szenario', since: '2026-12-28', ver: 'V45.54' },
  { id: 'solarsturm-szenario', since: '2026-12-28', ver: 'V45.54' },
  { id: 'haustier-krise', since: '2026-12-29', ver: 'V45.56' },
  { id: 'sanitaer-notfall', since: '2026-12-28', ver: 'V45.54' },
  { id: 'krisenkueche', since: '2026-12-30', ver: 'V45.61' },
  { id: 'offline-bibliothek', since: '2026-12-30', ver: 'V45.61' },
  { id: 'reparieren-krise', since: '2026-12-29', ver: 'V45.56' },
  { id: 'mietrecht-krise', since: '2026-12-29', ver: 'V45.56' },
  { id: 'warnmeldungen', since: '2026-12-28', ver: 'V45.54' },
  { id: 'gefahrenerkennung', since: '2026-12-29', ver: 'V45.56' },
  { id: 'infrastruktur-karte', since: '2026-12-29', ver: 'V45.56' },
  { id: 'staat-planung', since: '2026-12-28', ver: 'V45.54' },
  { id: 'typische-fehler', since: '2026-12-28', ver: 'V45.54' },
  { id: 'medizin-ohne-arzt', since: '2026-12-22', ver: 'V45.40' },
  { id: 'abc-schutz', since: '2026-12-29', ver: 'V45.56' },
  { id: 'wasservorrat', since: '2026-12-22', ver: 'V45.40' },
  { id: 'navigation-krise', since: '2026-12-30', ver: 'V45.61' },
  { id: 'signalisierung', since: '2026-12-22', ver: 'V45.40' },
  { id: 'extremwetter-unterwegs', since: '2026-12-22', ver: 'V45.40' },
  { id: 'fahrzeug-krise', since: '2026-12-22', ver: 'V45.40' },
  { id: 'ausruestungspflege', since: '2026-12-22', ver: 'V45.40' },
  { id: 'druckluftwaffen-pcp', since: '2026-12-22', ver: 'V45.34' },
  { id: 'recht-krisenfall', since: '2026-12-30', ver: 'V45.61' },
  { id: 'krieg-unruhen', since: '2026-12-19', ver: 'V45.22' },
  { id: 'unruhen-ausschreitungen', since: '2026-12-29', ver: 'V45.56' },
  { id: 'versicherungen-krise', since: '2026-12-18', ver: 'V45.21' },
  { id: 'arbeit-krise', since: '2026-12-18', ver: 'V45.21' },
  { id: 'digitale-vorbereitung', since: '2026-12-30', ver: 'V45.61' },
  { id: 'hitzewelle',         since: '2026-11-24', ver: 'V45.15' },
  { id: 'kleidung-ausruestung', since: '2026-11-24', ver: 'V45.14' },
  { id: 'brand-notfall',      since: '2026-11-24', ver: 'V45.14' },
  { id: 'gasaustritt',        since: '2026-11-24', ver: 'V45.14' },
  { id: 'nahrung-lagerung',   since: '2026-11-24', ver: 'V45.14' },
  { id: 'tarp-aufbau',        since: '2026-11-17', ver: 'V45.12' },
  { id: 'feuer-bedingungen',  since: '2026-11-17', ver: 'V45.12' },
];
var NEW_DAYS = 45;
(function () {
  try {
    var now = Date.now();
    UPDATED_CHAPTERS.forEach(function (n) {
      var t = new Date(n.since + 'T00:00:00').getTime();
      if (isNaN(t) || (now - t) > NEW_DAYS * 86400000) return;
      var nl = document.querySelector('.nav-link[data-id="' + n.id + '"]');
      if (nl) { nl.classList.add('is-upd'); nl.title = 'Aktualisiert in ' + n.ver; }
      var h2 = document.querySelector('#' + n.id + ' .section-banner h2');
      // Stand im Kapitelkopf mitziehen, damit neben „Aktualisiert“ kein älterer Monat steht
      var km = document.querySelector('#' + n.id + ' .kap-meta');
      if (km) km.textContent = km.textContent.replace(/Stand .*$/, 'Stand ' + new Date(t).toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }));
      if (h2 && !h2.querySelector('.new-badge')) h2.insertAdjacentHTML('beforeend', ' <span class="new-badge upd" title="Aktualisiert in ' + n.ver + '">Aktualisiert</span>');
    });
  } catch (e) {}
})();
(function () {
  try {
    var now = Date.now();
    var items = NEW_CHAPTERS.filter(function (n) {
      var t = new Date(n.since + 'T00:00:00').getTime();
      return document.getElementById(n.id) && !isNaN(t) && (now - t) <= NEW_DAYS * 86400000;
    });
    if (!items.length) return;
    var readSet = (typeof _getReadSet === 'function') ? _getReadSet() : new Set();
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function titleOf(id) {
      var nl = document.querySelector('.nav-link[data-id="' + id + '"]');
      if (nl) return nl.textContent.trim();
      var h = document.querySelector('#' + id + ' h2');
      return h ? h.textContent.replace(/^(L[123]|HW|Langzeit|Zusatz|Urban)\s*\/\/\s*/, '').trim() : id;
    }
    items.forEach(function (n) {
      var nl = document.querySelector('.nav-link[data-id="' + n.id + '"]');
      if (nl) nl.classList.add('is-new');
      var toc = document.querySelector('#inhalt a[href="#' + n.id + '"]');
      if (toc && !toc.querySelector('.new-badge')) toc.insertAdjacentHTML('beforeend', '<span class="new-badge">NEU</span>');
      var h2 = document.querySelector('#' + n.id + ' .section-banner h2');
      if (h2 && !h2.querySelector('.new-badge')) h2.insertAdjacentHTML('beforeend', ' <span class="new-badge" title="Neu seit ' + esc(n.ver) + '">Neu</span>');
    });
    // Sidebar-Block unter der Suche
    var sw = document.getElementById('nav-search-wrap');
    if (sw && !document.getElementById('nav-new')) {
      var box = document.createElement('div');
      box.id = 'nav-new';
      var html = '<button type="button" class="nav-new-title" aria-expanded="false" onclick="this.setAttribute(\'aria-expanded\',this.parentNode.classList.toggle(\'open\'))">Neu im Handbuch<span class="nav-arrow">▶</span></button>';
      items.forEach(function (n) {
        html += '<a class="nav-link fav-link' + (readSet.has(n.id) ? ' read' : '') + '" data-fav-id="' + esc(n.id) + '" href="#' + esc(n.id) + '" onclick="favClick(\'' + esc(n.id) + '\');return false;" title="Neu seit ' + esc(n.ver) + '">' + esc(titleOf(n.id)) + '</a>';
      });
      box.innerHTML = html;
      (document.getElementById('nav-search-results') || sw).insertAdjacentElement('afterend', box);
    }
    // Startseite: Sprunglinks
    var notice = document.getElementById('cover-notice');
    if (notice && !document.getElementById('cover-new')) {
      var row = document.createElement('div');
      row.id = 'cover-new';
      var h = '<span class="cover-new-label">NEU:</span>';
      items.forEach(function (n) {
        h += '<a href="#' + esc(n.id) + '" onclick="navTo(\'' + esc(n.id) + '\',document.querySelector(\'.nav-link[data-id=&quot;' + esc(n.id) + '&quot;]\'));return false;">' + esc(titleOf(n.id)) + '<span class="cn-ver">' + esc(n.ver) + '</span></a>';
      });
      row.innerHTML = h;
      var slot = document.getElementById('start-neu-chips');
      if (slot) { slot.appendChild(row); var st = document.getElementById('start-neu-t'); if (st && items.length) { var f = items[0]; st.innerHTML = '<a href="#' + esc(f.id) + '" onclick="navTo(\'' + esc(f.id) + '\',document.querySelector(\'.nav-link[data-id=&quot;' + esc(f.id) + '&quot;]\'));return false;">' + esc(titleOf(f.id)) + '</a>' + (items.length > 1 ? ' <button type="button" class="start-neu-mehr" onclick="document.getElementById(\'start-neu-card\').classList.toggle(\'offen\');this.textContent=this.textContent.indexOf(\'weitere\')>-1?\'weniger\':\'und ' + (items.length - 1) + ' weitere\';">und ' + (items.length - 1) + ' weitere</button>' : ''); } }
      else notice.insertAdjacentElement('afterend', row);
    }
  } catch (e) {}
})();
// ── Suche auf der Startseite: nutzt navSearch und zeigt die Treffer im Inhalt ──
function coverSearch(val) {
  try {
    var out = document.getElementById('cover-search-results');
    var res = document.getElementById('nav-search-results');
    if (!out || !res) return;
    navSearch(val);
    out.innerHTML = res.innerHTML;
    out.classList.toggle('active', !!out.innerHTML.trim());
    res.innerHTML = ''; res.classList.remove('active');
    out.querySelectorAll('.nav-search-hit').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        var id = this.dataset.target;
        searchGo(id, this.dataset.q);
        out.innerHTML = ''; out.classList.remove('active');
        var inp = document.getElementById('cover-search'); if (inp) inp.value = '';
      });
    });
  } catch (e) {}
}
// ── Textlastige Tabellen am Handy als Karten: Spaltenköpfe als Etikett je Zelle ──
(function () {
  try {
    document.querySelectorAll('#main table, main table, section.chapter table').forEach(function (t) {
      if (t.classList.contains('cardify') || t.querySelector('input, select, button, textarea')) return;
      var heads = Array.prototype.map.call(t.querySelectorAll('thead th'), function (th) { return th.textContent.trim(); });
      if (heads.length < 2 || heads.length > 5) return;
      var rows = t.querySelectorAll('tbody tr'); if (!rows.length) return;
      var longest = 0, ok = true;
      rows.forEach(function (r) {
        if (r.children.length !== heads.length) ok = false;
        Array.prototype.forEach.call(r.children, function (td) { if (td.colSpan > 1 || td.rowSpan > 1) ok = false; longest = Math.max(longest, td.textContent.trim().length); });
      });
      if (!ok || longest < 60) return;
      rows.forEach(function (r) { Array.prototype.forEach.call(r.children, function (td, i) { if (i > 0 && heads[i]) td.setAttribute('data-label', heads[i]); }); });
      t.classList.add('cardify');
    });
  } catch (e) {}
})();
// ── Startseite V45.9: Einstiege, Themenübersicht, Weiterlesen, Stand ──
// Sprechende Namen für die Themenübersicht der Startseite (Seitenleiste behält ihre Ebenen-Namen)
var _startThemaNamen = {};
function startOpen(id) {
  var d = document.getElementById(id); if (!d) return;
  d.open = true;
  var top = d.getBoundingClientRect().top + window.scrollY - 70;
  window.scrollTo({ top: top, behavior: 'smooth' });
}
function kontaktAuf() {
  navTo('cover', null);
  setTimeout(function () { _navFixCancel(); startOpen('kontakt'); }, 350);
}
function vorAuf(k) {
  document.querySelectorAll('.vor-pfad').forEach(function (d) { d.open = d.id === 'vor-' + k; });
  startOpen('vor-' + k);
}
function _startRefresh() {
  try {
    var read = (typeof _getReadSet === 'function') ? _getReadSet() : new Set();
    document.querySelectorAll('.start-step-link, .start-thema a').forEach(function (a) { a.classList.toggle('read', read.has(a.getAttribute('data-step-id'))); });
    document.querySelectorAll('[data-vor]').forEach(function (i) {
      var l = document.querySelectorAll('#vor-' + i.getAttribute('data-vor') + ' .start-step-link'), n = 0;
      l.forEach(function (a) { if (read.has(a.getAttribute('data-step-id'))) n++; });
      i.textContent = n ? n + ' von ' + l.length + ' Kapiteln gelesen' : l.length + ' Kapitel';
      var u = document.querySelector('[data-vor-balken="' + i.getAttribute('data-vor') + '"]'); if (u) u.style.width = (l.length ? 100 * n / l.length : 0) + '%';
    });
    var lr = null; try { lr = JSON.parse(localStorage.getItem('greif_lastRead') || 'null'); } catch (e) {}
    var w = document.getElementById('start-weiter');
    if (w && lr && lr.id && document.getElementById(lr.id) && lr.id !== 'cover') {
      document.getElementById('start-weiter-t').textContent = lr.title;
      var pt = document.getElementById('read-progress-text');
      document.getElementById('start-weiter-d').textContent = pt ? pt.textContent : '';
      w.onclick = function () { navTo(lr.id, document.querySelector('.nav-link[data-id="' + lr.id + '"]')); return false; };
      w.href = '#' + lr.id;
      w.classList.add('hat-gelesen');
    }
    var rp = document.getElementById('readiness-pct'), st = document.getElementById('start-stand-t');
    if (rp && st && /\d/.test(rp.textContent)) st.textContent = 'Bereitschaftsgrad ' + rp.textContent.trim();
  } catch (e) {}
}
(function () {
  try {
    var body = document.getElementById('start-themen-body');
    if (body) {
      var html = '';
      document.querySelectorAll('#sidebar .nav-group').forEach(function (g) {
        var head = g.querySelector('.nav-group-header'); if (!head) return;
        var name = ''; head.childNodes.forEach(function (n) { if (n.nodeType === 3) name += n.textContent; });
        name = name.replace(/\s+/g, ' ').trim(); if (!name) return;
        if (_startThemaNamen[g.id]) name = _startThemaNamen[g.id];
        var links = '';
        g.querySelectorAll('.nav-link[data-id]').forEach(function (l) {
          var id = l.getAttribute('data-id'); var t = l.textContent.trim().replace(/&/g, '&amp;').replace(/</g, '&lt;');
          links += '<a data-step-id="' + id + '" href="#' + id + '">' + t + '</a>';
        });
        if (links) html += '<div class="start-thema"><div class="start-thema-h">' + name.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</div>' + links + '</div>';
      });
      body.innerHTML = html;
      body.addEventListener('click', function (e) {
        var a = e.target.closest('a[data-step-id]'); if (!a) return;
        e.preventDefault(); var id = a.getAttribute('data-step-id');
        navTo(id, document.querySelector('.nav-link[data-id="' + id + '"]'));
      });
    }
    _startRefresh(); setTimeout(_startRefresh, 1500);
  } catch (e) {}
})();
// ── Standard-Rucksack: Haken lokal speichern ──
// Gilt auch für die Mikronährstoffe. Läuft unverändert auf themen/notfallrucksack.html, dort ohne Bereitschaftsgrad.
(function () {
  var lager = typeof _store === 'undefined' ? localStorage : _store;
  function liste(key, sel, attr, sumId, wort, fertig) {
    var cbs = document.querySelectorAll(sel), box = document.getElementById(sumId), st = {};
    if (!cbs.length || !box) return function () {};
    function upd() {
      var n = 0; cbs.forEach(function (cb) { if (cb.checked) n++; cb.closest('.pack-row').classList.toggle('done', cb.checked); });
      box.querySelector('.cl-count').textContent = n + ' von ' + cbs.length + ' ' + wort + (n === cbs.length ? '. ' + fertig : '');
      box.querySelector('.cl-progress-bar').style.width = 100 * n / cbs.length + '%';
    }
    function laden() {
      try { st = JSON.parse(lager.getItem(key) || '{}') || {}; } catch (e) { st = {}; }
      cbs.forEach(function (cb) { var k = cb.getAttribute(attr); cb.checked = typeof punktAn === 'function' ? punktAn(k) : !!st[k]; });
      upd();
    }
    cbs.forEach(function (cb) {
      cb.addEventListener('change', function () { if (typeof punktUm === 'function') { punktUm(cb.getAttribute(attr)); return; } st[cb.getAttribute(attr)] = cb.checked; try { lager.setItem(key, JSON.stringify(st)); } catch (e) {} upd(); });
    });
    laden();
    return laden;
  }
  var a = liste('greif_pack72', '#pack-list .pack-cb', 'data-pack', 'pack-sum', 'gepackt', 'Rucksack steht.');
  var b = liste('greif_mikro', '#mikro-list .mikro-cb', 'data-mikro', 'mikro-sum', 'im Lager', 'Keine Lücke mehr.');
  window.packLaden = function () { a(); b(); };
  if (typeof punkteZeigen === 'function') punkteZeigen();
})();
// ── V45.13: Handy-Leiste, Knöpfe beim Scrollen, NEU-Liste kürzen ──
function mbarMenu() {
  var sb = document.getElementById('sidebar'); if (!sb) return;
  sb.classList.toggle('open');
  var m = document.getElementById('mbar-menu');
  if (m) { var o = sb.classList.contains('open'); m.textContent = o ? '✕' : '☰'; m.setAttribute('aria-label', o ? 'Menü schließen' : 'Menü öffnen'); }
}
function mbarSearch() {
  var sb = document.getElementById('sidebar'); if (!sb) return;
  if (!sb.classList.contains('open')) mbarMenu();
  sb.scrollTop = 0;
  setTimeout(function () { var i = document.getElementById('nav-search'); if (i) i.focus(); }, 250);
}
function _mbarSetTitle(id) {
  try {
    var n = document.getElementById('mbar-name'), k = document.getElementById('mbar-kicker'); if (!n || !k) return;
    if (!id || id === 'cover') { k.textContent = 'GREIF'; n.textContent = 'Krisenhandbuch'; return; }
    var l = document.querySelector('#sidebar .nav-link[data-id="' + id + '"]');
    var g = l && l.closest('.nav-group'), gh = g && g.querySelector('.nav-group-header');
    var gname = ''; if (gh) gh.childNodes.forEach(function (x) { if (x.nodeType === 3) gname += x.textContent; });
    k.textContent = gname.replace(/\s+/g, ' ').trim() || 'GREIF';
    n.textContent = l ? l.textContent.trim() : id;
  } catch (e) {}
}
(function () {
  try {
    // Menü-Symbol mitführen, wenn die Seitenleiste anders geschlossen wird (Link angetippt usw.)
    var sb = document.getElementById('sidebar'), m = document.getElementById('mbar-menu');
    if (sb && m && window.MutationObserver) new MutationObserver(function () {
      var o = sb.classList.contains('open'); m.textContent = o ? '✕' : '☰'; m.setAttribute('aria-label', o ? 'Menü schließen' : 'Menü öffnen');
      var was = document.body.classList.contains('menu-open');
      document.body.classList.toggle('menu-open', o);
      if (o && !was) {
        var al = sb.querySelector('.nav-link.active[data-id]');
        sb.scrollTop = (al && !window.__mbarCover) ? Math.max(0, al.offsetTop - sb.clientHeight / 3) : 0;
      }
    }).observe(sb, { attributes: true, attributeFilter: ['class'] });
    // Richtung merken: runter = Knöpfe weg, hoch = Knöpfe da
    var lastY = window.scrollY, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return; ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY, d = y - lastY;
        if (Math.abs(d) > 8) { document.body.classList.toggle('scroll-down', d > 0 && y > 300); lastY = y; }
        var cv = document.getElementById('cover');
        if (cv) { var onCover = cv.getBoundingClientRect().bottom > window.innerHeight * 0.5; if (onCover !== window.__mbarCover) { window.__mbarCover = onCover; _mbarSetTitle(onCover ? 'cover' : _activeNavId); } }
        ticking = false;
      });
    }, { passive: true });
    var cv0 = document.getElementById('cover'); window.__mbarCover = !!(cv0 && cv0.getBoundingClientRect().bottom > window.innerHeight * 0.5);
    _mbarSetTitle(window.__mbarCover ? 'cover' : (typeof _activeNavId !== 'undefined' ? _activeNavId : null));
  } catch (e) {}
})();
// V45.16: Länderkästen. Beim Sprung zu einem Ziel darin automatisch aufklappen, beim Drucken alle öffnen.
(function(){
  function openLand(el){ var d=el&&el.closest&&el.closest('details.land-box'); while(d){ d.open=true; d=d.parentElement&&d.parentElement.closest('details.land-box'); } }
  var _siv=Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView=function(o){
    try{openLand(this);}catch(e){}
    // V45.58: Sprung zu einem Abschnitt zeigt seine Überschrift, auch wenn er zugeklappt war
    if(this.matches('.acc-body')&&this.previousElementSibling){ if(typeof _kapitelAuf==='function') _kapitelAuf(this); return this.previousElementSibling.scrollIntoView(o); }
    // V45.18: Weite Sprünge sofort und mit Nachkorrektur (Kapitel werden erst beim Anzeigen vermessen)
    try{
      if(typeof _kapitelAuf==='function'&&!this.closest('#sidebar')) _kapitelAuf(this);
      var r=this.getBoundingClientRect(), far=Math.abs(r.top)>window.innerHeight*3;
      var inFixed=this.closest&&this.closest('#sidebar, .nav-search-results, #mbar');
      if(far && !inFixed){
        var off=(window.innerWidth<=1024?60:32);
        window.scrollTo({top:window.scrollY+r.top-off,behavior:'instant'});
        if(typeof _navFixTarget==='function') _navFixTarget(this,off);
        return;
      }
    }catch(e){}
    return _siv.apply(this,arguments);
  };
  // V45.18: Normale Ankerlinks (#id) über dieselbe Sprunglogik, damit sie trotz content-visibility genau landen
  document.addEventListener('click',function(e){
    if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey) return;
    var a=e.target.closest&&e.target.closest('a[href^="#"]'); if(!a) return;
    var id=decodeURIComponent(a.getAttribute('href').slice(1)); if(!id) return;
    var el=document.getElementById(id); if(!el) return;
    e.preventDefault();
    if(typeof _sprungMerken==='function') _sprungMerken(id);
    if(typeof _kapitelAuf==='function') _kapitelAuf(el);
    var off=(window.innerWidth<=1024?60:32), top=el.getBoundingClientRect().top+window.scrollY-off;
    var far=Math.abs(top-window.scrollY)>window.innerHeight*3;
    try{openLand(el);}catch(x){}
    window.scrollTo({top:top,behavior:far?'instant':'smooth'});
    if(typeof _navFixTarget==='function') _navFixTarget(el,off);
    if(typeof _titelZeigen==='function') _titelZeigen(id);
  });
  window._openLand=openLand;
  var _printOpened=[];
  window.addEventListener('beforeprint',function(){ _printOpened=[].slice.call(document.querySelectorAll('details.land-box:not([open])')); _printOpened.forEach(function(d){d.open=true;}); });
  window.addEventListener('afterprint',function(){ _printOpened.forEach(function(d){d.open=false;}); _printOpened=[]; });
})();

// Gruppenköpfe der Seitenleiste: Marker, solange in der (evtl. eingeklappten) Gruppe ein ungelesenes neues Kapitel liegt
function _refreshNewGroupBadges() {
  try {
    document.querySelectorAll('.nav-group-header .new-badge').forEach(function (b) { b.remove(); });
    var counts = new Map();
    document.querySelectorAll('#sidebar .nav-link.is-new:not(.read)').forEach(function (l) {
      var g = l.closest('.nav-group');
      if (g) counts.set(g, (counts.get(g) || 0) + 1);
    });
    counts.forEach(function (n, g) {
      var head = g.querySelector('.nav-group-header');
      if (!head) return;
      var b = document.createElement('span');
      b.className = 'new-badge';
      b.style.marginRight = 'auto';
      b.textContent = n > 1 ? (n + ' NEU') : 'NEU';
      var arrow = head.querySelector('.nav-arrow');
      head.insertBefore(b, arrow || null);
    });
  } catch (e) {}
}
_refreshNewGroupBadges();
// Start: nur die Gruppe des aktuellen Kapitels offen, auf der Startseite alle zu
try { _navOnlyGroup((typeof _activeNavId !== 'undefined' && _activeNavId && _navGroupMap[_activeNavId]) || (location.hash && _navGroupMap[location.hash.slice(1)]) || null); } catch (e) {}
if (typeof _markSectionRead === 'function') {
  var _origMarkRead = _markSectionRead;
  // Entprellt: Lesemarkierung feuert beim Scrollen sehr oft. Die Oberfläche wird höchstens
  // einmal nach einer Scrollpause aktualisiert, sonst ruckelt das Scrollen am Handy.
  var _uiRefreshTimer = null;
  _markSectionRead = function (sid) {
    _origMarkRead(sid);
    if (_uiRefreshTimer) clearTimeout(_uiRefreshTimer);
    _uiRefreshTimer = setTimeout(function () { _uiRefreshTimer = null; _refreshNewGroupBadges(); _startRefresh(); }, 600);
  };
}

// Pflanzenfotos: kleine Vorschau, Antippen öffnet groß. Ohne Skript öffnet der Link das Bild selbst.
(function () {
  var links = [].slice.call(document.querySelectorAll('.pf a[data-nw]')), d, img, txt, i = 0, reihe = [];
  if (!links.length || !window.HTMLDialogElement) return;
  function zeig(n) {
    i = (n + reihe.length) % reihe.length;
    var a = reihe[i], k = a.querySelector('img'), p = a.closest('.pf-p'), nw = document.getElementById(a.dataset.nw);
    img.src = a.getAttribute('href'); img.alt = k.alt;
    var b = document.createElement('b'); b.textContent = p.querySelector('.pf-n').textContent.trim();
    if (p.classList.contains('pf-gift')) b.className = 'gift';
    var q = document.createElement('small'); if (nw) q.innerHTML = nw.innerHTML;
    txt.replaceChildren(b, document.createElement('br'), k.alt.slice(k.alt.indexOf('. ') + 2), q);
  }
  function bau() {
    d = document.createElement('dialog'); d.id = 'pf-gross'; d.setAttribute('aria-label', 'Foto groß');
    d.innerHTML = '<img alt=""><div class="pf-t" aria-live="polite"></div><div class="pf-k"><button type="button" aria-label="Voriges Foto">◀</button><button type="button">Schließen</button><button type="button" aria-label="Nächstes Foto">▶</button></div>';
    document.body.appendChild(d); img = d.querySelector('img'); txt = d.querySelector('.pf-t');
    var k = d.querySelectorAll('button');
    k[0].onclick = function () { zeig(i - 1); }; k[1].onclick = function () { d.close(); }; k[2].onclick = function () { zeig(i + 1); };
    img.onclick = function () { d.close(); };
    d.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'ArrowLeft') zeig(i - 1); else if (e.key === 'ArrowRight') zeig(i + 1);
    });
    d.addEventListener('close', function () { img.removeAttribute('src'); });
  }
  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); if (!d) bau();
      reihe = [].slice.call(a.closest('.pf-g').querySelectorAll('a[data-nw]'));
      zeig(reihe.indexOf(a)); d.showModal(); d.querySelectorAll('button')[1].focus();
    });
  });
  // Fotos fürs Offline-Lesen in Ruhe nachladen, nicht im Datensparmodus. Eigener Speicher, bleibt bei neuen Versionen erhalten.
  window.addEventListener('load', function () {
    setTimeout(async function () {
      try {
        if (!navigator.serviceWorker || !navigator.serviceWorker.controller || (navigator.connection && navigator.connection.saveData)) return;
        var c = await caches.open('pflanzenfotos-1');
        for (var a of links) for (var u of [a.querySelector('img').getAttribute('src'), a.getAttribute('href')]) if (!(await c.match(u))) await c.add(u);
      } catch (e) {}
    }, 5000);
  });
})();
