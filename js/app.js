/*!
 * Thomas English Café: front-end
 * 1. Fetches data/content.enc.json and decrypts it in the browser (AES-256-GCM, PBKDF2-SHA256 key).
 * 2. Renders the header, footer and the current page from that content.
 * 3. Wires up the interactions: picker, typing demo, sliders, filters, stepper form and more.
 * Note: the passphrase must live here for the browser to decrypt, so this deters casual copying only.
 */
(() => {
  "use strict";

  const PASS = "tec·café·2027·words-that-sound-native"; // keep in sync with tools/encrypt-content.mjs
  const SPRITE = "icons/sprite.svg";
  const PAGE = document.body.dataset.page;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // ── Helpers ───────────────────────────────────────────────
  const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const acc = (s = "") => esc(s).replace(/\*(.+?)\*/g, '<em class="acc">$1</em>');           // *word* → gold italic
  const plain = (s = "") => String(s).replace(/\*/g, "");
  const ico = (n, cls = "ico") => `<svg class="${cls}" aria-hidden="true"><use href="${SPRITE}#${n}"/></svg>`;
  const fmtDate = (d) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const chipTone = { "Writing Tips": "", "SEO & GEO": "sky", Editing: "", Translation: "coral", "Technical Writing": "sky", Academic: "coral", Content: "sky", Technical: "sky" };

  // ── Decrypt ───────────────────────────────────────────────
  const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  async function loadContent() {
    const enc = await (await fetch("data/content.enc.json", { cache: "no-cache" })).json();
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(PASS), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt: b64(enc.salt), iterations: enc.iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    const buf = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(enc.iv) }, key, b64(enc.data));
    return JSON.parse(new TextDecoder().decode(buf));
  }

  // ── Shared chrome ─────────────────────────────────────────
  function header(site) {
    const links = site.nav.map((n) => `<a href="${n.href}"${n.id === PAGE || (PAGE === "post" && n.id === "blog") ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
    const drawerLinks = site.nav.map((n) => `<a href="${n.href}"${n.id === PAGE || (PAGE === "post" && n.id === "blog") ? ' aria-current="page"' : ""}>${esc(n.label)}${ico("arrow-right")}</a>`).join("");
    const announce = sessionStorage.getItem("tec-announce-x") ? "" :
      `<div class="announce" role="note">${ico("gift")}<span>${esc(site.announce)}</span><a href="contact.html">Send a page</a><button class="x" aria-label="Dismiss">${ico("close")}</button></div>`;
    return `${announce}
    <header class="site-header">
      <div class="wrap hdr">
        <a class="brand" href="index.html" aria-label="${esc(site.name)}: home">
          <img src="img/logo.svg" alt="${esc(site.name)}" width="155" height="112">
        </a>
        <nav class="nav" aria-label="Primary">${links}</nav>
        <div class="hdr-right">
          <a class="tel" href="${site.phoneHref}">${ico("call")}${esc(site.phone)}</a>
          <a class="btn gold sm" href="${site.cta.href}">${esc(site.cta.label)} ${ico("arrow-right")}</a>
          <button class="menu-btn" aria-label="Open menu" aria-controls="drawer" aria-expanded="false">${ico("menu")}</button>
        </div>
      </div>
    </header>
    <div class="drawer" id="drawer" role="dialog" aria-modal="true" aria-label="Menu">
      <div class="top"><a class="brand" href="index.html"><img src="img/logo.svg" alt="${esc(site.name)}" width="111" height="80"></a><button class="close" aria-label="Close menu">${ico("close")}</button></div>
      <nav aria-label="Mobile">${drawerLinks}</nav>
      <a class="btn gold block" href="contact.html">Get a free sample ${ico("arrow-right")}</a>
      <a class="tel" href="${site.phoneHref}">${ico("call")}${esc(site.phone)}</a>
      <p class="hello">“Good writing is clear thinking made visible.” We’d love to help with yours.</p>
    </div>`;
  }

  function footer(site, f) {
    return `<footer class="site-footer">
      <div class="wrap">
        <div class="f-cta reveal">
          <div><h2>${esc(f.headline)}<br><em class="acc">${esc(f.accent)}</em></h2><p>${esc(f.sub)}</p></div>
          <a class="btn gold" href="${f.cta.href}">${esc(f.cta.label)} ${ico("arrow-right")}</a>
        </div>
        <div class="f-cols">
          <div class="f-brand">
            <a class="brand" href="index.html"><img src="img/logo.svg" alt="${esc(site.name)}" width="144" height="104"></a>
            <p>${esc(f.about)}</p>
            <div class="contact"><a href="mailto:${site.email}">${ico("mail")}${esc(site.email)}</a><a href="${site.phoneHref}">${ico("call")}${esc(site.phone)}</a><span>${ico("location")}${esc(site.addressShort)}</span></div>
          </div>
          ${f.cols.map((c) => `<div><h3>${esc(c.title)}</h3><ul>${c.links.map(([l, h]) => `<li><a href="${h}">${esc(l)}</a></li>`).join("")}</ul></div>`).join("")}
          <div class="nl"><h3>${esc(f.newsletter.title)}</h3><p>${esc(f.newsletter.text)}</p>
            <form data-newsletter data-thanks="${esc(f.newsletter.thanks)}" novalidate><label class="sr-only" for="nl-email">Email address</label><input id="nl-email" type="email" placeholder="${esc(f.newsletter.placeholder)}" required><button aria-label="Subscribe">${ico("send")}</button></form>
            <p class="msg" aria-live="polite"></p>
          </div>
        </div>
        <div class="legal"><span>© ${new Date().getFullYear()} ${esc(site.name)}. All rights reserved.</span><nav aria-label="Legal">${f.legal.map((l) => `<a href="#">${esc(l)}</a>`).join("")}</nav></div>
      </div>
    </footer>
    <button class="to-top" aria-label="Back to top"><svg class="ring" viewBox="0 0 58 58" aria-hidden="true"><circle class="track" cx="29" cy="29" r="27"/><circle class="bar" cx="29" cy="29" r="27"/></svg>${ico("arrow-up")}</button>
    <div class="toast" role="status" aria-live="polite"></div>`;
  }

  // ── Reusable blocks ───────────────────────────────────────
  const crumbs = (items) => `<nav class="crumbs" aria-label="Breadcrumb">${items.map(([l, h], i) => i < items.length - 1 ? `<a href="${h}">${esc(l)}</a><span aria-hidden="true">/</span>` : `<span aria-current="page">${esc(l)}</span>`).join("")}</nav>`;
  const faqBlock = (f, bg = "") => `<section class="section ${bg}" aria-labelledby="faq-h"><div class="wrap split" style="align-items:start;gap:72px">
      <div class="stack reveal"><span class="chip">${esc(f.eyebrow)}</span><h2 id="faq-h" class="t-h2">${acc(f.title)}</h2>${f.lead ? `<p class="t-lead" style="font-size:17px">${esc(f.lead)}</p><a class="btn" href="contact.html">Ask us anything ${ico("arrow-right")}</a>` : ""}</div>
      <div class="faq reveal" style="--i:1">${f.items.map(([q, a], i) => `<details${i === 0 ? " open" : ""}><summary>${esc(q)}<span class="tg">${ico("plus")}</span></summary><div class="ans"><div><p>${esc(a)}</p></div></div></details>`).join("")}</div>
    </div></section>`;
  const cover = (tone, kick, glyph, cls = "") => `<div class="cover ${tone} ${cls}" aria-hidden="true"><span class="kick">${esc(kick)}</span><span class="glyph">${esc(glyph)}</span></div>`;
  const postCard = (p) => `<article class="post" data-cat="${esc(p.cat)}" data-text="${esc((p.title + " " + p.excerpt).toLowerCase())}">
      <a href="post.html?slug=${p.slug}" tabindex="-1">${cover(p.tone, p.cat, p.glyph)}</a>
      <div class="b"><div class="meta"><span class="chip ${chipTone[p.cat] || ""}">${esc(p.cat)}</span><span class="t-small">${p.read} min read</span></div>
      <h3><a href="post.html?slug=${p.slug}">${esc(p.title)}</a></h3><p class="t-body" style="font-size:15px">${esc(p.excerpt)}</p>
      <div class="byline"><span class="avatar">TE</span><span class="t-small">Thomas Editorial · <time datetime="${p.date}">${fmtDate(p.date)}</time></span></div></div>
    </article>`;
  const ctaBox = (c, href = "contact.html") => `<section class="section tight"><div class="wrap"><div class="cta-box reveal"><div><h2 class="t-h2">${acc(c.title)}</h2><p>${esc(c.text)}</p></div><a class="btn gold" href="${href}">${esc(c.label)} ${ico("arrow-right")}</a></div></div></section>`;

  // ── Pages ─────────────────────────────────────────────────
  const pages = {
    home(C) {
      const h = C.home, s = h.hero, c = s.card, svcs = C.services.items;
      return `
      <section class="hero" aria-labelledby="h1"><div class="wrap split">
        <div class="stack" style="--gap:26px">
          <span class="chip outline">${esc(s.eyebrow)}</span>
          <h1 id="h1" class="t-display words">${acc(s.title)}</h1>
          <p class="t-lead reveal">${esc(s.lead)}</p>
          <div class="actions reveal" style="--i:1"><a class="btn" href="${s.primary.href}">${esc(s.primary.label)} ${ico("arrow-right")}</a><a class="btn outline" href="${s.secondary.href}">${esc(s.secondary.label)}</a></div>
          <div class="trust reveal" style="--i:2">${s.trust.map(([i, t]) => `<span>${ico(i)}${esc(t)}</span>`).join("")}</div>
        </div>
        <div class="reveal" style="--i:2">
          <div class="edit-card" data-after="${esc(c.after)}" data-accent="${esc(c.accent)}">
            <div class="bar"><span class="dots"><i></i><i></i><i></i></span><span class="t-small file" style="color:#98A0AC">${esc(c.file)}</span><button class="replay" aria-label="Replay the edit">${ico("refresh")}Replay</button></div>
            <div class="ba before"><span class="t-eyebrow">Before</span><p>${esc(c.before)}</p></div>
            <div class="ba after"><span class="t-eyebrow">After</span><p class="typing" aria-live="off"></p></div>
            <div class="tags">${c.tags.map(([t, l]) => `<span class="chip ${t === "gold" ? "" : t}">${esc(l)}</span>`).join("")}</div>
            ${c.notes.map((n, i) => `<div class="margin-note n${i + 1}"><b>Editor’s note</b>${esc(n)}</div>`).join("")}
            <div class="badge">${ico("translate")}${esc(c.badge)}</div>
          </div>
        </div>
      </div></section>

      <section class="clients" aria-label="${esc(h.clients.label)}"><div class="wrap row"><span class="t-eyebrow">${esc(h.clients.label)}</span>
        <div class="marquee"><ul>${[...h.clients.names, ...h.clients.names].map((n, i) => `<li${i >= h.clients.names.length ? ' aria-hidden="true"' : ""}>${esc(n)}</li>`).join("")}</ul></div></div></section>

      <section class="section" aria-labelledby="svc-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">${esc(h.services.eyebrow)}</span><h2 id="svc-h" class="t-h2">${acc(h.services.title)}</h2></div>
          <div class="r reveal" style="--i:1"><p class="t-body" style="font-size:17px">${esc(h.services.lead)}</p><a class="link" href="${h.services.link.href}">${esc(h.services.link.label)} ${ico("arrow-right")}</a></div></div>
        <div class="grid g4" data-stagger>${svcs.map((v) => `<a class="svc" href="services.html#${v.id}"><div class="top"><span class="tile">${ico(v.icon)}</span><span class="num">${v.num}</span></div>
          <h3 class="t-h3">${esc(v.name)}</h3><p class="t-body" style="font-size:15px">${esc(plain(v.text).split(". ")[0])}.</p>
          <ul>${v.list.slice(0, 3).map((l) => `<li>${ico("tick")}${esc(l)}</li>`).join("")}</ul><span class="more">Explore ${ico("arrow-right")}</span></a>`).join("")}</div>
      </div></section>

      <section class="section bg-cream" style="padding-top:96px;padding-bottom:96px" aria-labelledby="pick-h"><div class="wrap">
        <div class="picker reveal">
          <div class="stack"><span class="chip">${esc(h.picker.eyebrow)}</span><h2 id="pick-h" class="t-h2">${acc(h.picker.title)}</h2><p class="t-body" style="font-size:17px">${esc(h.picker.q1)}</p></div>
          <div><div class="opts" role="group" aria-label="${esc(h.picker.q1)}">${h.picker.options.map((o, i) => `<button class="opt" aria-pressed="false" data-i="${i}">${ico(o.icon)}${esc(o.label)}</button>`).join("")}</div>
            <div class="answer" aria-live="polite"><p></p><a class="btn" href="contact.html">${esc(h.picker.cta)} ${ico("arrow-right")}</a></div></div>
        </div></div></section>

      <section class="section bg-navy on-dark" aria-labelledby="why-h"><div class="wrap">
        <div class="split" style="align-items:start;gap:80px">
          <div class="stack reveal"><span class="chip dark">${esc(h.why.eyebrow)}</span><h2 id="why-h" class="t-h2">${acc(h.why.title)}</h2><p class="t-lead">${esc(h.why.lead)}</p></div>
          <div data-stagger>${h.why.items.map(([i, t, d]) => `<div class="feat"><span class="tile">${ico(i)}</span><div><h3 class="t-h4">${esc(t)}</h3><p class="t-body" style="font-size:15px">${esc(d)}</p></div></div>`).join("")}</div>
        </div>
        <div class="grid g4 stats" data-stagger>${h.why.stats.map((s) => `<div class="stat"><b ${s.value != null ? `data-count="${s.value}" data-suffix="${s.suffix}"` : ""}>${s.value != null ? s.value + s.suffix : esc(s.text)}</b><p>${esc(s.label)}</p></div>`).join("")}</div>
      </div></section>

      <section class="section" aria-labelledby="how-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">${esc(h.steps.eyebrow)}</span><h2 id="how-h" class="t-h2">${acc(h.steps.title)}</h2></div></div>
        <ol class="grid g4" data-stagger style="margin:0;padding:0">${h.steps.items.map(([n, t, d]) => `<li class="step"><b>${n}</b><h3 class="t-h4">${esc(t)}</h3><p class="t-body" style="font-size:15px">${esc(d)}</p></li>`).join("")}</ol>
      </div></section>

      <section class="section bg-cream" aria-label="What a client said"><figure class="wrap quote reveal"><span class="mark" aria-hidden="true">“</span>
        <blockquote>${esc(h.testimonial.quote)}</blockquote><figcaption><cite><b>${esc(h.testimonial.name)}</b><span class="t-small">${esc(h.testimonial.role)}</span></cite></figcaption></figure></section>

      <section class="section" aria-labelledby="blog-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">${esc(h.blog.eyebrow)}</span><h2 id="blog-h" class="t-h2">${acc(h.blog.title)}</h2></div><a class="btn outline reveal" href="${h.blog.link.href}">${esc(h.blog.link.label)} ${ico("arrow-right")}</a></div>
        <div class="grid g3" data-stagger>${C.blog.posts.slice(0, 3).map(postCard).join("")}</div>
      </div></section>
      ${faqBlock(h.faq, "bg-white")}`;
    },

    services(C) {
      const S = C.services;
      return `
      <section class="page-hero"><div class="wrap">
        ${crumbs([["Home", "index.html"], ["Services"]])}
        <div class="split" style="align-items:end;gap:56px">
          <div class="stack"><span class="chip">${esc(S.hero.eyebrow)}</span><h1 class="t-h1 words">${acc(S.hero.title)}</h1></div>
          <div class="stack reveal"><p class="t-lead">${esc(S.hero.lead)}</p><a class="btn" href="${S.hero.cta.href}">${esc(S.hero.cta.label)} ${ico("arrow-right")}</a></div>
        </div>
        <div class="tabs reveal" role="tablist" aria-label="Services">${S.items.map((v, i) => `<button role="tab" id="tab-${v.id}" aria-controls="${v.id}" aria-selected="${i === 0}">${ico(v.icon)}${esc(v.name.split(" &")[0])}</button>`).join("")}</div>
      </div></section>

      <section class="section" aria-label="Service details"><div class="wrap">
        ${S.items.map((v, i) => `<div class="svc-panel svc-detail${i === 0 ? " active" : ""}" role="tabpanel" id="${v.id}" aria-labelledby="tab-${v.id}">
          <div class="visual">${cover(v.tone, `${v.num} · ${v.name}`, v.glyph)}</div>
          <div class="stack" style="--gap:20px">
            <div class="label"><span class="tile">${ico(v.icon)}</span><span class="t-eyebrow">${v.num} · ${esc(v.name)}</span></div>
            <h2 class="t-h2">${acc(v.title)}</h2>
            <p class="t-body" style="font-size:17px">${esc(v.text)}</p>
            <ul class="checks">${v.list.map((l) => `<li>${ico("tick")}${esc(l)}</li>`).join("")}</ul>
            <div class="ideal">Ideal for ${v.ideal.map((x) => `<span class="chip sky nodot">${esc(x)}</span>`).join("")}</div>
            <p class="human">${ico("quote")}<span>${esc(v.human)}</span></p>
            <div class="actions"><a class="btn" href="contact.html?service=${v.id}">Request a ${esc(v.name.split(" ")[0].toLowerCase())} sample ${ico("arrow-right")}</a><a class="link" href="portfolio.html">See examples ${ico("arrow-right")}</a></div>
          </div></div>`).join("")}
      </div></section>

      <section class="section bg-navy on-dark" id="more" aria-labelledby="more-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip dark">${esc(S.more.eyebrow)}</span><h2 id="more-h" class="t-h2">${acc(S.more.title)}</h2></div></div>
        <div class="grid g3" data-stagger>${S.more.items.map(([i, t, d]) => `<div class="more-card">${ico(i)}<h3 class="t-h4">${esc(t)}</h3><p class="t-body" style="font-size:15px">${esc(d)}</p></div>`).join("")}</div>
      </div></section>

      <section class="section" id="pricing" aria-labelledby="price-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">${esc(S.pricing.eyebrow)}</span><h2 id="price-h" class="t-h2">${acc(S.pricing.title)}</h2><p class="t-lead">${esc(S.pricing.lead)}</p>
          <div class="toggle" role="group" aria-label="Project type"><span class="knob"></span>${S.pricing.modes.map((m, i) => `<button aria-pressed="${i === 0}" data-mode="${i}">${esc(m)}</button>`).join("")}</div></div></div>
        <div class="grid g3 plans" data-stagger></div>
      </div></section>
      ${faqBlock(S.faq, "bg-cream")}
      ${ctaBox(S.cta)}`;
    },

    blog(C) {
      const B = C.blog, feat = B.posts.find((p) => p.slug === B.featuredSlug), rest = B.posts.filter((p) => p !== feat);
      return `
      <section class="page-hero"><div class="wrap">
        ${crumbs([["Home", "index.html"], ["Daily Blog"]])}
        <div class="split" style="align-items:end;gap:56px">
          <div class="stack"><span class="chip">${esc(B.hero.eyebrow)}</span><h1 class="t-h1 words">${acc(B.hero.title)}</h1></div>
          <p class="t-lead reveal">${esc(B.hero.lead)}</p>
        </div>
        <div class="toolbar reveal">
          <div class="filters" role="group" aria-label="Filter by category">${B.categories.map((c, i) => `<button class="chip" aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
          <form class="search" role="search" onsubmit="return false"><label class="sr-only" for="q">Search articles</label>${ico("search")}<input id="q" type="search" placeholder="Search articles…" autocomplete="off"><kbd>/</kbd></form>
        </div>
      </div></section>

      <section class="section" style="padding-top:64px" aria-label="Articles"><div class="wrap">
        <article class="post featured-post reveal" data-cat="${esc(feat.cat)}" data-text="${esc((feat.title + " " + feat.excerpt).toLowerCase())}">
          <a href="post.html?slug=${feat.slug}" tabindex="-1">${cover(feat.tone === "gold" ? "navy" : feat.tone, "Editor’s pick · " + feat.cat, feat.glyph)}</a>
          <div class="b"><div class="meta"><span class="chip navy">Editor’s pick</span><span class="chip ${chipTone[feat.cat]}">${esc(feat.cat)}</span><span class="t-small">${feat.read} min read</span></div>
            <h2><a href="post.html?slug=${feat.slug}">${esc(feat.title)}</a></h2><p class="t-body" style="font-size:17px">${esc(feat.excerpt)}</p>
            <div class="byline"><span class="avatar">TE</span><span class="t-small">Thomas Editorial · ${fmtDate(feat.date)}</span></div>
            <a class="btn" style="align-self:flex-start;margin-top:6px" href="post.html?slug=${feat.slug}">Read the article ${ico("arrow-right")}</a></div>
        </article>
        <div class="grid g3 post-grid" style="margin-top:44px" data-stagger>${rest.map(postCard).join("")}</div>
        <p class="empty" aria-live="polite">${ico("coffee")}Hmm, nothing matches that yet. Try another word, or ask us to write about it!</p>
        <div class="load-more"><button class="btn outline" data-more>Show more articles ${ico("chevron-down")}</button></div>
      </div></section>

      <section class="section tight" style="padding-top:0"><div class="wrap"><div class="newsletter reveal">
        <div class="stack" style="--gap:12px"><span class="chip navy">Newsletter</span><h2 class="t-h2">${acc(B.newsletter.title)}</h2><p class="t-body" style="font-size:17px">${esc(B.newsletter.text)}</p></div>
        <form data-newsletter data-thanks="${esc(C.footer.newsletter.thanks)}" novalidate><label class="sr-only" for="nl2">Email</label><input id="nl2" type="email" placeholder="you@company.com" required><button class="btn">Subscribe ${ico("send")}</button><p class="msg t-small" aria-live="polite" style="flex-basis:100%;margin:0"></p></form>
      </div></div></section>`;
    },

    post(C) {
      const posts = C.blog.posts, slug = new URLSearchParams(location.search).get("slug") || posts[0].slug;
      const i = Math.max(0, posts.findIndex((p) => p.slug === slug)), p = posts[i];
      const prev = posts[(i - 1 + posts.length) % posts.length], next = posts[(i + 1) % posts.length];
      const toc = p.body.filter((b) => b.t === "h2");
      document.title = `${p.title} | Thomas English Café`;
      $('meta[name="description"]').setAttribute("content", p.excerpt);
      $('link[rel="canonical"]').setAttribute("href", `https://www.thomasecafe.com/blog/${p.slug}/`);
      const ld = document.createElement("script"); ld.type = "application/ld+json";
      ld.textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": [
        { "@type": "BlogPosting", headline: p.title, description: p.excerpt, datePublished: p.date, dateModified: p.date, articleSection: p.cat, author: { "@type": "Organization", name: "Thomas Editorial Team" }, publisher: { "@type": "Organization", name: "Thomas English Café", logo: "https://www.thomasecafe.com/img/logo.svg" }, mainEntityOfPage: `https://www.thomasecafe.com/blog/${p.slug}/` },
        { "@type": "BreadcrumbList", itemListElement: [["Home", ""], ["Daily Blog", "blog/"], [p.title, `blog/${p.slug}/`]].map(([n, u], k) => ({ "@type": "ListItem", position: k + 1, name: n, item: "https://www.thomasecafe.com/" + u })) }] });
      document.head.appendChild(ld);
      const block = (b) => ({
        p: () => `<p>${esc(b.c)}</p>`, h2: () => `<h2 id="${b.id}">${esc(b.c)}</h2>`, ul: () => `<ul>${b.c.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`,
        quote: () => `<blockquote class="pull">${esc(b.c)}</blockquote>`,
        tip: () => `<div class="tip"><span class="t-eyebrow">${ico("lamp")}Editor’s tip</span><p>${esc(b.c)}</p></div>`,
        cta: () => `<aside class="inline-cta"><div><h3>Want writing like this <em class="acc">for your brand?</em></h3><p>Try a free sample first. No strings attached.</p></div><a class="btn gold" href="contact.html">Get a free sample ${ico("arrow-right")}</a></aside>`
      }[b.t] || (() => ""))();
      return `<div class="progress" aria-hidden="true"></div>
      <article>
        <header class="wrap art-head">
          ${crumbs([["Home", "index.html"], ["Daily Blog", "blog.html"], [p.cat]])}
          <span class="chip ${chipTone[p.cat]}">${esc(p.cat)}</span>
          <h1 class="t-h1 words">${esc(p.title)}</h1>
          <p class="t-lead reveal">${esc(p.excerpt)}</p>
          <div class="art-meta reveal" style="--i:1"><span class="who"><span class="avatar">TE</span>Thomas Editorial Team</span><span>${ico("calendar")}<time datetime="${p.date}">${fmtDate(p.date)}</time></span><span>${ico("clock")}${p.read} min read</span></div>
        </header>
        <figure class="wrap reveal" style="margin-block:0">${cover(p.tone, "The Daily Edit · " + p.cat, p.glyph, "art-cover")}</figure>
        <div class="wrap art-layout">
          <aside class="toc" aria-label="Table of contents">${toc.length ? `<h2>On this page</h2><ol>${toc.map((t) => `<li><a href="#${t.id}">${esc(t.c.replace(/^\d+\.\s*/, ""))}</a></li>`).join("")}</ol>` : ""}
            <div class="share"><button data-copy aria-label="Copy link">${ico("link")}</button><a href="https://wa.me/?text=${encodeURIComponent(p.title + " " + location.href)}" target="_blank" rel="noopener" aria-label="Share on WhatsApp">${ico("whatsapp")}</a><a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(location.href)}" target="_blank" rel="noopener" aria-label="Share on Facebook">${ico("facebook")}</a></div></aside>
          <div class="prose">
            ${p.body.map(block).join("")}
            <div class="helpful"><p>Was this helpful?</p><div class="btns"><button data-vote="yes" aria-pressed="false">${ico("like")}Yes, thanks</button><button data-vote="no" aria-pressed="false">${ico("dislike")}Not really</button></div></div>
            <div class="author"><span class="avatar">TE</span><div><span class="t-eyebrow" style="color:#CD9C36">Written by</span><h3 class="t-h4">Thomas Editorial Team</h3><p>English writers and editors who love technical, academic and business writing. A second editor fact-checks and edits every article. Have a question? Just reply to our newsletter.</p></div></div>
            <nav class="prevnext" aria-label="More articles"><a href="post.html?slug=${prev.slug}"><span class="t-small">← Previous</span><b>${esc(prev.title)}</b></a><a href="post.html?slug=${next.slug}"><span class="t-small">Next →</span><b>${esc(next.title)}</b></a></nav>
          </div>
        </div>
      </article>
      <section class="section bg-cream" aria-labelledby="rel-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">Keep reading</span><h2 id="rel-h" class="t-h2">You might <em class="acc">also like.</em></h2></div><a class="btn outline reveal" href="blog.html">All articles ${ico("arrow-right")}</a></div>
        <div class="grid g3" data-stagger>${posts.filter((x) => x !== p).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 3).map(postCard).join("")}</div>
      </div></section>`;
    },

    portfolio(C) {
      const P = C.portfolio;
      return `
      <section class="page-hero"><div class="wrap">
        ${crumbs([["Home", "index.html"], ["Portfolio"]])}
        <div class="split" style="align-items:end;gap:56px">
          <div class="stack"><span class="chip">${esc(P.hero.eyebrow)}</span><h1 class="t-h1 words">${acc(P.hero.title)}</h1></div>
          <p class="t-lead reveal">${esc(P.hero.lead)}</p>
        </div>
        <div class="toolbar reveal"><div class="filters" role="group" aria-label="Filter projects">${P.filters.map((c, i) => `<button class="chip" aria-pressed="${i === 0}" data-cat="${esc(c)}">${esc(c)}</button>`).join("")}</div>
          <a class="link" href="${P.older.href}" target="_blank" rel="noopener">${esc(P.older.label)} ${ico("arrow-right")}</a></div>
      </div></section>

      <section class="section" style="padding-top:64px" aria-label="Client projects"><div class="wrap">
        <div class="grid g3 sample-grid" data-stagger>${P.items.map((s) => `<article class="sample project" data-cat="${esc(s.cat)}">
          ${cover(s.tone, s.type, s.glyph, "mini")}
          <div class="b"><span class="client">${esc(s.client)}</span>
          <h3>${esc(s.title)}</h3><p class="t-body" style="font-size:15px">${esc(s.text)}</p>
          <div class="deliv">${s.deliverables.map((d) => `<span class="chip nodot sky">${esc(d)}</span>`).join("")}</div>
          <button class="link" data-open="${s.id}">Project details ${ico("arrow-right")}</button></div>
        </article>`).join("")}</div>
        <p class="empty">${ico("coffee")}No projects in this category yet. Ask us, we may have one we can share privately.</p>
        <p class="also reveal"><span class="t-eyebrow">${esc(P.also.label)}</span> ${P.also.names.map((n) => `<b>${esc(n)}</b>`).join('<span aria-hidden="true">·</span>')}</p>
      </div></section>

      <section class="section bg-cream" aria-labelledby="proc-h"><div class="wrap">
        <div class="sec-head"><div class="l reveal"><span class="chip">${esc(P.process.eyebrow)}</span><h2 id="proc-h" class="t-h2">${acc(P.process.title)}</h2></div></div>
        <ol class="grid g4" data-stagger style="margin:0;padding:0;list-style:none">${P.process.items.map(([i, t, d]) => `<li class="process-card"><span class="tile">${ico(i)}</span><h3 class="t-h4">${esc(t)}</h3><p class="t-body" style="font-size:15px">${esc(d)}</p></li>`).join("")}</ol>
      </div></section>
      ${ctaBox(P.cta)}
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="m-title"><div class="dialog"><button class="x" aria-label="Close">${ico("close")}</button><div class="m-body"></div></div></div>`;
    },

    contact(C) {
      const K = C.contact, F = K.form, pre = new URLSearchParams(location.search).get("service");
      const preIdx = { "content-writing": 0, editing: 1, technical: 2, translation: 3, more: 4 }[pre];
      return `
      <section class="hero" style="padding-top:56px"><div class="wrap">
        ${crumbs([["Home", "index.html"], ["Contact"]])}
        <div class="contact-grid">
          <div>
            <div class="stack" style="--gap:22px"><span class="chip">${esc(K.hero.eyebrow)}</span><h1 class="t-h1 words">${acc(K.hero.title)}</h1><p class="t-lead reveal">${esc(K.hero.lead)}</p></div>
            <div class="methods" data-stagger>${K.methods.map((m) => m.href ? `<a class="method" href="${m.href}"><span class="tile">${ico(m.icon)}</span><span><b>${esc(m.title)}</b><small>${esc(m.text)}</small></span><span class="go">${ico("arrow-right")}</span></a>`
              : `<div class="method"><span class="tile">${ico(m.icon)}</span><span><b>${esc(m.title)}</b><small>${esc(m.text)}</small></span><button class="go" data-copytext="${esc(C.site.address)}" aria-label="Copy address">${ico("copy")}</button></div>`).join("")}</div>
            <div class="clocks reveal" aria-label="Local times">${K.clocks.map(([c, tz]) => `<div data-tz="${tz}"><b>--:--</b><small>${esc(c)} · <span class="st">…</span></small></div>`).join("")}</div>
          </div>

          <div class="form-card reveal" style="--i:1">
            <span class="chip navy">Free sample & quote</span>
            <h2 class="t-h3" style="margin-top:14px">${esc(F.title)}</h2>
            <div class="stepper" aria-hidden="true">${F.steps.map((s, i) => `<div class="${i === 0 ? "on" : ""}"><span></span><small>${i + 1}. ${esc(s)}</small></div>`).join("")}</div>
            <form class="the-form" novalidate>
              <fieldset class="fstep active" data-step="0" style="border:0;padding:0;margin:0"><legend class="sr-only">${esc(F.steps[0])}</legend>
                <div class="field"><label for="f-name">Your name *</label><input id="f-name" name="name" autocomplete="name" placeholder="e.g. Jiwoo Park" required><span class="err">We’d love to know what to call you.</span></div>
                <div class="field"><label for="f-email">Email *</label><input id="f-email" name="email" type="email" autocomplete="email" placeholder="you@company.com" required><span class="err">Please check this email address.</span></div>
                <div class="field full"><label for="f-company">Company or university <i>(optional)</i></label><input id="f-company" name="company" autocomplete="organization" placeholder="Where do you work or study?"></div>
              </fieldset>
              <fieldset class="fstep" data-step="1" style="border:0;padding:0;margin:0"><legend class="sr-only">${esc(F.steps[1])}</legend>
                <div class="field full"><label>What can we help with? *</label><div class="svc-choices">${F.services.map((s, i) => `<label><input type="radio" name="service" value="${esc(s)}"${i === preIdx ? " checked" : ""} required>${esc(s)}</label>`).join("")}</div><span class="err">Pick one, or choose “Not sure yet”.</span></div>
                <div class="field"><label for="f-words">Roughly how many words?</label><input id="f-words" name="words" inputmode="numeric" placeholder="e.g. 2,500"></div>
                <div class="field"><label for="f-date">When do you need it?</label><input id="f-date" name="deadline" type="date"></div>
              </fieldset>
              <fieldset class="fstep" data-step="2" style="border:0;padding:0;margin:0"><legend class="sr-only">${esc(F.steps[2])}</legend>
                <div class="field full"><label for="f-file">Attach a page or two <i>(optional)</i></label><label class="drop" for="f-file">${ico("upload")}<span><b class="fname">Drag &amp; drop, or browse</b><small>DOCX, PDF, PPTX, up to 20 MB. Kept confidential.</small></span></label><input id="f-file" type="file" class="sr-only" accept=".doc,.docx,.pdf,.ppt,.pptx,.txt"></div>
                <div class="field full"><label for="f-msg">Tell us about it * <span class="count">0 / 600</span></label><textarea id="f-msg" name="message" maxlength="600" placeholder="Who’s it for? What tone do you like? Any style guide?" required></textarea><span class="err">Just a sentence or two is perfect.</span></div>
                <div class="full summary" hidden></div>
                <label class="check full"><input type="checkbox" required id="f-ok"> I’m happy for Thomas English Café to use these details to reply with a quote. <a href="#" style="text-decoration:underline">Privacy policy</a></label>
              </fieldset>
              <div class="form-nav"><button type="button" class="btn outline" data-back hidden>${ico("arrow-left")} Back</button><button type="button" class="btn" data-next style="margin-left:auto">Next ${ico("arrow-right")}</button><button type="submit" class="btn gold" data-submit hidden style="margin-left:auto">Send to the editors ${ico("send")}</button></div>
            </form>
            <div class="success" role="status"><span class="big">${ico("smile", "ico")}</span><p></p><a class="btn outline" href="blog.html">Read the Daily Edit ${ico("arrow-right")}</a></div>
          </div>
        </div>
      </div></section>

      <section class="section" style="padding-top:24px" aria-labelledby="where-h"><div class="wrap">
        <div class="map reveal" role="img" aria-label="Map showing our base in Kochi and the regions we serve">
          <div class="pin" style="left:58%;top:58%"><i></i><span>Kochi · home base</span></div>
          <div class="pin" style="left:74%;top:72%"><i></i><span>Singapore</span></div>
          <div class="pin" style="left:68%;top:80%"><i></i><span>Kuala Lumpur</span></div>
          <div class="pin" style="left:86%;top:28%"><i></i><span>Seoul</span></div>
          <div class="map-card"><span class="chip">${esc(K.map.eyebrow)}</span><h2 id="where-h" class="t-h3" style="margin:14px 0 8px">${esc(K.map.title)}</h2><p class="t-body" style="font-size:15px">${esc(K.map.text)}</p></div>
        </div>
      </div></section>
      ${faqBlock(K.faq, "bg-white")}`;
    }
  };

  // ── Interactions ──────────────────────────────────────────
  let toastT;
  const toast = (msg, icon = "tick") => { const t = $(".toast"); if (!t) return; t.innerHTML = ico(icon) + esc(msg); t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2600); };

  function splitWords() {
    $$(".words").forEach((h) => {
      let i = 0;
      const walk = (node) => [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((w) => { if (!w.trim()) return f.append(w); const s = document.createElement("span"); s.className = "w"; s.style.setProperty("--i", i++); s.textContent = w; f.append(s); });
          n.replaceWith(f);
        } else if (n.nodeType === 1) { n.classList.add("w"); n.style.setProperty("--i", i++); }
      });
      walk(h);
    });
  }

  function chrome() {
    const hdr = $(".site-header"), top = $(".to-top"), ring = $(".to-top circle.bar");
    const onScroll = () => {
      hdr.classList.toggle("scrolled", scrollY > 10);
      const p = scrollY / (document.documentElement.scrollHeight - innerHeight || 1);
      top.classList.toggle("show", scrollY > 700); ring.style.setProperty("--off", 170 - 170 * p);
    };
    addEventListener("scroll", onScroll, { passive: true }); onScroll();
    top.onclick = () => scrollTo({ top: 0 });

    const ann = $(".announce");
    if (ann) $(".x", ann).onclick = () => { ann.classList.add("gone"); sessionStorage.setItem("tec-announce-x", 1); };

    const dr = $("#drawer"), mb = $(".menu-btn");
    const setD = (o) => { dr.classList.toggle("open", o); mb.setAttribute("aria-expanded", o); document.body.style.overflow = o ? "hidden" : ""; if (o) $(".close", dr).focus(); };
    mb.onclick = () => setD(true); $(".close", dr).onclick = () => setD(false);
    addEventListener("keydown", (e) => { if (e.key === "Escape") { setD(false); closeModal(); } });

    // Newsletter forms
    $$("[data-newsletter]").forEach((f) => f.addEventListener("submit", (e) => {
      e.preventDefault(); const inp = $("input", f), msg = $(".msg", f) || f.parentElement.querySelector(".msg");
      if (!/^\S+@\S+\.\S+$/.test(inp.value)) { msg.textContent = "That email doesn’t look quite right. Mind checking it?"; inp.focus(); return; }
      msg.textContent = f.dataset.thanks; inp.value = ""; toast("Subscribed. See you tomorrow morning!", "mail");
    }));
  }

  function motion() {
    $$("[data-stagger]").forEach((g) => [...g.children].forEach((c, i) => { c.classList.add("reveal"); c.style.setProperty("--i", i % 4); }));
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach((el) => io.observe(el));
    const co = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return; co.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suffix || "", t0 = performance.now();
      const tick = (t) => { const p = Math.min(1, (t - t0) / 1000); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: 0.6 });
    $$("[data-count]").forEach((el) => co.observe(el));
  }

  function editDemo() {
    const card = $(".edit-card"); if (!card) return;
    const out = $(".typing", card), text = card.dataset.after, accent = card.dataset.accent; let timer;
    const run = () => {
      clearTimeout(timer); card.classList.remove("done"); $$(".margin-note", card).forEach((n) => n.classList.remove("show"));
      let k = 0;
      const step = () => {
        out.innerHTML = esc(text.slice(0, k)).replace(accent, `<em class="acc">${accent}</em>`);
        if (k++ < text.length) timer = setTimeout(step, 30 + Math.random() * 40); // human-ish rhythm
        else { card.classList.add("done"); $$(".margin-note", card).forEach((n, i) => setTimeout(() => n.classList.add("show"), 500 + i * 900)); }
      };
      timer = setTimeout(step, 700);
    };
    $(".replay", card).onclick = run;
    new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { run(); o.disconnect(); } }).observe(card);
  }

  function picker(C) {
    const box = $(".picker"); if (!box) return;
    const ans = $(".answer", box), opts = C.home.picker.options, map = { editing: "editing", "content-writing": "content-writing", technical: "technical", translation: "translation", more: "more" };
    box.addEventListener("click", (e) => {
      const b = e.target.closest(".opt"); if (!b) return;
      $$(".opt", box).forEach((o) => o.setAttribute("aria-pressed", o === b));
      const o = opts[+b.dataset.i]; ans.classList.remove("show"); void ans.offsetWidth;
      $("p", ans).textContent = o.reply; $("a", ans).href = `contact.html?service=${map[o.service]}`; ans.classList.add("show");
    });
  }

  function servicesTabs(C) {
    const tabs = $$('[role="tab"]'); if (!tabs.length) return;
    const show = (id, scroll) => {
      tabs.forEach((t) => t.setAttribute("aria-selected", t.getAttribute("aria-controls") === id));
      $$(".svc-panel").forEach((p) => p.classList.toggle("active", p.id === id));
      if (scroll) $("#" + id).scrollIntoView({ block: "start" });
    };
    tabs.forEach((t, i) => {
      t.onclick = () => { show(t.getAttribute("aria-controls")); history.replaceState(null, "", "#" + t.getAttribute("aria-controls")); };
      t.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); } };
    });
    const h = location.hash.slice(1); if (h && $("#" + h + ".svc-panel")) show(h, false);

    // Pricing toggle
    const plans = $(".plans"), tg = $(".toggle"), knob = $(".knob", tg);
    const draw = (m) => {
      plans.innerHTML = C.services.pricing.plans[m].map((p) => `<div class="price${p.featured ? " featured" : ""}"><span class="chip ${p.featured ? "dark" : ""}">${esc(p.badge)}</span><h3 class="t-h3">${esc(p.name)}</h3><p class="t-body" style="font-size:15px">${esc(p.text)}</p><ul>${p.points.map((x) => `<li>${ico("tick")}${esc(x)}</li>`).join("")}</ul><a class="btn ${p.featured ? "gold" : "outline"}" href="contact.html">${esc(p.cta)} ${ico("arrow-right")}</a></div>`).join("");
      plans.classList.remove("swap"); void plans.offsetWidth; plans.classList.add("swap");
      const b = $$("button", tg)[m]; knob.style.width = b.offsetWidth + "px"; knob.style.transform = `translateX(${b.offsetLeft - 5}px)`;
      $$("button", tg).forEach((x, i) => x.setAttribute("aria-pressed", i === m));
    };
    tg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) draw(+b.dataset.mode); });
    draw(0); addEventListener("resize", () => draw(+$('[aria-pressed="true"]', tg).dataset.mode));
  }

  function filterable(gridSel, itemSel, searchSel) {
    const grid = $(gridSel); if (!grid) return;
    const filters = $(".filters"), q = searchSel && $(searchSel), empty = $(".empty"), more = $("[data-more]");
    let cat = "All", limit = more ? 6 : Infinity;
    const apply = () => {
      const term = (q?.value || "").trim().toLowerCase(); let shown = 0, matches = 0, rest = 0;
      $$(itemSel).forEach((el) => {
        const feat = el.classList.contains("featured-post");
        const ok = (cat === "All" || el.dataset.cat === cat) && (!term || (el.dataset.text || el.textContent.toLowerCase()).includes(term));
        if (ok) { matches++; if (!feat) rest++; }
        const vis = ok && (feat || shown++ < limit);
        el.classList.toggle("hide", !vis); if (vis) el.classList.add("in");
      });
      empty.classList.toggle("show", matches === 0);
      if (more) more.parentElement.hidden = rest <= limit;
    };
    filters.addEventListener("click", (e) => { const b = e.target.closest(".chip"); if (!b) return; $$(".chip", filters).forEach((c) => c.setAttribute("aria-pressed", c === b)); cat = b.dataset.cat; apply(); });
    q?.addEventListener("input", apply);
    addEventListener("keydown", (e) => { if (e.key === "/" && q && document.activeElement !== q && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
    more && (more.onclick = () => { limit = Infinity; apply(); more.parentElement.hidden = true; toast("That’s everything for now. New tips every weekday!", "coffee"); });
    apply();
  }

  let lastFocus;
  const closeModal = () => { const m = $(".modal.open"); if (!m) return; m.classList.remove("open"); document.body.style.overflow = ""; lastFocus?.focus(); };
  function portfolioModal(C) {
    const m = $(".modal"); if (!m) return;
    const steps = C.portfolio.process.items;
    $(".sample-grid").addEventListener("click", (e) => {
      const b = e.target.closest("[data-open]"); if (!b) return; lastFocus = b;
      const s = C.portfolio.items.find((x) => x.id === b.dataset.open);
      $(".m-body", m).innerHTML = `<span class="chip ${s.tone === "coral" ? "coral" : "sky"}">${esc(s.type)}</span>
        <p class="t-eyebrow" style="margin:16px 0 4px">${esc(s.client)}</p><h2 id="m-title" class="t-h3" style="margin:0 0 12px">${esc(s.title)}</h2>
        <p class="t-body">${esc(s.text)}</p>
        <h3 class="t-h4" style="margin:22px 0 10px">What we delivered</h3>
        <ul class="notes">${s.deliverables.map((n) => `<li>${ico("tick")}<span>${esc(n)}</span></li>`).join("")}</ul>
        <h3 class="t-h4" style="margin:22px 0 10px">How we worked</h3>
        <ul class="notes">${steps.map(([i, t, d]) => `<li>${ico(i)}<span><b>${esc(t)}.</b> ${esc(d)}</span></li>`).join("")}</ul>
        <div class="actions" style="margin-top:26px"><a class="btn" href="contact.html">Discuss a similar project ${ico("arrow-right")}</a></div>`;
      m.classList.add("open"); document.body.style.overflow = "hidden"; $(".x", m).focus();
    });
    $(".x", m).onclick = closeModal; m.addEventListener("click", (e) => { if (e.target === m) closeModal(); });
  }

  function article() {
    const bar = $(".progress"), prose = $(".prose"); if (!bar || !prose) return;
    const heads = $$("h2[id]", prose), links = $$(".toc a");
    const upd = () => {
      const r = prose.getBoundingClientRect(); bar.style.transform = `scaleX(${Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)))})`;
      let cur = heads[0]?.id; heads.forEach((h) => { if (h.getBoundingClientRect().top < 170) cur = h.id; });
      links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
    };
    addEventListener("scroll", upd, { passive: true }); upd();
    $("[data-copy]")?.addEventListener("click", () => navigator.clipboard?.writeText(location.href).then(() => toast("Link copied. Thanks for sharing!", "link")));
    $$("[data-vote]").forEach((b) => b.onclick = () => {
      $$("[data-vote]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      toast(b.dataset.vote === "yes" ? "Thank you! That made an editor smile." : "Thanks for telling us. We’ll make the next one better.", b.dataset.vote === "yes" ? "heart" : "message");
    });
  }

  function contactPage(C) {
    // Live clocks: a small human touch ("are they awake?")
    const clocks = $$("[data-tz]");
    const tickClocks = () => clocks.forEach((c) => {
      const now = new Date(), t = now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: c.dataset.tz });
      const h = +now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: c.dataset.tz });
      $("b", c).textContent = t; $(".st", c).textContent = h >= 9 && h < 19 ? "at our desks" : h >= 19 && h < 23 ? "winding down" : "probably asleep";
    });
    tickClocks(); setInterval(tickClocks, 20000);
    $("[data-copytext]")?.addEventListener("click", (e) => navigator.clipboard?.writeText(e.currentTarget.dataset.copytext).then(() => toast("Address copied", "copy")));

    const form = $(".the-form"); if (!form) return;
    const steps = $$(".fstep", form), bars = $$(".stepper > div"), back = $("[data-back]"), next = $("[data-next]"), submit = $("[data-submit]");
    let cur = 0;
    const validate = (i) => {
      let ok = true;
      $$("[required]", steps[i]).forEach((el) => {
        const f = el.closest(".field"); let good = el.type === "radio" ? !!$(`[name="${el.name}"]:checked`, form) : el.type === "checkbox" ? el.checked : el.type === "email" ? /^\S+@\S+\.\S+$/.test(el.value) : el.value.trim().length > 1;
        f?.classList.toggle("invalid", !good); if (!good) ok = false;
        if (!good && el.type === "checkbox") toast("Just tick the consent box and we’re good to go.", "lock");
      });
      if (!ok) $(".invalid input, .invalid textarea", steps[i])?.focus();
      return ok;
    };
    const go = (i) => {
      cur = i; steps.forEach((s, k) => s.classList.toggle("active", k === i)); bars.forEach((b, k) => b.classList.toggle("on", k <= i));
      back.hidden = i === 0; next.hidden = i === steps.length - 1; submit.hidden = i !== steps.length - 1;
      if (i === steps.length - 1) {
        const d = new FormData(form), sum = $(".summary", form);
        sum.hidden = false;
        sum.innerHTML = `<dl><dt>Name</dt><dd>${esc(d.get("name"))}</dd><dt>Email</dt><dd>${esc(d.get("email"))}</dd><dt>Service</dt><dd>${esc(d.get("service") || "—")}</dd>${d.get("deadline") ? `<dt>Deadline</dt><dd>${esc(d.get("deadline"))}</dd>` : ""}</dl>`;
      }
      $("input, textarea", steps[i])?.focus({ preventScroll: true });
    };
    next.onclick = () => validate(cur) && go(cur + 1);
    back.onclick = () => go(cur - 1);
    form.addEventListener("input", (e) => e.target.closest(".field")?.classList.remove("invalid"));
    const msg = $("#f-msg"), cnt = $(".count", form); msg.addEventListener("input", () => cnt.textContent = `${msg.value.length} / 600`);
    // File drop
    const file = $("#f-file"), drop = $(".drop", form), fname = $(".fname", form);
    const showFile = () => { if (file.files[0]) { fname.textContent = `${file.files[0].name} (${Math.ceil(file.files[0].size / 1024)} KB)`; toast("File attached. Thanks!", "doc"); } };
    file.addEventListener("change", showFile);
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
    drop.addEventListener("drop", (e) => { if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; showFile(); } });
    form.addEventListener("submit", (e) => {
      e.preventDefault(); if (!validate(cur)) return;
      const name = (new FormData(form).get("name") || "").split(" ")[0];
      form.hidden = true; $(".stepper").hidden = true;
      const s = $(".success"); $("p", s).textContent = C.contact.form.success.replace("{name}", name); s.classList.add("show");
      // Production: POST FormData to the WordPress endpoint (Contact Form 7 / Gravity Forms REST).
    });
    if (new URLSearchParams(location.search).get("service")) toast("We’ve pre-selected that service for you.", "magic");
  }

  // ── Boot ──────────────────────────────────────────────────
  async function boot() {
    const main = $("#main");
    let C;
    try { C = await loadContent(); }
    catch (err) {
      main.innerHTML = `<div class="loader"><div><p>Sorry, we couldn’t open the page content.</p><small>Please open this site through a web server (e.g. <code>npm run serve</code>), not by double-clicking the file.</small></div></div>`;
      console.error(err); return;
    }
    $("#site-header").outerHTML = header(C.site);
    main.innerHTML = pages[PAGE](C);
    $("#site-footer").outerHTML = footer(C.site, C.footer);
    main.removeAttribute("aria-busy");
    splitWords(); chrome(); motion(); editDemo(); picker(C); servicesTabs(C);
    if (PAGE === "blog") filterable(".post-grid", ".post", "#q");
    if (PAGE === "portfolio") filterable(".sample-grid", ".sample");
    portfolioModal(C); article(); contactPage(C);
  }
  boot();
})();
