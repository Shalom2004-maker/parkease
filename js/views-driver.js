/* Driver screens: search with live map, reservations, booking flow. */
window.PE = window.PE || {};

(function () {
  const U = PE.U;
  const DB = PE.DB;
  const Driver = {};

  Driver.filters = null;

  function defaultFilters() {
    return { q: '', date: U.today(), from: '09:00', to: '12:00', max: 80, features: [] };
  }

  function windowError(f) {
    if (!f.date) return 'Choose a date.';
    if (f.date < U.today()) return 'Choose today or a later date.';
    if (U.mins(f.from) >= U.mins(f.to)) return 'The "Until" time must be later than the "From" time.';
    if (U.hours(f.from, f.to) < 0.5) return 'Book at least 30 minutes.';
    return '';
  }

  Driver.search = function (page) {
    const f = Driver.filters || (Driver.filters = defaultFilters());
    if (f.date < U.today()) f.date = U.today();

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Driver dashboard</p><h1>Find parking</h1>' +
          '<p class="sub">Pick a time, scan the coast and reserve a bay. Availability updates as you change the filters.</p></div>' +
        '<div class="head-actions"><a class="btn ghost small" href="#/reservations">' + U.icon('calendar', 16) + ' My reservations</a></div>' +
      '</div>' +

      '<form class="filters card" id="filters" novalidate>' +
        '<div class="filter-row">' +
          '<div class="field grow"><label for="f-q">Where</label>' +
            '<div class="input-wrap">' + U.icon('search', 17) +
              '<input id="f-q" type="search" placeholder="Sea Point, Camps Bay, Waterfront…" value="' + U.esc(f.q) + '" />' +
            '</div></div>' +
          '<div class="field"><label for="f-date">Date</label><input id="f-date" type="date" min="' + U.today() + '" value="' + U.esc(f.date) + '" /></div>' +
          '<div class="field"><label for="f-from">From</label><input id="f-from" type="time" value="' + U.esc(f.from) + '" /></div>' +
          '<div class="field"><label for="f-to">Until</label><input id="f-to" type="time" value="' + U.esc(f.to) + '" /></div>' +
          '<div class="field small-field"><label for="f-max">Max R/hour</label><input id="f-max" type="number" min="0" step="5" value="' + f.max + '" /></div>' +
        '</div>' +
        '<div class="chip-row" id="chips">' +
          DB.FEATURES.map(feature =>
            '<button class="chip' + (f.features.includes(feature) ? ' is-on' : '') + '" type="button" data-feature="' + U.esc(feature) + '" aria-pressed="' + f.features.includes(feature) + '">' +
              U.featureIcon(feature) + ' ' + U.esc(feature) +
            '</button>'
          ).join('') +
        '</div>' +
        '<p class="filter-error" id="filter-error" hidden></p>' +
      '</form>' +

      '<div class="search-body">' +
        '<section class="results-col">' +
          '<div class="results-head"><p id="result-count"></p><span class="muted small" id="result-window"></span></div>' +
          '<div class="result-list" id="result-list"></div>' +
        '</section>' +
        '<aside class="map-col">' +
          '<div class="map-card card">' +
            '<div id="search-map" class="map"></div>' +
            '<div class="map-legend">' +
              '<span><i class="dot free"></i> Bays free</span>' +
              '<span><i class="dot full"></i> Fully booked</span>' +
              '<span class="muted">Tap a price pin to reserve</span>' +
            '</div>' +
          '</div>' +
        '</aside>' +
      '</div>';

    const form = page.querySelector('#filters');
    const listEl = page.querySelector('#result-list');
    const countEl = page.querySelector('#result-count');
    const windowEl = page.querySelector('#result-window');
    const errorEl = page.querySelector('#filter-error');

    PE.Map.create(page.querySelector('#search-map'), { center: [-33.935, 18.425], zoom: 11 });

    function sync() {
      f.q = form.querySelector('#f-q').value;
      f.date = form.querySelector('#f-date').value || U.today();
      f.from = form.querySelector('#f-from').value || '09:00';
      f.to = form.querySelector('#f-to').value || '12:00';
      f.max = Number(form.querySelector('#f-max').value) || 0;
      update();
    }

    function matches(space) {
      const q = f.q.trim().toLowerCase();
      if (q && !(space.name + ' ' + space.address + ' ' + space.area).toLowerCase().includes(q)) return false;
      if (f.max > 0 && space.pricePerHour > f.max) return false;
      if (f.features.length && !f.features.every(x => space.features.includes(x))) return false;
      return true;
    }

    function update() {
      const err = windowError(f);
      errorEl.hidden = !err;
      errorEl.textContent = err;

      const items = err ? [] : DB.spaces()
        .filter(s => s.status === 'active' && matches(s))
        .map(s => ({ space: s, free: DB.availableFor(s, f.date, f.from, f.to) }))
        .sort((a, b) => (b.free > 0) - (a.free > 0) || a.space.pricePerHour - b.space.pricePerHour);

      const open = items.filter(i => i.free > 0).length;
      countEl.innerHTML = '<strong>' + open + '</strong> of ' + items.length + ' parking lots free for your time';
      windowEl.textContent = err ? '' : U.fmtDate(f.date) + ' · ' + f.from + '–' + f.to;

      if (!items.length) {
        listEl.innerHTML = '<div class="empty-state"><span class="empty-icon">' + U.icon('search', 26) + '</span>' +
          '<h3>' + (err ? 'Check your time window' : 'No lots match those filters') + '</h3>' +
          '<p>' + (err ? U.esc(err) : 'Try a wider area, a later time or a higher maximum price.') + '</p>' +
          (err ? '' : '<button class="btn ghost small" type="button" id="clear-filters">Clear filters</button>') + '</div>';
        const clear = listEl.querySelector('#clear-filters');
        if (clear) clear.addEventListener('click', () => {
          Driver.filters = defaultFilters();
          Driver.search(page);
        });
      } else {
        listEl.innerHTML = items.map((item, i) => card(item, i)).join('');
      }

      PE.Map.showSpaces(items, {
        onSelect: id => {
          const el = listEl.querySelector('[data-id="' + id + '"]');
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            el.classList.add('is-active');
            setTimeout(() => el.classList.remove('is-active'), 1600);
          }
        }
      });
    }

    function card(item, index) {
      const s = item.space;
      const free = item.free;
      const pos = (8 + (index * 19) % 76) + '% ' + (18 + (index * 13) % 60) + '%';
      const thumb = "background-image:linear-gradient(180deg,rgba(6,45,63,0) 35%,rgba(6,45,63,.55)),url('assets/coast.jpg');background-position:" + pos + ';';
      return '<article class="space-card' + (free === 0 ? ' is-full' : '') + '" data-id="' + s.id + '">' +
        '<div class="space-thumb" style="' + thumb + '">' +
          '<span class="thumb-price">' + U.money(s.pricePerHour) + '<small>/hr</small></span>' +
          (free === 0 ? '<span class="thumb-badge">Fully booked</span>' : '') +
        '</div>' +
        '<div class="space-body">' +
          '<div class="space-title">' +
            '<div><h3>' + U.esc(s.name) + '</h3><p class="muted small">' + U.esc(s.address) + '</p></div>' +
            '<span class="rating">★ ' + (s.rating ? s.rating.toFixed(1) : 'New') + '</span>' +
          '</div>' +
          '<div class="tag-row">' + s.features.slice(0, 4).map(x => '<span class="tag">' + U.featureIcon(x) + ' ' + U.esc(x) + '</span>').join('') + '</div>' +
          '<div class="space-foot">' +
            '<div class="avail' + (free === 0 ? ' none' : '') + '"><strong>' + free + ' of ' + s.capacity + '</strong><span>bays free</span></div>' +
            '<div class="space-actions">' +
              '<button class="btn ghost small" type="button" data-focus="' + s.id + '">Map</button>' +
              '<button class="btn primary small" type="button" data-reserve="' + s.id + '"' + (free === 0 ? ' disabled' : '') + '>Reserve</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</article>';
    }

    form.addEventListener('submit', e => e.preventDefault());
    form.addEventListener('input', sync);
    form.addEventListener('change', sync);

    page.querySelector('#chips').addEventListener('click', e => {
      const chip = e.target.closest('[data-feature]');
      if (!chip) return;
      const feature = chip.getAttribute('data-feature');
      const at = f.features.indexOf(feature);
      if (at > -1) f.features.splice(at, 1); else f.features.push(feature);
      chip.classList.toggle('is-on', at === -1);
      chip.setAttribute('aria-pressed', String(at === -1));
      update();
    });

    page.addEventListener('click', e => {
      const focus = e.target.closest('[data-focus]');
      if (focus) { PE.Map.focus(focus.getAttribute('data-focus')); return; }
      const reserve = e.target.closest('[data-reserve]');
      if (reserve && !reserve.disabled) {
        Driver.openReserve(reserve.getAttribute('data-reserve'), { date: f.date, from: f.from, to: f.to });
      }
    });

    update();
  };

  Driver.openReserve = function (spaceId, prefill) {
    const space = DB.space(spaceId);
    const user = PE.App.user;
    if (!space || !user) return;
    const p = Object.assign({ date: U.today(), from: '09:00', to: '11:00' }, prefill || {});
    if (p.date < U.today()) p.date = U.today();

    const thumb = "background-image:linear-gradient(180deg,rgba(6,45,63,0),rgba(6,45,63,.5)),url('assets/coast.jpg');background-position:35% 45%;";

    U.modal({
      eyebrow: 'New reservation',
      title: space.name,
      wide: true,
      body:
        '<div class="reserve-layout">' +
          '<div class="reserve-side">' +
            '<div class="reserve-thumb" style="' + thumb + '"></div>' +
            '<p class="muted small">' + U.icon('pin', 14) + ' ' + U.esc(space.address) + '</p>' +
            '<div class="reserve-facts">' +
              '<div><span>Rate</span><strong>' + U.money(space.pricePerHour) + ' / hour</strong></div>' +
              '<div><span>Bays</span><strong>' + space.capacity + ' total</strong></div>' +
              '<div><span>Free now</span><strong id="q-free">–</strong></div>' +
            '</div>' +
            '<div class="tag-row">' + space.features.map(x => '<span class="tag">' + U.featureIcon(x) + ' ' + U.esc(x) + '</span>').join('') + '</div>' +
          '</div>' +
          '<form class="form reserve-form" id="res-form" novalidate>' +
            '<div class="form-grid three">' +
              '<div class="field" data-field="date"><label for="r-date">Date</label><input id="r-date" name="date" type="date" min="' + U.today() + '" value="' + U.esc(p.date) + '" /><p class="field-error"></p></div>' +
              '<div class="field" data-field="start"><label for="r-start">From</label><input id="r-start" name="start" type="time" value="' + U.esc(p.from) + '" /><p class="field-error"></p></div>' +
              '<div class="field" data-field="end"><label for="r-end">Until</label><input id="r-end" name="end" type="time" value="' + U.esc(p.to) + '" /><p class="field-error"></p></div>' +
            '</div>' +
            '<div class="field" data-field="plate"><label for="r-plate">Vehicle plate</label><input id="r-plate" name="plate" value="' + U.esc(user.plate || '') + '" placeholder="CA 418 902" /><p class="field-error"></p></div>' +
            '<div class="field"><label>Driver</label><input value="' + U.esc(user.name) + '" disabled /></div>' +
            '<div class="quote">' +
              '<div><span>Duration</span><strong id="q-dur">–</strong></div>' +
              '<div><span>Rate</span><strong>' + U.money(space.pricePerHour) + ' / hr</strong></div>' +
              '<div class="quote-total"><span>Total</span><strong id="q-total">–</strong></div>' +
            '</div>' +
            '<p class="notice">Demo checkout. No card is charged — the booking shows “pay on arrival”.</p>' +
            '<p class="form-error" role="alert"></p>' +
            '<div class="modal-actions">' +
              '<button class="btn ghost" type="button" data-close>Cancel</button>' +
              '<button class="btn primary" type="submit" id="r-submit">Confirm reservation</button>' +
            '</div>' +
          '</form>' +
        '</div>',
      onMount: function (body, close) {
        const form = body.querySelector('#res-form');
        const freeEl = body.querySelector('#q-free');
        const durEl = body.querySelector('#q-dur');
        const totalEl = body.querySelector('#q-total');
        const submit = body.querySelector('#r-submit');

        function quote() {
          const date = form.date.value;
          const start = form.start.value;
          const end = form.end.value;
          if (!date || !start || !end) return;
          const hrs = U.hours(start, end);
          const free = DB.availableFor(space, date, start, end);
          durEl.textContent = U.duration(start, end);
          totalEl.textContent = U.money(U.priceFor(space.pricePerHour, start, end));
          freeEl.innerHTML = free > 0
            ? '<span class="ok-text">' + free + ' free</span>'
            : '<span class="bad-text">Fully booked</span>';
          submit.disabled = free < 1 || hrs < 0.5;
        }

        form.addEventListener('input', quote);
        form.addEventListener('change', quote);
        quote();

        form.addEventListener('submit', e => {
          e.preventDefault();
          U.clearErrors(form);
          const date = form.date.value;
          const start = form.start.value;
          const end = form.end.value;
          const plate = form.plate.value.trim().toUpperCase();
          let bad = false;

          if (!date || date < U.today()) { U.setFieldError(form, 'date', 'Choose today or a later date.'); bad = true; }
          if (!start) { U.setFieldError(form, 'start', 'Choose a start time.'); bad = true; }
          if (!end) { U.setFieldError(form, 'end', 'Choose an end time.'); bad = true; }
          if (start && end && U.mins(end) <= U.mins(start)) { U.setFieldError(form, 'end', 'The end time must be after the start time.'); bad = true; }
          else if (start && end && U.hours(start, end) < 0.5) { U.setFieldError(form, 'end', 'Book at least 30 minutes.'); bad = true; }
          else if (start && end && U.hours(start, end) > 12) { U.setFieldError(form, 'end', 'Book at most 12 hours.'); bad = true; }
          if (!U.isPlate(plate)) { U.setFieldError(form, 'plate', 'Enter a plate such as CA 418 902.'); bad = true; }
          if (bad) return;

          try {
            DB.addReservation({
              spaceId: space.id,
              driverId: user.id,
              driverName: user.name,
              plate,
              date, start, end,
              total: U.priceFor(space.pricePerHour, start, end)
            });
            U.toast('Reserved ' + U.relativeDay(date) + ', ' + start + '–' + end + '.');
            close();
            PE.App.go('/reservations');
          } catch (err) {
            U.formError(form, err.message);
          }
        });
      }
    });
  };

  Driver.reservations = function (page) {
    const user = PE.App.user;
    const all = DB.reservationsForDriver(user.id);
    const tab = Driver._tab || (Driver._tab = 'upcoming');
    const today = U.today();

    const upcoming = all.filter(r => r.status === 'confirmed' && r.date >= today)
      .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const past = all.filter(r => r.status === 'completed' || (r.status === 'confirmed' && r.date < today))
      .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
    const cancelled = all.filter(r => r.status === 'cancelled')
      .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));

    const groups = { upcoming, past, cancelled };
    const rows = groups[tab];
    const spent = all.filter(r => r.status !== 'cancelled').reduce((n, r) => n + r.total, 0);
    const next = upcoming[0];

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Driver dashboard</p><h1>My reservations</h1>' +
          '<p class="sub">Every bay you have held along the coast, past and planned.</p></div>' +
        '<div class="head-actions"><a class="btn primary small" href="#/search">' + U.icon('plus', 16) + ' New reservation</a></div>' +
      '</div>' +

      '<div class="stat-row">' +
        '<div class="stat card"><span>Upcoming</span><strong>' + upcoming.length + '</strong><small>' + (next ? 'Next ' + U.relativeDay(next.date).toLowerCase() : 'Nothing booked yet') + '</small></div>' +
        '<div class="stat card"><span>Completed</span><strong>' + past.length + '</strong><small>Trips parked</small></div>' +
        '<div class="stat card"><span>Total value</span><strong>' + U.money(spent) + '</strong><small>Pay on arrival</small></div>' +
      '</div>' +

      '<div class="tabs" role="tablist">' +
        ['upcoming', 'past', 'cancelled'].map(key =>
          '<button class="tab' + (tab === key ? ' is-on' : '') + '" role="tab" aria-selected="' + (tab === key) + '" data-tab="' + key + '" type="button">' +
            ({ upcoming: 'Upcoming', past: 'Past', cancelled: 'Cancelled' })[key] +
            ' <span class="tab-count">' + groups[key].length + '</span>' +
          '</button>'
        ).join('') +
      '</div>' +

      '<div class="res-list" id="res-list">' +
        (rows.length ? rows.map(r => resCard(r, tab)).join('') :
          '<div class="empty-state card"><span class="empty-icon">' + U.icon('calendar', 26) + '</span>' +
            '<h3>' + (tab === 'upcoming' ? 'No upcoming bookings' : tab === 'past' ? 'No completed trips yet' : 'Nothing cancelled') + '</h3>' +
            '<p>' + (tab === 'upcoming' ? 'Search the coast and reserve a bay in a few clicks.' : 'Your history will appear here.') + '</p>' +
            (tab === 'upcoming' ? '<a class="btn primary small" href="#/search">Find parking</a>' : '') +
          '</div>') +
      '</div>';

    function resCard(r, group) {
      const space = DB.space(r.spaceId);
      return '<article class="res-card card" data-res="' + r.id + '">' +
        '<div class="res-top">' +
          '<div class="res-title">' +
            U.statusPill(r.status === 'confirmed' && r.date < U.today() ? 'completed' : r.status) +
            '<h3>' + U.esc(space ? space.name : 'Listing removed') + '</h3>' +
            '<p class="muted small">' + U.esc(space ? space.address : '') + '</p>' +
          '</div>' +
          '<div class="res-total"><strong>' + U.money(r.total) + '</strong><span>pay on arrival</span></div>' +
        '</div>' +
        '<div class="res-meta">' +
          '<span>' + U.icon('calendar', 15) + ' ' + U.fmtDateLong(r.date) + '</span>' +
          '<span>' + U.icon('clock', 15) + ' ' + r.start + '–' + r.end + ' · ' + U.duration(r.start, r.end) + '</span>' +
          '<span>' + U.icon('car', 15) + ' ' + U.esc(r.plate) + '</span>' +
        '</div>' +
        '<div class="res-actions">' +
          (group === 'upcoming'
            ? '<button class="btn ghost small" type="button" data-cancel="' + r.id + '">Cancel booking</button>' +
              '<a class="btn primary small" href="#/search">Book again</a>'
            : '<a class="btn ghost small" href="#/search">Book this lot again</a>') +
        '</div>' +
      '</article>';
    }

    page.querySelectorAll('[data-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        Driver._tab = btn.getAttribute('data-tab');
        Driver.reservations(page);
      });
    });

    page.querySelector('#res-list').addEventListener('click', async e => {
      const btn = e.target.closest('[data-cancel]');
      if (!btn) return;
      const res = DB.reservation(btn.getAttribute('data-cancel'));
      if (!res) return;
      const space = DB.space(res.spaceId);
      const yes = await U.confirm(
        'Cancel your bay at ' + (space ? space.name : 'this lot') + ' on ' + U.fmtDateLong(res.date) + ' (' + res.start + '–' + res.end + ')? The bay goes back on sale.',
        { title: 'Cancel reservation', confirmLabel: 'Cancel anyway', danger: true }
      );
      if (!yes) return;
      try {
        DB.cancelReservation(res.id);
        U.toast('Reservation cancelled. The bay is free again.');
        Driver.reservations(page);
      } catch (err) {
        U.toast(err.message, 'bad');
      }
    });
  };

  PE.Driver = Driver;
})();
