// KI-Check landing page: three free samples (Google AI Mode, Google Business Profile, ChatGPT), shown in plain words.
// No inline code (CSP script-src 'self'); all third-party text is inserted with textContent, never as HTML.
(function () {
  "use strict";
  var de = document.documentElement.lang === "de";
  var T = de ? {
    checking: "Wir fragen Google und ChatGPT … das dauert etwa 20 Sekunden, ChatGPT bis zu 2 Minuten.",
    missing: "Bitte Firmenname mit Ort und einen Suchbegriff eintragen.",
    queryIsUrl: "Beim Suchbegriff bitte keine Website eintragen, sondern Wörter wie „friseur rosenheim“. Die Website gehört ins Feld darüber.",
    businessIsUrl: "Beim Firmennamen bitte den Namen mit Ort eintragen (z. B. „Salon Anna Rosenheim“), nicht die Website.",
    tooShort: "Der Suchbegriff ist zu kurz. Nimm zwei Wörter: Leistung und Ort, z. B. „bäckerei rosenheim“.",
    cleaned: "Hinweis: Sonderzeichen wurden entfernt. Gesucht wurde „{q}“.",
    done: "Fertig. Hier ist dein Ergebnis:",
    conn: "Keine Verbindung. Bitte prüfe dein Internet und versuche es nochmal.",
    used: "Du hast deine kostenlosen Checks für heute aufgebraucht. Morgen geht es wieder.",
    exhausted: "Die kostenlosen Checks für heute sind leider vergeben. Morgen geht es wieder.",
    running: "Dein Check läuft schon. Bitte kurz warten.",
    badInput: "Diese Eingabe konnten wir nicht verarbeiten. Bitte nur Wörter verwenden, ohne Sonderzeichen wie ? ! , oder Anführungszeichen.",
    badLocale: "Für dieses Land ist der Check gerade nicht möglich. Bitte ein anderes Land wählen.",
    upstream: "Google-Daten sind gerade nicht erreichbar. Es wurde nichts verbraucht – bitte in ein paar Minuten nochmal versuchen.",
    licOn: "Mit deinem Paket: kein Tageslimit. Jeder Check kostet ein paar Credits.",
    licLeft: "Noch {n} Credits übrig.",
    licEmpty: "Deine Credits sind aufgebraucht. Sie werden mit der nächsten Zahlung aufgefüllt – oder hol dir ein Paket unter „Preise“.",
    licInactive: "Dein Paket ist nicht (mehr) aktiv. Details findest du unter „Mein Konto“.",
    licUnknown: "Dein Lizenzschlüssel ist unbekannt. Bitte unter „Mein Konto“ neu anmelden.",
    sumTitle: "Dein Ergebnis auf einen Blick",
    sumScore: "Richtwert: {s} von 100",
    sumGood: "Stark! Du bist für Google und die KI gut aufgestellt.",
    sumMid: "Solide Basis – mit ein paar Schritten holst du deutlich mehr raus.",
    sumLow: "Hier verschenkst du Kunden. Die gute Nachricht: Das meiste lässt sich schnell beheben.",
    sumNote: "Unser einfacher Richtwert aus Nennung durch Googles KI und ChatGPT und der Vollständigkeit deines Google-Profils.",
    sumTop: "Deine wichtigsten nächsten Schritte:",
    chkAi: "Googles KI nennt dich",
    chkAiNa: "KI-Nennung (keine Website angegeben oder keine KI-Antwort)",
    chkGpt: "ChatGPT nennt dich",
    chkGptNa: "ChatGPT-Nennung (Antwort fehlt noch oder nicht möglich)",
    chkProfile: "Google-Profil gefunden",
    chkComplete: "Profil vollständig",
    aiTitle: "Googles KI-Antwort",
    aiQuery: "Suche: „{q}“",
    aiYes: "Ja! Googles KI nennt deine Website als Quelle Nr. {n} von {t}.",
    aiNo: "Deine Website wird in dieser KI-Antwort nicht genannt.",
    aiNoSite: "Trag deine Website ein, dann sehen wir, ob du genannt wirst.",
    aiNone: "Für diese Suche zeigt Google gerade keine KI-Antwort.",
    aiNoneTip: "Das ist häufig bei sehr kurzen oder sehr speziellen Suchen. Probier beim nächsten Check eine Frage, wie Kunden sie stellen, z. B. „beste bäckerei in rosenheim“ oder „bäckerei rosenheim sonntag geöffnet“. In manchen Ländern und Sprachen zeigt Google noch gar keine KI-Antworten – dann hilft eine andere Suchsprache, z. B. Englisch.",
    aiAnswer: "Was die KI deinen Kunden antwortet",
    aiAnswerNote: "KI-Text von Google, gekürzt. Er kann Fehler enthalten.",
    aiSources: "Auf diese Seiten verlässt sich die KI:",
    aiRivals: "Diese Seiten empfiehlt die KI statt dir:",
    aiTipTitle: "So steigen deine Chancen, genannt zu werden:",
    aiTips: [
      "Eine eigene Seite genau für diese Leistung und deinen Ort (z. B. „Bäckerei in Rosenheim“).",
      "Klare Fakten auf der Seite: Leistungen, Preise, Öffnungszeiten, Anfahrt.",
      "Häufige Kundenfragen beantworten (FAQ) – die KI übernimmt gern kurze, klare Antworten.",
      "In Branchenverzeichnissen und lokalen Portalen auftauchen, die die KI oben zitiert."
    ],
    aiKeep: "Halte deine Seite aktuell – KI-Antworten ändern sich laufend.",
    gbpTitle: "Dein Google-Unternehmensprofil",
    gbpSearched: "Gesucht nach: „{q}“",
    gbpNotFound: "Kein Google-Profil gefunden.",
    gbpNotFoundTips: [
      "Prüfe die Schreibweise: genau so wie dein Eintrag bei Google Maps, plus Ort.",
      "Noch kein Profil? Kostenlos anlegen unter business.google.com – das ist die Grundlage, um bei „in der Nähe“-Suchen und in der KI aufzutauchen."
    ],
    gbpIsItYou: "Ist das deine Firma? Falls nicht, beim nächsten Check den Namen genauer eintragen.",
    gbpRating: "{r} von 5 Sternen · {n} Bewertungen",
    gbpNoRating: "Noch keine Bewertungen",
    gbpOpenNow: "Gerade geöffnet",
    gbpClosedNow: "Gerade geschlossen",
    gbpPhotos: "{n} Fotos",
    gbpDays: "Öffnungszeiten an {n} von 7 Tagen",
    gbpChecklist: "Profil-Checkliste",
    gbpTopics: "Darüber sprechen deine Kunden in Bewertungen:",
    gbpGood: "Die wichtigsten Angaben sind vollständig. Stark!",
    checks: {
      not_claimed: ["Profil von dir bestätigt", "Unter business.google.com beanspruchen – sonst können Fremde deine Angaben ändern."],
      no_website: ["Website verlinkt", "Website im Profil eintragen – die KI nutzt sie als Quelle."],
      no_phone: ["Telefonnummer", "Nummer ergänzen – viele Kunden rufen direkt aus Google Maps an."],
      no_hours: ["Öffnungszeiten", "Öffnungszeiten eintragen – sonst zeigt Google „Öffnungszeiten unbekannt“."],
      few_reviews: ["Mindestens 10 Bewertungen", "Zufriedene Kunden um eine Bewertung bitten, z. B. per QR-Code an der Kasse."],
      few_photos: ["Mindestens 10 Fotos", "Aktuelle Fotos hochladen: Team, Räume, Produkte, Arbeitsbeispiele."]
    },
    lowRating: ["Bewertung ab 4,0 Sternen", "Auf Bewertungen freundlich antworten und Kritik ernst nehmen – das sehen neue Kunden."],
    gptTitle: "Die Antwort von ChatGPT",
    gptQuestion: "Frage an ChatGPT: „{q}“",
    gptWait: "ChatGPT antwortet noch … das kann bis zu 2 Minuten dauern. Die anderen Ergebnisse siehst du schon.",
    gptYes: "Ja! ChatGPT nennt dich in seiner Antwort.",
    gptYesSource: "Ja! ChatGPT verlinkt deine Website als Quelle.",
    gptNo: "ChatGPT nennt dich in dieser Antwort nicht.",
    gptNone: "ChatGPT hat auf diese Frage keine verwertbare Antwort gegeben.",
    gptNoCountry: "Für dieses Land bietet unser Datenanbieter keine ChatGPT-Abfrage an.",
    gptFailed: "ChatGPT hat gerade nicht geantwortet. Bitte später nochmal versuchen.",
    gptNamed: "Diese Betriebe und Marken nennt ChatGPT:",
    gptSources: "Diese Seiten verlinkt ChatGPT:",
    gptSearched: "Diese Seiten hat ChatGPT für die Antwort gelesen:",
    gptAnswerNote: "KI-Text von ChatGPT, gekürzt. Er kann Fehler enthalten.",
    gptTip: "ChatGPT sucht im Netz und stützt sich auf die verlinkten Seiten. Wer dort gut dasteht (Website, Verzeichnisse, Bewertungen), wird eher genannt.",
    gptAsk: function (q) { return "Welche Empfehlung hast du für: " + q + "?"; },
    failed: "Dieser Teil hat gerade nicht geklappt: "
  } : {
    checking: "Asking Google and ChatGPT … this takes about 20 seconds, ChatGPT up to 2 minutes.",
    missing: "Please enter your business name with town and a search term.",
    queryIsUrl: "Please don't enter a website as the search term – use words like “hairdresser austin”. The website goes in the field above.",
    businessIsUrl: "Please enter your business name with town (e.g. “Salon Anna Austin”), not the website.",
    tooShort: "The search term is too short. Use two words: service and town, e.g. “bakery austin”.",
    cleaned: "Note: special characters were removed. We searched for “{q}”.",
    done: "Done. Here is your result:",
    conn: "No connection. Please check your internet and try again.",
    used: "You have used up today's free checks. Come back tomorrow.",
    exhausted: "Today's free checks are gone. Come back tomorrow.",
    running: "Your check is already running. Please wait a moment.",
    badInput: "We could not process this input. Please use plain words without characters like ? ! , or quotes.",
    badLocale: "The check is not available for this country right now. Please pick another country.",
    upstream: "Google data is not reachable right now. Nothing was used up – please try again in a few minutes.",
    licOn: "With your plan: no daily limit. Each check costs a few credits.",
    licLeft: "{n} credits left.",
    licEmpty: "Your credits are used up. They are refilled with your next payment.",
    licInactive: "Your plan is not active. See “My account”.",
    licUnknown: "Unknown license key. Please sign in again under “My account”.",
    sumTitle: "Your result at a glance",
    sumScore: "Score: {s} out of 100",
    sumGood: "Strong! You are well set up for Google and its AI.",
    sumMid: "A solid base – a few steps will get you a lot more.",
    sumLow: "You are losing customers here. The good news: most of it is quick to fix.",
    sumNote: "Our simple score from mentions by Google's AI and ChatGPT and the completeness of your Google profile.",
    sumTop: "Your most important next steps:",
    chkAi: "Google's AI names you",
    chkAiNa: "AI mention (no website given or no AI answer)",
    chkGpt: "ChatGPT names you",
    chkGptNa: "ChatGPT mention (answer still missing or not possible)",
    chkProfile: "Google profile found",
    chkComplete: "Profile complete",
    aiTitle: "Google's AI answer",
    aiQuery: "Search: “{q}”",
    aiYes: "Yes! Google's AI names your website as source no. {n} of {t}.",
    aiNo: "Your website is not named in this AI answer.",
    aiNoSite: "Enter your website to see whether you are named.",
    aiNone: "Google shows no AI answer for this search right now.",
    aiNoneTip: "This is common for very short or very specific searches. Next time try a question the way customers ask it, e.g. “best bakery in austin” or “bakery austin open sunday”. In some countries and languages Google does not show AI answers yet – then try another search language, e.g. English.",
    aiAnswer: "What the AI tells your customers",
    aiAnswerNote: "AI text from Google, shortened. It may contain mistakes.",
    aiSources: "Sites the AI relies on:",
    aiRivals: "Sites the AI recommends instead of you:",
    aiTipTitle: "How to raise your chances of being named:",
    aiTips: [
      "A dedicated page for exactly this service and your town (e.g. “Bakery in Austin”).",
      "Clear facts on the page: services, prices, opening hours, directions.",
      "Answer common customer questions (FAQ) – the AI likes short, clear answers.",
      "Be listed in the directories and local portals the AI cites above."
    ],
    aiKeep: "Keep your page up to date – AI answers change all the time.",
    gbpTitle: "Your Google Business Profile",
    gbpSearched: "Searched for: “{q}”",
    gbpNotFound: "No Google profile found.",
    gbpNotFoundTips: [
      "Check the spelling: exactly like your Google Maps listing, plus the town.",
      "No profile yet? Create one for free at business.google.com – it is the basis for showing up in “near me” searches and in the AI."
    ],
    gbpIsItYou: "Is this your business? If not, enter the name more precisely next time.",
    gbpRating: "{r} out of 5 stars · {n} reviews",
    gbpNoRating: "No reviews yet",
    gbpOpenNow: "Open now",
    gbpClosedNow: "Closed now",
    gbpPhotos: "{n} photos",
    gbpDays: "Opening hours on {n} of 7 days",
    gbpChecklist: "Profile checklist",
    gbpTopics: "What your customers talk about in reviews:",
    gbpGood: "The key details are complete. Great!",
    checks: {
      not_claimed: ["Profile claimed by you", "Claim it at business.google.com – otherwise others can change your details."],
      no_website: ["Website linked", "Add your website to the profile – the AI uses it as a source."],
      no_phone: ["Phone number", "Add your number – many customers call straight from Google Maps."],
      no_hours: ["Opening hours", "Add opening hours – otherwise Google shows “hours unknown”."],
      few_reviews: ["At least 10 reviews", "Ask happy customers for a review, e.g. with a QR code at the till."],
      few_photos: ["At least 10 photos", "Upload current photos: team, premises, products, work samples."]
    },
    lowRating: ["Rating of 4.0 stars or more", "Reply kindly to reviews and take criticism seriously – new customers read this."],
    gptTitle: "ChatGPT's answer",
    gptQuestion: "Question to ChatGPT: “{q}”",
    gptWait: "ChatGPT is still answering … this can take up to 2 minutes. The other results are already shown.",
    gptYes: "Yes! ChatGPT names you in its answer.",
    gptYesSource: "Yes! ChatGPT links your website as a source.",
    gptNo: "ChatGPT does not name you in this answer.",
    gptNone: "ChatGPT gave no usable answer to this question.",
    gptNoCountry: "Our data provider offers no ChatGPT lookup for this country.",
    gptFailed: "ChatGPT did not answer right now. Please try again later.",
    gptNamed: "Businesses and brands ChatGPT names:",
    gptSources: "Sites ChatGPT links to:",
    gptSearched: "Sites ChatGPT read for this answer:",
    gptAnswerNote: "AI text from ChatGPT, shortened. It may contain mistakes.",
    gptTip: "ChatGPT searches the web and relies on the linked sites. Businesses that look good there (website, directories, reviews) are named more often.",
    gptAsk: function (q) { return "What do you recommend for: " + q + "?"; },
    failed: "This part did not work right now: "
  };

  var $ = function (id) { return document.getElementById(id); };
  var form = $("check"), msg = $("msg"), go = $("go");
  if (!form) return;

  // Countries the server accepts for google-ai-mode and business-profile: "location_code:ISO:Google languages".
  // Must match src/config/locales.json (countries + per-country languages, only SERP languages); a test checks this.
  var COUNTRIES = "2008:AL:sq,2012:DZ:ar fr,2024:AO:pt,2031:AZ:az,2032:AR:es,2036:AU:en,2040:AT:de,2048:BH:ar,2050:BD:bn,2051:AM:hy,2056:BE:de fr nl,2068:BO:es,2070:BA:bs,2076:BR:pt,2100:BG:bg,2104:MM:en,2116:KH:en,2120:CM:fr,2124:CA:en fr,2144:LK:en,2152:CL:es,2158:TW:zh-TW,2170:CO:es,2188:CR:es,2191:HR:hr,2196:CY:el en,2203:CZ:cs,2208:DK:da,2218:EC:es,2222:SV:es,2233:EE:et,2246:FI:fi,2250:FR:fr,2276:DE:de,2288:GH:en,2300:GR:el en,2320:GT:es,2344:HK:en zh-TW,2348:HU:hu,2356:IN:en hi,2360:ID:en id,2372:IE:en,2376:IL:ar he,2380:IT:it,2384:CI:fr,2392:JP:ja,2398:KZ:ru,2400:JO:ar,2404:KE:en,2410:KR:ko,2428:LV:lv,2440:LT:lt,2458:MY:en ms,2470:MT:en,2484:MX:es,2492:MC:fr,2498:MD:ro,2504:MA:ar fr,2528:NL:nl,2554:NZ:en,2558:NI:es,2566:NG:en,2578:NO:no,2586:PK:en ur,2591:PA:es,2600:PY:es,2604:PE:es,2608:PH:en tl,2616:PL:pl,2620:PT:pt,2642:RO:ro,2682:SA:ar en,2686:SN:fr,2688:RS:sr,2702:SG:en zh-CN,2703:SK:sk,2704:VN:en vi,2705:SI:sl,2710:ZA:en,2724:ES:es,2752:SE:sv,2756:CH:de fr it,2764:TH:th,2784:AE:ar en,2788:TN:ar,2792:TR:tr,2804:UA:ru uk,2807:MK:mk,2818:EG:ar en,2826:GB:en,2840:US:en es,2854:BF:fr,2858:UY:es,2862:VE:es";
  // Of these, the ChatGPT lookup does not cover (src/config/locales.json chatgpt_countries; a test checks this):
  var NO_CHATGPT = ["2158", "2344", "2862"];
  var TOP = de ? ["DE", "AT", "CH"] : ["US", "GB", "CA", "AU", "IN", "IE", "NZ", "ZA"];
  var countries = COUNTRIES.split(",").map(function (row) { var p = row.split(":"); return { code: p[0], iso: p[1], langs: p[2].split(" ") }; });
  function displayName(type, code) {
    try { return new Intl.DisplayNames([de ? "de" : "en"], { type: type }).of(code) || code; } catch (e) { return code; }
  }
  function regionHint() {
    // Preselect the visitor's country from the browser language (e.g. en-GB), never from the IP.
    var tags = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""]);
    for (var i = 0; i < tags.length; i++) { var m = /-([A-Za-z]{2})$/.exec(String(tags[i])); if (m) return m[1].toUpperCase(); }
    return "";
  }
  function fillCountries() {
    var sel = $("country");
    if (!sel) return;
    var named = countries.map(function (c) { return { c: c, name: displayName("region", c.iso) }; });
    var top = TOP.map(function (iso) { return named.filter(function (n) { return n.c.iso === iso; })[0]; }).filter(Boolean);
    var rest = named.filter(function (n) { return TOP.indexOf(n.c.iso) < 0; }).sort(function (a, b) { return a.name.localeCompare(b.name, de ? "de" : "en"); });
    sel.textContent = "";
    function add(parent, n) { var o = el("option", "", n.name); o.value = n.c.code; parent.appendChild(o); }
    top.forEach(function (n) { add(sel, n); });
    var group = document.createElement("optgroup");
    group.label = de ? "Alle Länder" : "All countries";
    rest.forEach(function (n) { add(group, n); });
    sel.appendChild(group);
    var hint = regionHint(), pick = named.filter(function (n) { return n.c.iso === hint; })[0] || top[0];
    if (pick) sel.value = pick.c.code;
  }
  function fillLanguages() {
    var sel = $("lang"), country = countries.filter(function (c) { return c.code === $("country").value; })[0];
    if (!sel || !country) return;
    var page = de ? "de" : "en", langs = country.langs.slice();
    if (langs.indexOf("en") < 0) langs.push("en");
    if (langs.indexOf(page) < 0) langs.push(page);
    sel.textContent = "";
    langs.forEach(function (l) { var o = el("option", "", displayName("language", l)); o.value = l; sel.appendChild(o); });
    // Customers search in the local language; the page language wins where the country uses it.
    sel.value = country.langs.indexOf(page) >= 0 ? page : country.langs[0];
  }
  fillCountries();
  fillLanguages();
  if ($("country")) $("country").addEventListener("change", fillLanguages);

  function fill(text, vars) { return String(text).replace(/\{(\w+)\}/g, function (m, k) { return vars && k in vars ? String(vars[k]) : m; }); }
  function say(text, bad) { msg.textContent = text; msg.className = "status-line" + (bad ? " bad" : ""); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function list(items, cls, tag) { var l = el(tag || "ul", cls); items.forEach(function (t) { l.appendChild(el("li", "", t)); }); return l; }
  function host(v) {
    var s = String(v || "").trim().toLowerCase();
    if (!s) return "";
    try { s = new URL(/^https?:\/\//.test(s) ? s : "https://" + s).hostname; } catch (e) { return ""; }
    return s.replace(/^www\./, "");
  }
  function sameSite(domain, site) {
    var d = String(domain || "").toLowerCase().replace(/^www\./, "");
    return !!site && (d === site || d.slice(-(site.length + 1)) === "." + site);
  }
  function looksLikeUrl(v) { return /^https?:\/\/|^www\.|\.(de|com|at|ch|net|org|eu|info|bayern|co|uk|us|ca|au|in|ie|nz|fr|it|es|nl|be|io|biz)(\/|$)/i.test(String(v).trim()); }
  // Mirror of the server's keyword rules: drop characters it rejects instead of failing the whole check.
  function cleanTerm(v) {
    var s = String(v || "").replace(/[\u0000-\u001f\u007f<>{}\[\]|\\^~`!@%*=;?,":]/g, " ").replace(/(^|\s)-+/g, "$1").replace(/\s+/g, " ").trim();
    return s.split(" ").slice(0, 10).join(" ").slice(0, 80).trim();
  }
  function errorText(out) {
    var code = out && out.body && out.body.error, st = out ? out.status : 0;
    if (code === "credits_exhausted") return T.licEmpty;
    if (code === "license_inactive") return T.licInactive;
    if (code === "license_unknown" || code === "license_throttled") return T.licUnknown;
    if (code === "sample_used") return T.used;
    if (code === "sample_exhausted" || code === "sample_failures") return T.exhausted;
    if (code === "sample_in_progress") return T.running;
    if (code === "invalid_input") return T.badInput;
    if (code === "unsupported_parameters") return T.badLocale;
    if (!st) return T.conn;
    return T.upstream;
  }
  // A customer with a license (signed in on /de/konto) uses the normal service route with credits instead of the daily sample.
  function licenseKey() {
    try { return sessionStorage.getItem("seoLicenseKey") || localStorage.getItem("seoLicenseKey") || ""; } catch (e) { return ""; }
  }
  async function sample(id, body) {
    var key = licenseKey();
    var headers = { "content-type": "application/json" };
    if (key) headers["x-license-key"] = key;
    try {
      var r = await fetch(key ? "/api/v1/" + id : "/api/v1/free-sample/" + id, { method: "POST", headers: headers, body: JSON.stringify(body) });
      var j = {};
      try { j = await r.json(); } catch (e) { /* keep empty */ }
      return { ok: r.ok, status: r.status, body: j };
    } catch (e) {
      return { ok: false, status: 0, body: {} };
    }
  }

  // --- evaluation (pure) ---
  function evalAi(out, site) {
    if (!out.ok) return { state: "error" };
    var r = out.body.result || {};
    if (!r.answered) return { state: "none" };
    var sources = Array.isArray(r.sources) ? r.sources : [];
    var hit = -1;
    sources.forEach(function (s, i) { if (hit < 0 && sameSite(s.domain, site)) hit = i; });
    var rivals = [];
    sources.forEach(function (s) { var d = String(s.domain || "").replace(/^www\./, ""); if (d && !sameSite(d, site) && rivals.indexOf(d) < 0) rivals.push(d); });
    return { state: !site ? "nosite" : hit >= 0 ? "yes" : "no", hit: hit, sources: sources, rivals: rivals, answer: typeof r.answer === "string" ? r.answer : "" };
  }
  function evalGbp(out) {
    if (!out.ok) return { state: "error" };
    var r = out.body.result || {};
    if (!r.found || !r.profile) return { state: "missing" };
    var p = r.profile;
    var failedCodes = (r.findings || []).filter(function (f) { return f.level === "warning"; }).map(function (f) { return f.code; });
    var items = Object.keys(T.checks).map(function (code) { return { code: code, ok: failedCodes.indexOf(code) < 0, label: T.checks[code][0], tip: T.checks[code][1] }; });
    if (typeof p.rating === "number" && (p.reviews_count || 0) >= 5) items.push({ code: "low_rating", ok: p.rating >= 4, label: T.lowRating[0], tip: T.lowRating[1] });
    return { state: "found", profile: p, items: items };
  }
  function fold(v) { return String(v || "").toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim(); }
  // Named = ChatGPT links the website, lists it as a business/brand, or the answer contains the Google profile name.
  function words(v) { return fold(v).split(" ").filter(function (w) { return w.length >= 3; }); }
  // A named business matches the user's business by its Google profile name, or by most of its distinctive words
  // (words of the search term such as "bäckerei" or the town do not count, so a generic name never matches).
  function sameBusiness(named, business, profileName, query) {
    var nw = words(named), pw = words(profileName), qw = words(query);
    var within = function (a, b) { return a.length > 0 && a.every(function (w) { return b.indexOf(w) >= 0; }); };
    // Whole words only (a profile "Anna" must not match "Johanna's Café"), and at least one word beyond the search term.
    if ((within(pw, nw) || within(nw, pw)) && nw.some(function (w) { return qw.indexOf(w) < 0; }) && pw.some(function (w) { return qw.indexOf(w) < 0; })) return true;
    var generic = words(query), mine = words(business).concat(words(profileName));
    var distinct = words(named).filter(function (w) { return generic.indexOf(w) < 0; });
    if (!distinct.length) return false;
    var hits = distinct.filter(function (w) { return mine.indexOf(w) >= 0; }).length;
    return hits >= 1 && hits * 2 >= distinct.length;
  }
  function evalGpt(out, site, business, profileName, query) {
    if (out === null) return { state: "nocountry" };
    if (out === undefined) return { state: "pending" };
    if (!out.ok) return { state: "error" };
    var r = out.body.result || {};
    if (!r.answered) return { state: "none" };
    var sources = Array.isArray(r.sources) ? r.sources : [];
    var named = [];
    (r.local_businesses || []).concat(r.brand_mentions || []).forEach(function (b) { if (b && b.name && named.indexOf(b.name) < 0) named.push(b.name); });
    var ownDomain = function (d) { return sameSite(String(d || "").replace(/^www\./, ""), site); };
    var linked = !!site && (sources.some(function (s) { return ownDomain(s.domain); }) ||
      (r.local_businesses || []).some(function (b) { return ownDomain(b.domain); }) ||
      (r.brand_mentions || []).some(function (b) { return (b.domains || []).some(ownDomain); }));
    var prof = fold(profileName), text = " " + fold(r.answer) + " ";
    var byName = named.some(function (n) { return sameBusiness(n, business, profileName, query); }) ||
      (prof.length >= 4 && words(prof).some(function (w) { return words(query).indexOf(w) < 0; }) && text.indexOf(" " + prof + " ") >= 0);
    var searched = Array.isArray(r.searched_domains) ? r.searched_domains : [];
    return { state: linked || byName ? "yes" : "no", linked: linked, named: named, sources: sources, searched: searched, answer: typeof r.answer === "string" ? r.answer : "" };
  }
  // Simple, transparent score: Google AI 30 points, ChatGPT 30, profile 40 (found 10 + checklist). Unknown parts are left out, not counted as zero.
  function score(ai, gbp, gpt) {
    var got = 0, max = 0;
    if (ai.state === "yes" || ai.state === "no") { max += 30; if (ai.state === "yes") got += 30; }
    if (gpt && (gpt.state === "yes" || gpt.state === "no")) { max += 30; if (gpt.state === "yes") got += 30; }
    if (gbp.state === "found" || gbp.state === "missing") {
      max += 40;
      if (gbp.state === "found") {
        got += 10;
        var per = 30 / gbp.items.length;
        gbp.items.forEach(function (i) { if (i.ok) got += per; });
      }
    }
    return max ? Math.round((got / max) * 100) : null;
  }

  // --- rendering ---
  function checkRow(ok, label, na) {
    var li = el("li", na ? "na" : ok ? "ok" : "bad");
    li.appendChild(el("span", "mark", na ? "–" : ok ? "✓" : "✗"));
    li.appendChild(el("span", "", label));
    return li;
  }

  function renderSummary(box, ai, gbp, gpt) {
    box.textContent = "";
    var s = score(ai, gbp, gpt);
    if (s === null) { box.hidden = true; return; }
    box.hidden = false;
    box.appendChild(el("h3", "", T.sumTitle));
    var level = s >= 75 ? "ok" : s >= 45 ? "warn" : "bad";
    var head = el("div", "scorehead");
    var ring = el("div", "score " + level);
    ring.appendChild(el("strong", "", String(s)));
    ring.appendChild(el("span", "", "/100"));
    head.appendChild(ring);
    var txt = el("div", "");
    txt.appendChild(el("p", "scoretext", s >= 75 ? T.sumGood : s >= 45 ? T.sumMid : T.sumLow));
    txt.appendChild(el("p", "note", T.sumNote));
    head.appendChild(txt);
    box.appendChild(head);
    var bar = el("div", "scorebar " + level);
    var fillEl = el("span", "");
    fillEl.style.width = s + "%";
    bar.appendChild(fillEl);
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", fill(T.sumScore, { s: s }));
    box.appendChild(bar);

    var checks = el("ul", "checklist");
    var aiKnown = ai.state === "yes" || ai.state === "no";
    checks.appendChild(checkRow(ai.state === "yes", aiKnown ? T.chkAi : T.chkAiNa, !aiKnown));
    var gptKnown = gpt.state === "yes" || gpt.state === "no";
    if (gpt.state !== "nocountry") checks.appendChild(checkRow(gpt.state === "yes", gptKnown ? T.chkGpt : T.chkGptNa, !gptKnown));
    if (gbp.state !== "error") {
      checks.appendChild(checkRow(gbp.state === "found", T.chkProfile));
      if (gbp.state === "found") checks.appendChild(checkRow(gbp.items.every(function (i) { return i.ok; }), T.chkComplete));
    }
    box.appendChild(checks);

    var todo = [];
    if (gbp.state === "missing") todo.push(T.gbpNotFoundTips[1]);
    if (gbp.state === "found") gbp.items.forEach(function (i) { if (!i.ok) todo.push(i.tip); });
    if (ai.state === "no") todo.splice(Math.min(1, todo.length), 0, T.aiTips[0]);
    if (gpt.state === "no" && ai.state !== "no") todo.splice(Math.min(1, todo.length), 0, T.gptTip);
    if (todo.length) {
      box.appendChild(el("p", "label", T.sumTop));
      box.appendChild(list(todo.slice(0, 3), "steps-todo", "ol"));
    }
  }

  function renderAi(box, out, ai, query) {
    box.textContent = "";
    box.appendChild(el("h3", "", T.aiTitle));
    box.appendChild(el("p", "query", fill(T.aiQuery, { q: query })));
    if (ai.state === "error") { box.appendChild(el("p", "verdict warn", T.failed + errorText(out))); return; }
    if (ai.state === "none") {
      box.appendChild(el("p", "verdict warn", T.aiNone));
      box.appendChild(el("p", "note", T.aiNoneTip));
      return;
    }
    if (ai.state === "nosite") box.appendChild(el("p", "verdict", T.aiNoSite));
    else if (ai.state === "yes") box.appendChild(el("p", "verdict ok", fill(T.aiYes, { n: ai.hit + 1, t: ai.sources.length })));
    else box.appendChild(el("p", "verdict bad", T.aiNo));

    if (ai.answer) {
      var d = el("details", "answer");
      d.appendChild(el("summary", "", T.aiAnswer));
      var text = ai.answer.length > 900 ? ai.answer.slice(0, 900).replace(/\s+\S*$/, "") + " …" : ai.answer;
      text.split(/\n{2,}/).slice(0, 6).forEach(function (para) { if (para.trim()) d.appendChild(el("p", "", para.trim())); });
      d.appendChild(el("p", "note", T.aiAnswerNote));
      box.appendChild(d);
    }
    if (ai.state === "no" && ai.rivals.length) {
      box.appendChild(el("p", "label", T.aiRivals));
      var chips = el("ul", "chips");
      ai.rivals.slice(0, 6).forEach(function (r) { chips.appendChild(el("li", "", r)); });
      box.appendChild(chips);
    } else if (ai.sources.length) {
      box.appendChild(el("p", "label", T.aiSources));
      var ol = el("ol", "sources");
      ai.sources.slice(0, 8).forEach(function (s, i) { ol.appendChild(el("li", i === ai.hit ? "me" : "", s.domain || s.title || "")); });
      box.appendChild(ol);
    }
    if (ai.state === "no" || ai.state === "nosite") {
      box.appendChild(el("p", "label", T.aiTipTitle));
      box.appendChild(list(T.aiTips, "tips"));
    } else if (ai.state === "yes") {
      box.appendChild(el("p", "note", T.aiKeep));
    }
  }

  // ChatGPT answers are Markdown: images, link targets, bare URLs, escapes and table rules are dropped, link texts kept.
  function mdToText(md) {
    return String(md)
      .replace(/!\[[\s\S]*?\]\((?:https?:)?[^)\s]*\)/g, "")
      .replace(/\[([a-z0-9-]+\.)+[a-z]{2,}\]\((?:https?:)?[^)\s]*\)/gi, " ")
      .replace(/\[([^\]]*)\]\((?:https?:)?[^)\s]*\)/g, " $1")
      .replace(/https?:\/\/\S+/g, "")
      .replace(/\\([!-\/:-@\[-`{-~])/g, "$1")
      .replace(/^[ \t]*\|?[ \t:|-]{3,}\|?[ \t]*$/gm, "")
      .replace(/-{3,}/g, " ")
      .replace(/[*_#>`]+/g, "")
      .replace(/[ \t]*\|[ \t]*/g, " · ")
      .replace(/\n{3,}/g, "\n\n");
  }

  function renderGpt(box, out, gpt, question) {
    box.textContent = "";
    box.hidden = false;
    box.appendChild(el("h3", "", T.gptTitle));
    if (gpt.state === "nocountry") { box.appendChild(el("p", "verdict warn", T.gptNoCountry)); return; }
    box.appendChild(el("p", "query", fill(T.gptQuestion, { q: question })));
    if (gpt.state === "pending") { box.appendChild(el("p", "verdict", T.gptWait)); return; }
    if (gpt.state === "error") {
      var code = out && out.body && out.body.error;
      box.appendChild(el("p", "verdict warn", T.failed + (code && code !== "upstream_timeout" && code !== "upstream_error" && out.status ? errorText(out) : T.gptFailed)));
      return;
    }
    if (gpt.state === "none") { box.appendChild(el("p", "verdict warn", T.gptNone)); return; }
    box.appendChild(el("p", "verdict " + (gpt.state === "yes" ? "ok" : "bad"), gpt.state === "yes" ? (gpt.linked ? T.gptYesSource : T.gptYes) : T.gptNo));
    if (gpt.answer) {
      var d = el("details", "answer");
      d.appendChild(el("summary", "", T.aiAnswer));
      // Markdown from ChatGPT shown as plain text: strip link targets, images and emphasis marks (textContent only, never HTML).
      var plain = mdToText(gpt.answer);
      var text = plain.length > 900 ? plain.slice(0, 900).replace(/\s+\S*$/, "") + " …" : plain;
      text.split(/\n{2,}/).slice(0, 6).forEach(function (para) { if (para.trim()) d.appendChild(el("p", "", para.trim())); });
      d.appendChild(el("p", "note", T.gptAnswerNote));
      box.appendChild(d);
    }
    if (gpt.named.length) {
      box.appendChild(el("p", "label", T.gptNamed));
      var chips = el("ul", "chips");
      gpt.named.slice(0, 8).forEach(function (n) { chips.appendChild(el("li", "", n)); });
      box.appendChild(chips);
    }
    var doms = [];
    var from = gpt.sources.length ? gpt.sources.map(function (s) { return s.domain; }) : gpt.searched;
    from.forEach(function (d) { var x = String(d || "").replace(/^www\./, ""); if (x && doms.indexOf(x) < 0) doms.push(x); });
    if (doms.length) {
      box.appendChild(el("p", "label", gpt.sources.length ? T.gptSources : T.gptSearched));
      box.appendChild(list(doms.slice(0, 8), "sources", "ol"));
    }
    if (gpt.state === "no") box.appendChild(el("p", "note", T.gptTip));
  }

  function renderGbp(box, out, gbp, searched) {
    box.textContent = "";
    box.appendChild(el("h3", "", T.gbpTitle));
    box.appendChild(el("p", "query", fill(T.gbpSearched, { q: searched })));
    if (gbp.state === "error") { box.appendChild(el("p", "verdict warn", T.failed + errorText(out))); return; }
    if (gbp.state === "missing") {
      box.appendChild(el("p", "verdict bad", T.gbpNotFound));
      box.appendChild(list(T.gbpNotFoundTips, "tips"));
      return;
    }
    var p = gbp.profile;
    var id = el("div", "bizcard");
    id.appendChild(el("p", "bizname", p.name || ""));
    var meta = [p.category, p.address].filter(Boolean).join(" · ");
    if (meta) id.appendChild(el("p", "biz", meta));
    box.appendChild(id);
    box.appendChild(el("p", "note", T.gbpIsItYou));

    if (typeof p.rating === "number") {
      box.appendChild(el("p", "stars", fill(T.gbpRating, { r: String(p.rating).replace(".", de ? "," : "."), n: p.reviews_count || 0 })));
      var dist = p.rating_distribution || {}, total = 0;
      ["1", "2", "3", "4", "5"].forEach(function (k) { total += Number(dist[k]) || 0; });
      if (total > 0) {
        var bars = el("div", "dist");
        ["5", "4", "3", "2", "1"].forEach(function (k) {
          var row = el("div", "distrow");
          row.appendChild(el("span", "", k + " ★"));
          var b = el("span", "distbar");
          var f = el("span", "");
          f.style.width = Math.round(((Number(dist[k]) || 0) / total) * 100) + "%";
          b.appendChild(f);
          row.appendChild(b);
          row.appendChild(el("span", "n", String(Number(dist[k]) || 0)));
          bars.appendChild(row);
        });
        box.appendChild(bars);
      }
    } else {
      box.appendChild(el("p", "stars", T.gbpNoRating));
    }

    var facts = [];
    if (p.open_now === true) facts.push(T.gbpOpenNow);
    if (p.open_now === false) facts.push(T.gbpClosedNow);
    var days = 0;
    Object.keys(p.opening_hours || {}).forEach(function (d) { if ((p.opening_hours[d] || []).length) days++; });
    if (days) facts.push(fill(T.gbpDays, { n: days }));
    if (typeof p.total_photos === "number") facts.push(fill(T.gbpPhotos, { n: p.total_photos }));
    if (facts.length) {
      var fl = el("ul", "chips soft");
      facts.forEach(function (f) { fl.appendChild(el("li", "", f)); });
      box.appendChild(fl);
    }

    box.appendChild(el("p", "label", T.gbpChecklist));
    var cl = el("ul", "checklist");
    gbp.items.forEach(function (i) {
      var row = checkRow(i.ok, i.label);
      if (!i.ok) row.appendChild(el("small", "how", i.tip));
      cl.appendChild(row);
    });
    box.appendChild(cl);
    if (gbp.items.every(function (i) { return i.ok; })) box.appendChild(el("p", "verdict ok", T.gbpGood));

    var topics = Array.isArray(p.review_topics) ? p.review_topics : [];
    if (topics.length) {
      box.appendChild(el("p", "label", T.gbpTopics));
      var tc = el("ul", "chips");
      topics.slice(0, 8).forEach(function (t) { tc.appendChild(el("li", "", t.topic + (t.mentions ? " (" + t.mentions + ")" : ""))); });
      box.appendChild(tc);
    }
  }

  if (licenseKey()) say(T.licOn);

  form.addEventListener("submit", async function (ev) {
    ev.preventDefault();
    var rawBusiness = $("business").value, rawQuery = $("query").value;
    var site = host($("website").value);
    if (rawBusiness.trim().length < 3 || rawQuery.trim().length < 2) return say(T.missing, true);
    if (looksLikeUrl(rawQuery)) return say(T.queryIsUrl, true);
    if (looksLikeUrl(rawBusiness) && rawBusiness.trim().indexOf(" ") < 0) return say(T.businessIsUrl, true);
    var business = cleanTerm(rawBusiness), query = cleanTerm(rawQuery);
    if (business.length < 3) return say(T.missing, true);
    if (query.length < 3) return say(T.tooShort, true);
    var loc = Number($("country").value) || 2276;
    go.disabled = true;
    say(T.checking);
    var lang = ($("lang") && $("lang").value) || (de ? "de" : "en");
    var question = T.gptAsk(query), gptBox = $("r-gpt");
    // ChatGPT takes much longer than Google: start it at the same time, show the Google parts as soon as they are there.
    var gptRun = !gptBox ? Promise.resolve(undefined) : NO_CHATGPT.indexOf(String(loc)) >= 0 ? Promise.resolve(null)
      : sample("chatgpt-answer", { prompt: question, location_code: loc, language_code: lang });
    try {
      var both = await Promise.all([
        sample("google-ai-mode", { keyword: query, location_code: loc, language_code: lang }),
        sample("business-profile", { keyword: business, location_code: loc, language_code: lang })
      ]);
      if (!both[0].ok && !both[1].ok) {
        // Google failed: still show ChatGPT if it answered (its sample or credits are used either way).
        var early = await gptRun;
        if (!early || !early.ok) { say(errorText(both[0]), true); return; }
      }
      var ai = evalAi(both[0], site), gbp = evalGbp(both[1]);
      var profileName = gbp.state === "found" ? gbp.profile.name : "";
      $("results").hidden = false;
      renderSummary($("r-sum"), ai, gbp, gptBox ? { state: "pending" } : { state: "nocountry" });
      renderAi($("r-ai"), both[0], ai, query);
      renderGbp($("r-gbp"), both[1], gbp, business);
      if (gptBox) renderGpt(gptBox, undefined, { state: "pending" }, question);
      var changed = query.toLowerCase() !== rawQuery.trim().toLowerCase().replace(/\s+/g, " ");
      var lic = (both[1].body && both[1].body.license) || (both[0].body && both[0].body.license);
      var left = lic && typeof lic.credits_left === "number" ? " " + fill(T.licLeft, { n: lic.credits_left }) : "";
      say((changed ? T.done + " " + fill(T.cleaned, { q: query }) : T.done) + left);
      $("results").scrollIntoView({ behavior: "smooth", block: "start" });
      if (gptBox) {
        // The button stays disabled until ChatGPT is done, so a second check cannot overwrite or orphan this one.
        var out = await gptRun;
        var gpt = evalGpt(out, site, business, profileName, query);
        renderGpt(gptBox, out, gpt, question);
        renderSummary($("r-sum"), ai, gbp, gpt);
      }
    } catch (e) {
      say(T.conn, true);
    } finally {
      go.disabled = false;
    }
  });
})();
