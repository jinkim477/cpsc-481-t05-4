/* Baking for a Cause – Login, Registration status, Club Membership and Event Registration flows. */
(function () {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const BFC = window.BFC;
  const store = { get() { return BFC.member(); } };
  const firstName = (n) => (n || '').trim().split(/\s+/)[0] || '';

  /* ---- Login: "Sign in" opens the email + password form (members and the club executive) -------- */
  const loginForm = $('#login-form');
  if (loginForm) {
    const choice = $('#login-choice');
    const email = $('#login-email'), pass = $('#login-password'), err = $('#login-error'), reveal = $('#login-reveal');
    const page = $('.login');
    const open = (on) => {
      loginForm.hidden = !on; choice.hidden = on;
      page.classList.toggle('is-signing-in', on);
      if (on) email.focus(); else { err.hidden = true; $('#sign-in').focus(); }
    };
    $('#sign-in').addEventListener('click', () => open(true));
    $('#login-back').addEventListener('click', () => open(false));
    if (new URLSearchParams(location.search).has('signin')) open(true);
    reveal.addEventListener('click', () => {
      const show = pass.type === 'password';
      pass.type = show ? 'text' : 'password';
      reveal.setAttribute('aria-pressed', String(show));
      reveal.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      reveal.innerHTML = BFC.icon(show ? 'eye-off' : 'eye');
    });
    loginForm.addEventListener('input', () => { err.hidden = true; $$('.is-invalid', loginForm).forEach((x) => x.classList.remove('is-invalid')); });
    loginForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const who = BFC.signIn(email.value, pass.value);
      if (who === 'member') {
        BFC.flash(`Welcome back, ${firstName(BFC.member().name)}!`);
        location.href = 'announcements.html';
        return;
      }
      if (who) {
        BFC.notify({ icon: 'shield-check', title: 'Signed in as club executive', text: 'You can create posts from the + menu and delete any content in the app.', href: 'profile.html' });
        BFC.flash('Signed in as club executive.');
        location.href = 'announcements.html';
        return;
      }
      /* Re-show the message (with its slide-in) on every failed attempt. */
      err.hidden = true; void err.offsetWidth; err.hidden = false;
      [email, pass].forEach((i) => i.closest('.input').classList.add('is-invalid'));
      pass.select();
    });
  }

  /* ---- Registration page: show membership status once someone has joined ------------------- */
  const reg = $('#registration');
  if (reg) {
    const m = store.get();
    if (m) {
      $$('[data-member]', reg).forEach((e) => { e.hidden = false; });
      $$('[data-guest]', reg).forEach((e) => { e.hidden = true; });
      reg.classList.add('is-member');
      $('#m-first').textContent = firstName(m.name);
      $('#m-email').textContent = m.email;
      if (m.exec) {
        $('.status-card__title', reg).textContent = 'Club executive';
        $('.status-card__text', reg).textContent = 'You’re signed in with the club executive account. Create events from the + menu on Announcements; you can delete any event below.';
      }
    }
  }

  /* ---- Once someone has joined: hide sign-up prompts and fill in their profile -------------- */
  const member = store.get();
  if (member) {
    $$('.page-intro a[href^="membership.html"]').forEach((a) => a.remove());
    const profile = $('.profile-card');
    if (profile) {
      const initials = (member.name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
      const avatar = $('.profile-card__avatar', profile);
      avatar.textContent = initials || '?';
      avatar.classList.add('profile-card__avatar--initials');
      avatar.setAttribute('aria-label', 'Profile picture: ' + member.name);
      $('.profile-card__value', profile).textContent = member.name;
      const role = $('.role-card');
      $('.role-card__name', role).textContent = member.exec ? 'Club executive' : 'Club member';
      $('.role-card__text', role).textContent = member.exec
        ? `Signed in as ${member.email}. You can create posts and delete any recipe, forum post, event or announcement.`
        : `Signed in as ${member.email}. Thanks for baking for a cause! Your membership is active.`;
      $$('a[href^="membership.html"], a[href^="login.html"]', role).forEach((a) => a.remove());
      if (member.exec) $('.role-card__emblem', role).innerHTML = BFC.icon('shield-check');
      const out = document.createElement('div');
      out.className = 'actions-stack';
      out.innerHTML = (member.exec ? `<a class="btn btn--lg btn--between btn--block" href="create-post.html?from=profile">Create a post ${BFC.icon('arrow-right')}</a>` : '')
        + `<button class="btn btn--lg btn--block btn--secondary" type="button" id="sign-out">${BFC.icon('log-out')}Sign out</button>`;
      role.appendChild(out);
      $('#sign-out').addEventListener('click', () => BFC.confirm({
        title: 'Sign out?',
        text: member.exec ? 'You’ll go back to the welcome screen. Sign in again to manage club content.'
          : 'You’ll go back to the welcome screen. Your saved recipes and registrations stay with your account. Sign in again to see them.',
        icon: 'log-out', confirmLabel: 'Sign out',
        onConfirm: () => { BFC.signOut(); location.href = 'login.html'; },
      }));
      /* Details from the membership form, used to fill in event registrations */
      const activityEl = $('#activity');
      if (!member.exec && activityEl) {
        const esc = BFC.esc;
        const card = document.createElement('section');
        card.className = 'card saved-details';
        card.id = 'saved-details';
        card.setAttribute('aria-label', 'Saved details');
        card.innerHTML = `<p class="field-label">Saved details</p>
          <dl class="sum-list">
            <div class="sum-row"><dt>UCalgary email</dt><dd>${esc(member.email)}</dd></div>
            <div class="sum-row"><dt>Dietary / allergies</dt><dd>${esc(member.diet || 'None provided')}</dd></div>
            <div class="sum-row"><dt>Membership paid with</dt><dd>${esc(BFC.payLabel(member.payment))}</dd></div>
          </dl>
          <p class="hint">We fill in your name, email and dietary info when you register for an event, and you can still change them there. Card details are never saved.</p>`;
        activityEl.before(card);
      }
    }
  } else {
    /* Guests: offer signing in next to "Sign Up!" on the profile */
    const role = $('.role-card');
    if (role) {
      const a = document.createElement('a');
      a.className = 'btn btn--lg btn--block btn--secondary';
      a.href = 'login.html?signin';
      a.innerHTML = `${BFC.icon('log-in')}Sign in`;
      role.appendChild(a);
    }
  }

  /* ---- Profile: what this visitor has saved, shared and signed up for ------------------------- */
  const activity = $('#activity');
  if (activity) {
    const ICON = BFC.icon, esc = BFC.esc;
    const signups = BFC.signups.all();
    const row = (icon, label, value, href) => `<a class="activity-row" href="${href}"><span class="activity-row__icon">${ICON(icon)}</span><span class="activity-row__label">${label}</span><span class="activity-row__value">${value}</span>${ICON('arrow-right')}</a>`;
    const savedCount = BFC.saved.ids().filter((id) => BFC.recipeData(id)).length;
    const events = Object.keys(signups).filter((id) => BFC.events[id]).map((id) => {
      const ev = BFC.events[id];
      return `<li class="activity-item"><span class="activity-row__icon">${ICON(ev.kind === 'event' ? 'calendar' : 'briefcase')}</span><span><strong>${esc(ev.title)}</strong><br>${ev.kind === 'event' ? 'Registered' : 'Applied'} · ${esc(ev.when)}</span></li>`;
    }).join('');
    activity.innerHTML = `<p class="field-label">Your activity</p>
      <div class="activity-rows">
        ${row('bookmark', 'Saved recipes', savedCount, 'saved-recipes.html')}
        ${row('book', 'Recipes shared', BFC.recipes.all().filter(BFC.isMine).length, 'recipes.html')}
        ${row('message-circle', 'Questions asked', BFC.db.get('bfc.questions', []).filter(BFC.isMine).length, 'forums.html')}
      </div>
      ${events ? `<p class="field-label">Events &amp; applications</p><ul class="activity-list">${events}</ul>` : ''}
      ${BFC.isGuest() ? `<p class="note note--guest"><span>You’re browsing as a guest, so all of this is stored on this device only. <a href="membership.html?from=profile">Sign up or log in</a> to keep it.</span></p>` : ''}`;
  }

  /* ---- Shared step form (membership + event registration) ------------------------------------- */
  const form = $('#member-form') || $('#event-form') || $('#apply-form');
  if (!form) return;
  const flow = form.dataset.flow;
  /* Already signed in: there's nothing to join. */
  if (flow === 'membership' && member) {
    $('.screen-body', form).innerHTML = `<div class="empty-block"><h1 class="page-title page-title--sm">${member.exec ? 'Signed in as club executive' : 'You’re already a member'}</h1>
      <p class="lede">${member.exec ? 'The club executive account already has full access.' : `Your membership is active, ${BFC.esc(firstName(member.name))}. Thanks for baking for a cause!`}</p>
      <a class="btn btn--lg btn--block" href="profile.html">Go to profile</a></div>`;
    $('#form-nav').hidden = true;
    return;
  }
  /* Event registration for an event a club executive created: event-registration.html?event=<id> */
  const evParam = new URLSearchParams(location.search).get('event');
  if (flow === 'event' && evParam && BFC.events[evParam] && BFC.events[evParam].created) form.dataset.signup = evParam;
  const ev = flow === 'event' ? BFC.events[form.dataset.signup] : null;
  if (BFC.events[form.dataset.signup] && !BFC.eventLive(form.dataset.signup)) {
    const main = $('.screen-body', form);
    const what = flow === 'apply' ? 'This job posting' : 'This event';
    main.innerHTML = `<div class="empty-block"><h1 class="page-title page-title--sm">${what === 'This event' ? 'Event' : 'Posting'} not found</h1><p class="lede">${what} was removed by the club executive.</p><a class="btn btn--lg btn--block" href="registration.html">See club events</a></div>`;
    $('#form-nav').hidden = true;
    return;
  }
  const body = $('.screen-body', form);
  const errNote = $('#step-error');
  const panels = $$('[data-step]', form);
  const val = (id) => $(id).value.trim();
  let step = 1;
  let method = '';
  /* Membership and event registration always have a payment step. For a free event (free for everyone,
     or free for members while non-members pay) the step says so and asks for nothing. */
  const price = flow === 'membership' ? 15 : ev ? Number(member ? ev.memberFee : ev.fee) || 0 : 0;
  const twoStep = flow === 'membership' || flow === 'event';
  const paid = twoStep && price > 0;
  const free = flow === 'event' && !paid;
  const guestFee = ev ? Number(ev.fee) || 0 : 0;
  const memberPerk = free && !!member && guestFee > 0; /* free only because they're a member */
  const FEE = BFC.money(price);
  if (ev) {
    $$('[data-ev-title]', form).forEach((e) => { e.textContent = ev.title; });
    $$('[data-ev-when]', form).forEach((e) => { e.textContent = ev.when; });
    $$('[data-ev-where]', form).forEach((e) => { e.textContent = ev.where; });
    $$('[data-ev-fee]', form).forEach((e) => { e.textContent = FEE; });
    $$('[data-ev-fee-label]', form).forEach((e) => { e.textContent = `${ev.title} · ${member ? 'member' : 'non-member'} fee`; });
    const feeNote = $('[data-ev-fee-note]', form);
    if (feeNote) feeNote.innerHTML = memberPerk ? `This event is <strong>free for club members</strong>. Non-members pay ${BFC.money(guestFee)}.`
      : free ? 'This event is <strong>free for everyone</strong>.'
      : member ? `This event has a <strong>${FEE}</strong> fee for club members.`
      : `Non-members pay a <strong>${FEE}</strong> event fee. ${Number(ev.memberFee) ? `Club members pay ${BFC.money(ev.memberFee)}.` : 'Club members register for free.'}`;
    /* Free: the payment step shows the price breakdown instead of asking for a card. */
    if (free) {
      const step2 = $('[data-step="2"]', form);
      $('.chip-group', step2).hidden = true;
      $('#card-fields', step2).hidden = true;
      const n = document.createElement('p');
      n.className = 'note note--saved note--free';
      n.id = 'free-note';
      n.innerHTML = `${BFC.icon('circle-check')}<span>${memberPerk
        ? `<strong>Free for you as a club member.</strong> Non-members pay ${BFC.money(guestFee)} for this event. No payment needed.`
        : '<strong>This event is free for everyone.</strong> No payment needed.'}</span>`;
      $('.form', step2).prepend(n);
      const esc = BFC.esc;
      $('.summary-box', step2).innerHTML = `<div class="summary-box__head"><span>Registration summary</span><span>Pricing</span></div>
        ${memberPerk
          ? `<div class="summary-box__row"><span>${esc(ev.title)} · non-member fee</span><span>${BFC.money(guestFee)}</span></div>
             <div class="summary-box__row summary-box__row--discount"><span>Club member discount</span><span>−${BFC.money(guestFee)}</span></div>`
          : `<div class="summary-box__row"><span>${esc(ev.title)} · event fee</span><span>Free</span></div>`}
        <hr>
        <div class="summary-box__total"><span>Total</span><span>Free</span></div>`;
    }
    if (ev.created) document.title = 'Register: ' + ev.title + ' · Baking for a Cause';
  }

  /* Already registered / applied: show that instead of letting the form be submitted twice. */
  const signupId = form.dataset.signup;
  const signupIdEarly = signupId;
  if (signupId && BFC.signups.has(signupId)) {
    const note = $('#already-note');
    if (note) note.hidden = false;
    $$('input, textarea, button[type=submit]', form).forEach((el) => { el.disabled = true; });
  }
  /* Guests: what they submit is stored on this device. */
  const guestNote = $('#done-guest-note');
  if (guestNote) guestNote.hidden = !BFC.isGuest();

  /* Errors show right under the field they belong to (not at the top of the form). */
  const mark = (el, bad) => { (el.closest('.input') || el).classList.toggle('is-invalid', bad); };
  const holder = (el) => el.closest('.field') || el.closest('.chip-group') || el;
  const dropErr = (el) => {
    const h = holder(el);
    const old = $(':scope > .field-error', h);
    if (old) old.remove();
    mark(el, false);
    const input = el.matches('input, textarea') ? el : null;
    if (input) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
  };
  let errSeq = 0;
  const fieldErr = (el, html) => {
    dropErr(el);
    mark(el, true);
    const msg = document.createElement('p');
    msg.className = 'field-error';
    msg.id = 'err-' + (++errSeq);
    msg.setAttribute('role', 'alert');
    msg.innerHTML = `${BFC.icon('circle-alert')}<span>${html}</span>`;
    holder(el).appendChild(msg);
    if (el.matches('input, textarea')) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', msg.id); }
  };
  /* Bring the first problem into view (below the sticky header) and put the cursor there. */
  const reveal = (el) => {
    holder(el).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    if (el.matches('input, textarea')) el.focus({ preventScroll: true });
  };
  const report = (errors) => {
    errors.forEach(([el, html]) => fieldErr(el, html));
    if (errors.length) reveal(errors[0][0]);
    return !errors.length;
  };
  const clearErr = () => {
    errNote.hidden = true;
    $$('.field-error', form).forEach((e) => e.remove());
    $$('.is-invalid', form).forEach((e) => e.classList.remove('is-invalid'));
    $$('[aria-invalid]', form).forEach((e) => { e.removeAttribute('aria-invalid'); e.removeAttribute('aria-describedby'); });
  };

  /* Show / hide both password fields */
  $$('[data-reveal]', form).forEach((btn) => btn.addEventListener('click', (e) => {
    e.preventDefault();
    const show = btn.getAttribute('aria-pressed') !== 'true';
    $$('input[type=password], input[data-pw]', form).forEach((i) => { i.dataset.pw = '1'; i.type = show ? 'text' : 'password'; });
    btn.setAttribute('aria-pressed', String(show));
    btn.setAttribute('aria-label', show ? 'Hide passwords' : 'Show passwords');
    btn.innerHTML = BFC.icon(show ? 'eye-off' : 'eye');
  }));

  /* Prefill from the signed-in member's account (event registration) */
  const saved = store.get();
  if (flow !== 'membership' && saved) {
    $('#f-name').value = saved.name; $('#f-email').value = saved.email;
    if (flow === 'event' && saved.diet) $('#f-diet').value = saved.diet;
    if (flow === 'event' && !saved.exec && !(signupIdEarly && BFC.signups.has(signupIdEarly))) {
      const n = document.createElement('p');
      n.className = 'note note--saved';
      n.id = 'prefill-note';
      n.innerHTML = `${BFC.icon('circle-check')}<span>We filled this in from your membership. Change anything that’s different for this event.</span>`;
      $('[data-step="1"] .form', form).before(n);
    }
  }

  /* Typing in a field clears its message; for the passwords, fixing one clears the "don't match" on the other. */
  form.addEventListener('input', (e) => {
    if (!e.target.matches('input, textarea')) return;
    dropErr(e.target);
    if (e.target.id === 'f-password' && $('#f-password2')) dropErr($('#f-password2'));
  });
  $$('label.input', form).forEach((l) => l.addEventListener('click', () => { const i = $('input, textarea', l); if (i) i.focus(); }));

  /* Card input formatting */
  const num = $('#p-number');
  if (num) num.addEventListener('input', () => { num.value = num.value.replace(/\D/g, '').slice(0, 19).replace(/(.{4})/g, '$1 ').trim(); });
  const exp = $('#p-exp');
  if (exp) exp.addEventListener('input', () => {
    const d = exp.value.replace(/\D/g, '').slice(0, 4);
    exp.value = d.length > 2 ? d.slice(0, 2) + ' / ' + d.slice(2) : d;
  });
  const cvc = $('#p-cvc');
  if (cvc) cvc.addEventListener('input', () => { cvc.value = cvc.value.replace(/\D/g, '').slice(0, 4); });

  /* Payment method chips */
  $$('[data-method]', form).forEach((c) => c.addEventListener('click', () => {
    method = c.dataset.method;
    $$('[data-method]', form).forEach((o) => o.setAttribute('aria-pressed', String(o === c)));
    $('#card-fields').hidden = method === 'apple';
    dropErr($('.chip-group', form));
  }));

  /* Members: pre-select the payment method they joined with. Card details are never saved (only the
     last four digits, as a reminder of which card they used), so the card itself is entered each time. */
  if (flow === 'event' && paid && saved && saved.payment) {
    const pm = saved.payment;
    const chip = $(`[data-method="${pm.method}"]`, form);
    if (chip) chip.click();
    const n = document.createElement('p');
    n.className = 'note note--saved';
    n.id = 'pay-saved-note';
    n.innerHTML = `${BFC.icon('circle-check')}<span>${pm.method === 'card' ? `You paid your membership with the card ending in ${BFC.esc(pm.last4 || '')}. For your security, card details aren’t saved, so enter your card to pay.` : 'Apple Pay is selected, as you used it for your membership. You can choose a card instead.'}</span>`;
    $('[data-step="2"] .form', form).prepend(n);
  }

  function validate() {
    clearErr();
    const errors = [];
    const need = (el, ok, html) => { if (!ok) errors.push([el, html]); return ok; };
    if (step === 1) {
      const name = $('#f-name'), email = $('#f-email');
      need(name, name.value.trim(), 'Enter your full name.');
      const e = email.value.trim();
      if (need(email, e, 'Enter your UCalgary email.')
        && need(email, /^[^\s@]+@([a-z0-9-]+\.)*ucalgary\.ca$/i.test(e), 'Use your @ucalgary.ca student email.')
        && flow === 'membership') need(email, !BFC.emailTaken(e), 'An account with this email already exists. <a href="login.html?signin">Sign in instead</a>.');
      if (flow === 'membership') {
        const pw = $('#f-password'), pw2 = $('#f-password2');
        if (need(pw, pw.value, 'Create a password.')) need(pw, pw.value.length >= 8, `Use at least 8 characters (you have ${pw.value.length}).`);
        if (need(pw2, pw2.value, 'Type your password again.') && pw.value) need(pw2, pw.value === pw2.value, 'Passwords don’t match. Type the same password in both fields.');
      }
      if (flow === 'apply') need($('#f-avail'), $('#f-avail').value.trim(), 'Enter your weekly availability.');
    }
    if (step === 2 && !free) {
      need($('.chip-group', form), method, 'Choose a payment method.');
      if (method === 'card') {
        const digits = num.value.replace(/\s/g, '');
        const m = /^(\d{2}) \/ (\d{2})$/.exec(exp.value);
        const now = new Date();
        const expOk = m && +m[1] >= 1 && +m[1] <= 12 && (2000 + +m[2]) * 12 + +m[1] >= now.getFullYear() * 12 + now.getMonth() + 1;
        need($('#p-name'), $('#p-name').value.trim(), 'Enter the name on your card.');
        if (need(num, digits, 'Enter your card number.')) need(num, digits.length >= 13, 'This card number is too short.');
        if (need(exp, exp.value.trim(), 'Enter the expiry date.')) need(exp, expOk, m ? 'This card has expired or the month isn’t valid.' : 'Use the format MM / YY.');
        if (need(cvc, cvc.value, 'Enter the security code.')) need(cvc, /^\d{3,4}$/.test(cvc.value), 'Use the 3 or 4 digits on your card.');
      }
    }
    return report(errors);
  }

  function goto(n) {
    step = n;
    panels.forEach((p) => { p.hidden = p.dataset.step !== String(n); });
    if (twoStep) {
      const details = flow === 'membership' ? 'Member details' : 'Registration details';
      $('#step-label').textContent = n === 1 ? `Step 1 of 2 · ${details}` : 'Step 2 of 2 · Payment';
      $('#progress-bar').style.width = n === 1 ? '51.75%' : '100%';
      $('#progress-bar').parentElement.setAttribute('aria-valuenow', String(n));
      $('#nav-next').textContent = n === 1 ? 'Next: Payment' : free ? 'Nothing to pay for this event.' : 'Your card is only charged once you pay.';
      $('#btn-next span').textContent = n === 1 ? 'Continue' : free ? 'Register for free' : 'Pay ' + FEE;
    }
    clearErr();
    body.scrollTop = 0;
  }

  function finish() {
    const name = val('#f-name'), email = val('#f-email'), diet = $('#f-diet') ? val('#f-diet') : '';
    if (flow === 'membership') {
      const payment = method === 'apple' ? { method: 'apple' }
        : { method: 'card', last4: num.value.replace(/\s/g, '').slice(-4) }; /* card details are never saved */
      BFC.signUp({ name, email, password: $('#f-password').value, diet, payment, joinedAt: Date.now() });
      BFC.notify({ icon: 'users', title: 'Welcome to the club, ' + firstName(name) + '!', text: 'Your Baking for a Cause membership is active.', href: 'profile.html' });
      if (guestNote) guestNote.hidden = true;
    }
    const payEl = $('#s-pay');
    if (payEl) payEl.textContent = paid ? (method === 'apple' ? 'Apple Pay' : 'Card ending in ' + num.value.replace(/\s/g, '').slice(-4)) : memberPerk ? 'Free for club members' : 'Free event';
    const amountRow = $('#s-amount-row');
    if (amountRow) amountRow.hidden = !paid;
    $('#s-first').textContent = firstName(name);
    $('#s-name').textContent = name;
    $('#s-email').textContent = email;
    const inline = $('#s-email-inline'); if (inline) inline.textContent = email;
    if ($('#s-diet')) $('#s-diet').textContent = diet || 'None provided';
    if (flow !== 'membership') {
      BFC.signups.add(signupId || flow); /* also adds a notification; guests see the device-storage note on the success screen */
    }
    if (flow === 'apply') {
      $('#s-avail').textContent = val('#f-avail');
      $('#s-exp').textContent = val('#f-exp') || 'None provided';
    }
    $('.flow-intro', form).hidden = true;
    errNote.hidden = true;
    panels.forEach((p) => { p.hidden = p.dataset.step !== 'done'; });
    $('#form-nav').hidden = true;
    body.scrollTop = 0;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validate()) return;
    if (twoStep && step === 1) return goto(2);
    finish();
  });
  /* Event registration: details, then payment (which just confirms "free" when there's nothing to pay). */
  if (flow === 'event') { $('#fee-note').hidden = false; goto(1); }
  const back = $('#btn-back');
  if (back) back.addEventListener('click', () => { if (step === 1) { const exit = $('.exit-action'); location.href = exit ? exit.href : 'registration.html'; } else goto(step - 1); });
})();
