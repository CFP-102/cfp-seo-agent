// German guide articles ("Ratgeber"), written for the German keywords in docs/SEO-KEYWORDS.md.
// Bodies are trusted, hand-written HTML. Each article shares its `id` with the English version.

import type { GuideArticle } from "./index.js";

export const GUIDES_DE: GuideArticle[] = [
  {
    id: "seo-check",
    slug: "seo-check-kostenlos",
    title: "SEO-Check kostenlos: Website in 15 Minuten selbst prüfen",
    description: "Kostenloser SEO-Check zum Selbermachen: Mit dieser Checkliste prüfst du in 15 Minuten, ob Google deine Website findet, versteht und gern zeigt.",
    h1: "SEO-Check kostenlos: deine Website in 15 Minuten selbst prüfen",
    lead: "Du brauchst kein teures Tool, um die wichtigsten Fehler zu finden. Mit dieser Checkliste und ein paar kostenlosen Werkzeugen von Google siehst du schnell, wo deine Website steht.",
    teaser: "Eine Checkliste in sechs Schritten: Ist deine Seite bei Google, lädt sie schnell, stimmen Titel und Beschreibung?",
    keywords: ["seo check kostenlos", "website check kostenlos", "seo analyse kostenlos", "website analyse kostenlos", "seo checkliste"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Bevor du anfängst</h2>
<p>Ein SEO-Check beantwortet drei Fragen: Findet Google deine Seiten? Versteht Google, worum es geht? Und klicken Menschen in den Suchergebnissen auf dich? Die folgenden sechs Schritte gehen genau diese Fragen durch. Nimm dir einen Zettel oder eine Notiz und schreib bei jedem Punkt auf, was dir auffällt.</p>

<h2>1. Ist deine Website überhaupt bei Google?</h2>
<p>Gib bei Google <code>site:deine-domain.de</code> ein (mit deiner Adresse statt des Beispiels). Google zeigt dann Seiten, die es von deiner Website kennt. Fehlen wichtige Seiten wie deine Leistungen oder das Impressum, ist das ein Warnzeichen. Die Liste ist aber nicht vollständig.</p>
<p>Sicher sagt es dir die <a href="https://search.google.com/search-console" rel="noopener">Google Search Console</a>. Sie ist kostenlos und zeigt dir, welche Seiten aufgenommen sind, welche nicht, und warum. Wenn du nur ein einziges Werkzeug einrichtest, dann dieses.</p>

<h2>2. Titel und Beschreibung: das Schaufenster in Google</h2>
<p>In den Suchergebnissen sehen Menschen von deiner Seite zuerst den Titel und einen kurzen Text darunter. Beides schlägst du selbst vor (Seitentitel und Meta-Beschreibung, meist in deinem Baukasten oder WordPress-Plugin). Google kann es anpassen, nimmt deinen Vorschlag aber oft.</p>
<ul>
<li><strong>Titel:</strong> eindeutig für jede Seite, das Wichtigste zuerst, zum Beispiel „Malerbetrieb in Rosenheim – Innen- und Fassadenarbeiten“. Sehr lange Titel schneidet Google ab.</li>
<li><strong>Beschreibung:</strong> ein bis zwei Sätze, die sagen, was man auf der Seite bekommt. Sie verbessert nicht direkt dein Ranking, entscheidet aber oft, ob jemand klickt.</li>
<li><strong>Häufiger Fehler:</strong> Alle Seiten heißen „Startseite“ oder tragen nur den Firmennamen.</li>
</ul>

<h2>3. Eine Überschrift, die sagt, worum es geht</h2>
<p>Jede Seite sollte eine klare Hauptüberschrift haben, die das Thema nennt. „Willkommen“ hilft weder Google noch deinen Kunden. Besser: „Fliesenleger in Traunstein – Bad, Küche, Terrasse“. Darunter gliedern Zwischenüberschriften den Text, so wie in diesem Artikel.</p>

<h2>4. Ladezeit und Handy</h2>
<p>Die meisten Menschen suchen auf dem Handy. Öffne deine Website selbst auf dem Telefon: Kannst du alles lesen, ohne zu zoomen? Sind Knöpfe groß genug? Danach prüfst du die Ladezeit mit <a href="https://pagespeed.web.dev/" rel="noopener">PageSpeed Insights</a> von Google. Die häufigsten Bremsen sind zu große Bilder und zu viele Plugins.</p>

<h2>5. Sicherheit und kaputte Links</h2>
<ul>
<li>Deine Adresse sollte mit <strong>https://</strong> beginnen und der Browser darf keine Warnung zeigen.</li>
<li>Klick dich durch dein Menü: Führt jeder Link zu einer echten Seite? Fehlerseiten („404“) ärgern Besucher und führen auch Google ins Leere.</li>
<li>Steht deine Telefonnummer klickbar auf jeder Seite? Das ist kein Google-Faktor, aber genau dafür kommen viele Besucher.</li>
</ul>

<h2>6. Wirst du für deine Leistung gefunden?</h2>
<p>Such so, wie deine Kunden suchen, zum Beispiel „friseur rosenheim“ oder „steuerberater traunstein“. Am besten in einem privaten Browserfenster, damit deine eigenen Besuche das Ergebnis nicht beeinflussen. Notiere, wer vor dir steht und ob du bei Google Maps auftauchst. Wie du gezielt lokal besser wirst, steht im Artikel <a href="/de/ratgeber/lokale-seo">Lokale SEO</a>.</p>

<h2>Und jetzt?</h2>
<p>Fang mit dem Punkt an, der am schlechtesten aussah. Meist sind das fehlende Titel, eine langsame Seite oder ein unvollständiges Google-Unternehmensprofil. Viele dieser Dinge sind in einer Stunde erledigt. Wenn du nicht alles von Hand prüfen willst: Der Website-Komplettcheck in unseren Paketen prüft Ladezeit, Google-Grundlagen, kaputte Links und Sicherheit automatisch und gibt dir eine To-do-Liste.</p>
`,
    cta: { title: "Zusätzlich: kostenloser KI-Check", text: "Der KI-Check zeigt in weniger als einer Minute, ob Googles KI-Modus deinen Betrieb nennt, und prüft dein Google-Profil. Einmal pro Tag kostenlos, ohne Anmeldung.", href: "/de/ki-check", label: "Kostenlosen KI-Check starten" },
  },
  {
    id: "ai-visibility",
    slug: "ki-sichtbarkeit",
    title: "KI-Sichtbarkeit: So empfehlen ChatGPT & Google dich",
    description: "Wie du in ChatGPT, Googles Übersicht mit KI und im KI-Modus genannt wirst: GEO und KI-SEO einfach erklärt, mit konkreten Schritten für kleine Betriebe.",
    h1: "KI-Sichtbarkeit: So nennen ChatGPT und Googles KI deinen Betrieb",
    lead: "Immer mehr Menschen fragen nicht nur Google, sondern eine KI: „Welcher Elektriker in Rosenheim ist gut?“ Hier erfährst du, wovon es abhängt, ob die Antwort deinen Namen enthält, und was du selbst tun kannst.",
    teaser: "GEO, KI-SEO, KI-Übersicht: was dahintersteckt und welche Schritte wirklich helfen, damit die KI dich empfiehlt.",
    keywords: ["ki sichtbarkeit", "geo optimierung", "generative engine optimization", "chatgpt seo", "ki seo", "ai overviews", "google ki modus"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Was heißt KI-Sichtbarkeit?</h2>
<p>KI-Sichtbarkeit bedeutet: Wenn jemand eine KI nach einer Leistung in deiner Gegend fragt, taucht dein Betrieb in der Antwort auf. Das betrifft vor allem drei Orte:</p>
<ul>
<li><strong>Googles Übersicht mit KI (KI-Übersicht):</strong> der Antwortkasten über den normalen Suchergebnissen.</li>
<li><strong>Googles KI-Modus:</strong> eine eigene Ansicht, in der man mit Google wie mit einem Assistenten spricht.</li>
<li><strong>Chat-Assistenten</strong> wie ChatGPT, Claude, Gemini oder Perplexity, die oft selbst im Web suchen, bevor sie antworten.</li>
</ul>
<p>Für die Arbeit daran gibt es viele Namen: GEO (Generative Engine Optimization), KI-SEO, LLM-SEO oder ChatGPT-SEO. Gemeint ist im Kern dasselbe.</p>

<h2>Ist das etwas ganz Neues?</h2>
<p>Weniger, als viele Anbieter behaupten. Google schreibt selbst, dass für seine KI-Funktionen dieselben Grundlagen gelten wie für die normale Suche: Die Seite muss aufgenommen sein, der Inhalt muss hilfreich und verständlich sein. Eine geheime Extra-Optimierung gibt es nicht. Auch Chat-Assistenten, die im Web suchen, stützen sich auf Seiten, die sie finden und verstehen können.</p>
<p>Neu ist vor allem: Die KI nennt meist nur wenige Betriebe. Wer nicht dabei ist, wird gar nicht erst gesehen. Deshalb lohnt es sich, gezielt nachzusehen.</p>

<h2>Wovon hängt ab, ob die KI dich nennt?</h2>
<ol>
<li><strong>Klare Angaben auf deiner Website:</strong> Was du anbietest, wo, für wen, zu welchen Zeiten. Am besten eine eigene Seite pro Leistung statt einer Liste auf der Startseite.</li>
<li><strong>Dein Google-Unternehmensprofil:</strong> passende Kategorie, Leistungen, Öffnungszeiten, Fotos, aktuelle Angaben. Für Googles KI ist es bei Fragen mit Ort eine der wichtigsten Quellen. Wie du es pflegst, steht im Artikel <a href="/de/ratgeber/lokale-seo">Lokale SEO</a>.</li>
<li><strong>Bewertungen und Erwähnungen:</strong> Was andere über dich schreiben, auf Google, in Branchenverzeichnissen oder in der Lokalzeitung, fließt in das Bild ein, das die KI von dir hat.</li>
<li><strong>Einheitliche Daten:</strong> Name, Adresse und Telefonnummer sollten überall gleich geschrieben sein.</li>
<li><strong>Antworten auf echte Fragen:</strong> Was kostet das ungefähr? Wie lange dauert es? Kommt ihr auch nach Prien? Solche Antworten auf deiner Seite kann eine KI direkt verwenden.</li>
</ol>

<h2>So prüfst du deine KI-Sichtbarkeit selbst</h2>
<p>Frag die KI so, wie ein Kunde fragen würde: „Wer macht in Traunstein gute Badsanierungen?“ Probier mehrere Formulierungen und notiere, wer genannt wird. Achtung: Antworten schwanken von Tag zu Tag und von Person zu Person. Ein einzelner Test ist ein Schnappschuss, kein Urteil.</p>
<p>Wenn andere Betriebe genannt werden, schau dir an, was sie haben, das dir fehlt: mehr Bewertungen, eine eigene Seite für genau diese Leistung, ein vollständigeres Profil?</p>

<h2>Was du dir sparen kannst</h2>
<ul>
<li>Versteckte Texte „nur für die KI“ oder lange Keyword-Listen. Das hilft nicht und kann schaden.</li>
<li>Teure Pakete, die eine Platzierung in ChatGPT „garantieren“. Das kann niemand garantieren.</li>
<li>Spezielle Dateien als Wundermittel. Eine saubere, gut lesbare Website bringt mehr.</li>
</ul>
`,
    cta: { title: "Nennt Googles KI dich schon?", text: "Der KI-Check fragt Googles KI-Modus für deinen Suchbegriff und zeigt, ob dein Betrieb genannt wird und was in deinem Google-Profil fehlt. Einmal pro Tag kostenlos, ohne Anmeldung.", href: "/de/ki-check", label: "KI-Sichtbarkeit kostenlos prüfen" },
  },
  {
    id: "keyword-research",
    slug: "keyword-recherche-kostenlos",
    title: "Keyword-Recherche kostenlos: Suchbegriffe deiner Kunden",
    description: "Keyword-Recherche kostenlos und einfach: So findest du heraus, wonach deine Kunden bei Google suchen, wie oft und welche Begriffe sich für dich lohnen.",
    h1: "Keyword-Recherche kostenlos: So findest du die Suchbegriffe deiner Kunden",
    lead: "Bevor du einen Text schreibst oder eine Seite baust, lohnt sich eine Frage: Mit welchen Worten suchen deine Kunden eigentlich? Diese Anleitung zeigt, wie du das ohne Kosten herausfindest.",
    teaser: "Ideen sammeln, Suchvolumen prüfen, die richtigen Begriffe auswählen: Keyword-Recherche in vier Schritten, ohne teures Tool.",
    keywords: ["keyword recherche", "keyword recherche kostenlos", "keywords finden", "suchvolumen", "long tail keywords", "keyword tool kostenlos"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Was ist ein Keyword?</h2>
<p>Ein Keyword ist einfach das, was jemand bei Google eintippt, zum Beispiel „badsanierung kosten“ oder „friseur rosenheim“. Bei der Keyword-Recherche findest du heraus, welche dieser Begriffe zu deinem Angebot passen, wie oft danach gesucht wird und wie schwer es ist, dafür nach vorn zu kommen.</p>

<h2>Schritt 1: Ideen sammeln</h2>
<p>Fang bei deinen Kunden an, nicht bei Tools:</p>
<ul>
<li>Welche Fragen stellen Kunden am Telefon oder per E-Mail?</li>
<li>Wie nennen Kunden deine Leistung? Oft anders als du. Du sagst „Fassadensanierung“, der Kunde sucht „hauswand streichen lassen“.</li>
<li>Tipp den Anfang eines Begriffs bei Google ein und schau dir die Vorschläge an. Ganz unten auf der Ergebnisseite stehen außerdem „Ähnliche Suchanfragen“.</li>
<li>Hast du schon eine Website, zeigt dir die kostenlose Google Search Console unter „Leistung“, über welche Suchbegriffe Menschen bereits zu dir kommen.</li>
</ul>

<h2>Schritt 2: Suchvolumen prüfen</h2>
<p>Das Suchvolumen sagt, wie oft ein Begriff im Monat gesucht wird. Kostenlose Wege:</p>
<ul>
<li><strong>Google Keyword-Planer:</strong> gehört zu Google Ads. Er ist kostenlos, verlangt aber ein Ads-Konto und zeigt ohne laufende Anzeigen oft nur grobe Spannen.</li>
<li><strong>Google Trends:</strong> zeigt keine genauen Zahlen, aber ob ein Begriff wächst, schrumpft oder saisonal schwankt. Gut, um zwei Begriffe zu vergleichen.</li>
</ul>
<p>Lass dich von kleinen Zahlen nicht abschrecken. „elektriker traunstein“ mit vielleicht 100 Suchen im Monat bringt dir als Elektriker in Traunstein mehr als „elektriker“ mit Zehntausenden Suchen, für das du ohnehin nie vorn stehst.</p>

<h2>Schritt 3: Die Suchabsicht verstehen</h2>
<p>Gib den Begriff bei Google ein und schau, was oben steht. Sind es Ratgeber-Artikel, sucht man Wissen. Sind es Firmen und eine Karte, will man jemanden beauftragen. Sind es Shops, will man kaufen. Deine Seite muss zu dieser Absicht passen, sonst wird sie für den Begriff kaum gezeigt.</p>

<h2>Schritt 4: Auswählen und zuordnen</h2>
<ul>
<li><strong>Lange Suchbegriffe bevorzugen:</strong> „fliesenleger bad traunstein“ hat weniger Suchen als „fliesenleger“, aber viel weniger Konkurrenz und Menschen mit konkretem Auftrag. Solche Begriffe heißen Long-Tail-Keywords.</li>
<li><strong>Ein Hauptbegriff pro Seite:</strong> Jede wichtige Seite bekommt einen Hauptbegriff, der im Titel und in der Überschrift steht. Ähnliche Begriffe gehören auf dieselbe Seite.</li>
<li><strong>Natürlich schreiben:</strong> Den Begriff nicht zehnmal wiederholen. Ein guter Text beantwortet die Frage hinter dem Begriff.</li>
</ul>

<h2>Wann sich bezahlte Daten lohnen</h2>
<p>Für ein paar Begriffe reichen die kostenlosen Wege. Wenn du viele Begriffe vergleichen willst, sind fertige Daten schneller. Mit unseren Paketen bekommst du Suchvolumen (Google-Ads-Durchschnitt), Klickpreis und Anzeigenwettbewerb für viele Begriffe in einer Abfrage. Wenn die Begriffe stehen, hilft dir der <a href="/de/ratgeber/redaktionsplan-vorlage">Redaktionsplan</a>, die Texte dazu nach und nach zu schreiben.</p>
`,
    cta: { title: "Suchvolumen für deine Begriffe", text: "Monatliches Suchvolumen, Klickpreis und Anzeigenwettbewerb aus Google-Ads-Daten, für viele Begriffe in einer Abfrage. In allen Paketen enthalten.", href: "/de/preise", label: "Pakete und Preise ansehen" },
  },
  {
    id: "local-seo",
    slug: "lokale-seo",
    title: "Lokale SEO: In Google Maps in deiner Stadt gefunden werden",
    description: "Lokale SEO einfach erklärt: So wirst du bei Google Maps und in der Suche in deiner Stadt gefunden. Google-Unternehmensprofil, Bewertungen, Website.",
    h1: "Lokale SEO: So findet man dich bei Google Maps in deiner Stadt",
    lead: "Wer „zahnarzt rosenheim“ oder „pizza in der nähe“ sucht, sieht meist zuerst eine Karte mit drei Betrieben. Lokale SEO sorgt dafür, dass du einer davon bist. Das Wichtigste kannst du selbst erledigen.",
    teaser: "Google-Unternehmensprofil, Bewertungen und die richtigen Seiten: was bei Google Maps zählt und was du heute noch tun kannst.",
    keywords: ["local seo", "lokale seo", "google maps seo", "google maps ranking", "google unternehmensprofil optimieren", "google maps eintrag"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Was ist lokale SEO?</h2>
<p>Lokale SEO ist alles, was dafür sorgt, dass dich Menschen in deiner Umgebung bei Google finden: in der Kartenansicht, bei Google Maps und in den normalen Ergebnissen. Google nennt selbst drei Hauptfaktoren für lokale Ergebnisse: <strong>Relevanz</strong> (passt dein Angebot zur Suche?), <strong>Entfernung</strong> (wie nah bist du?) und <strong>Bekanntheit</strong> (wie bekannt und gut bewertet bist du?). Die Entfernung kannst du nicht ändern, die anderen beiden schon.</p>

<h2>1. Dein Google-Unternehmensprofil</h2>
<p>Das Profil (früher „Google My Business“) ist dein Eintrag bei Google Maps. Es ist kostenlos und der wichtigste Hebel für lokale SEO.</p>
<ul>
<li><strong>Hauptkategorie:</strong> so genau wie möglich, also „Elektroinstallateur“ statt „Dienstleister“. Weitere Kategorien nur, wenn sie wirklich passen.</li>
<li><strong>Leistungen und Beschreibung:</strong> vollständig ausfüllen, in den Worten deiner Kunden.</li>
<li><strong>Öffnungszeiten:</strong> aktuell halten, auch Feiertage und Betriebsurlaub.</li>
<li><strong>Fotos:</strong> echte Bilder von dir, deinem Team, deinen Arbeiten. Keine Archivbilder.</li>
<li><strong>Website-Link:</strong> auf die passende Seite deiner Website, nicht nur auf die Startseite, wenn es eine bessere gibt.</li>
</ul>
<p class="tip"><strong>Wichtig:</strong> Der Name im Profil muss dein echter Firmenname sein. Suchbegriffe in den Namen zu schreiben („Müller Elektro Elektriker Rosenheim günstig“) verstößt gegen Googles Richtlinien und kann zur Sperre führen.</p>

<h2>2. Bewertungen</h2>
<p>Bewertungen helfen doppelt: Sie stärken deine Bekanntheit bei Google und überzeugen Menschen, die dich vergleichen. Bitte deine Kunden direkt nach dem Auftrag um eine Bewertung, am besten mit einem Link oder QR-Code. Frag alle, nicht nur die Zufriedenen: Nur ausgewählte Kunden zu fragen, ist bei Google nicht erlaubt. Antworte auf alle Bewertungen, auch auf kritische, ruhig und freundlich. Gekaufte oder selbst geschriebene Bewertungen sind verboten und werden oft entdeckt und gelöscht.</p>

<h2>3. Eine Website, die zu deinem Ort passt</h2>
<ul>
<li>Nenne Ort und Region klar auf deiner Website, besonders auf den Leistungsseiten.</li>
<li>Bedienst du mehrere Orte, schreib ehrlich, wohin du fährst. Viele fast gleiche Seiten nur mit ausgetauschtem Ortsnamen bringen wenig.</li>
<li>Name, Adresse und Telefonnummer müssen auf Website, Google-Profil und in Verzeichnissen gleich geschrieben sein.</li>
</ul>

<h2>4. Erwähnungen in der Region</h2>
<p>Ein Eintrag bei deiner Handwerkskammer oder deinem Branchenverband, ein Bericht in der Lokalzeitung, ein Link vom Verein, den du sponserst: Solche Erwähnungen zeigen Google, dass du vor Ort bekannt bist. Wenige echte Erwähnungen sind mehr wert als Hunderte Einträge in beliebigen Verzeichnissen.</p>

<h2>Wo stehst du gerade?</h2>
<p>Such nach deiner Leistung mit Ort und notiere, wer in der Karte und in den Ergebnissen vor dir steht. Mach das alle paar Wochen, so siehst du, ob deine Arbeit wirkt. Wenn du das nicht von Hand machen willst: Unser Local-Market-Check zeigt für einen Suchbegriff und einen Ort eine Stichprobe der Google- und Maps-Ergebnisse nebeneinander, mit deiner Position, wenn du gefunden wirst.</p>
<p>Lokal gefunden zu werden ist auch der Kern von <a href="/de/ratgeber/seo-fuer-handwerker">SEO für Handwerker</a>, und es hilft dabei, dass dich auch <a href="/de/ratgeber/ki-sichtbarkeit">Googles KI</a> nennt.</p>
`,
    cta: { title: "Wer steht in deiner Stadt vorn?", text: "Der Local-Market-Check zeigt für deine Leistung und deinen Ort eine Stichprobe der Ergebnisse bei Google und Google Maps, mit deiner Position im Vergleich. In allen Paketen enthalten.", href: "/de/preise", label: "Pakete und Preise ansehen" },
  },
  {
    id: "trades",
    slug: "seo-fuer-handwerker",
    title: "SEO für Handwerker: Mehr Aufträge über Google",
    description: "SEO für Handwerker und kleine Betriebe: Mit diesen Schritten findest du online mehr Kunden aus deiner Region, ohne Agentur und ohne großes Budget.",
    h1: "SEO für Handwerker: mehr Aufträge aus deiner Region über Google",
    lead: "Als Handwerker hast du wenig Zeit für Marketing, aber einen großen Vorteil: Deine Kunden suchen fast immer mit Ort. Mit ein paar gezielten Schritten wirst du genau bei diesen Suchen gefunden.",
    teaser: "Was Handwerker, Selbstständige und kleine Betriebe bei Google wirklich tun sollten, in der richtigen Reihenfolge.",
    keywords: ["seo für handwerker", "seo für kleine unternehmen", "seo für selbstständige", "bei google gefunden werden", "seo selber machen"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Warum sich SEO für Handwerker lohnt</h2>
<p>Wer einen Handwerker braucht, sucht meistens bei Google: „dachdecker rosenheim“, „heizung reparatur traunstein“, „schreiner in der nähe“. Diese Menschen haben ein konkretes Problem und wollen jemanden beauftragen. Anders als bei Werbung zahlst du für diese Besucher nichts pro Klick. Und weil die Suche fast immer einen Ort enthält, trittst du nicht gegen ganz Deutschland an, sondern gegen die Betriebe in deiner Gegend.</p>

<h2>Die Reihenfolge, die am meisten bringt</h2>
<ol>
<li><strong>Google-Unternehmensprofil vollständig ausfüllen.</strong> Kategorie, Leistungen, Einzugsgebiet, Öffnungszeiten, Fotos von echten Arbeiten. Das ist der wichtigste Schritt für die Kartenansicht. Mehr dazu im Artikel <a href="/de/ratgeber/lokale-seo">Lokale SEO</a>.</li>
<li><strong>Bewertungen sammeln.</strong> Nach jedem Auftrag freundlich fragen. Eine Karte mit QR-Code im Auto oder auf der Rechnung reicht.</li>
<li><strong>Eine Seite pro Hauptleistung.</strong> Statt „Unsere Leistungen: Bad, Heizung, Solar“ auf einer Seite lieber je eine eigene Seite: „Badsanierung in Rosenheim“, „Heizungstausch in Rosenheim“. Mit Fotos, Ablauf, ungefährer Dauer und gern einer Preisspanne.</li>
<li><strong>Titel und Überschriften anpassen.</strong> Jede Seite sagt im Titel, was und wo: „Badsanierung in Rosenheim – Meisterbetrieb Muster“. Wie das geht, steht im <a href="/de/ratgeber/seo-check-kostenlos">kostenlosen SEO-Check</a>.</li>
<li><strong>Handy und Ladezeit prüfen.</strong> Viele Kunden suchen unterwegs. Die Telefonnummer muss sofort sichtbar und anklickbar sein.</li>
</ol>

<h2>Was Kunden auf deiner Website sehen wollen</h2>
<ul>
<li>Wo du arbeitest, also deinen Ort und das Einzugsgebiet.</li>
<li>Echte Fotos von Projekten, gern mit kurzer Beschreibung.</li>
<li>Wie es abläuft: Anfrage, Besichtigung, Angebot, Ausführung.</li>
<li>Wie man dich erreicht, ohne lange zu suchen.</li>
<li>Bewertungen oder Stimmen von Kunden.</li>
</ul>
<p>All das hilft nicht nur Google, sondern auch der Person, die sich gerade zwischen dir und zwei anderen Betrieben entscheidet.</p>

<h2>SEO selber machen oder Agentur?</h2>
<p>Die Grundlagen oben kannst du selbst erledigen, verteilt auf ein paar Abende. Das gilt genauso für Selbstständige ohne Werkstatt, etwa Fotografen, Coaches oder Steuerberater: Profil, Bewertungen, eine Seite pro Leistung. Eine Agentur lohnt sich, wenn du in einer Branche mit viel Konkurrenz bist oder keine Zeit hast. Frag dann nach, was genau gemacht wird, und sei vorsichtig bei Garantien für Platz 1. Die kann seriös niemand geben.</p>

<h2>Und die KI?</h2>
<p>Immer mehr Kunden fragen auch ChatGPT oder Googles KI nach einem Handwerker. Die gute Nachricht: Die Schritte oben helfen auch dort. Wie du prüfst, ob die KI dich nennt, liest du im Artikel <a href="/de/ratgeber/ki-sichtbarkeit">KI-Sichtbarkeit</a>.</p>
`,
    cta: { title: "Wie sichtbar ist dein Betrieb?", text: "Der KI-Check zeigt, ob Googles KI-Modus deinen Betrieb für einen Suchbegriff in deinem Ort nennt und was in deinem Profil fehlt. Einmal pro Tag kostenlos, ohne Anmeldung.", href: "/de/ki-check", label: "Kostenlos prüfen" },
  },
  {
    id: "content-calendar",
    slug: "redaktionsplan-vorlage",
    title: "Redaktionsplan-Vorlage: Content für einen Monat planen",
    description: "Redaktionsplan einfach erstellen: Welche Spalten eine gute Vorlage braucht, wie du Themen findest und wie du einen Monat Content inklusive Videodreh planst.",
    h1: "Redaktionsplan-Vorlage: einen Monat Content entspannt planen",
    lead: "Regelmäßig Beiträge zu veröffentlichen klappt selten spontan. Ein einfacher Redaktionsplan sorgt dafür, dass Themen, Termine und Zuständigkeiten klar sind, für Blog, Social Media und Video.",
    teaser: "Welche Spalten ein Redaktionsplan braucht, woher die Themen kommen und wie du rückwärts vom Veröffentlichungstermin planst.",
    keywords: ["redaktionsplan", "redaktionsplan vorlage", "content plan", "social media redaktionsplan", "content kalender", "content planung"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Was ist ein Redaktionsplan?</h2>
<p>Ein Redaktionsplan (auch Content-Plan oder Content-Kalender) ist eine Liste aller geplanten Beiträge mit Thema, Kanal und Termin. Er beantwortet jederzeit drei Fragen: Was erscheint wann? Wer macht was? Und was muss heute erledigt werden, damit es rechtzeitig fertig ist?</p>

<h2>Diese Spalten braucht deine Vorlage</h2>
<p>Eine Tabelle reicht völlig. Diese Spalten haben sich bewährt (eine fertige Vorlage zum Übernehmen steht weiter unten):</p>
<ul>
<li><strong>Veröffentlichung:</strong> Datum und Uhrzeit.</li>
<li><strong>Kanal:</strong> Website, Instagram, LinkedIn, YouTube, Newsletter …</li>
<li><strong>Thema und Ziel:</strong> worum es geht und was der Beitrag erreichen soll, zum Beispiel Anfragen, Vertrauen oder Bekanntheit.</li>
<li><strong>Format:</strong> Artikel, Foto, Kurzvideo, Karussell.</li>
<li><strong>Suchbegriff:</strong> bei Website-Artikeln der Begriff, für den der Text gefunden werden soll.</li>
<li><strong>Zuständig:</strong> wer schreibt, filmt oder gestaltet.</li>
<li><strong>Status:</strong> Idee, in Arbeit, zur Freigabe, geplant, veröffentlicht.</li>
<li><strong>Zwischentermine:</strong> Konzept, Dreh oder Fotos, Schnitt, Freigabe.</li>
</ul>

<h2>Vorlage zum Übernehmen</h2>
<p>So sieht ein Redaktionsplan mit zwei Beispielzeilen aus. Übernimm die Spalten in Excel, Google Tabellen oder Numbers.</p>
<div class="tablewrap"><table><thead><tr><th>Veröffentlichung</th><th>Kanal</th><th>Thema und Ziel</th><th>Format</th><th>Suchbegriff</th><th>Zuständig</th><th>Status</th><th>Konzept</th><th>Dreh/Fotos</th><th>Freigabe</th></tr></thead><tbody><tr><td>Di 14.4., 9 Uhr</td><td>Website</td><td>Was kostet eine Badsanierung? (Anfragen)</td><td>Artikel</td><td>badsanierung kosten</td><td>Anna</td><td>in Arbeit</td><td>31.3.</td><td>7.4.</td><td>10.4.</td></tr><tr><td>Do 16.4., 18 Uhr</td><td>Instagram</td><td>Vorher/Nachher Bad Prien (Vertrauen)</td><td>Kurzvideo</td><td>–</td><td>Max</td><td>Idee</td><td>2.4.</td><td>7.4.</td><td>14.4.</td></tr></tbody></table></div>

<h2>Woher die Themen kommen</h2>
<ul>
<li><strong>Kundenfragen:</strong> Jede Frage, die du öfter als zweimal hörst, ist ein Beitrag.</li>
<li><strong>Suchbegriffe:</strong> Was Menschen bei Google suchen, zeigt dir die <a href="/de/ratgeber/keyword-recherche-kostenlos">Keyword-Recherche</a>.</li>
<li><strong>Jahreszeiten und Anlässe:</strong> Feiertage, Saison, Messen, Ferien in deinem Bundesland.</li>
<li><strong>Einblicke:</strong> Projekte, Team, Werkstatt, ein Tag im Betrieb.</li>
</ul>

<h2>Rückwärts planen</h2>
<p>Der häufigste Fehler: Man plant nur den Veröffentlichungstermin. Dann fällt drei Tage vorher auf, dass noch kein Video gedreht ist. Plan deshalb vom Termin rückwärts: Wann muss die Freigabe da sein? Wann der Schnitt fertig? Wann wird gedreht? Wann steht das Konzept? Wenn sich ein Termin verschiebt, verschieben sich alle davor mit. Genau dort wird es in Tabellen schnell unübersichtlich.</p>

<h2>Tipps für Video im Redaktionsplan</h2>
<ul>
<li>Mehrere Videos an einem Drehtag bündeln spart Zeit und Kosten.</li>
<li>Für jeden Dreh eine kurze Shotlist anlegen: welche Einstellungen, wo, mit wem.</li>
<li>Wetter und Tageslicht einplanen, wenn draußen gedreht wird.</li>
<li>Zwischen Dreh und Veröffentlichung genug Zeit für Schnitt und Freigabe lassen.</li>
</ul>

<h2>Lieber nicht von Hand?</h2>
<p>Unser Content-Planer für Agenturen und Videoteams erstellt aus Zeitraum und Themenmix einen Monatsplan mit Zwischenterminen von Konzept bis Veröffentlichung. Er bündelt Drehs zu Drehtagen und lässt auf Wunsch die Feiertage deines Bundeslands aus (DE, AT, CH). Termine verschiebst du später in einem eigenen Schritt. Den Plan kannst du speichern und als Kundenbericht über den Druckdialog als PDF sichern.</p>
`,
    cta: { title: "Content-Monat automatisch planen", text: "Zeitraum und Themenmix eintragen, Plan mit Zwischenterminen erhalten, Drehtage bündeln und Termine später gezielt verschieben.", href: "/de/content-planung", label: "Content-Planung für Agenturen" },
  },
];
