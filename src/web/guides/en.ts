// English guide articles. Adapted from the German guide (same `id`), not translated word for word.
// English search volumes were not measured (docs/SEO-KEYWORDS.md); titles follow common English search wording.

import type { GuideArticle } from "./index.js";

export const GUIDES_EN: GuideArticle[] = [
  {
    id: "seo-check",
    slug: "free-seo-check",
    title: "Free SEO Check: Audit Your Website in 15 Minutes",
    description: "A free SEO check you can do yourself: this checklist shows in 15 minutes whether Google finds your website, understands it and wants to show it.",
    h1: "Free SEO check: audit your own website in 15 minutes",
    lead: "You don't need an expensive tool to find the most important problems. With this checklist and a few free tools from Google, you'll quickly see where your website stands.",
    teaser: "A six-step checklist: is your site on Google, does it load fast, are your titles and descriptions doing their job?",
    keywords: ["free seo check", "free website check", "free seo audit", "seo checklist"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Before you start</h2>
<p>An SEO check answers three questions: Can Google find your pages? Does Google understand what they are about? And do people click on you in the search results? The six steps below go through exactly these questions. Grab a notepad and write down anything that stands out.</p>

<h2>1. Is your website on Google at all?</h2>
<p>Search Google for <code>site:yourdomain.com</code> (with your own address). Google then lists pages it knows from your website. If important pages such as your services or contact page are missing, treat it as a warning sign. The list isn't complete, though.</p>
<p><a href="https://search.google.com/search-console" rel="noopener">Google Search Console</a> gives you the reliable picture. It's free and shows which pages are indexed, which aren't, and why. If you set up only one tool, make it this one.</p>

<h2>2. Title and description: your shop window on Google</h2>
<p>In the search results, people first see your page title and a short text below it. You suggest both yourself (page title and meta description, usually in your site builder or an SEO plugin). Google may rewrite them, but often uses yours.</p>
<ul>
<li><strong>Title:</strong> unique for every page, most important words first, for example “Painter and Decorator in Leeds – Interior and Exterior”. Google cuts off very long titles.</li>
<li><strong>Description:</strong> one or two sentences that say what the page offers. It doesn't improve your ranking directly, but it often decides whether someone clicks.</li>
<li><strong>Common mistake:</strong> every page is called “Home” or just carries the company name.</li>
</ul>

<h2>3. One heading that says what the page is about</h2>
<p>Every page should have one clear main heading that names the topic. “Welcome” helps neither Google nor your customers. Better: “Tiler in Bristol – Bathrooms, Kitchens, Patios”. Subheadings then structure the text, just like in this article.</p>

<h2>4. Speed and mobile</h2>
<p>Most people search on their phones. Open your website on your own phone: can you read everything without zooming? Are buttons big enough to tap? Then test your speed with Google's <a href="https://pagespeed.web.dev/" rel="noopener">PageSpeed Insights</a>. The usual culprits are oversized images and too many plugins.</p>

<h2>5. Security and broken links</h2>
<ul>
<li>Your address should start with <strong>https://</strong> and the browser must not show a warning.</li>
<li>Click through your menu: does every link lead to a real page? Error pages (“404”) annoy visitors and lead Google nowhere.</li>
<li>Is your phone number on every page and tappable? It isn't a ranking factor, but it's exactly what many visitors are looking for.</li>
</ul>

<h2>6. Do people find you for your service?</h2>
<p>Search the way your customers do, for example “plumber leeds” or “accountant manchester”. Use a private browser window so your own visits don't skew the results. Note who ranks above you and whether you appear on Google Maps. How to improve locally is covered in our article on <a href="/guides/local-seo">local SEO</a>.</p>

<h2>What next?</h2>
<p>Start with whatever looked worst. Usually that's missing titles, a slow site or an incomplete Google Business Profile. Many of these fixes take less than an hour. If you'd rather not check everything by hand: the full website check in our plans tests speed, Google basics, broken links and security automatically and gives you a to-do list.</p>
`,
    cta: { title: "Also: a free AI check", text: "The AI check shows in under a minute whether Google's AI Mode names your business, and checks your Google profile. Free once a day, no sign-up. Currently for businesses in Germany, Austria and Switzerland.", href: "/ai-check", label: "Start the free AI check" },
  },
  {
    id: "ai-visibility",
    slug: "ai-visibility",
    title: "AI Visibility: How to Get Recommended by ChatGPT and Google",
    description: "How to get your business named in ChatGPT, Google AI Overviews and AI Mode: GEO and AI SEO explained simply, with practical steps for small businesses.",
    h1: "AI visibility: how to get ChatGPT and Google's AI to recommend your business",
    lead: "More and more people don't just search Google, they ask an AI: “Which electrician near me is good?” Here's what decides whether the answer includes your name, and what you can do about it yourself.",
    teaser: "GEO, AI SEO, AI Overviews: what's behind the buzzwords and which steps actually help an AI recommend you.",
    keywords: ["ai visibility", "generative engine optimization", "geo seo", "chatgpt seo", "ai seo", "ai overviews", "google ai mode"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>What does AI visibility mean?</h2>
<p>AI visibility means that when someone asks an AI about a service in your area, your business shows up in the answer. That mainly happens in three places:</p>
<ul>
<li><strong>Google AI Overviews:</strong> the answer box above the regular search results.</li>
<li><strong>Google AI Mode:</strong> a separate view where you talk to Google like an assistant.</li>
<li><strong>Chat assistants</strong> such as ChatGPT, Claude, Gemini or Perplexity, which often search the web before they answer.</li>
</ul>
<p>The work behind it goes by many names: GEO (generative engine optimization), AI SEO, LLM SEO or ChatGPT SEO. At its core, it all means the same thing.</p>

<h2>Is this something completely new?</h2>
<p>Less than many vendors claim. Google itself says the same fundamentals apply to its AI features as to regular search: the page has to be indexed, and the content has to be helpful and easy to understand. There's no secret extra optimization. Chat assistants that search the web also rely on pages they can find and understand.</p>
<p>What is new: an AI usually names only a handful of businesses. If you're not among them, nobody sees you at all. That's why it pays to check.</p>

<h2>What decides whether the AI names you?</h2>
<ol>
<li><strong>Clear information on your website:</strong> what you offer, where, for whom and when. Ideally one page per service instead of a list on your homepage.</li>
<li><strong>Your Google Business Profile:</strong> the right category, services, opening hours, photos, up-to-date details. For Google's AI, it's one of the most important sources for local questions. How to look after it is covered in our article on <a href="/guides/local-seo">local SEO</a>.</li>
<li><strong>Reviews and mentions:</strong> what others write about you, on Google, in industry directories or in the local paper, shapes the picture an AI has of you.</li>
<li><strong>Consistent details:</strong> your name, address and phone number should be written the same way everywhere.</li>
<li><strong>Answers to real questions:</strong> Roughly what does it cost? How long does it take? Do you also cover the next town? An AI can use answers like these directly.</li>
</ol>

<h2>How to check your AI visibility yourself</h2>
<p>Ask the AI the way a customer would: “Who does good bathroom renovations in Leeds?” Try several phrasings and note who gets named. Be aware that answers vary from day to day and from person to person. A single test is a snapshot, not a verdict.</p>
<p>If other businesses are named, look at what they have that you don't: more reviews, a dedicated page for exactly this service, a more complete profile?</p>

<h2>What you can skip</h2>
<ul>
<li>Hidden text “just for the AI” or long keyword lists. They don't help and can hurt.</li>
<li>Expensive packages that “guarantee” a place in ChatGPT. Nobody can guarantee that.</li>
<li>Special files sold as a miracle cure. A clean, readable website does more.</li>
</ul>
`,
    cta: { title: "Does Google's AI name you yet?", text: "The AI check asks Google's AI Mode about your search term and shows whether your business is named and what your Google profile is missing. Free once a day, no sign-up. Currently for businesses in Germany, Austria and Switzerland.", href: "/ai-check", label: "Check your AI visibility for free" },
  },
  {
    id: "keyword-research",
    slug: "free-keyword-research",
    title: "Free Keyword Research: Find What Your Customers Search For",
    description: "Free keyword research made simple: how to find out what your customers search for on Google, how often, and which search terms are worth your time.",
    h1: "Free keyword research: how to find the search terms your customers use",
    lead: "Before you write a text or build a page, ask one question: what words do your customers actually type into Google? This guide shows how to find out without spending money.",
    teaser: "Collect ideas, check search volume, pick the right terms: keyword research in four steps, without an expensive tool.",
    keywords: ["keyword research", "free keyword research", "free keyword tool", "search volume", "long tail keywords"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>What is a keyword?</h2>
<p>A keyword is simply what someone types into Google, for example “bathroom renovation cost” or “hairdresser leeds”. Keyword research means finding out which of these terms fit what you offer, how often they're searched and how hard it is to rank for them.</p>

<h2>Step 1: Collect ideas</h2>
<p>Start with your customers, not with tools:</p>
<ul>
<li>What do customers ask on the phone or by email?</li>
<li>What do customers call your service? Often something different from what you call it. You say “exterior renovation”, they search “paint outside of house”.</li>
<li>Type the start of a term into Google and look at the suggestions. At the bottom of the results page you'll also find related searches.</li>
<li>If you already have a website, the free Google Search Console shows under “Performance” which search terms already bring people to you.</li>
</ul>

<h2>Step 2: Check search volume</h2>
<p>Search volume tells you how often a term is searched per month. Free options:</p>
<ul>
<li><strong>Google Keyword Planner:</strong> part of Google Ads. It's free but needs an Ads account, and without running ads it often shows only rough ranges.</li>
<li><strong>Google Trends:</strong> no exact numbers, but it shows whether a term is growing, shrinking or seasonal. Useful for comparing two terms.</li>
</ul>
<p>Don't be put off by small numbers. If you're an electrician in Leeds, “electrician leeds” with perhaps a few hundred searches a month is worth far more to you than “electrician” with tens of thousands, which you'd never rank for anyway.</p>

<h2>Step 3: Understand the search intent</h2>
<p>Search for the term and look at what comes up. Guides and articles mean people want information. Businesses and a map mean they want to hire someone. Shops mean they want to buy. Your page has to match that intent, or Google will hardly show it for the term.</p>

<h2>Step 4: Choose and assign</h2>
<ul>
<li><strong>Prefer longer search terms:</strong> “bathroom tiler leeds” gets fewer searches than “tiler”, but has far less competition and attracts people with a real job in mind. These are called long-tail keywords.</li>
<li><strong>One main term per page:</strong> every important page gets one main term that appears in its title and heading. Similar terms belong on the same page.</li>
<li><strong>Write naturally:</strong> don't repeat the term ten times. A good text answers the question behind the term.</li>
</ul>

<h2>When paid data is worth it</h2>
<p>For a handful of terms, the free options are enough. If you want to compare many terms, ready-made data is faster. Our plans give you search volume (Google Ads averages), cost per click and ad competition for many terms in a single query. Once your terms are set, a <a href="/guides/content-calendar-template">content calendar</a> helps you write the pages for them step by step.</p>
`,
    cta: { title: "Search volume for your terms", text: "Monthly search volume, cost per click and ad competition from Google Ads data, for many terms in a single query. Included in every plan.", href: "/pricing", label: "See plans and pricing" },
  },
  {
    id: "local-seo",
    slug: "local-seo",
    title: "Local SEO: Get Found on Google Maps in Your Area",
    description: "Local SEO explained simply: how to get found on Google Maps and in local search in your town. Google Business Profile, reviews and your website.",
    h1: "Local SEO: how to get found on Google Maps in your area",
    lead: "Search for “dentist near me” or “pizza manchester” and you'll usually see a map with three businesses first. Local SEO is what gets you into that list. You can do the most important parts yourself.",
    teaser: "Google Business Profile, reviews and the right pages: what matters on Google Maps and what you can do today.",
    keywords: ["local seo", "google maps seo", "google maps ranking", "optimize google business profile", "local search"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>What is local SEO?</h2>
<p>Local SEO is everything that helps people near you find you on Google: in the map pack, on Google Maps and in the regular results. Google itself names three main factors for local results: <strong>relevance</strong> (does your business match the search?), <strong>distance</strong> (how close are you?) and <strong>prominence</strong> (how well known and well reviewed are you?). You can't change distance, but you can work on the other two.</p>

<h2>1. Your Google Business Profile</h2>
<p>Your profile (formerly “Google My Business”) is your listing on Google Maps. It's free and the biggest lever in local SEO.</p>
<ul>
<li><strong>Primary category:</strong> as specific as possible, “Electrician” rather than “Service provider”. Add more categories only if they really fit.</li>
<li><strong>Services and description:</strong> fill them in completely, in your customers' words.</li>
<li><strong>Opening hours:</strong> keep them current, including public holidays and closures.</li>
<li><strong>Photos:</strong> real pictures of you, your team and your work. No stock photos.</li>
<li><strong>Website link:</strong> point it at the most relevant page of your site, not just the homepage if there's a better one.</li>
</ul>
<p class="tip"><strong>Important:</strong> the name on your profile must be your real business name. Stuffing search terms into it (“Smith Electrical Electrician Leeds Cheap”) breaks Google's guidelines and can get your profile suspended.</p>

<h2>2. Reviews</h2>
<p>Reviews help twice: they strengthen your prominence on Google and they convince people who are comparing you with others. Ask your customers for a review right after the job, ideally with a link or QR code. Ask everyone, not just the happy ones: asking only selected customers isn't allowed on Google. Reply to every review, critical ones too, calmly and politely. Bought or self-written reviews are against the rules and are often detected and removed.</p>

<h2>3. A website that fits your area</h2>
<ul>
<li>Name your town and region clearly on your website, especially on your service pages.</li>
<li>If you serve several towns, say honestly where you travel to. Lots of near-identical pages with only the town name swapped don't achieve much.</li>
<li>Your name, address and phone number must be written the same way on your website, your Google profile and in directories.</li>
</ul>

<h2>4. Mentions in your area</h2>
<p>A listing with your trade association, a story in the local paper, a link from the club you sponsor: mentions like these show Google that you're known locally. A few genuine mentions are worth more than hundreds of entries in random directories.</p>

<h2>Where do you stand right now?</h2>
<p>Search for your service with your town and note who appears above you on the map and in the results. Repeat it every few weeks to see whether your work is paying off. If you'd rather not do that by hand: our local market check shows a sample of the Google and Maps results for one search term and one place side by side, with your position if you're found.</p>
<p>Being found locally is also the core of <a href="/guides/seo-for-tradespeople">SEO for tradespeople</a>, and it helps <a href="/guides/ai-visibility">Google's AI</a> name you too.</p>
`,
    cta: { title: "Who's ahead in your town?", text: "The local market check shows a sample of the Google and Google Maps results for your service in your town, with your position in comparison. Included in every plan.", href: "/pricing", label: "See plans and pricing" },
  },
  {
    id: "trades",
    slug: "seo-for-tradespeople",
    title: "SEO for Tradespeople: Win More Local Jobs Through Google",
    description: "SEO for tradespeople, contractors and small businesses: the steps that bring you more customers from your area online, without an agency or a big budget.",
    h1: "SEO for tradespeople: win more local jobs through Google",
    lead: "As a tradesperson you have little time for marketing, but one big advantage: your customers almost always search with a place name. A few targeted steps get you found in exactly those searches.",
    teaser: "What tradespeople, contractors and small businesses should really do on Google, in the right order.",
    keywords: ["seo for tradespeople", "seo for contractors", "seo for small business", "local seo for trades", "get found on google"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>Why SEO pays off for tradespeople</h2>
<p>When people need a tradesperson, they usually search Google: “roofer leeds”, “boiler repair bristol”, “carpenter near me”. These people have a specific problem and want to hire someone. Unlike ads, you don't pay per click for these visitors. And because the search almost always includes a place, you're not competing with the whole country, only with the businesses in your area.</p>

<h2>The order that gets the most results</h2>
<ol>
<li><strong>Complete your Google Business Profile.</strong> Category, services, service area, opening hours, photos of real jobs. It's the most important step for the map pack. More in our article on <a href="/guides/local-seo">local SEO</a>.</li>
<li><strong>Collect reviews.</strong> Ask politely after every job. A card with a QR code in the van or on the invoice is enough.</li>
<li><strong>One page per main service.</strong> Instead of “Our services: bathrooms, heating, solar” on one page, give each its own page: “Bathroom Renovation in Leeds”, “Boiler Replacement in Leeds”. With photos, how it works, roughly how long it takes and, ideally, a price range.</li>
<li><strong>Fix titles and headings.</strong> Every page should say what and where in its title: “Bathroom Renovation in Leeds – Smith &amp; Sons”. How to do that is in our <a href="/guides/free-seo-check">free SEO check</a>.</li>
<li><strong>Check mobile and speed.</strong> Many customers search on the go. Your phone number must be visible straight away and tappable.</li>
</ol>

<h2>What customers want to see on your website</h2>
<ul>
<li>Where you work: your town and the area you cover.</li>
<li>Real photos of projects, ideally with a short description.</li>
<li>How it works: enquiry, site visit, quote, job.</li>
<li>How to reach you without searching.</li>
<li>Reviews or quotes from customers.</li>
</ul>
<p>All of this helps not just Google but also the person who's deciding between you and two other businesses right now.</p>

<h2>Do it yourself or hire an agency?</h2>
<p>You can handle the basics above yourself, spread over a few evenings. The same goes for freelancers without a workshop, such as photographers, coaches or accountants: profile, reviews, one page per service. An agency makes sense if your trade is very competitive or you simply don't have the time. Ask exactly what they'll do, and be wary of anyone guaranteeing the top spot. Nobody can honestly promise that.</p>

<h2>And what about AI?</h2>
<p>More and more customers also ask ChatGPT or Google's AI to recommend a tradesperson. The good news: the steps above help there too. How to check whether an AI names you is explained in our article on <a href="/guides/ai-visibility">AI visibility</a>.</p>
`,
    cta: { title: "How visible is your business?", text: "The AI check shows whether Google's AI Mode names your business for a search term in your town, and what your profile is missing. Free once a day, no sign-up. Currently for businesses in Germany, Austria and Switzerland.", href: "/ai-check", label: "Check for free" },
  },
  {
    id: "content-calendar",
    slug: "content-calendar-template",
    title: "Content Calendar Template: Plan a Month of Content",
    description: "How to build a simple content calendar: which columns a good template needs, where topics come from and how to plan a month of content including video shoots.",
    h1: "Content calendar template: plan a month of content without the stress",
    lead: "Publishing regularly rarely works on the spur of the moment. A simple content calendar makes topics, dates and responsibilities clear, for your blog, social media and video.",
    teaser: "Which columns a content calendar needs, where the topics come from and how to plan backwards from the publishing date.",
    keywords: ["content calendar template", "content calendar", "editorial calendar", "content plan", "social media content calendar"],
    published: "2026-12-09",
    updated: "2026-12-09",
    body: `
<h2>What is a content calendar?</h2>
<p>A content calendar (also called an editorial calendar or content plan) is a list of all planned posts with topic, channel and date. At any moment it answers three questions: What goes out when? Who does what? And what has to happen today so it's ready in time?</p>

<h2>The columns your template needs</h2>
<p>A spreadsheet is all you need. These columns have proven useful (a ready-made template follows below):</p>
<ul>
<li><strong>Publishing date:</strong> date and time.</li>
<li><strong>Channel:</strong> website, Instagram, LinkedIn, YouTube, newsletter …</li>
<li><strong>Topic and goal:</strong> what it's about and what the post should achieve, for example enquiries, trust or awareness.</li>
<li><strong>Format:</strong> article, photo, short video, carousel.</li>
<li><strong>Search term:</strong> for website articles, the term the text should be found for.</li>
<li><strong>Owner:</strong> who writes, films or designs.</li>
<li><strong>Status:</strong> idea, in progress, awaiting approval, scheduled, published.</li>
<li><strong>Milestones:</strong> concept, shoot or photos, edit, approval.</li>
</ul>

<h2>Template to copy</h2>
<p>Here's a content calendar with two example rows. Copy the columns into Excel, Google Sheets or Numbers.</p>
<div class="tablewrap"><table><thead><tr><th>Publishing</th><th>Channel</th><th>Topic and goal</th><th>Format</th><th>Search term</th><th>Owner</th><th>Status</th><th>Concept</th><th>Shoot/photos</th><th>Approval</th></tr></thead><tbody><tr><td>Tue 14 Apr, 9 am</td><td>Website</td><td>How much does a bathroom renovation cost? (enquiries)</td><td>Article</td><td>bathroom renovation cost</td><td>Anna</td><td>In progress</td><td>31 Mar</td><td>7 Apr</td><td>10 Apr</td></tr><tr><td>Thu 16 Apr, 6 pm</td><td>Instagram</td><td>Before and after: bathroom in Leeds (trust)</td><td>Short video</td><td>–</td><td>Max</td><td>Idea</td><td>2 Apr</td><td>7 Apr</td><td>14 Apr</td></tr></tbody></table></div>

<h2>Where the topics come from</h2>
<ul>
<li><strong>Customer questions:</strong> any question you hear more than twice is a post.</li>
<li><strong>Search terms:</strong> what people search for on Google is revealed by <a href="/guides/free-keyword-research">keyword research</a>.</li>
<li><strong>Seasons and occasions:</strong> holidays, seasons, trade fairs, school holidays.</li>
<li><strong>Behind the scenes:</strong> projects, the team, the workshop, a day in the life of the business.</li>
</ul>

<h2>Plan backwards</h2>
<p>The most common mistake: planning only the publishing date. Then, three days before, you realise the video hasn't been shot yet. So plan backwards from the date: When must approval be in? When must the edit be finished? When is the shoot? When is the concept ready? If one date moves, everything before it moves too. That's exactly where spreadsheets quickly get messy.</p>

<h2>Tips for video in your content calendar</h2>
<ul>
<li>Bundling several videos into one shoot day saves time and money.</li>
<li>Create a short shot list for each shoot: which shots, where, with whom.</li>
<li>Plan for weather and daylight when you film outdoors.</li>
<li>Leave enough time between shoot and publishing for editing and approval.</li>
</ul>

<h2>Rather not do it by hand?</h2>
<p>Our content planner for agencies and video teams turns a date range and topic mix into a monthly plan with milestones from concept to publishing. It bundles shoots into shoot days and can skip public holidays in Germany, Austria and Switzerland. Moving dates later is a separate step. You can save the plan and print the client report to PDF.</p>
`,
    cta: { title: "Plan a content month automatically", text: "Enter a date range and topic mix, get a plan with milestones, bundle shoot days and move dates later when you need to.", href: "/content-planning", label: "Content planning for agencies" },
  },
];
