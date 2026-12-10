// Customer dashboard (/de/konto): sign in with the Digistore license key, run the full website check, every tool, and
// show how to connect Claude/ChatGPT. No inline code (CSP script-src 'self'); third-party text only via textContent.
(function () {
  "use strict";
  // Language: the English page loads /konto-i18n-en.js first, which sets window.KONTO_EN (German text -> English).
  var EN_T = window.KONTO_EN || null;
  var LANG = EN_T ? "en" : "de";
  var LOCALE = EN_T ? "en-US" : "de-DE";
  function L(s) { return EN_T && Object.prototype.hasOwnProperty.call(EN_T, s) ? EN_T[s] : s; }
  var STORE = "seoLicenseKey";
  var $ = function (id) { return document.getElementById(id); };

  // ---------- tiny DOM helpers (text nodes only, no HTML parsing) ----------
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function add(parent) { for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]); return parent; }
  function clear(node) { while (node.firstChild) node.removeChild(node.firstChild); }
  function fmt(n, digits) { return typeof n === "number" ? n.toLocaleString(LOCALE, { maximumFractionDigits: digits === undefined ? 0 : digits }) : "–"; }
  function dateDe(iso) { var d = new Date(iso); return isNaN(d.getTime()) ? "–" : d.toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" }); }
  // ---------- exports (CSV for Excel, PDF via the browser's print dialog) ----------
  function saveFile(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type }));
    a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  // Cells come from third-party data: neutralise spreadsheet formulas (=, +, -, @, tab, CR) and quote every cell.
  function csvCell(v) {
    var en = typeof EN_T !== "undefined" && EN_T;
    if (typeof v === "number") return isFinite(v) ? (en ? String(v) : String(v).replace(".", ",")) : "";
    var t = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    if (/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return '"' + t.replace(/"/g, '""') + '"';
  }
  // German Excel expects ";" and decimal commas, English Excel "," and decimal points.
  function toCsv(rows) { var sep = EN_T ? "," : ";"; return "\uFEFF" + rows.map(function (r) { return r.map(csvCell).join(sep); }).join("\r\n") + "\r\n"; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function slug(t) { return String(t || "bericht").toLowerCase().replace(/[^a-z0-9.-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "bericht"; }
  function printReport(mode, title) {
    var old = document.title;
    $("printhead").textContent = title + L(" · erstellt am ") + new Date().toLocaleDateString(LOCALE, { day: "numeric", month: "long", year: "numeric" });
    document.body.setAttribute("data-print", mode);
    document.title = title;
    window.addEventListener("afterprint", function done() { document.title = old; document.body.removeAttribute("data-print"); window.removeEventListener("afterprint", done); });
    window.print();
  }

  function link(href, text) { var a = el("a", "", text || href); if (/^https?:\/\//.test(href)) { a.href = href; a.rel = "noopener nofollow"; a.target = "_blank"; } return a; }

  // ---------- key storage ----------
  function getKey() { try { return sessionStorage.getItem(STORE) || localStorage.getItem(STORE) || ""; } catch (e) { return ""; } }
  function setKey(k, remember) {
    try { sessionStorage.setItem(STORE, k); if (remember) localStorage.setItem(STORE, k); else localStorage.removeItem(STORE); } catch (e) { /* private mode: key lives in memory only */ }
    memKey = k;
  }
  function dropKey() { try { sessionStorage.removeItem(STORE); localStorage.removeItem(STORE); } catch (e) { /* ignore */ } memKey = ""; }
  var memKey = getKey();

  // ---------- API ----------
  async function api(method, path, body) {
    var headers = { accept: "application/json" };
    if (memKey) headers["x-license-key"] = memKey;
    if (body !== undefined) headers["content-type"] = "application/json";
    try {
      var r = await fetch(path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) });
      var j = {};
      try { j = await r.json(); } catch (e) { /* empty */ }
      if (j && j.license) showLicense(j.license);
      return { ok: r.ok, status: r.status, body: j };
    } catch (e) {
      return { ok: false, status: 0, body: {} };
    }
  }
  function errText(out) {
    var c = out.body && out.body.error;
    if (!out.status) return L("Keine Verbindung. Bitte Internet prüfen und nochmal versuchen.");
    if (c === "credits_exhausted") return L("Nicht genug Credits übrig (benötigt: ") + (out.body.credits_needed || "?") + L("). Sie werden mit der nächsten Zahlung aufgefüllt – oder hol dir ein Paket unter „Preise“.");
    if (c === "license_inactive") return L("Dein Paket ist nicht aktiv (abgelaufen, erstattet oder gesperrt).");
    if (c === "license_unknown") return L("Dieser Schlüssel ist noch nicht aktiviert. Bitte beim ersten Mal die Bestellnummer dazu eingeben.");
    if (c === "license_throttled") return L("Zu viele Fehlversuche. Bitte später nochmal versuchen.");
    if (c === "license_not_paid_yet") return L("Dein Kauf ist gültig, aber die erste Zahlung ist noch nicht eingegangen (z. B. während der kostenlosen Testphase). Die Credits gibt es mit der ersten Zahlung.");
    if (c === "activation_failed") return L("Bestellnummer und Schlüssel passen nicht zu einem aktiven Kauf. Bitte genau aus der Digistore-E-Mail kopieren.");
    if (c === "license_check_unavailable") return L("Die Prüfung bei Digistore24 ist gerade nicht erreichbar. Es wurde nichts abgebucht – bitte in ein paar Minuten nochmal.");
    if (c === "licenses_unavailable") return L("Pakete sind auf diesem Server noch nicht freigeschaltet.");
    if (c === "invalid_input" || c === "unsupported_parameters") {
      var issues = out.body.issues && out.body.issues.length ? " (" + out.body.issues.map(function (i) { return (i.path ? i.path + ": " : "") + i.message; }).join("; ") + ")" : "";
      return L("Diese Eingabe passt nicht") + issues + L(". Es wurden keine Credits verbraucht.");
    }
    if (c === "no_results") return L("Keine Daten gefunden für diese Eingabe.");
    if (c === "rate_limited" || c === "rate_limit" || c === "budget_exhausted") return L("Gerade sehr viel los. Bitte in einer Minute nochmal versuchen – es wurde nichts abgebucht.");
    return L("Der Datenanbieter ist gerade nicht erreichbar. Die Credits wurden zurückgebucht.");
  }

  // ---------- account bar ----------
  var lastLicense = null;
  function showLicense(l) {
    lastLicense = l;
    var name = l.plan && l.plan.name ? (l.plan.name[LANG] || l.plan.name.de) : L("Paket");
    $("acc-plan").textContent = name + (l.status === "active" ? "" : " · " + ({ expired: L("abgelaufen"), blocked: L("gesperrt") }[l.status] || l.status));
    $("acc-period").textContent = (l.status === "active" ? (l.plan && l.plan.recurring ? L("nächste Auffüllung / gültig bis ") : L("gültig bis ")) : L("Ende: ")) + dateDe(l.period_end);
    $("acc-credits").textContent = fmt(l.credits_left) + L(" von ") + fmt(l.credits_total);
    var pct = l.credits_total ? Math.round((l.credits_left / l.credits_total) * 100) : 0;
    var bar = $("acc-bar");
    bar.className = "scorebar" + (pct < 15 ? " bad" : pct > 50 ? " ok" : "");
    bar.firstChild.style.width = pct + "%";
    var used = l.credits_total ? 100 - pct : 0, warn = $("acc-warn");
    warn.className = "usage-warn" + (used >= 90 ? " bad" : "");
    warn.textContent = l.status !== "active" ? "" : l.credits_left <= 0 ? L("Deine Credits für diesen Zeitraum sind aufgebraucht. Mit der nächsten Zahlung wird aufgefüllt – oder du kaufst ein weiteres Paket.") :
      used >= 90 ? L("Achtung: ") + used + L(" % deiner Credits sind verbraucht. Noch ") + fmt(l.credits_left) + L(" übrig.") :
      used >= 75 ? used + L(" % deiner Credits sind verbraucht. Noch ") + fmt(l.credits_left) + L(" übrig.") : "";
    warn.hidden = !warn.textContent;
  }

  function fillKeyInGuides() {
    var nodes = document.querySelectorAll(".keyfill");
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (!n.getAttribute("data-template")) n.setAttribute("data-template", n.textContent);
      n.textContent = n.getAttribute("data-template").split(L("DEIN-LIZENZSCHLUESSEL")).join(memKey || L("DEIN-LIZENZSCHLUESSEL"));
    }
    $("kikeynote").textContent = memKey ? L("Dein Schlüssel ist unten schon eingesetzt – einfach kopieren.") : L("Melde dich oben an, dann steht dein Schlüssel automatisch in den Anleitungen. Sonst ersetze DEIN-LIZENZSCHLUESSEL durch deinen Schlüssel.");
  }

  function signedIn(on) {
    $("login").hidden = on;
    $("app").hidden = !on;
    $("logout").hidden = !on;
    fillKeyInGuides();
  }

  // ---------- login ----------
  $("loginform").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var key = $("lkey").value.trim(), order = $("lorder").value.trim();
    var msg = $("lmsg");
    msg.className = "status-line";
    if (key.length < 8) { msg.textContent = L("Bitte den Lizenzschlüssel aus der Digistore-E-Mail eintragen."); msg.className = "status-line bad"; return; }
    $("lgo").disabled = true;
    msg.textContent = L("Prüfe deinen Schlüssel …");
    memKey = key;
    var out = order ? await api("POST", "/api/v1/license/activate", { order_id: order, license_key: key }) : await api("GET", "/api/v1/license");
    $("lgo").disabled = false;
    if (!out.ok) { memKey = ""; msg.textContent = errText(out); msg.className = "status-line bad"; return; }
    setKey(key, $("lremember").checked);
    msg.textContent = "";
    $("lkey").value = ""; $("lorder").value = "";
    signedIn(true);
    loadTools();
  });
  $("logout").addEventListener("click", function () { dropKey(); signedIn(false); clear($("fresults")); $("fresults").hidden = true; });
  $("refresh").addEventListener("click", async function () {
    var out = await api("GET", "/api/v1/license");
    $("appmsg").textContent = out.ok ? L("Aktualisiert.") : errText(out);
  });

  // ---------- tabs ----------
  var tabs = document.querySelectorAll("#tabs .tab");
  function openTab(name) {
    for (var i = 0; i < tabs.length; i++) {
      var t = tabs[i], on = t.getAttribute("data-tab") === name;
      t.setAttribute("aria-selected", on ? "true" : "false");
    }
    ["full", "ai", "tools"].forEach(function (n) { $("panel-" + n).hidden = n !== name; });
    if (name === "connect") $("ki").scrollIntoView({ behavior: "smooth", block: "start" });
  }
  for (var ti = 0; ti < tabs.length; ti++) tabs[ti].addEventListener("click", function () { openTab(this.getAttribute("data-tab")); });

  // ---------- copy buttons ----------
  var copies = document.querySelectorAll("button.copy");
  for (var ci = 0; ci < copies.length; ci++) {
    copies[ci].addEventListener("click", async function () {
      var b = this, src = $(b.getAttribute("data-copy"));
      try { await navigator.clipboard.writeText(src.textContent); b.textContent = L("Kopiert ✓"); } catch (e) { b.textContent = L("Bitte markieren und kopieren"); }
      setTimeout(function () { b.textContent = L("Kopieren"); }, 2000);
    });
  }

  // ======================================================================
  // Full website check
  // ======================================================================
  var PAGE_CHECKS = {
    no_title: [L("Kein Seitentitel"), L("Jede Seite braucht einen eigenen <title> mit Leistung und Ort, ca. 50–60 Zeichen.")],
    title_too_long: [L("Titel zu lang"), L("Google schneidet ab ca. 60 Zeichen ab. Das Wichtigste nach vorne.")],
    title_too_short: [L("Titel zu kurz"), L("Nutze den Platz: Leistung, Ort und Firmenname, ca. 50–60 Zeichen.")],
    no_description: [L("Keine Meta-Beschreibung"), L("Schreibe 1–2 Sätze (ca. 150 Zeichen), die zum Klicken einladen. Google zeigt sie oft unter dem Titel.")],
    no_h1_tag: [L("Keine Hauptüberschrift (H1)"), L("Jede Seite braucht genau eine H1, die sagt, worum es geht.")],
    duplicate_title_tag: [L("Titel doppelt vorhanden"), L("Nur ein <title> pro Seite.")],
    duplicate_meta_tags: [L("Meta-Angaben doppelt"), L("Doppelte Meta-Tags entfernen.")],
    no_image_alt: [L("Bilder ohne Alternativtext"), L("Jedes Bild braucht einen kurzen beschreibenden Alt-Text – gut für Google und Barrierefreiheit.")],
    no_image_title: null,
    high_loading_time: [L("Seite lädt langsam"), L("Bilder verkleinern (WebP), unnötige Skripte entfernen, gutes Hosting.")],
    high_waiting_time: [L("Server antwortet langsam"), L("Caching aktivieren oder Hosting prüfen.")],
    is_redirect: [L("Adresse leitet weiter"), L("Verlinke und melde bei Google die Endadresse, nicht die Weiterleitung.")],
    is_4xx_code: [L("Seite nicht gefunden (4xx)"), L("Die Adresse liefert einen Fehler – prüfen oder weiterleiten.")],
    is_5xx_code: [L("Serverfehler (5xx)"), L("Der Server meldet einen Fehler – Hosting/Website prüfen.")],
    is_broken: [L("Seite defekt"), L("Die Seite konnte nicht richtig geladen werden.")],
    low_content_rate: [L("Wenig sichtbarer Text"), L("Mehr hilfreichen Text ergänzen: Leistungen, Ablauf, Preise, FAQ.")],
    low_character_count: [L("Sehr wenig Text"), L("Google und KI brauchen Text, um dich zu verstehen. Mindestens einige Absätze.")],
    has_render_blocking_resources: [L("Blockierende Skripte/Styles"), L("CSS/JS verzögert laden oder zusammenfassen.")],
    no_favicon: [L("Kein Favicon"), L("Ein kleines Logo-Symbol für den Browser-Tab und die Google-Ergebnisse hinterlegen.")],
    no_doctype: [L("Kein Doctype"), L("<!doctype html> an den Anfang der Seite.")],
    no_encoding_meta_tag: [L("Zeichensatz fehlt"), L("<meta charset=\"utf-8\"> ergänzen.")],
    https_to_http_links: [L("Links auf unsichere http-Seiten"), L("Links auf https umstellen.")],
    is_http: [L("Seite ohne https"), L("SSL-Zertifikat einrichten (bei den meisten Hostern kostenlos).")],
    large_page_size: [L("Seite sehr groß"), L("Bilder und Skripte verkleinern.")],
    size_greater_than_3mb: [L("Seite größer als 3 MB"), L("Bilder stark komprimieren.")],
    has_meta_refresh_redirect: [L("Meta-Refresh-Weiterleitung"), L("Durch eine echte 301-Weiterleitung ersetzen.")],
    canonical_to_redirect: [L("Canonical zeigt auf Weiterleitung"), L("Canonical auf die Endadresse setzen.")],
    canonical_to_broken: [L("Canonical zeigt auf defekte Seite"), L("Canonical korrigieren.")],
    deprecated_html_tags: [L("Veraltete HTML-Tags"), L("Veraltete Tags ersetzen.")],
    lorem_ipsum: [L("Platzhaltertext gefunden"), L("„Lorem ipsum“ durch echten Text ersetzen.")],
    irrelevant_description: [L("Beschreibung passt nicht zum Inhalt"), L("Meta-Beschreibung an den Seiteninhalt anpassen.")],
    irrelevant_title: [L("Titel passt nicht zum Inhalt"), L("Titel an den Seiteninhalt anpassen.")],
    seo_friendly_url: null, is_https: null, has_html_doctype: null, is_www: null, canonical: null
  };
  var DNS_DE = {
    nxdomain: [L("Domain existiert nicht"), L("Schreibweise prüfen.")],
    lookup_incomplete: [L("DNS-Abfrage unvollständig"), L("Später nochmal prüfen.")],
    no_address: [L("Domain ohne www zeigt auf keinen Server"), L("Beim Hoster einen A-Eintrag für die Domain ohne www setzen.")],
    no_ipv6: [L("Kein IPv6"), L("Optional: beim Hoster einen AAAA-Eintrag aktivieren.")],
    few_nameservers: [L("Weniger als zwei Nameserver"), L("Beim Domain-Anbieter einen zweiten Nameserver eintragen.")],
    null_mx: [L("Domain empfängt bewusst keine E-Mails"), ""],
    no_mx: [L("Kann keine E-Mails empfangen (kein MX)"), L("Falls du E-Mails unter der Domain nutzt: MX-Eintrag deines Mail-Anbieters setzen.")],
    spf_missing: [L("Kein SPF-Schutz"), L("Jeder kann E-Mails in deinem Namen fälschen. SPF-Eintrag deines Mail-Anbieters im DNS setzen.")],
    spf_multiple: [L("Mehrere SPF-Einträge"), L("Zu einem einzigen SPF-Eintrag zusammenfassen.")],
    spf_pass_all: [L("SPF erlaubt jedem das Senden (+all)"), L("Auf ~all oder -all ändern.")],
    spf_no_all: [L("SPF ohne Abschluss"), L("Mit ~all oder -all abschließen.")],
    spf_ok: [L("SPF-Schutz vorhanden"), ""],
    dmarc_missing: [L("Kein DMARC"), L("DMARC-Eintrag (_dmarc) setzen, z. B. mit p=quarantine – schützt vor gefälschten Mails in deinem Namen.")],
    dmarc_multiple: [L("Mehrere DMARC-Einträge"), L("Nur einen DMARC-Eintrag behalten.")],
    dmarc_monitor_only: [L("DMARC nur im Beobachtungsmodus"), L("Nach ein paar Wochen auf p=quarantine umstellen.")],
    dmarc_enforced: [L("DMARC aktiv"), ""],
    dmarc_no_reports: [L("DMARC ohne Berichte"), L("rua=mailto:… ergänzen, um Berichte zu bekommen.")],
    no_caa: [L("Kein CAA-Eintrag"), L("Optional: festlegen, welche Stelle SSL-Zertifikate ausstellen darf.")]
  };
  var LH = { performance: L("Ladezeit"), accessibility: L("Barrierefreiheit"), best_practices: L("Technik"), seo: L("Google-Grundlagen") };
  var METRICS = {
    first_contentful_paint: L("Erster Inhalt sichtbar"), largest_contentful_paint: L("Hauptinhalt sichtbar (LCP)"), total_blocking_time: L("Blockierzeit"),
    cumulative_layout_shift: L("Layout-Verschiebung (CLS)"), speed_index: L("Speed Index"), time_to_interactive: L("Bedienbar nach"), server_response_time: L("Server-Antwortzeit")
  };

  var items = []; // checklist items of the current full check: { ok, title, how, area, weight }
  function check(list, ok, title, how, area, weight) {
    var it = { ok: ok, title: title, how: how || "", area: area, weight: weight || 1 };
    items.push(it);
    var li = el("li", ok === true ? "ok" : ok === false ? "bad" : "na");
    add(li, el("span", "mark", ok === true ? "✓" : ok === false ? "!" : "–"), el("span", "", title));
    if (ok === false && how) add(li, el("span", "how", how));
    list.appendChild(li);
  }
  function section(title, sub) {
    var card = el("article", "card result report-card");
    add(card, el("h3", "", title));
    if (sub) add(card, el("p", "note", sub));
    $("fresults").appendChild(card);
    return card;
  }
  function kv(card, rows) {
    var dl = el("dl", "kv");
    rows.forEach(function (r) { if (r[1] === undefined) return; add(dl, el("dt", "", r[0]), r[1] instanceof Node ? add(el("dd"), r[1]) : el("dd", "", r[1] === null || r[1] === "" ? "–" : r[1])); });
    card.appendChild(dl);
    return dl;
  }
  function failed(card, out) { add(card, el("p", "verdict bad", errText(out))); }
  function scoreClass(n) { return n >= 90 ? "ok" : n >= 50 ? "warn" : "bad"; }
  function bars(card, scores) {
    var wrap = el("div", "lhscores");
    Object.keys(LH).forEach(function (k) {
      var v = scores && typeof scores[k] === "number" ? scores[k] : null;
      var box = el("div", "lhscore");
      add(box, el("span", "score small " + (v === null ? "" : scoreClass(v)), v === null ? "–" : v), el("span", "fine", LH[k]));
      wrap.appendChild(box);
    });
    card.appendChild(wrap);
  }
  function hostOf(u) { try { return new URL(u).hostname; } catch (e) { return ""; } }

  function renderContent(out) {
    var card = section(L("Inhalt und Überschriften"), L("Was Google und KI auf deiner Seite lesen."));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    var words = typeof r.text === "string" ? r.text.split(/\s+/).filter(Boolean).length : 0;
    var hs = Array.isArray(r.headings) ? r.headings : [];
    var links = Array.isArray(r.links) ? r.links : [];
    var host = hostOf(r.url);
    var internal = links.filter(function (l) { return hostOf(l.url) === host; }).length;
    kv(card, [[L("Titel"), r.title || "–"], [L("Wörter auf der Seite"), fmt(words)], [L("Überschriften"), fmt(hs.length)], [L("Links"), fmt(links.length) + L(" (davon ") + fmt(internal) + L(" intern)")]]);
    var list = el("ul", "checklist");
    check(list, words >= 300, words >= 300 ? L("Genug Text (") + fmt(words) + L(" Wörter)") : L("Wenig Text (") + fmt(words) + L(" Wörter)"), L("Mindestens 300 Wörter: Leistungen, Ablauf, Preise, Einzugsgebiet, häufige Fragen."), L("Inhalt"));
    var h1 = hs.filter(function (h) { return h.level === 1; }).length;
    check(list, h1 === 1, h1 === 1 ? L("Genau eine Hauptüberschrift (H1)") : h1 === 0 ? L("Keine Hauptüberschrift (H1)") : h1 + L(" Hauptüberschriften (H1)"), L("Genau eine H1 pro Seite, mit Leistung und Ort."), L("Inhalt"));
    check(list, hs.filter(function (h) { return h.level === 2; }).length >= 2, L("Gliederung mit Zwischenüberschriften (H2)"), L("Text mit 2–6 H2-Überschriften gliedern – hilft Lesern, Google und KI."), L("Inhalt"));
    card.appendChild(list);
    if (hs.length) {
      var d = el("details", "answer");
      add(d, el("summary", "", L("Gliederung der Seite ansehen (") + hs.length + ")"));
      var ul = el("ul", "outline");
      hs.slice(0, 40).forEach(function (h) { add(ul, el("li", "h" + Math.min(4, h.level || 4), L("H") + h.level + " · " + h.text)); });
      d.appendChild(ul);
      card.appendChild(d);
    }
    return r;
  }

  function renderAudit(out) {
    var card = section(L("Google-Grundlagen der Seite"), L("Titel, Beschreibung, Struktur und technische Prüfpunkte."));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    var tl = r.title ? r.title.length : 0, dl = r.description ? r.description.length : 0;
    kv(card, [
      [L("Status"), r.http_status], [L("Titel (") + tl + L(" Zeichen)"), r.title || L("fehlt")], [L("Beschreibung (") + dl + L(" Zeichen)"), r.description || L("fehlt")],
      [L("Canonical"), r.canonical || "–"], [L("Überschriften"), L("H1: ") + fmt(r.h1_count) + L(" · H2: ") + fmt(r.h2_count)],
      [L("Links"), fmt(r.internal_links) + L(" intern · ") + fmt(r.external_links) + L(" extern")], [L("Bilder"), fmt(r.images)],
      [L("Seitengröße"), r.size_bytes ? fmt(r.size_bytes / 1024) + " KB" : "–"], [L("Ladezeit (Server)"), r.load_time_ms ? fmt(r.load_time_ms) + " ms" : "–"],
      [L("On-Page-Wert"), typeof r.onpage_score === "number" ? fmt(r.onpage_score, 1) + L(" von 100") : "–"]
    ]);
    var list = el("ul", "checklist");
    check(list, r.http_status === 200, r.http_status === 200 ? L("Seite erreichbar (200)") : L("Seite antwortet mit Status ") + r.http_status, L("Die Seite muss mit 200 antworten."), L("Technik"), 2);
    check(list, tl >= 30 && tl <= 65, !tl ? L("Kein Seitentitel") : tl < 30 ? L("Titel zu kurz (") + tl + ")" : tl > 65 ? L("Titel zu lang (") + tl + ")" : L("Titel gut (") + tl + L(" Zeichen)"), L("Titel mit 30–65 Zeichen: Leistung + Ort + Name."), L("Google"), 2);
    check(list, dl >= 70 && dl <= 170, !dl ? L("Keine Meta-Beschreibung") : dl < 70 ? L("Beschreibung zu kurz (") + dl + ")" : dl > 170 ? L("Beschreibung zu lang (") + dl + ")" : L("Beschreibung gut (") + dl + L(" Zeichen)"), L("Beschreibung mit 70–170 Zeichen, die zum Klicken einlädt."), L("Google"), 2);
    check(list, Boolean(r.canonical), r.canonical ? L("Canonical gesetzt") : L("Kein Canonical"), L("<link rel=\"canonical\"> auf die eigene Adresse setzen – verhindert doppelte Inhalte."), L("Google"));
    var triggered = Array.isArray(r.checks_triggered) ? r.checks_triggered : [];
    triggered.forEach(function (c) {
      var m = PAGE_CHECKS[c];
      if (m === null || ["no_title", "no_description", "no_h1_tag", "title_too_long", "title_too_short"].indexOf(c) >= 0) return;
      if (m) check(list, false, m[0], m[1], L("Technik"));
    });
    card.appendChild(list);
    var other = triggered.filter(function (c) { return PAGE_CHECKS[c] === undefined; });
    if (other.length) { add(card, el("p", "note", L("Weitere technische Hinweise:"))); var ch = el("ul", "chips soft"); other.slice(0, 20).forEach(function (c) { ch.appendChild(el("li", "", c.replace(/_/g, " "))); }); card.appendChild(ch); }
  }

  function renderLighthouse(out, device) {
    var card = section(L("Ladezeit ") + (device === "mobile" ? L("auf dem Handy") : L("am Computer")), L("Google-Lighthouse-Messung. Werte schwanken um ein paar Punkte."));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    bars(card, r.scores);
    var m = r.metrics || {};
    var rows = Object.keys(METRICS).filter(function (k) { return m[k] && m[k].display; }).map(function (k) { return [METRICS[k], m[k].display]; });
    if (rows.length) kv(card, rows);
    var list = el("ul", "checklist");
    var p = r.scores && r.scores.performance;
    if (typeof p === "number") check(list, p >= 70, L("Ladezeit-Note ") + (device === "mobile" ? L("Handy") : L("Computer")) + ": " + p, L("Bilder verkleinern (WebP), Lazy-Loading, weniger Skripte und Schriften."), L("Tempo"), device === "mobile" ? 3 : 1);
    var s = r.scores && r.scores.seo;
    if (typeof s === "number" && device === "mobile") check(list, s >= 90, L("Lighthouse-SEO-Note: ") + s, L("Lighthouse-SEO-Hinweise abarbeiten (Titel, Beschreibung, lesbare Schrift, Linktexte)."), L("Google"));
    var a = r.scores && r.scores.accessibility;
    if (typeof a === "number" && device === "mobile") check(list, a >= 80, L("Barrierefreiheit: ") + a, L("Kontraste, Alt-Texte und Beschriftungen verbessern."), L("Technik"));
    card.appendChild(list);
    var ops = Array.isArray(r.opportunities) ? r.opportunities : [];
    if (ops.length) {
      add(card, el("p", "label", L("Größte Bremsen:")));
      var ul = el("ul", "tips");
      ops.slice(0, 8).forEach(function (o) { add(ul, el("li", "", o.title + (o.display ? " – " + o.display : ""))); });
      card.appendChild(ul);
    }
  }

  function renderSiteCheck(out, skipped) {
    var card = section(L("SSL, Sitemap und Links"), L("Zertifikat, Sitemap und zwei Links deiner Seite direkt geprüft."));
    if (skipped) { add(card, el("p", "note", skipped)); return; }
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    var tls = (r.page && r.page.tls) || {};
    var days = tls.valid_until ? Math.round((new Date(tls.valid_until).getTime() - Date.now()) / 86400000) : null;
    kv(card, [
      [L("Seite"), r.page ? (r.page.status || r.page.outcome) + (r.page.redirect_url ? " → " + r.page.redirect_url : "") : "–"],
      [L("SSL-Zertifikat"), tls.verified ? L("gültig") + (tls.valid_until ? " bis " + dateDe(tls.valid_until) : "") : L("nicht bestätigt")],
      [L("Verschlüsselung"), tls.protocol || "–"],
      [L("Sitemap"), r.sitemap ? (r.sitemap.status === 200 ? (r.sitemap.format ? L("gefunden (") + r.sitemap.format + ")" : L("Datei da, Format unklar")) : L("nicht gefunden (") + (r.sitemap.status || r.sitemap.outcome) + ")") : "–"]
    ]);
    var list = el("ul", "checklist");
    check(list, Boolean(tls.verified), tls.verified ? L("SSL-Zertifikat gültig") : L("SSL-Zertifikat nicht gültig"), L("SSL-Zertifikat beim Hoster einrichten oder erneuern."), L("Technik"), 3);
    if (days !== null) check(list, days > 14, L("Zertifikat läuft noch ") + days + L(" Tage"), L("Zertifikat bald erneuern oder automatische Verlängerung prüfen."), L("Technik"));
    check(list, Boolean(r.sitemap && r.sitemap.format), r.sitemap && r.sitemap.format ? L("Sitemap vorhanden") : L("Keine Sitemap unter /sitemap.xml"), L("Sitemap erzeugen (z. B. per WordPress-SEO-Plugin) und in der Google Search Console einreichen."), L("Google"));
    check(list, (r.broken_links_count || 0) === 0, (r.broken_links_count || 0) === 0 ? L("Geprüfte Links funktionieren") : r.broken_links_count + L(" kaputte Links"), L("Kaputte Links korrigieren oder weiterleiten."), L("Technik"));
    card.appendChild(list);
    var links = Array.isArray(r.links) ? r.links : [];
    if (links.length) {
      var ul = el("ul", "tips");
      var STATE = { reachable: "erreichbar", redirect: "leitet weiter", broken: "kaputt", restricted: L("geschützt"), server_error: L("Serverfehler"), head_not_supported: L("nicht prüfbar"), not_checked: L("nicht geprüft"), other_response: L("andere Antwort") };
      links.forEach(function (l) { add(ul, add(el("li"), link(l.url), document.createTextNode(" – " + (STATE[l.state] || l.state) + (l.status ? " (" + l.status + ")" : "")))); });
      card.appendChild(ul);
    }
  }

  function renderDns(out) {
    var card = section(L("Domain und E-Mail-Schutz"), L("Kann jemand E-Mails in deinem Namen fälschen? Sind die DNS-Einträge sauber?"));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    var rec = r.records || {};
    kv(card, [
      [L("Server (A)"), (rec.a || []).join(", ") || "–"], [L("IPv6 (AAAA)"), (rec.aaaa || []).join(", ") || "–"],
      [L("Mail-Server (MX)"), (rec.mx || []).map(function (m) { return m.host; }).join(", ") || "–"],
      [L("SPF"), rec.spf || L("fehlt")], [L("DMARC"), rec.dmarc && rec.dmarc.record ? rec.dmarc.record : L("fehlt")], [L("Nameserver"), (rec.ns || []).join(", ") || "–"]
    ]);
    var list = el("ul", "checklist");
    (Array.isArray(r.findings) ? r.findings : []).forEach(function (f) {
      var m = DNS_DE[f.code] || [f.message, ""];
      var weight = f.code === "spf_missing" || f.code === "dmarc_missing" ? 2 : 1;
      check(list, f.level === "ok" ? true : f.level === "problem" ? false : f.code === "no_ipv6" || f.code === "no_caa" || f.code === "dmarc_no_reports" ? null : false, m[0], m[1], L("E-Mail"), weight);
    });
    card.appendChild(list);
  }

  function renderDomainProfile(out) {
    var card = section(L("Domain-Daten und Wikidata"), L("Wann läuft deine Domain ab, seit wann gibt es die Website – und kennt das Wissensnetz Wikidata deine Firma? (Wichtig dafür, dass KI-Assistenten dich zuordnen.)"));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {}, reg = r.registration, wb = r.web_archive, wd = r.wikidata;
    kv(card, [
      [L("Registriert am"), reg ? scalar(reg.registered, "registered") : "–"],
      [L("Läuft ab am"), reg && reg.expires ? scalar(reg.expires, "expires") + L(" (in ") + fmt(reg.days_until_expiry) + " Tagen)" : r.registration_available === false ? L("von der Registrierungsstelle nicht veröffentlicht") : "–"],
      [L("Registrar"), reg && reg.registrar ? reg.registrar : "–"],
      [L("Älteste Kopie im Internet-Archiv"), wb && wb.first_snapshot ? scalar(wb.first_snapshot, "first_snapshot") + " (" + fmt(wb.years_online) + " Jahre)" : L("keine")],
      [L("Wikidata-Eintrag"), wd ? (wd.found ? add(el("span"), link(wd.entities[0].url, wd.entities[0].label || wd.entities[0].id)) : L("keiner gefunden")) : "nicht abrufbar"]
    ]);
    var list = el("ul", "checklist");
    if (reg && typeof reg.days_until_expiry === "number") check(list, reg.days_until_expiry >= 45, L("Domain ist mindestens 45 Tage im Voraus bezahlt"), L("Domain verlängern oder automatische Verlängerung beim Anbieter einschalten – sonst ist die Website plötzlich weg."), L("Technik"), 3);
    if (wd) check(list, !!wd.found, L("Firma ist bei Wikidata mit dieser Website eingetragen"), L("Wenn deine Firma bekannt genug ist: Wikidata-Eintrag mit offizieller Website anlegen. KI-Assistenten und Google ordnen dich dann leichter zu."), L("KI-Sichtbarkeit"), 1);
    if (wb) check(list, wb.first_snapshot ? true : null, L("Website ist im Internet-Archiv bekannt"), "", L("Technik"), 1);
    card.appendChild(list);
  }

  var TECH_DE = {
    cms: L("CMS"), blogs: L("Blog"), ecommerce: L("Shop"), page_builders: L("Seitenbaukasten"), wordpress_plugins: L("WordPress-Plugins"), web_servers: L("Webserver"), reverse_proxies: L("Reverse Proxy"),
    cdn: L("CDN"), databases: L("Datenbank"), programming_languages: L("Programmiersprache"), javascript_frameworks: L("JavaScript-Framework"), javascript_libraries: L("JavaScript-Bibliotheken"),
    ui_frameworks: L("Design-Framework"), tag_managers: L("Tag-Manager"), analytics: L("Statistik"), advertising: L("Werbung"), marketing_automation: L("Marketing-Automation"), live_chat: L("Live-Chat"),
    font_scripts: L("Schriften"), photo_galleries: L("Bildergalerien"), maps: L("Karten"), video_players: L("Video"), payment_processors: L("Zahlung"), security: L("Sicherheit"), cookie_compliance: L("Cookie-Banner"),
    caching: L("Caching"), hosting: L("Hosting"), paas: L("Plattform"), operating_systems: L("Betriebssystem"), seo: L("SEO"), widgets: L("Widgets"), miscellaneous: L("Sonstiges"), rum: L("Leistungsmessung"), reviews: L("Bewertungen")
  };
  var TECH_ORDER = ["cms", "ecommerce", "page_builders", "wordpress_plugins", "analytics", "tag_managers", "advertising", "cookie_compliance", "cdn", "hosting", "web_servers", "security"];

  function renderTech(out) {
    var card = section(L("Eingesetzte Technik"), L("Womit deine Website gebaut ist (CMS, Server, Tracking, Shop …)."));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    if (!r.found) { add(card, el("p", "note", L("Zu dieser Domain liegen noch keine Technik-Daten vor."))); return; }
    kv(card, [[L("Domain-Wert"), typeof r.domain_rank === "number" ? fmt(r.domain_rank) + L(" von 1000") : "–"], [L("Land / Sprache"), (r.country_iso_code || "–") + " / " + (r.language_code || "–")], [L("Zuletzt gesehen"), r.last_visited ? dateDe(String(r.last_visited).slice(0, 10)) : "–"]]);
    // Merge the same category from different groups and show German names, most important first.
    var tech = r.technologies || {}, merged = {};
    Object.keys(tech).forEach(function (group) {
      var sub = tech[group] || {};
      Object.keys(sub).forEach(function (k) {
        (Array.isArray(sub[k]) ? sub[k] : []).forEach(function (n) { var m = merged[k] || (merged[k] = []); if (typeof n === "string" && m.indexOf(n) < 0) m.push(n); });
      });
    });
    var keys = Object.keys(merged).sort(function (a, b) { var ia = TECH_ORDER.indexOf(a), ib = TECH_ORDER.indexOf(b); return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });
    if (!keys.length) return;
    var grid = el("dl", "kv techlist");
    keys.forEach(function (k) {
      var ch = el("ul", "chips soft");
      merged[k].slice(0, 12).forEach(function (n) { ch.appendChild(el("li", "", n)); });
      add(grid, el("dt", "", TECH_DE[k] || k.replace(/_/g, " ")), add(el("dd"), ch));
    });
    card.appendChild(grid);
  }

  function renderBacklinks(out) {
    var card = section(L("Backlinks und Bekanntheit"), L("Wie viele andere Websites auf dich verlinken – ein wichtiges Vertrauenssignal für Google."));
    if (!out.ok) return failed(card, out);
    var r = out.body.result || {};
    kv(card, [
      [L("Verlinkende Domains"), fmt(r.referring_domains)], [L("Backlinks gesamt"), fmt(r.backlinks)], [L("Domain-Wert"), typeof r.domain_rank === "number" ? fmt(r.domain_rank) + L(" von 1000") : "–"],
      [L("Spam-Wert der Links"), typeof r.backlinks_spam_score === "number" ? r.backlinks_spam_score + " %" : "–"], [L("Kaputte Backlinks"), fmt(r.broken_backlinks)], [L("Seit"), r.first_seen ? dateDe(String(r.first_seen).slice(0, 10)) : "–"]
    ]);
    var list = el("ul", "checklist");
    var rd = r.referring_domains || 0;
    check(list, rd >= 10, rd >= 10 ? fmt(rd) + " Websites verlinken auf dich" : L("Nur ") + fmt(rd) + L(" Websites verlinken auf dich"), L("Einträge in Branchenverzeichnissen, Gemeinde-/Vereinsseiten, Partnern und lokaler Presse holen."), L("Bekanntheit"), 2);
    if (typeof r.backlinks_spam_score === "number") check(list, r.backlinks_spam_score < 30, L("Spam-Anteil der Links: ") + r.backlinks_spam_score + " %", L("Auffällige Spam-Links prüfen; keine Links kaufen."), L("Bekanntheit"));
    if (r.broken_backlinks) check(list, false, fmt(r.broken_backlinks) + L(" Links zeigen auf nicht mehr vorhandene Seiten"), L("Alte Adressen per 301 auf passende Seiten weiterleiten."), L("Bekanntheit"));
    card.appendChild(list);
    var countries = Array.isArray(r.top_referring_countries) ? r.top_referring_countries : [];
    if (countries.length) { add(card, el("p", "label", L("Links kommen vor allem aus:"))); var ch = el("ul", "chips soft"); countries.slice(0, 6).forEach(function (c) { ch.appendChild(el("li", "", c.key + " · " + fmt(c.count))); }); card.appendChild(ch); }
  }

  function renderSummary(url) {
    var card = el("article", "card result summary report-card");
    var scored = items.filter(function (i) { return i.ok !== null; });
    var got = scored.reduce(function (n, i) { return n + (i.ok ? i.weight : 0); }, 0);
    var max = scored.reduce(function (n, i) { return n + i.weight; }, 0);
    var s = max ? Math.round((got / max) * 100) : 0;
    var head = el("div", "scorehead");
    var ring = el("div", "score " + (s >= 80 ? "ok" : s >= 55 ? "warn" : "bad"));
    add(ring, el("strong", "", s), el("span", "", L("von 100")));
    var txt = el("div");
    add(txt, el("h3", "", L("Ergebnis für ") + hostOf(url)), el("p", "scoretext", s >= 80 ? L("Stark aufgestellt – nur noch Feinschliff.") : s >= 55 ? L("Solide Basis, aber hier liegen Kunden auf der Straße.") : L("Viel Potenzial: Die wichtigsten Punkte sind schnell behoben.")), el("p", "note", fmt(scored.filter(function (i) { return i.ok; }).length) + L(" von ") + fmt(scored.length) + L(" Prüfpunkten bestanden.")));
    add(head, ring, txt);
    card.appendChild(head);
    var todo = scored.filter(function (i) { return !i.ok; }).sort(function (a, b) { return b.weight - a.weight; });
    if (todo.length) {
      add(card, el("p", "label", L("Deine To-do-Liste (wichtigstes zuerst):")));
      var ol = el("ol", "steps-todo");
      todo.slice(0, 10).forEach(function (t) { var li = el("li"); add(li, el("strong", "", t.title + ": "), document.createTextNode(t.how || "")); ol.appendChild(li); });
      card.appendChild(ol);
    }
    var areas = {};
    scored.forEach(function (i) { var a = areas[i.area] || (areas[i.area] = { ok: 0, n: 0 }); a.n++; if (i.ok) a.ok++; });
    var grid = el("div", "areas");
    Object.keys(areas).forEach(function (k) { var a = areas[k]; var b = el("div", "area"); var pct = Math.round((a.ok / a.n) * 100); var bar = el("span", "scorebar" + (pct >= 80 ? " ok" : pct < 50 ? " bad" : "")); var fill = el("span"); fill.style.width = pct + "%"; bar.appendChild(fill); add(b, el("span", "fine", k + " · " + a.ok + "/" + a.n), bar); grid.appendChild(b); });
    card.appendChild(grid);
    var actions = el("div", "cta no-print");
    var host = hostOf(url);
    var pr = el("button", "btn primary", L("PDF speichern")); pr.type = "button";
    pr.addEventListener("click", function () { printReport("full", L("Website-Check ") + host + " " + today()); });
    var cv = el("button", "btn", L("CSV für Excel")); cv.type = "button";
    cv.addEventListener("click", function () {
      var rows = [[L("Website"), url], [L("Datum"), today()], [L("Gesamtnote"), s + L(" von 100")], [], [L("Bereich"), L("Prüfpunkt"), L("Ergebnis"), L("Empfehlung"), L("Gewicht")]];
      items.forEach(function (i) { rows.push([i.area, i.title, i.ok === true ? "bestanden" : i.ok === false ? "offen" : L("nicht geprüft"), i.ok === false ? i.how : "", i.weight]); });
      saveFile("website-check-" + slug(host) + "-" + today() + ".csv", toCsv(rows), "text/csv;charset=utf-8");
    });
    add(actions, pr, cv, el("span", "fine", L("Tipp: Im Druckfenster „Als PDF sichern“ wählen.")));
    card.appendChild(actions);
    $("fresults").insertBefore(card, $("fresults").firstChild);
  }

  function normUrl(raw) {
    var v = raw.trim();
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try { var u = new URL(v); if (!u.pathname) u.pathname = "/"; return u.toString(); } catch (e) { return ""; }
  }

  $("fullform").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var url = normUrl($("furl").value), msg = $("fmsg");
    msg.className = "status-line";
    if (!url) { msg.textContent = L("Bitte eine Website-Adresse eintragen, z. B. meine-firma.de"); msg.className = "status-line bad"; return; }
    var host = hostOf(url), domain = host.replace(/^www\./, "");
    var steps = [
      { id: "website-content", label: L("Inhalt und Überschriften lesen"), body: { url: url } },
      { id: "page-audit", label: L("Google-Grundlagen prüfen"), body: { url: url } },
      { id: "lighthouse", label: L("Ladezeit Handy messen"), body: { url: url, device: "mobile" }, device: "mobile" },
      { id: "lighthouse", label: L("Ladezeit Computer messen"), body: { url: url, device: "desktop" }, device: "desktop" },
      { id: "website-check", label: L("SSL, Sitemap und Links prüfen") },
      { id: "dns-check", label: L("Domain und E-Mail-Schutz prüfen"), body: { domain: domain } },
      { id: "domain-profile", label: L("Domain-Alter, Ablauf und Wikidata prüfen"), body: { domain: domain } },
      { id: "domain-technologies", label: L("Technik erkennen"), body: { domain: domain } },
      { id: "backlinks-summary", label: L("Backlinks zählen"), body: { domain: domain } }
    ];
    var need = steps.reduce(function (n, s) { return n + (creditMap[s.id] || 0); }, 0);
    if (lastLicense && lastLicense.credits_left < need) { msg.textContent = L("Für den Komplettcheck brauchst du ") + need + L(" Credits, du hast noch ") + lastLicense.credits_left + "."; msg.className = "status-line bad"; return; }
    $("fgo").disabled = true;
    items = [];
    clear($("fresults")); $("fresults").hidden = false;
    var prog = $("fprogress"); clear(prog); prog.hidden = false;
    var lis = steps.map(function (s) { var li = el("li", "", s.label); prog.appendChild(li); return li; });
    msg.textContent = L("Der Check läuft – das dauert etwa eine Minute. Die Ergebnisse erscheinen nach und nach.");
    var content = null, stop = false;
    for (var i = 0; i < steps.length && !stop; i++) {
      var s = steps[i];
      lis[i].className = "running";
      if (s.id === "website-check") {
        var cand = [];
        var links = content && Array.isArray(content.links) ? content.links : [];
        var origin = new URL(url).origin;
        links.forEach(function (l) { try { var u = new URL(l.url); u.hash = ""; var x = u.toString(); if (u.origin === origin && u.protocol === "https:" && x !== url && x !== origin + "/sitemap.xml" && cand.indexOf(x) < 0) cand.push(x); } catch (e) { /* skip */ } });
        if (url.indexOf("https://") !== 0) { renderSiteCheck(null, L("Die Seite nutzt kein https – SSL-Prüfung nicht möglich. Das ist selbst schon ein wichtiger Punkt: SSL einrichten!")); items.push({ ok: false, title: L("Kein https"), how: L("SSL-Zertifikat einrichten."), area: L("Technik"), weight: 3 }); lis[i].className = "skipped"; continue; }
        if (cand.length < 2) { renderSiteCheck(null, L("Zu wenige interne Links gefunden, um Links zu prüfen. Übersprungen – keine Credits verbraucht.")); lis[i].className = "skipped"; continue; }
        s.body = { url: url, link_urls: cand.slice(0, 2) };
      }
      var out = await api("POST", "/api/v1/" + s.id, s.body);
      lis[i].className = out.ok ? "done" : "failed";
      if (out.body && out.body.error === "credits_exhausted") { msg.textContent = errText(out); msg.className = "status-line bad"; stop = true; }
      if (out.body && (out.body.error === "license_unknown" || out.body.error === "license_inactive")) { msg.textContent = errText(out); msg.className = "status-line bad"; stop = true; }
      if (s.id === "website-content") content = renderContent(out);
      else if (s.id === "page-audit") renderAudit(out);
      else if (s.id === "lighthouse") renderLighthouse(out, s.device);
      else if (s.id === "website-check") renderSiteCheck(out);
      else if (s.id === "dns-check") renderDns(out);
      else if (s.id === "domain-profile") renderDomainProfile(out);
      else if (s.id === "domain-technologies") renderTech(out);
      else if (s.id === "backlinks-summary") renderBacklinks(out);
    }
    renderSummary(url);
    $("fgo").disabled = false;
    if (!stop) msg.textContent = L("Fertig.") + (lastLicense ? L(" Noch ") + fmt(lastLicense.credits_left) + L(" Credits übrig.") : "");
    prog.hidden = true;
    $("fresults").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // ======================================================================
  // All tools: forms generated from each service's JSON schema
  // ======================================================================
  var tools = [], creditMap = {}, current = null;
  // German names and short descriptions for the dashboard (the API itself stays English for AI agents).
  var TOOL_DE = {
    "keyword-metrics": [L("Suchvolumen & Klickpreise"), L("Wie oft wird ein Begriff pro Monat bei Google gesucht, was kostet ein Klick, wie hoch ist der Wettbewerb? Bis zu 1.000 Begriffe auf einmal.")],
    "keyword-ideas": [L("Keyword-Ideen"), L("Verwandte Suchbegriffe zu einem Begriff – mit Suchvolumen. Gut für neue Seiten und Blogartikel.")],
    "google-serp": [L("Google-Treffer"), L("Wer steht bei Google auf Seite 1 für einen Suchbegriff – auch für deine Stadt.")],
    "competitors": [L("Konkurrenz finden"), L("Welche Websites ranken für die gleichen Begriffe wie deine Domain?")],
    "search-intent": [L("Suchabsicht"), L("Wollen Suchende kaufen, sich informieren oder eine Firma finden? Für bis zu 10 Begriffe.")],
    "ai-keyword-demand": [L("Nachfrage in KI-Suche"), L("Wie oft werden Begriffe in KI-Assistenten nachgefragt (Schätzung).")],
    "ranked-keywords": [L("Gefundene Keywords einer Domain"), L("Für welche Begriffe wird eine Website bei Google gefunden, auf welchem Platz?")],
    "keyword-difficulty": [L("Keyword-Schwierigkeit"), L("Wie schwer ist es, für einen Begriff auf Seite 1 zu kommen (0–100)?")],
    "domain-overview": [L("Domain-Überblick"), L("Besucher, Keywords und Sichtbarkeit einer Domain auf einen Blick.")],
    "keyword-gap": [L("Keyword-Lücke"), L("Begriffe, bei denen die Konkurrenz gefunden wird – du aber nicht.")],
    "google-trends": [L("Google Trends"), L("Wie sich das Interesse an bis zu 5 Begriffen über die Zeit entwickelt.")],
    "local-business": [L("Google-Maps-Suche"), L("Bis zu 20 Betriebe aus Google Maps mit Adresse, Telefon, Website und Bewertung.")],
    "page-audit": [L("Seiten-Prüfung"), L("Technische Google-Grundlagen einer einzelnen Seite: Titel, Beschreibung, Überschriften, Ladezeit.")],
    "domain-technologies": [L("Eingesetzte Technik"), L("Mit welchem CMS, Shop, Tracking und Server eine Website läuft.")],
    "keywords-for-site": [L("Keywords für eine Website"), L("Passende Suchbegriffe, die zu den Inhalten einer Domain passen.")],
    "traffic-estimate": [L("Besucher-Schätzung"), L("Geschätzte Google-Besucher pro Monat für bis zu 10 Domains.")],
    "news-search": [L("Google News"), L("Aktuelle Nachrichten zu einem Begriff oder einer Firma.")],
    "local-market-check": [L("Lokaler Markt-Check"), L("Paket: Google-Treffer und Maps für einen Begriff in deiner Stadt plus deine Platzierung.")],
    "website-content": [L("Website-Inhalt"), L("Text, Überschriften und Links einer Seite – so wie Google und KI sie lesen.")],
    "website-check": [L("SSL, Sitemap & Links"), L("Zertifikat, Sitemap und zwei Links einer Website prüfen.")],
    "dns-check": [L("Domain & E-Mail-Schutz"), L("DNS-Einträge, SPF und DMARC: Kann jemand E-Mails in deinem Namen fälschen?")],
    "business-profile": [L("Google-Unternehmensprofil"), L("Bewertungen, Öffnungszeiten, Fotos und Kategorien eines Google-Profils.")],
    "backlinks-summary": [L("Backlinks"), L("Wie viele Websites auf eine Domain verlinken – und woher.")],
    "lighthouse": [L("Ladezeit (Lighthouse)"), L("Google-Lighthouse-Messung für Handy oder Computer mit Noten und Verbesserungsvorschlägen.")],
    "youtube-search": [L("YouTube-Suche"), L("Top-20-Videos zu einem Begriff mit Kanal und Aufrufen.")],
    "google-ai-mode": [L("Google-KI-Antwort"), L("Was Googles KI auf eine Frage antwortet – und welche Websites sie nennt.")],
    "chatgpt-answer": [L("ChatGPT-Antwort"), L("Was ChatGPT auf eine Kundenfrage antwortet – welche Betriebe es nennt und welche Websites es verlinkt. Dauert bis zu 2 Minuten.")],
    "domain-profile": [L("Domain-Profil"), L("Registriert seit, läuft ab am, Registrar, seit wann online (Internet-Archiv) und Wikidata-Eintrag.")],
    "us-market-size": [L("US-Marktgröße (Census)"), L("USA: Wie viele Betriebe einer Branche gibt es in einer Postleitzahl, wie viele Einwohner und welches Einkommen?")],
    "public-holidays": [L("Feiertage DE/AT/CH"), L("Gesetzliche Feiertage und Schulferien-Hinweise für die Planung.")],
    "exchange-rates": [L("Wechselkurse (EZB)"), L("Aktuelle Referenzkurse der Europäischen Zentralbank.")],
    "vat-check": [L("USt-IdNr. prüfen"), L("Ist eine EU-Umsatzsteuer-ID gültig? Abfrage beim EU-Dienst VIES.")],
    "open-data-search": [L("Open-Data-Suche"), L("Öffentliche Datensätze aus GovData und Bayern finden.")],
    "weather-forecast": [L("Wettervorhersage (DWD)"), L("Offizielle Vorhersage des Deutschen Wetterdienstes für einen Ort.")],
    "regional-data": [L("Orte im Chiemgau"), L("Regionale Orte und Betriebe aus OpenStreetMap (Pilot).")]
  };
  var HINT_DE = {
    keyword: L("Ein Suchbegriff, z. B. „zahnarzt rosenheim“."), prompt: L("Eine Frage wie von Kunden, z. B. „Welchen Zahnarzt in Rosenheim empfiehlst du?“"), keywords: L("Ein Begriff pro Zeile."), domain: L("Nur die Domain, z. B. meine-firma.de."), domains: L("Eine Domain pro Zeile."),
    url: L("Vollständige Adresse mit https://"), location_code: L("Land oder Stadt als Code: 2276 = Deutschland, 2040 = Österreich, 2756 = Schweiz, 2840 = USA."),
    language_code: L("Sprachkürzel, z. B. de oder en."), zip: L("5-stellige US-Postleitzahl, z. B. 10001."), competitor: L("Domain der Konkurrenz, z. B. konkurrent.de."), device: L("Handy (mobile) oder Computer (desktop).")
  };
  var BUSINESS_DE = {
    dentist: L("Zahnarzt"), doctor: L("Arztpraxis"), chiropractor: L("Chiropraktiker"), physical_therapist: L("Physiotherapie"), veterinarian: L("Tierarzt"), lawyer: L("Anwalt"), accountant: L("Steuerberater/CPA"),
    real_estate_agent: L("Immobilienmakler"), insurance_agency: L("Versicherungsagentur"), restaurant: L("Restaurant"), fast_food: L("Schnellrestaurant"), coffee_shop: L("Café"), bar: L("Bar"), bakery: L("Bäckerei"),
    hair_salon: L("Friseur/Beauty-Salon"), barber: L("Barbier"), nail_salon: L("Nagelstudio"), gym: L("Fitnessstudio"), auto_repair: L("Kfz-Werkstatt"), plumber_hvac: L("Sanitär/Heizung/Klima"), electrician: L("Elektriker"),
    roofer: L("Dachdecker"), landscaper: L("Garten-/Landschaftsbau"), cleaning_service: L("Gebäudereinigung"), hotel: L("Hotel/Motel"), florist: L("Florist"), photographer: L("Fotostudio"),
    marketing_agency: L("Werbeagentur"), it_services: L("IT/Softwareentwicklung"), daycare: L("Kinderbetreuung")
  };
  var LABELS = {
    zip: L("US-Postleitzahl (ZIP)"), business_type: L("Branche"),
    keyword: L("Suchbegriff"), prompt: L("Frage an ChatGPT"), keywords: L("Suchbegriffe (einer pro Zeile)"), domain: L("Domain"), domains: L("Domains (eine pro Zeile)"), url: L("Adresse (URL)"), target: L("Domain"),
    location_code: L("Ort/Land (Code)"), language_code: L("Sprache"), language: L("Sprache"), device: L("Gerät"), limit: L("Anzahl Ergebnisse"), depth: L("Anzahl Ergebnisse"),
    competitor: L("Konkurrenz-Domain"), competitors: L("Konkurrenz-Domains"), query: L("Suchbegriff"), country: L("Land"), link_urls: L("Zwei Links derselben Website (einer pro Zeile)"),
    time_range: L("Zeitraum"), date_from: L("Von"), date_to: L("Bis")
  };
  function label(name) { return LABELS[name] || name.replace(/_/g, " "); }

  function fieldFor(name, sch, required, example) {
    var wrap = el("label", "field");
    add(wrap, el("span", "", label(name) + (required ? " *" : "")));
    var input, type = Array.isArray(sch.type) ? sch.type[0] : sch.type, kind = "text";
    if (Array.isArray(sch.enum)) {
      input = el("select");
      if (!required) add(input, el("option", "", L("– Standard –"))).lastChild.value = "";
      sch.enum.forEach(function (v) { var o = el("option", "", BUSINESS_DE[v] || String(v).replace(/_/g, " ")); o.value = String(v); input.appendChild(o); });
      kind = type === "integer" || type === "number" ? "number" : "enum";
    } else if (type === "boolean") {
      input = el("input"); input.type = "checkbox"; kind = "bool";
    } else if (type === "integer" || type === "number") {
      input = el("input"); input.type = "number"; if (sch.minimum !== undefined) input.min = sch.minimum; if (sch.maximum !== undefined) input.max = sch.maximum; kind = "number";
    } else if (type === "array" && sch.items && (sch.items.type === "string" || sch.items.type === "number")) {
      input = el("textarea"); input.rows = 4; kind = sch.items.type === "number" ? "numlist" : "list";
    } else if (type === "array" || type === "object") {
      input = el("textarea"); input.rows = 5; kind = "json"; input.className = "mono";
    } else {
      input = el("input"); input.type = "text"; if (sch.maxLength) input.maxLength = sch.maxLength;
    }
    input.name = name;
    if (example !== undefined) {
      if (kind === "bool") input.checked = Boolean(example);
      else if (kind === "list" || kind === "numlist") input.value = Array.isArray(example) ? example.join("\n") : "";
      else if (kind === "json") input.value = JSON.stringify(example, null, 2);
      else input.value = String(example);
    } else if (sch.default !== undefined && kind !== "json") input.value = String(sch.default);
    input.setAttribute("data-kind", kind);
    if (required) input.setAttribute("data-required", "1");
    wrap.appendChild(input);
    var hint = HINT_DE[name] || (kind === "enum" ? "" : sch.description);
    if (hint) add(wrap, el("small", "hint", hint));
    return wrap;
  }

  function readForm(form) {
    var body = {}, problems = [];
    var inputs = form.querySelectorAll("[data-kind]");
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i], k = inp.getAttribute("data-kind"), v;
      if (k === "bool") { body[inp.name] = inp.checked; continue; }
      var raw = inp.value.trim();
      if (!raw) { if (inp.getAttribute("data-required")) problems.push(label(inp.name)); continue; }
      if (k === "number") v = Number(raw);
      else if (k === "list") v = raw.split(/\n|,/).map(function (x) { return x.trim(); }).filter(Boolean);
      else if (k === "numlist") v = raw.split(/\n|,/).map(function (x) { return Number(x.trim()); }).filter(function (x) { return !isNaN(x); });
      else if (k === "json") { try { v = JSON.parse(raw); } catch (e) { problems.push(label(inp.name) + L(" (kein gültiges JSON)")); continue; } }
      else v = raw;
      body[inp.name] = v;
    }
    return { body: body, problems: problems };
  }

  function openTool(t) {
    current = t;
    $("toolbox").hidden = false;
    $("tname").textContent = t.name + " · " + t.credits + (t.credits === 1 ? L(" Credit") : L(" Credits"));
    $("tsummary").textContent = t.summary;
    var form = $("toolform"); clear(form); clear($("tresult")); $("tmsg").textContent = "";
    var props = (t.input_schema && t.input_schema.properties) || {};
    var req = (t.input_schema && t.input_schema.required) || [];
    var ex = t.example_request || {};
    var grid = el("div", "field-row");
    Object.keys(props).forEach(function (name) { grid.appendChild(fieldFor(name, props[name], req.indexOf(name) >= 0, ex[name])); });
    form.appendChild(grid);
    var btn = el("button", "btn primary", L("Ausführen · ") + t.credits + (t.credits === 1 ? L(" Credit") : L(" Credits"))); btn.type = "submit";
    add(form, el("p", "fine", L("Die Felder sind mit einem Beispiel vorausgefüllt – einfach anpassen."))), form.appendChild(btn);
    $("toolbox").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("toolform").addEventListener("submit", async function (ev) {
    ev.preventDefault();
    if (!current) return;
    var r = readForm(this), msg = $("tmsg");
    msg.className = "status-line";
    if (r.problems.length) { msg.textContent = L("Bitte ausfüllen: ") + r.problems.join(", "); msg.className = "status-line bad"; return; }
    var btn = this.querySelector("button[type=submit]"); btn.disabled = true;
    msg.textContent = L("Läuft …");
    clear($("tresult"));
    var out = await api("POST", current.path, r.body);
    btn.disabled = false;
    if (!out.ok) { msg.textContent = errText(out); msg.className = "status-line bad"; return; }
    msg.textContent = L("Fertig.") + (out.body.license ? " " + out.body.license.credits_charged + L(" Credits verbraucht, noch ") + fmt(out.body.license.credits_left) + L(" übrig.") : "");
    renderGeneric($("tresult"), out.body.result, current.id);
  });

  // Generic result view: objects as label/value lists, arrays of objects as tables, plus the raw JSON to copy or download.
  var KEY_DE = {
    search_volume: L("Suchvolumen/Monat"), ai_search_volume: L("KI-Suchvolumen"), cpc: L("Klickpreis (CPC)"), competition: L("Wettbewerb"), competition_level: L("Wettbewerb"), competition_index: L("Wettbewerb (0–100)"),
    keyword_difficulty: L("Schwierigkeit"), title: L("Titel"), url: L("Adresse"), domain: L("Domain"), position: L("Position"), rank_group: L("Platz"), rank_absolute: L("Platz (absolut)"), absolute_position: L("Platz (absolut)"),
    rating: L("Bewertung"), reviews: L("Bewertungen"), reviews_count: L("Bewertungen"), address: L("Adresse"), phone: L("Telefon"), category: L("Kategorie"), additional_categories: L("Weitere Kategorien"),
    description: L("Beschreibung"), keyword: L("Suchbegriff"), keywords: L("Suchbegriffe"), etv: L("Besucher (geschätzt)"), count: L("Anzahl"), intent: L("Suchabsicht"), main_intent: L("Hauptabsicht"), secondary_intents: L("Weitere Absichten"),
    items: L("Einträge"), results: L("Ergebnisse"), monthly_searches: L("Monatsverlauf"), year: L("Jahr"), month: L("Monat"), value: L("Wert"), snippet: L("Auszug"), name: L("Name"), website: L("Website"), total_count: L("Treffer gesamt"),
    city: L("Ort"), postal_code: L("PLZ"), zip: L("PLZ (ZIP)"), latitude: L("Breitengrad"), longitude: L("Längengrad"), place_id: L("Google-Place-ID"), google_cid: L("Google-CID"), is_claimed: L("Profil bestätigt"),
    total_photos: L("Fotos"), opening_hours: L("Öffnungszeiten"), open_now: L("Jetzt geöffnet"), rating_distribution: L("Bewertungsverteilung"), review_topics: L("Themen in Bewertungen"),
    monday: L("Montag"), tuesday: L("Dienstag"), wednesday: L("Mittwoch"), thursday: L("Donnerstag"), friday: L("Freitag"), saturday: L("Samstag"), sunday: L("Sonntag"), open: L("öffnet"), close: L("schließt"),
    answer: L("Antwort"), answer_truncated: L("Antwort gekürzt"), cited_domains: L("Zitierte Websites"), prompt: L("Frage"), model: L("Modell"), searched_domains: L("Durchsuchte Websites"), local_businesses: L("Genannte Betriebe"), brand_mentions: L("Genannte Marken"), fan_out_queries: L("Eigene Suchanfragen der KI"), mentions: L("Erwähnungen"), found: L("Gefunden"), your_domain: L("Deine Domain"),
    backlinks: L("Backlinks"), referring_domains: L("Verweisende Domains"), referring_main_domains: L("Verweisende Hauptdomains"), referring_ips: L("Verweisende IPs"), referring_subnets: L("Verweisende Subnetze"),
    referring_domains_nofollow: L("Verweisende Domains (nofollow)"), broken_backlinks: L("Kaputte Backlinks"), broken_pages: L("Kaputte Seiten"), backlinks_spam_score: L("Spam-Wert Backlinks"), target_spam_score: L("Spam-Wert Domain"),
    top_referring_countries: L("Top-Länder der Links"), top_referring_tlds: L("Top-Endungen der Links"), first_seen: L("Zuerst gesehen"), lost: L("Verloren"), new: L("Neu"),
    domain_rank: L("Domain-Stärke"), organic: L("Organisch"), paid: L("Bezahlt"), organic_keywords: L("Organische Keywords"), paid_keywords: L("Bezahlte Keywords"), organic_traffic: L("Organische Besucher"),
    estimated_traffic: L("Besucher (geschätzt)"), estimated_monthly_traffic: L("Besucher/Monat (geschätzt)"), organic_traffic_estimate: L("Organische Besucher (geschätzt)"), organic_traffic_value_usd: L("Wert des Traffics"),
    traffic_value_usd: L("Wert des Traffics"), traffic_cost_usd: L("Traffic-Kosten"), paid_traffic: L("Bezahlte Besucher"), top3_keywords: L("Keywords Top 3"), top10_keywords: L("Keywords Top 10"),
    top_1: L("Platz 1"), top_2_3: L("Platz 2–3"), top_4_10: L("Platz 4–10"), top_11_20: L("Platz 11–20"), top_21_100: L("Platz 21–100"), avg_position: L("Ø Position"),
    competitor: L("Konkurrent"), competitors: L("Konkurrenten"), competitor_domains: L("Konkurrenz-Domains"), competitor_position: L("Position Konkurrent"), competitor_url: L("Adresse Konkurrent"), intersections: L("Gemeinsame Keywords"),
    shared_keyword_metrics: L("Gemeinsame Keywords"), opportunities: L("Chancen"), ideas: L("Ideen"), seed_keywords: L("Ausgangsbegriffe"),
    low_top_of_page_bid: L("Gebot oben (niedrig)"), high_top_of_page_bid: L("Gebot oben (hoch)"), local_pack: L("Google-Maps-Box"), local_pack_position: L("Platz in der Maps-Box"), maps_position: L("Platz in Google Maps"),
    organic_position: L("Platz in Google"), serp_features: L("Google-Elemente"), website_not_listed_count: L("Ohne Website"), businesses: L("Betriebe"),
    performance: L("Ladezeit"), accessibility: L("Barrierefreiheit"), best_practices: L("Technik"), seo: L("Google-Grundlagen"), scores: L("Noten"), metrics: L("Messwerte"), device: L("Gerät"),
    first_contentful_paint: L("Erster Inhalt sichtbar"), largest_contentful_paint: L("Hauptinhalt sichtbar"), total_blocking_time: L("Blockierzeit"), cumulative_layout_shift: L("Layout-Verschiebung"),
    speed_index: L("Speed Index"), time_to_interactive: L("Bedienbar nach"), server_response_time: L("Server-Antwortzeit"), load_time_ms: L("Ladezeit"), display: L("Anzeige"),
    onpage_score: L("Seiten-Note"), checks_triggered: L("Auffälligkeiten"), h1_count: L("H1-Überschriften"), h2_count: L("H2-Überschriften"), headings: L("Überschriften"), internal_links: L("Interne Links"), external_links: L("Externe Links"),
    canonical: L("Canonical"), final_url: L("Endadresse"), http_status: L("HTTP-Status"), content_type: L("Inhaltstyp"), size_bytes: L("Größe (Bytes)"), text: L("Text"), links: L("Links"), images: L("Bilder"),
    technologies: L("Technologien"), cms: L("CMS"), web_servers: L("Webserver"), cdn: L("CDN"), records: L("Einträge"), findings: L("Befunde"), status: L("Status"), message: L("Meldung"), level: L("Stufe"), code: L("Code"),
    spf: L("SPF"), dmarc: L("DMARC"), mx: L("Mail-Server"), ns: L("Nameserver"), a: L("IPv4"), aaaa: L("IPv6"), caa_issuers: L("Zertifikat-Aussteller (CAA)"), email_authentication: L("E-Mail-Schutz"),
    sitemap: L("Sitemap"), tls: L("SSL/TLS"), valid_until: L("Gültig bis"), valid: L("Gültig"), issuer: L("Aussteller"), broken_links_count: L("Kaputte Links"),
    registration: L("Registrierung"), registered: L("Registriert am"), expires: L("Läuft ab am"), last_changed: L("Zuletzt geändert"), days_until_expiry: L("Tage bis Ablauf"), registrar: L("Registrar"),
    registration_available: L("Registrierdaten verfügbar"), web_archive: L("Internet-Archiv"), first_snapshot: L("Älteste Kopie"), years_online: L("Jahre online"), wikidata: L("Wikidata"), entities: L("Einträge"), label: L("Bezeichnung"),
    business_type: L("Branche"), naics: L("Branchencode (NAICS)"), establishments: L("Betriebe dieser Branche"), all_establishments: L("Betriebe insgesamt"), population: L("Einwohner"), households: L("Haushalte"),
    median_household_income_usd: L("Mittleres Haushaltseinkommen"), residents_per_business: L("Einwohner pro Betrieb"), share_of_local_businesses_pct: L("Anteil an allen Betrieben"), data_years: L("Datenstand"),
    channel: L("Kanal"), views: L("Aufrufe"), published: L("Veröffentlicht"), published_at: L("Veröffentlicht"), publisher: L("Herausgeber"), duration_seconds: L("Dauer (Sek.)"), source: L("Quelle"), sources: L("Quellen"),
    date: L("Datum"), date_from: L("Von"), date_to: L("Bis"), holidays: L("Feiertage"), region: L("Region"), rates: L("Kurse"), base: L("Basis"), vat_number: L("USt-IdNr."), country_code: L("Land"), language_code: L("Sprache"), location_code: L("Ort (Code)"),
    total_results_estimate: L("Treffer (geschätzt)"), results_count: L("Ergebnisse"), query: L("Suche"), topic: L("Thema"), summary: L("Zusammenfassung"), host: L("Host"), score: L("Wert"), page: L("Seite"), target: L("Ziel")
  };
  // Top-level fields shown as fine print under the result instead of in the main list.
  var FOOT = { note: L("Hinweis"), notice: L("Hinweis"), source: L("Quelle"), sources: L("Quellen"), methodology: L("Methode"), data_years: L("Datenstand"), attribution: L("Quelle"), license: L("Lizenz") };
  var HIDE = { simulated: 1, truncated: 1, deduplication_key: 1, content_hash: 1, run_warnings: 1, reuse_review_required: 1 };
  function keyLabel(k) { return KEY_DE[k] || k.replace(/_/g, " "); }
  function scalar(v, key) {
    key = key || "";
    if (v === null || v === undefined) return "–";
    if (typeof v === "boolean") return v ? L("ja") : L("nein");
    if (typeof v === "number") {
      if (/code|year|_id$|^id$|zip|naics|latitude|longitude/.test(key)) return String(v);
      if (/_usd$|^cpc$|_bid$/.test(key)) return v.toLocaleString(LOCALE, { style: "currency", currency: "USD", maximumFractionDigits: v < 10 ? 2 : 0 });
      if (/_pct$|_percent$/.test(key)) return fmt(v, 1) + (EN_T ? "%" : " %");
      if (/_ms$/.test(key)) return fmt(v) + " ms";
      return fmt(v, 2);
    }
    var s = String(v);
    if (key === "business_type" && BUSINESS_DE[s]) return BUSINESS_DE[s];
    if (/^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/.test(s) && !/code/.test(key)) return dateDe(s.length === 10 ? s + "T12:00:00Z" : s.replace(" ", "T"));
    return s;
  }
  function valueNode(v, depth, key) {
    if (v === null || typeof v !== "object") {
      var s = scalar(v, key);
      return /^https?:\/\/\S+$/.test(s) ? link(s, s.length > 70 ? s.slice(0, 67) + "…" : s) : document.createTextNode(s.length > 600 ? s.slice(0, 600) + " …" : s);
    }
    if (Array.isArray(v)) {
      if (!v.length) return document.createTextNode("–");
      if (v.every(function (x) { return x === null || typeof x !== "object"; })) { var ch = el("ul", "chips soft"); v.slice(0, 50).forEach(function (x) { ch.appendChild(el("li", "", scalar(x))); }); return ch; }
      if (depth > 2) return document.createTextNode(v.length + L(" Einträge"));
      return table(v);
    }
    if (depth > 2) return document.createTextNode(JSON.stringify(v).slice(0, 200));
    var dl = el("dl", "kv");
    var keys = Object.keys(v).filter(function (k) { return !HIDE[k] && !(depth === 0 && FOOT[k]); });
    // Simple values first, lists and nested blocks after them.
    var simple = function (k) { return v[k] === null || typeof v[k] !== "object"; };
    keys.filter(simple).concat(keys.filter(function (k) { return !simple(k); })).forEach(function (k) { add(dl, el("dt", "", keyLabel(k)), add(el("dd"), valueNode(v[k], depth + 1, k))); });
    if (depth > 0) return dl;
    var wrap = el("div", "generic");
    if (v.simulated === true) wrap.appendChild(el("p", "verdict warn", L("Beispieldaten (Testbetrieb) – keine echten Werte.")));
    wrap.appendChild(dl);
    Object.keys(FOOT).forEach(function (k) { if (v[k] !== undefined && v[k] !== null && typeof v[k] !== "object") add(wrap, el("p", "fine", FOOT[k] + ": " + scalar(v[k], k))); else if (v[k] && typeof v[k] === "object" && !Array.isArray(v[k])) add(wrap, el("p", "fine", FOOT[k] + ": " + Object.keys(v[k]).map(function (x) { return keyLabel(x) + " " + scalar(v[k][x], x); }).join(" · "))); });
    return wrap;
  }
  function table(rows) {
    var cols = [];
    rows.slice(0, 50).forEach(function (r) { if (r && typeof r === "object") Object.keys(r).forEach(function (k) { if (cols.indexOf(k) < 0 && cols.length < 9 && (r[k] === null || typeof r[k] !== "object" || Array.isArray(r[k]))) cols.push(k); }); });
    var wrap = el("div", "tablewrap"), t = el("table"), thead = el("thead"), hr = el("tr");
    cols.forEach(function (c) { hr.appendChild(el("th", "", keyLabel(c))); });
    add(thead, hr); t.appendChild(thead);
    var tb = el("tbody");
    rows.slice(0, 200).forEach(function (r) {
      var tr = el("tr");
      cols.forEach(function (c) { var td = el("td"); var v = r ? r[c] : null; td.appendChild(Array.isArray(v) ? document.createTextNode(v.filter(function (x) { return typeof x !== "object"; }).slice(0, 8).join(", ") || (v.length ? v.length + L(" Einträge") : "–")) : valueNode(v, 9, c)); tr.appendChild(td); });
      tb.appendChild(tr);
    });
    t.appendChild(tb); wrap.appendChild(t);
    return wrap;
  }
  // Largest list of objects in a result (depth <= 3): that is what users want in a spreadsheet.
  function firstTable(v, depth) {
    if (!v || typeof v !== "object" || depth > 3) return null;
    if (Array.isArray(v)) return v.length && v.every(function (x) { return x && typeof x === "object" && !Array.isArray(x); }) ? v : null;
    var best = null;
    Object.keys(v).forEach(function (k) { var t = firstTable(v[k], depth + 1); if (t && (!best || t.length > best.length)) best = t; });
    return best;
  }
  function flat(obj, prefix, out) {
    Object.keys(obj).forEach(function (k) {
      var v = obj[k], key = prefix ? prefix + "." + k : k;
      if (v && typeof v === "object" && !Array.isArray(v) && prefix.split(".").length < 2) flat(v, key, out);
      else out[key] = Array.isArray(v) ? v.map(function (x) { return x && typeof x === "object" ? JSON.stringify(x) : x; }).join(", ") : v;
    });
    return out;
  }
  function tableRows(list) {
    var flatRows = list.map(function (r) { return flat(r, "", {}); }), cols = [];
    flatRows.forEach(function (r) { Object.keys(r).forEach(function (k) { if (cols.indexOf(k) < 0) cols.push(k); }); });
    return [cols.map(keyLabel)].concat(flatRows.map(function (r) { return cols.map(function (c) { return r[c]; }); }));
  }
  function renderGeneric(box, result, id) {
    clear(box);
    box.appendChild(valueNode(result, 0));
    var raw = el("details", "answer");
    add(raw, el("summary", "", L("Rohdaten (JSON) anzeigen")));
    var pre = el("pre"); pre.textContent = JSON.stringify(result, null, 2);
    raw.appendChild(pre);
    var dl = el("button", "btn small", L("JSON herunterladen")); dl.type = "button";
    dl.addEventListener("click", function () { saveFile(id + "-" + today() + ".json", pre.textContent, "application/json"); });
    raw.appendChild(dl);
    var actions = el("div", "cta no-print");
    var pr = el("button", "btn primary", L("PDF speichern")); pr.type = "button";
    pr.addEventListener("click", function () { printReport("tool", (current ? current.name : id) + " " + today()); });
    actions.appendChild(pr);
    var rows = firstTable(result, 0);
    if (rows) {
      var cv = el("button", "btn", L("CSV für Excel (") + rows.length + L(" Zeilen)")); cv.type = "button";
      cv.addEventListener("click", function () { saveFile(id + "-" + today() + ".csv", toCsv(tableRows(rows)), "text/csv;charset=utf-8"); });
      actions.appendChild(cv);
    }
    box.insertBefore(actions, box.firstChild);
    box.appendChild(raw);
  }

  var GROUPS = [
    [L("Website prüfen"), ["page-audit", "lighthouse", "website-content", "website-check", "dns-check", "domain-profile", "domain-technologies", "backlinks-summary"]],
    [L("Google & KI-Sichtbarkeit"), ["google-ai-mode", "chatgpt-answer", "business-profile", "google-serp", "local-business", "local-market-check", "news-search", "youtube-search"]],
    [L("Keywords & Nachfrage"), ["keyword-metrics", "keyword-ideas", "keyword-difficulty", "search-intent", "ai-keyword-demand", "google-trends", "keywords-for-site"]],
    [L("Konkurrenz"), ["competitors", "domain-overview", "ranked-keywords", "keyword-gap", "traffic-estimate", "us-market-size"]],
    [L("Planung & Nachschlagen"), []]
  ];
  function renderToolList(filter) {
    var list = $("toollist"); clear(list);
    var f = (filter || "").toLowerCase();
    var shown = tools.filter(function (t) { return !f || (t.name + " " + t.summary + " " + t.id).toLowerCase().indexOf(f) >= 0; });
    var placed = {};
    GROUPS.forEach(function (g, gi) {
      var members = shown.filter(function (t) { return gi === GROUPS.length - 1 ? !placed[t.id] : g[1].indexOf(t.id) >= 0; });
      members.sort(function (a, b) { return g[1].indexOf(a.id) - g[1].indexOf(b.id); });
      if (!members.length) return;
      list.appendChild(el("h3", "toolgroup", g[0]));
      members.forEach(function (t) {
        placed[t.id] = 1;
        var b = el("button", "toolbtn"); b.type = "button";
        add(b, el("strong", "", t.name), el("span", "price", t.credits + (t.credits === 1 ? L(" Credit") : L(" Credits"))), el("span", "fine", t.summary.length > 120 ? t.summary.slice(0, 117) + "…" : t.summary));
        b.addEventListener("click", function () { openTool(t); });
        list.appendChild(b);
      });
    });
    if (!shown.length) list.appendChild(el("p", "fine", L("Kein Werkzeug gefunden.")));
  }
  $("tsearch").addEventListener("input", function () { renderToolList(this.value); });

  async function loadTools() {
    if (tools.length) return;
    var out = await api("GET", "/api/v1/plans");
    if (!out.ok) return;
    tools = (out.body.services || []).filter(function (s) { return ["video-recipes", "shoot-day-plan", "content-month-plan", "content-plan-shift", "video-project-plan", "shoot-location-check"].indexOf(s.id) < 0; });
    tools.forEach(function (t) { creditMap[t.id] = t.credits; var de = TOOL_DE[t.id]; if (de) { t.name = de[0]; t.summary = de[1]; } });
    tools.sort(function (a, b) { return a.credits - b.credits || a.name.localeCompare(b.name); });
    renderToolList("");
  }

  // ---------- start ----------
  fillKeyInGuides();
  if (location.hash === "#ki") $("ki").scrollIntoView();
  if (memKey) {
    (async function () {
      var out = await api("GET", "/api/v1/license");
      if (out.ok) { signedIn(true); loadTools(); }
      else if (out.status === 401 || out.status === 403) { dropKey(); signedIn(false); $("lmsg").textContent = errText(out); }
      else { signedIn(false); $("lmsg").textContent = errText(out); }
    })();
  } else {
    signedIn(false);
    loadTools();
  }
})();
