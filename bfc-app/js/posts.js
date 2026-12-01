/* Baking for a Cause – club executive tools: ADMIN badge and Executive menu, the Create Post flow,
   posts on Announcements (created posts, pin / unpin, delete any post) and Club Events on Registration.
   Created posts live in BFC.posts (app.js); deleted built-in posts/events in BFC.removed. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const BFC = window.BFC;
  const ICON = BFC.icon;
  const esc = BFC.esc;
  const db = BFC.db;
  const exec = BFC.isExec();
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TYPE = { event: 'EVENT', update: 'UPDATE' };
  const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const STEPS = { event: ['basics', 'details', 'photos', 'caption', 'review'], update: ['basics', 'photos', 'caption', 'review'] };
  const LABELS = { basics: 'Basics', details: 'Event details', photos: 'Photos', caption: 'Caption & sharing', review: 'Review' };

  /* ---- Drafts: unfinished posts the executive saved to finish later ----------------------------------
     { id, type, step, createdAt, savedAt, title, tags, photos, caption, instagram,
       date, start, end, endTouched, location, priceMember, priceGuest }  (prices kept as typed) */
  const drafts = BFC.drafts = {
    all() { const a = db.get('bfc.drafts', []); return Array.isArray(a) ? a : []; },
    get(id) { return this.all().find((d) => d.id === id) || null; },
    /* Newest first. Returns { ok, droppedPhotos } like BFC.posts.save. */
    save(d) {
      const list = [d].concat(this.all().filter((x) => x.id !== d.id));
      if (db.set('bfc.drafts', list)) return { ok: true, droppedPhotos: false };
      d.photos = [];
      return { ok: db.set('bfc.drafts', list), droppedPhotos: true };
    },
    remove(id) {
      const list = this.all();
      const index = list.findIndex((d) => d.id === id);
      if (index < 0) return null;
      const [draft] = list.splice(index, 1);
      db.set('bfc.drafts', list);
      return { draft, index };
    },
    restore({ draft, index }) {
      const list = this.all().filter((d) => d.id !== draft.id);
      list.splice(Math.min(index, list.length), 0, draft);
      db.set('bfc.drafts', list);
    },
  };
  const draftName = (d) => d.title || (d.type === 'event' ? 'Untitled event' : 'Untitled update');
  const draftStep = (d) => { const s = STEPS[d.type] || STEPS.event; const i = Math.max(0, s.indexOf(d.step)); return `Step ${i + 1} of ${s.length} · ${LABELS[s[i]]}`; };

  /* ---- Header badge + Executive menu ---------------------------------------------------------- */
  if (exec) {
    $$('.brand, .club-identity').forEach((b) => { if (!$('.admin-pill', b)) b.insertAdjacentHTML('beforeend', '<span class="admin-pill">ADMIN</span>'); });
    const menu = $('#fab-menu');
    if (menu) {
      $('.fab-menu__title', menu).textContent = 'Executive Menu';
      const from = BFC.pages[BFC.here] ? '?from=' + BFC.here : '';
      const n = drafts.all().length;
      $('.fab-menu__options', menu).insertAdjacentHTML('beforeend',
        `<a class="fab-menu__option" href="create-post.html${from}"><span class="fab-menu__emblem">${ICON('pen-line')}</span>Create post</a>`
        + `<a class="fab-menu__option" href="announcements.html#drafts" data-drafts-link><span class="fab-menu__emblem">${ICON('file-pen')}</span>Drafts${n ? ` <span class="count-badge">${n}</span>` : ''}</a>`);
    }
  }

  /* ---- Pinned posts: { postId: true/false } overrides each post's default ---------------------- */
  const pins = {
    all() { const o = db.get('bfc.pins', {}); return o && typeof o === 'object' ? o : {}; },
    is(id, dflt) { const o = this.all(); return id in o ? !!o[id] : !!dflt; },
    set(id, on) { const o = this.all(); o[id] = on; db.set('bfc.pins', o); },
  };
  const dayLabel = (at) => {
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
    return BFC.fmtDay(new Date(at)) + ' · ' + (days <= 0 ? 'Today' : days === 1 ? 'Yesterday' : days + ' days ago');
  };
  const tagsHtml = (tags) => (tags && tags.length ? `<div class="tags">${tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : '');
  const eventMeta = (p) => [BFC.eventWhen(p), p.location].filter(Boolean).join(' · ');

  /* Club executives see how many people registered instead of a Register button. */
  const countHtml = (id, block) => {
    const n = BFC.signups.count(id);
    return `<span class="reg-count${block ? ' reg-count--block' : ''}" data-reg-count="${esc(id)}">${ICON('users')}<strong>${n}</strong> registered</span>`;
  };

  /* Inner HTML of an Announcements card. Every post — the club's existing ones and those made with
     Create Post — uses this one layout, so posts only show what the Create Post form collects.
     opts.public: show what members see (the Create Post preview), even to an executive. */
  function postHtml(p, opts = {}) {
    const ev = p.type === 'event';
    const eid = BFC.eventIdOf(p);
    const photos = p.photos || [];
    const cover = photos[0];
    const meta = ev ? eventMeta(p) : `Posted ${BFC.fmtDay(new Date(p.at))} by the BfC executive team`;
    const action = !ev ? '' : exec && !opts.public ? countHtml(eid)
      : `<a class="btn btn--apply" href="event-registration.html?event=${encodeURIComponent(eid)}&amp;from=announcements" data-signup="${esc(eid)}" data-done-label="Registered">Register</a>`;
    return `${cover ? `<div class="post__media"><img src="${esc(cover)}" alt="${esc('Photo for ' + p.title)}"><div class="post__badges"><span class="badge">${TYPE[p.type]}</span></div>${photos.length > 1 ? `<button type="button" class="post__photos" data-post-photos aria-label="View all ${photos.length} photos">${ICON('image')}${photos.length}</button>` : ''}</div>` : ''}
      <div class="post__body">
        ${cover ? '' : `<div class="post__kicker"><span class="post__emblem">${ICON(ev ? 'calendar' : 'megaphone')}</span><span class="badge badge--soft">${TYPE[p.type]}</span><span class="post__date">${esc(dayLabel(p.at))}</span></div>`}
        <div class="post__head">
          <div class="post__title-block"><h2 class="post__title">${esc(p.title)}</h2><p class="post__meta">${esc(meta)}</p></div>
          <span class="rating">${ICON('heart')}<span data-like-count>${Number(p.likes) || 0}</span></span>
        </div>
        ${tagsHtml(p.tags)}
        <p class="post__text post__text--user">${esc(p.caption)}</p>
        <div class="post__actions">
          <div class="post__reactions">
            <button class="icon-btn" type="button" aria-label="Like this post" aria-pressed="false" data-like>${ICON('heart')}</button>
            <button class="icon-btn" type="button" aria-label="Comments" data-comment>${ICON('message-square')}</button>
          </div>${action}
        </div>
        <p class="dev-note" hidden>Under development!</p>
      </div>`;
  }
  const postClass = (p) => 'card post' + ((p.photos || []).length ? '' : ' post--update');

  /* ---- Announcements ---------------------------------------------------------------------------- */
  const postsEl = $('#posts');
  if (postsEl) {
    const heading = $('.section-heading', postsEl);
    let items = [];
    /* Show / hide the PINNED badge, the "pinned" filter type and the Pin button label. */
    const applyPin = (it) => {
      const on = pins.is(it.id, it.dflt);
      it.el.dataset.type = (on ? 'pinned ' : '') + it.post.type;
      $$('[data-pin-badge]', it.el).forEach((b) => b.remove());
      if (on) {
        const box = $('.post__badges', it.el);
        if (box) box.insertAdjacentHTML('afterbegin', '<span class="badge" data-pin-badge>PINNED</span>');
        else { const em = $('.post__emblem', it.el); if (em) em.insertAdjacentHTML('afterend', '<span class="badge badge--soft" data-pin-badge>PINNED</span>'); }
      }
      const pb = $('[data-pin]', it.el);
      if (pb) { pb.innerHTML = on ? `${ICON('pin-off')}Unpin` : `${ICON('pin')}Pin`; pb.setAttribute('aria-pressed', String(on)); }
      return on;
    };
    /* Pinned posts first (under the pin heading), then everything else, newest first. */
    const layout = () => {
      const pinned = [], rest = [];
      items.forEach((it) => (applyPin(it) ? pinned : rest).push(it));
      heading.hidden = !pinned.length;
      let anchor = heading;
      pinned.concat(rest).forEach((it) => { anchor.after(it.el); anchor = it.el; });
    };
    const deletePost = (it) => {
      const title = it.post.title;
      const noun = it.event ? 'event' : 'post';
      const text = it.event ? 'will be removed from Announcements and from Club Events on the Registration page.' : 'will be removed from Announcements.';
      const onDeleted = () => {
        items = items.filter((x) => x !== it);
        BFC.removeAnimated(it.el, () => { layout(); BFC.refilter(); });
      };
      if (it.post.seed) BFC.deleteBuiltin({ key: 'post:' + it.id, noun, name: title, text, onDeleted, onRestored: build });
      else BFC.confirmDelete({
        noun, name: title, text,
        onDelete: () => { const r = BFC.posts.remove(it.id); onDeleted(); return r; },
        onUndo: (r) => { if (r) { BFC.posts.restore(r); build(); BFC.toast((it.event ? 'Event' : 'Post') + ' restored.'); } },
      });
    };
    const addAdmin = (it) => {
      const row = document.createElement('div');
      row.className = 'thread__actions admin-actions';
      row.innerHTML = `<button class="btn-soft" type="button" data-pin aria-pressed="false"></button><button class="btn-soft btn-soft--danger" type="button" data-admin-delete>${ICON('trash-2')}Delete</button>`;
      $('.post__body', it.el).appendChild(row);
      $('[data-pin]', row).addEventListener('click', () => {
        const on = !pins.is(it.id, it.dflt);
        pins.set(it.id, on);
        layout();
        BFC.refilter();
        BFC.toast(on ? 'Pinned to the top of Announcements.' : 'Post unpinned.');
        it.el.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
      });
      $('[data-admin-delete]', row).addEventListener('click', () => deletePost(it));
    };
    function build() {
      $$('.post', postsEl).forEach((x) => x.remove());
      items = BFC.livePosts().slice().sort((x, y) => y.at - x.at).map((post) => {
        const el = document.createElement('article');
        el.className = postClass(post);
        el.setAttribute('data-filter-item', '');
        Object.assign(el.dataset, { type: post.type, likeId: post.id, postId: post.id });
        if (post.type === 'event') el.dataset.eventId = BFC.eventIdOf(post);
        el.innerHTML = postHtml(post);
        return { el, id: post.id, dflt: !!post.pinned, post, event: post.type === 'event' };
      });
      if (exec) items.forEach(addAdmin);
      layout();
      BFC.syncReactions(postsEl);
      BFC.markSignups(postsEl);
      BFC.refilter();
    }
    build();

    /* Drafts: only the executive sees them, above the posts. */
    if (exec) {
      const box = document.createElement('section');
      box.className = 'card drafts-card';
      box.id = 'drafts';
      box.setAttribute('aria-label', 'Your drafts');
      $('#type-filter').before(box);
      const draftRow = (d) => `<li class="draft-row" data-draft-id="${esc(d.id)}">
          <span class="draft-row__thumb">${d.photos && d.photos[0] ? `<img src="${esc(d.photos[0])}" alt="">` : ICON(d.type === 'event' ? 'calendar' : 'megaphone')}</span>
          <span class="draft-row__body">
            <span class="draft-row__kicker">${TYPE[d.type]} · DRAFT</span>
            <span class="draft-row__title">${esc(draftName(d))}</span>
            <span class="draft-row__meta">Saved ${esc(BFC.timeAgo(d.savedAt))} · ${esc(draftStep(d))}</span>
          </span>
          <span class="draft-row__actions">
            <a class="btn-soft" href="create-post.html?draft=${encodeURIComponent(d.id)}&from=announcements">${ICON('pencil')}Continue</a>
            <button class="btn-soft btn-soft--danger btn-soft--icon" type="button" data-delete-draft aria-label="Delete draft ${esc(draftName(d))}">${ICON('trash-2')}</button>
          </span>
        </li>`;
      const drawDrafts = () => {
        const list = drafts.all();
        box.hidden = !list.length;
        box.innerHTML = `<div class="drafts-card__head"><p class="field-label">${ICON('file-pen')}Drafts</p><span class="drafts-card__count">${list.length} saved · only you can see these</span></div>
          <ul class="draft-list">${list.map(draftRow).join('')}</ul>`;
        $$('[data-drafts-link] .count-badge').forEach((b) => { b.textContent = String(list.length); b.hidden = !list.length; });
      };
      drawDrafts();
      box.addEventListener('click', (e) => {
        const del = e.target.closest('[data-delete-draft]');
        if (!del) return;
        const row = del.closest('[data-draft-id]');
        const d = drafts.get(row.dataset.draftId);
        if (!d) return;
        BFC.confirmDelete({
          noun: 'draft', name: draftName(d), text: 'will be deleted. It was never posted, so nothing else changes.',
          onDelete: () => { const r = drafts.remove(d.id); BFC.removeAnimated(row, drawDrafts); return r; },
          onUndo: (r) => { if (r) { drafts.restore(r); drawDrafts(); BFC.toast('Draft restored.'); } },
        });
      });
      if (location.hash === '#drafts' && !box.hidden) setTimeout(() => box.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' }), 60);
      /* Already on Announcements: the menu's Drafts link just scrolls. */
      $$('[data-drafts-link]').forEach((a) => a.addEventListener('click', (e) => {
        if (box.hidden) return;
        e.preventDefault();
        const fab = $('[data-toggle="fab-menu"], .fab'); if (fab && fab.getAttribute('aria-expanded') === 'true') fab.click();
        box.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'auto' : 'smooth' });
      }));
    }
    /* Tap a post's photo (or the photo count) to see its photos full screen. */
    postsEl.addEventListener('click', (e) => {
      const hit = e.target.closest('[data-post-photos], .post__media img');
      if (!hit) return;
      const p = BFC.livePosts().find((x) => x.id === hit.closest('[data-post-id]').dataset.postId);
      if (p && p.photos.length) BFC.lightbox(p.photos.map((src, i) => ({ src, alt: `${p.title}, photo ${i + 1}` })), 0, p.title);
    });
  }

  /* ---- Registration: Club Events (every event post on Announcements), soonest first -------------- */
  const eventsEl = $('#registration section.events');
  if (eventsEl) {
    const empty = $('#events-empty');
    const eventCard = (p) => {
      const eid = BFC.eventIdOf(p);
      const d = BFC.parseDay(p.date);
      const cover = (p.photos || [])[0];
      const el = document.createElement('article');
      el.className = 'event-card';
      el.setAttribute('data-post-event', '');
      Object.assign(el.dataset, { eventId: eid, date: p.date || '' });
      el.innerHTML = `<div class="event-card__image${cover ? '' : ' event-card__image--empty'}">${cover ? `<img src="${esc(cover)}" alt="${esc('Photo for ' + p.title)}">` : ICON('calendar')}<span class="event-card__flag">EVENT</span>${d ? `<span class="event-card__date"><span class="event-card__month">${MON[d.getMonth()]}</span><span class="event-card__day">${d.getDate()}</span></span>` : ''}</div>
        <div class="event-card__details">
          <div><h3 class="event-card__title">${esc(p.title)}</h3><p class="event-card__meta">${esc(eventMeta(p))}</p></div>
          ${tagsHtml(p.tags)}
          <p class="event-card__text post__text--user">${esc(p.caption)}</p>
          ${exec ? countHtml(eid, true) : `<a class="btn btn--register" href="event-registration.html?event=${encodeURIComponent(eid)}&amp;from=registration" data-signup="${esc(eid)}" data-done-label="Registered">Register ${ICON('arrow-right')}</a>`}
        </div>`;
      return el;
    };
    const refreshEmpty = () => { empty.hidden = $$('.event-card', eventsEl).length > 0; };
    const addAdmin = (it) => {
      const row = BFC.adminRow('Delete event');
      $('.event-card__details', it.el).appendChild(row);
      $('[data-admin-delete]', row).addEventListener('click', () => {
        const title = $('.event-card__title', it.el).textContent.trim();
        const text = 'will be removed from Club Events and from Announcements.';
        const onDeleted = () => BFC.removeAnimated(it.el, refreshEmpty);
        if (it.post.seed) BFC.deleteBuiltin({ key: 'post:' + it.post.id, noun: 'event', name: title, text, onDeleted, onRestored: render });
        else BFC.confirmDelete({
          noun: 'event', name: title, text,
          onDelete: () => { const r = BFC.posts.remove(it.post.id); onDeleted(); return r; },
          onUndo: (r) => { if (r) { BFC.posts.restore(r); render(); BFC.toast('Event restored.'); } },
        });
      });
    };
    function render() {
      $$('[data-post-event]', eventsEl).forEach((x) => x.remove());
      const list = BFC.livePosts().filter((p) => p.type === 'event').map((p) => ({ el: eventCard(p), id: BFC.eventIdOf(p), date: p.date || '', post: p }));
      list.sort((x, y) => x.date.localeCompare(y.date));
      list.forEach((it) => {
        eventsEl.insertBefore(it.el, empty);
        if (exec) addAdmin(it);
      });
      refreshEmpty();
      BFC.markSignups(eventsEl);
    }
    render();
  }

  /* ---- Create Post flow (create-post.html) -------------------------------------------------------- */
  const form = $('#post-form');
  if (!form) return;
  const body = $('.screen-body', form);
  const exit = $('.exit-action');
  const exitHref = exit.getAttribute('href');
  if (!exec) {
    $('#post-intro').hidden = true;
    $$('[data-step]', form).forEach((p) => { p.hidden = true; });
    $('#form-nav').hidden = true;
    $('#post-locked').hidden = false;
    return;
  }

  const panels = $$('[data-step]', form);
  const errNote = $('#step-error');
  const btnBack = $('#btn-back');
  const btnNext = $('#btn-next');
  const nav = $('#form-nav');
  const photos = [];
  let type = 'event';
  let cur = 'basics';
  let published = false;
  const val = (id) => $(id).value.trim();
  const tags = () => $$('#p-tags .chip[aria-pressed="true"]').map((c) => c.textContent.trim());

  function collect() {
    const d = { type, title: val('#p-title'), tags: tags(), photos: photos.slice(), caption: val('#p-caption'), instagram: $('#p-instagram').checked };
    if (type === 'event') Object.assign(d, {
      date: $('#p-date').value, start: $('#p-start').value, end: $('#p-end').value, location: val('#p-location'),
      priceMember: Math.max(0, Number($('#p-price-member').value) || 0), priceGuest: Math.max(0, Number($('#p-price-guest').value) || 0),
    });
    return d;
  }
  /* Everything on the form, as typed (what a draft keeps). */
  function snapshot() {
    return {
      type, title: val('#p-title'), tags: tags(), photos: photos.slice(), caption: val('#p-caption'), instagram: $('#p-instagram').checked,
      date: $('#p-date').value, start: $('#p-start').value, end: $('#p-end').value, endTouched: !!$('#p-end').dataset.touched,
      location: val('#p-location'), priceMember: $('#p-price-member').value, priceGuest: $('#p-price-guest').value,
    };
  }
  const hasContent = () => !!(val('#p-title') || val('#p-caption') || photos.length || tags().length || val('#p-location') || $('#p-date').value);
  /* Draft being edited (create-post.html?draft=<id>) and what the form looked like when it was opened. */
  let draft = null;
  let baseline = '';
  const changed = () => JSON.stringify(snapshot()) !== baseline;
  const dirty = () => !published && (draft ? changed() : hasContent());

  const showErr = (msg) => { $('span', errNote).textContent = msg; errNote.hidden = true; void errNote.offsetWidth; errNote.hidden = false; };
  const clearErr = () => { errNote.hidden = true; $$('.is-invalid', form).forEach((e) => e.classList.remove('is-invalid')); };
  const bad = (el, msg) => { (el.closest('.input') || el).classList.add('is-invalid'); showErr(msg); el.focus(); return false; };

  function validate(step) {
    clearErr();
    if (step === 'basics' && !val('#p-title')) return bad($('#p-title'), 'Please give your post a title.');
    if (step === 'details') {
      /* Date and times come from the pickers (hidden inputs); their buttons show the error. */
      const need = [['#p-date', '#p-date-btn', 'date'], ['#p-start', '#p-start-btn', 'start time'], ['#p-location', '#p-location', 'location']];
      const missing = need.filter(([v]) => !$(v).value.trim());
      if (missing.length) {
        missing.forEach(([, el]) => ($(el).closest('.input') || $(el)).classList.add('is-invalid'));
        const names = missing.map((m) => m[2]);
        const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
        return bad($(missing[0][1]), `Please add the ${list}.`);
      }
      if ($('#p-date').value < BFC.todayIso()) return bad($('#p-date-btn'), 'That date has already passed. Choose today or a later date.');
      if ($('#p-end').value && $('#p-end').value <= $('#p-start').value) return bad($('#p-end-btn'), 'The end time needs to be after the start time.');
      for (const id of ['#p-price-member', '#p-price-guest']) {
        const x = $(id);
        if (x.value.trim() === '' || !(Number(x.value) >= 0)) return bad(x, 'Prices must be $0 or more (use $0 for free).');
      }
    }
    if (step === 'caption' && !val('#p-caption')) return bad($('#p-caption'), 'Please write a caption for your post.');
    return true;
  }

  function goto(step) {
    cur = step;
    const steps = STEPS[type];
    const i = steps.indexOf(step);
    const n = steps.length;
    const review = step === 'review';
    panels.forEach((p) => { p.hidden = p.dataset.step !== step; });
    $('#step-label').textContent = `Step ${i + 1} of ${n} · ${LABELS[step]}`;
    $('#type-label').textContent = type === 'event' ? 'Event' : 'Update';
    $('#progress-bar').style.width = ((i + 1) / n) * 100 + '%';
    const prog = $('#progress-bar').parentElement;
    prog.setAttribute('aria-valuemax', String(n));
    prog.setAttribute('aria-valuenow', String(i + 1));
    $('#post-title').textContent = review ? (type === 'event' ? 'Event Preview' : 'Update Preview') : 'Create Post';
    $('#post-sub').textContent = review ? 'Here’s how your post will look in the app.' : 'Share something good with the club.';
    exit.innerHTML = review ? `${ICON('chevron-left')}Edit post` : `${ICON('x')}Cancel`;
    $('#nav-next').textContent = review ? 'Ready to share with the club?' : step === 'caption' ? `Next: Review · Step ${n} of ${n}` : `Next: ${LABELS[steps[i + 1]]}`;
    btnBack.hidden = i === 0;
    nav.classList.toggle('form-nav--first', i === 0);
    btnBack.innerHTML = review ? 'Cancel' : `${ICON('arrow-left')}Back`;
    btnNext.innerHTML = step === 'caption' ? `${ICON('eye')}<span>Preview</span>` : review ? `${ICON('arrow-right')}<span>Post</span>` : `${ICON('arrow-right')}<span>Continue</span>`;
    $('#save-draft').hidden = false;
    $('#appear-note').textContent = type === 'event' ? 'Your post will appear in Announcements and under Club Events on the Registration page.' : 'Your post will appear in Announcements.';
    if (review) renderPreview();
    clearErr();
    body.scrollTop = 0;
  }
  const prev = () => { const s = STEPS[type]; const i = s.indexOf(cur); if (i > 0) goto(s[i - 1]); };

  function renderPreview() {
    const d = Object.assign(collect(), { id: 'preview', at: Date.now() });
    $('#post-preview').innerHTML = `<article class="${postClass(d)}">${postHtml(d, { public: true })}</article>`;
    $('#share-summary').innerHTML = d.instagram
      ? `${ICON('instagram')}<span><strong>App + Instagram selected</strong><br>Instagram would use the same photos and caption. Nothing has been shared yet.</span>`
      : `${ICON('smartphone')}<span><strong>App only</strong><br>Your post will be shared in the BfC app. Nothing has been shared yet.</span>`;
  }

  /* Save as a draft and go to the drafts list. */
  function saveDraft() {
    clearErr();
    if (!hasContent()) { showErr('Add a title or some details before saving a draft.'); $('#p-title').focus(); return; }
    const now = Date.now();
    const d = Object.assign({ id: draft ? draft.id : BFC.uid('d'), createdAt: draft ? draft.createdAt : now }, snapshot(), { step: cur, savedAt: now });
    const res = drafts.save(d);
    if (!res.ok) { showErr('This device is out of storage space, so the draft couldn’t be saved. Remove some photos and try again.'); return; }
    published = true;
    BFC.flash(res.droppedPhotos ? 'Draft saved without its photos (they were too large to keep on this device).' : `Draft saved: “${draftName(d)}”. Continue it any time from Drafts.`);
    location.href = 'announcements.html#drafts';
  }
  $('#save-draft').addEventListener('click', saveDraft);

  /* Leaving with unsaved work asks first: save it as a draft, discard it, or keep editing. */
  const leave = () => {
    if (!dirty()) { location.href = exitHref; return; }
    BFC.confirm({
      title: draft ? 'Save changes to this draft?' : 'Save this post as a draft?',
      text: draft ? 'If you leave without saving, the draft keeps the version you saved before.' : 'You can finish it later from Drafts on Announcements. If you discard it, what you’ve entered won’t be kept.',
      icon: 'file-pen', confirmLabel: draft ? 'Save changes' : 'Save draft', confirmIcon: 'save',
      altLabel: draft ? 'Leave without saving' : 'Discard', altIcon: 'trash-2', cancelLabel: 'Keep editing',
      onConfirm: saveDraft,
      onAlt: () => { published = true; location.href = exitHref; },
    });
  };
  exit.addEventListener('click', (e) => {
    if (published) return;
    e.preventDefault();
    if (cur === 'review') prev(); else leave();
  });
  btnBack.addEventListener('click', () => { if (cur === 'review') leave(); else prev(); });

  function finish() {
    const d = collect();
    const post = Object.assign({ id: BFC.uid('p'), at: Date.now() }, d);
    const res = BFC.posts.save(post);
    if (!res.ok) { showErr('This device is out of storage space, so the post couldn’t be saved. Remove some photos and try again.'); return; }
    if (draft) drafts.remove(draft.id); /* posted: it's no longer a draft */
    $('#save-draft').hidden = true;
    if (res.droppedPhotos) { post.photos = []; BFC.toast('Your photos were too large to keep on this device, so the post was saved without them.', { duration: 7000 }); }
    published = true;
    const ev = type === 'event';
    BFC.notify({ icon: ev ? 'calendar' : 'megaphone', title: (ev ? 'Event posted: ' : 'Update posted: ') + post.title, text: ev ? 'It’s on Announcements and under Club Events.' : 'It’s now on Announcements.', href: 'announcements.html' });
    $('#post-intro').hidden = true;
    panels.forEach((p) => { p.hidden = p.dataset.step !== 'done'; });
    nav.hidden = true;
    clearErr();
    exit.innerHTML = `${ICON('x')}Close`;
    exit.setAttribute('href', 'announcements.html');
    const cover = post.photos[0];
    $('#done-thumb').innerHTML = cover ? `<img src="${esc(cover)}" alt="">` : ICON(ev ? 'calendar' : 'megaphone');
    $('#done-kind').textContent = TYPE[type];
    $('#done-title').textContent = post.title;
    const n = post.photos.length;
    $('#done-meta').textContent = [n ? `${n} photo${n === 1 ? '' : 's'}` : 'No photos'].concat(post.tags).join(' · ');
    $('#done-app').textContent = ev ? 'Published to Announcements and Club Events.' : 'Published to Announcements.';
    $('#done-insta').hidden = !post.instagram;
    body.scrollTop = 0;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate(cur)) return;
    if (cur === 'review') { finish(); return; }
    const s = STEPS[type];
    goto(s[s.indexOf(cur) + 1]);
  });
  form.addEventListener('input', (e) => {
    const box = e.target.closest('.input');
    if (box) box.classList.remove('is-invalid');
    e.target.classList.remove('is-invalid');
    if (!$$('.is-invalid', form).length) errNote.hidden = true;
  });
  $$('label.input', form).forEach((l) => l.addEventListener('click', (e) => { if (e.target === l) { const i = $('input, textarea', l); if (i) i.focus(); } }));

  /* Post type: Event / Update */
  $$('[data-post-type]', form).forEach((b) => b.addEventListener('click', () => {
    type = b.dataset.postType;
    $$('[data-post-type]', form).forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    goto('basics');
  }));
  /* Arrow keys move between the two options (radio group). */
  $('.segmented', form).addEventListener('keydown', (e) => {
    if (!/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    e.preventDefault();
    const other = $$('[data-post-type]', form).find((x) => x.getAttribute('aria-checked') !== 'true');
    other.click(); other.focus();
  });
  /* Tags */
  const refreshTags = () => { $('#tag-count').textContent = `${tags().length} selected · Select multiple`; };
  $('#p-tags').addEventListener('click', (e) => {
    const c = e.target.closest('.chip');
    if (!c) return;
    c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    refreshTags();
  });
  refreshTags();
  /* ---- Date picker: a month calendar (today or later) ---- */
  const clearInvalid = (el) => { el.classList.remove('is-invalid'); if (!$$('.is-invalid', form).length) errNote.hidden = true; };
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const isoOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dateWrap = $('#p-date-dd');
  const dateBtn = $('#p-date-btn');
  const dateInput = $('#p-date');
  const cal = $('.calendar', dateWrap);
  const today = BFC.parseDay(BFC.todayIso());
  const firstOf = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  let viewMonth = firstOf(today);
  const drawCal = () => {
    const y = viewMonth.getFullYear(), m = viewMonth.getMonth();
    $('.calendar__month', cal).textContent = `${MONTHS[m]} ${y}`;
    $('[data-cal="prev"]', cal).disabled = viewMonth <= firstOf(today);
    const blanks = '<span></span>'.repeat(viewMonth.getDay());
    let days = '';
    for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
      const date = new Date(y, m, d);
      const v = isoOf(date);
      const past = date < today;
      days += `<button type="button" class="calendar__day${v === isoOf(today) ? ' is-today' : ''}" data-day="${v}" aria-pressed="${v === dateInput.value}" aria-label="${BFC.fmtDay(date)}, ${y}"${past ? ' disabled' : ''}>${d}</button>`;
    }
    $('.calendar__grid', cal).innerHTML = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => `<span class="calendar__dow" aria-hidden="true">${x}</span>`).join('') + blanks + days;
  };
  const setDate = (v) => {
    dateInput.value = v;
    const d = BFC.parseDay(v);
    $('.input__value', dateBtn).textContent = d ? BFC.fmtDay(d).replace(' ', ', ') + ', ' + d.getFullYear() : 'Select a date';
    dateBtn.classList.toggle('has-value', !!d);
    clearInvalid(dateBtn);
  };
  const setCalOpen = BFC.dropdown(dateWrap, dateBtn, () => false);
  dateBtn.addEventListener('click', () => {
    if (cal.hidden) return;
    viewMonth = firstOf(BFC.parseDay(dateInput.value) || today);
    drawCal();
    const focusDay = $('.calendar__day[aria-pressed="true"]', cal) || $('.calendar__day.is-today', cal);
    if (focusDay) focusDay.focus();
  });
  cal.addEventListener('click', (e) => {
    e.stopPropagation(); /* month buttons re-draw the grid; keep the calendar open */
    const navBtn = e.target.closest('[data-cal]');
    if (navBtn) {
      if (navBtn.disabled) return;
      viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + (navBtn.dataset.cal === 'next' ? 1 : -1), 1);
      drawCal();
      return;
    }
    const day = e.target.closest('[data-day]');
    if (day && !day.disabled) { setDate(day.dataset.day); setCalOpen(false); dateBtn.focus(); }
  });

  /* ---- Time pickers: every 30 minutes, 6:00 am to 11:30 pm ---- */
  const timePicker = (id) => {
    const wrap = $(`#${id}-dd`), btn = $(`#${id}-btn`), input = $('#' + id), list = $('.dropdown__list', wrap);
    const options = () => $$('.dropdown__option', wrap);
    const set = (v) => {
      input.value = v;
      const o = options().find((x) => x.dataset.value === v);
      const noEnd = !v && id === 'p-end' && !!input.dataset.touched; /* "No end time" was picked */
      $('.input__value', btn).textContent = v && o ? o.textContent : noEnd ? 'No end time' : 'Select time';
      btn.classList.toggle('has-value', !!v || noEnd);
      options().forEach((x) => x.setAttribute('aria-selected', String(!!o && x === o)));
      clearInvalid(btn);
    };
    BFC.dropdown(wrap, btn, (o) => { input.dataset.touched = '1'; set(o.dataset.value); if (id === 'p-start') syncEnd(); });
    btn.addEventListener('click', () => {
      if (list.hidden) return;
      const start = $('#p-start').value;
      if (id === 'p-end') options().forEach((o) => { o.disabled = !!(o.dataset.value && start && o.dataset.value <= start); });
      const target = $('.dropdown__option[aria-selected="true"]', list) || options().find((o) => !o.disabled && o.dataset.value >= (id === 'p-end' && start ? start : '18:00'));
      if (target) { list.scrollTop = target.offsetTop - list.clientHeight / 2 + target.offsetHeight / 2; target.focus(); }
    });
    return { set };
  };
  const startPicker = timePicker('p-start');
  const endPicker = timePicker('p-end');
  /* Picking a start time after the current end time clears the end time. */
  function syncEnd() { const e = $('#p-end'); if (e.value && e.value <= $('#p-start').value) { delete e.dataset.touched; endPicker.set(''); } }
  /* Caption length */
  const cap = $('#p-caption');
  const refreshCap = () => { $('#caption-count').textContent = `${cap.value.length} / ${cap.maxLength}`; };
  cap.addEventListener('input', refreshCap);
  refreshCap();

  /* Photos: up to 5; the first is the cover; drag to reorder, × to remove */
  const grid = $('#pp-grid');
  const photoNote = $('#pp-note');
  function drawPhotos() {
    const left = 5 - photos.length;
    $('#pp-count').textContent = `${photos.length} / 5 photos`;
    $('#pp-left').textContent = left ? `Maximum 5 pictures. You can add ${left} more.` : 'Maximum 5 pictures reached. Remove one to add another.';
    grid.innerHTML = photos.map((p, i) => `<div class="photo-grid__item" data-index="${i}"><img src="${p}" alt="Photo ${i + 1}" draggable="false">${i === 0 ? '<span class="photo-grid__cover">COVER</span>' : ''}<button type="button" class="photo-grid__remove" aria-label="Remove photo ${i + 1}" data-remove-photo="${i}">${ICON('x')}</button></div>`).join('')
      + (left ? `<label class="photo-grid__add" tabindex="0" role="button">${ICON('plus')}<span>Add photos</span><input type="file" accept="image/jpeg,image/png" multiple hidden data-photo-input></label>` : '');
  }
  grid.addEventListener('change', async (e) => {
    const input = e.target.closest('[data-photo-input]');
    if (!input) return;
    photoNote.hidden = true;
    const files = Array.from(input.files);
    let msg = '';
    const ok = [];
    for (const f of files) {
      if (!/^image\/(jpeg|png)$/.test(f.type)) { msg = 'Only JPG or PNG photos can be added.'; continue; }
      if (f.size > 10 * 1024 * 1024) { msg = 'Each photo must be 10 MB or smaller.'; continue; }
      if (photos.length + ok.length >= 5) { msg = 'You can add up to 5 photos.'; break; }
      ok.push(f);
    }
    try { (await Promise.all(ok.map(BFC.readPhoto))).forEach((p) => photos.push(p)); } catch (err) { msg = 'One of those photos could not be read.'; }
    drawPhotos();
    if (msg) { $('span', photoNote).textContent = msg; photoNote.hidden = false; }
  });
  grid.addEventListener('keydown', (e) => {
    const add = e.target.closest('.photo-grid__add');
    if (add && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); $('input', add).click(); }
  });
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('[data-remove-photo]');
    if (b) { photos.splice(Number(b.dataset.removePhoto), 1); drawPhotos(); }
  });
  grid.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('.photo-grid__item');
    if (!item || e.target.closest('[data-remove-photo]')) return;
    e.preventDefault();
    item.classList.add('is-dragging');
    const move = (ev) => {
      const els = $$('.photo-grid__item', grid);
      const over = els.find((o) => {
        if (o === item) return false;
        const r = o.getBoundingClientRect();
        return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      });
      if (!over) return;
      if (els.indexOf(over) > els.indexOf(item)) over.after(item); else over.before(item);
    };
    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      const sorted = $$('.photo-grid__item', grid).map((o) => photos[Number(o.dataset.index)]);
      photos.splice(0, photos.length, ...sorted);
      drawPhotos();
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  drawPhotos();

  /* ---- Open a draft: create-post.html?draft=<id> ---- */
  const draftId = new URLSearchParams(location.search).get('draft');
  const note = $('#draft-note');
  if (draftId) {
    draft = drafts.get(draftId);
    if (!draft) {
      note.innerHTML = `${ICON('circle-alert')}<span>That draft isn’t here any more. It may have been posted or deleted. You can start a new post below.</span>`;
      note.hidden = false;
    }
  }
  if (draft) {
    const d = draft;
    $(`[data-post-type="${d.type === 'update' ? 'update' : 'event'}"]`, form).click();
    $('#p-title').value = d.title || '';
    $$('#p-tags .chip').forEach((c) => c.setAttribute('aria-pressed', String((d.tags || []).includes(c.textContent.trim()))));
    refreshTags();
    if (d.date) setDate(d.date);
    if (d.start) startPicker.set(d.start);
    if (d.endTouched) $('#p-end').dataset.touched = '1';
    endPicker.set(d.end || '');
    $('#p-location').value = d.location || '';
    if (d.priceMember != null) $('#p-price-member').value = d.priceMember;
    if (d.priceGuest != null) $('#p-price-guest').value = d.priceGuest;
    photos.splice(0, photos.length, ...(d.photos || []));
    drawPhotos();
    cap.value = d.caption || '';
    refreshCap();
    $('#p-instagram').checked = !!d.instagram;
    document.title = 'Edit Draft · Baking for a Cause';
    note.innerHTML = `${ICON('file-pen')}<span><strong>Editing a draft</strong> · saved ${esc(BFC.timeAgo(d.savedAt))}. Post it when it’s ready, or save your changes for later.</span>`;
    note.hidden = false;
    goto(STEPS[type].includes(d.step) ? d.step : 'basics');
  } else {
    const n = drafts.all().length;
    if (n && !draftId) {
      note.innerHTML = `${ICON('file-pen')}<span>You have ${n} saved draft${n === 1 ? '' : 's'}. <a href="announcements.html#drafts">See drafts</a></span>`;
      note.hidden = false;
    }
    goto('basics');
  }
  baseline = JSON.stringify(snapshot());
})();
