/* Owner screens: listings, availability controls, reservations. */
window.PE = window.PE || {};

(function () {
  const U = PE.U;
  const DB = PE.DB;
  const Owner = {};

  Owner.selectedSpace = null;

  function ownerSpaces() {
    return DB.spaces().filter(s => s.ownerId === PE.App.user.id);
  }

  function upcomingFor(spaceId) {
    const today = U.today();
    return DB.reservations().filter(r => r.spaceId === spaceId && r.status === 'confirmed' && r.date >= today);
  }

  Owner.spaces = function (page) {
    const spaces = ownerSpaces();
    const all = DB.reservationsForOwner(PE.App.user.id);
    const today = U.today();
    const upcoming = all.filter(r => r.status === 'confirmed' && r.date >= today);
    const revenue = all.filter(r => r.status !== 'cancelled').reduce((n, r) => n + r.total, 0);

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Owner dashboard</p><h1>My parking spaces</h1>' +
          '<p class="sub">Register a lot, set its rate and keep the availability honest.</p></div>' +
        '<div class="head-actions"><button class="btn primary small" type="button" id="add-space">' + U.icon('plus', 16) + ' Add parking space</button></div>' +
      '</div>' +

      '<div class="stat-row">' +
        '<div class="stat card"><span>Listings</span><strong>' + spaces.length + '</strong><small>' + spaces.filter(s => s.status === 'active').length + ' live</small></div>' +
        '<div class="stat card"><span>Upcoming bookings</span><strong>' + upcoming.length + '</strong><small>' + (upcoming[0] ? 'Next ' + U.relativeDay(upcoming[0].date).toLowerCase() : 'No bookings yet') + '</small></div>' +
        '<div class="stat card"><span>Total booking value</span><strong>' + U.money(revenue) + '</strong><small>Excludes cancelled</small></div>' +
      '</div>' +

      (spaces.length
        ? '<div class="owner-grid">' + spaces.map(spaceCard).join('') + '</div>'
        : '<div class="empty-state card"><span class="empty-icon">' + U.icon('pin', 26) + '</span>' +
            '<h3>No parking spaces yet</h3><p>Add your first lot to start taking reservations.</p>' +
            '<button class="btn primary small" type="button" data-add>Add parking space</button></div>');

    function spaceCard(s, i) {
      const bookings = upcomingFor(s.id);
      const value = bookings.reduce((n, r) => n + r.total, 0);
      const pos = (10 + (i * 23) % 70) + '% ' + (20 + (i * 17) % 55) + '%';
      const thumb = "background-image:linear-gradient(180deg,rgba(6,45,63,.1),rgba(6,45,63,.6)),url('assets/coast.jpg');background-position:" + pos + ';';
      return '<article class="owner-space card">' +
        '<div class="owner-thumb" style="' + thumb + '">' +
          U.statusPill(s.status) +
          '<span class="thumb-price">' + U.money(s.pricePerHour) + '<small>/hr</small></span>' +
        '</div>' +
        '<div class="owner-space-body">' +
          '<div class="space-title"><div><h3>' + U.esc(s.name) + '</h3><p class="muted small">' + U.esc(s.area || '') + ' · ' + U.esc(s.address) + '</p></div>' +
            '<span class="rating">★ ' + (s.rating ? s.rating.toFixed(1) : 'New') + '</span></div>' +
          '<div class="owner-metrics">' +
            '<div><strong>' + s.capacity + '</strong><span>bays</span></div>' +
            '<div><strong>' + bookings.length + '</strong><span>upcoming</span></div>' +
            '<div><strong>' + U.money(value) + '</strong><span>booked value</span></div>' +
          '</div>' +
          '<div class="owner-actions">' +
            '<button class="btn ghost small" type="button" data-edit="' + s.id + '">Edit details</button>' +
            '<button class="btn ghost small" type="button" data-availability="' + s.id + '">Availability</button>' +
            (s.status === 'suspended'
              ? '<span class="muted small">Suspended by admin</span>'
              : '<button class="btn ghost small" type="button" data-toggle="' + s.id + '">' + (s.status === 'active' ? 'Pause' : 'Activate') + '</button>') +
            '<button class="btn ghost small danger-text" type="button" data-delete="' + s.id + '">Delete</button>' +
          '</div>' +
        '</div>' +
      '</article>';
    }

    page.querySelector('#add-space').addEventListener('click', () => Owner.spaceForm(null));
    U.bind(page, 'click', Owner.spaces, async e => {
      const add = e.target.closest('[data-add]');
      if (add) { Owner.spaceForm(null); return; }

      const edit = e.target.closest('[data-edit]');
      if (edit) { Owner.spaceForm(edit.getAttribute('data-edit')); return; }

      const avail = e.target.closest('[data-availability]');
      if (avail) {
        Owner.selectedSpace = avail.getAttribute('data-availability');
        PE.App.go('/owner/availability');
        return;
      }

      const toggle = e.target.closest('[data-toggle]');
      if (toggle) {
        const space = DB.space(toggle.getAttribute('data-toggle'));
        if (!space) return;
        const next = space.status === 'active' ? 'paused' : 'active';
        try {
          DB.updateSpace(space.id, { status: next });
          U.toast(next === 'active' ? 'Listing is live again.' : 'Listing paused — it is hidden from drivers.');
          Owner.spaces(page);
        } catch (err) { U.toast(err.message, 'bad'); }
        return;
      }

      const del = e.target.closest('[data-delete]');
      if (del) {
        const space = DB.space(del.getAttribute('data-delete'));
        if (!space) return;
        const booked = upcomingFor(space.id).length;
        const yes = await U.confirm(
          'Delete “' + space.name + '”?' + (booked ? ' ' + booked + ' upcoming booking(s) will be cancelled.' : ' This cannot be undone.'),
          { title: 'Delete listing', confirmLabel: 'Delete listing', danger: true }
        );
        if (!yes) return;
        DB.deleteSpace(space.id);
        U.toast('Listing deleted.');
        Owner.spaces(page);
      }
    });
  };

  Owner.spaceForm = function (spaceId) {
    const existing = spaceId ? DB.space(spaceId) : null;
    const isEdit = !!existing;
    const s = existing || { name: '', area: '', address: '', lat: -33.925, lng: 18.424, pricePerHour: 30, capacity: 10, description: '', features: [] };

    U.modal({
      eyebrow: isEdit ? 'Edit listing' : 'New listing',
      title: isEdit ? 'Edit ' + s.name : 'Register a parking space',
      wide: true,
      body:
        '<form class="form" id="space-form" novalidate>' +
          '<div class="form-grid two">' +
            '<div class="field" data-field="name"><label for="sp-name">Listing name</label><input id="sp-name" name="name" value="' + U.esc(s.name) + '" placeholder="Sea Point Promenade Deck" /><p class="field-error"></p></div>' +
            '<div class="field" data-field="area"><label for="sp-area">Area</label><input id="sp-area" name="area" value="' + U.esc(s.area) + '" placeholder="Sea Point" /><p class="field-error"></p></div>' +
          '</div>' +
          '<div class="field" data-field="address"><label for="sp-address">Street address</label><input id="sp-address" name="address" value="' + U.esc(s.address) + '" placeholder="Beach Road, Sea Point" /><p class="field-error"></p></div>' +
          '<div class="form-grid three">' +
            '<div class="field" data-field="price"><label for="sp-price">Price per hour (R)</label><input id="sp-price" name="price" type="number" min="5" max="2000" step="1" value="' + s.pricePerHour + '" /><p class="field-error"></p></div>' +
            '<div class="field" data-field="capacity"><label for="sp-capacity">Number of bays</label><input id="sp-capacity" name="capacity" type="number" min="1" max="200" step="1" value="' + s.capacity + '" /><p class="field-error"></p></div>' +
            '<div class="field" data-field="lat"><label for="sp-lat">Latitude</label><input id="sp-lat" name="lat" type="number" step="0.0001" value="' + s.lat + '" /><p class="field-error"></p></div>' +
          '</div>' +
          '<div class="form-grid two">' +
            '<div class="field" data-field="lng"><label for="sp-lng">Longitude</label><input id="sp-lng" name="lng" type="number" step="0.0001" value="' + s.lng + '" /><p class="field-error"></p></div>' +
            '<div class="field"><label>Pin the exact spot</label><p class="hint">Click the map or drag the pin. Coordinates fill in for you.</p></div>' +
          '</div>' +
          '<div id="pick-map" class="map pick"></div>' +
          '<div class="field"><label for="sp-desc">Description</label><textarea id="sp-desc" name="description" rows="3" maxlength="240" placeholder="Shaded bays a minute from the beach…">' + U.esc(s.description) + '</textarea><p class="field-error"></p></div>' +
          '<div class="field"><label>Features</label><div class="check-grid">' +
            DB.FEATURES.map(feature =>
              '<label class="check"><input type="checkbox" name="features" value="' + U.esc(feature) + '"' + (s.features.includes(feature) ? ' checked' : '') + ' /> <span>' + U.featureIcon(feature) + ' ' + U.esc(feature) + '</span></label>'
            ).join('') +
          '</div></div>' +
          '<p class="form-error" role="alert"></p>' +
          '<div class="modal-actions">' +
            '<button class="btn ghost" type="button" data-close>Cancel</button>' +
            '<button class="btn primary" type="submit">' + (isEdit ? 'Save changes' : 'Register space') + '</button>' +
          '</div>' +
        '</form>',
      onMount: function (body, close) {
        const form = body.querySelector('#space-form');
        PE.Map.picker(body.querySelector('#pick-map'), s.lat, s.lng, (lat, lng) => {
          form.lat.value = lat.toFixed(5);
          form.lng.value = lng.toFixed(5);
        });

        form.addEventListener('submit', e => {
          e.preventDefault();
          U.clearErrors(form);
          const data = {
            name: form.name.value.trim(),
            area: form.area.value.trim(),
            address: form.address.value.trim(),
            pricePerHour: Number(form.price.value),
            capacity: Number(form.capacity.value),
            lat: Number(form.lat.value),
            lng: Number(form.lng.value),
            description: form.description.value.trim(),
            features: Array.from(form.querySelectorAll('input[name="features"]:checked')).map(i => i.value)
          };
          let bad = false;
          if (data.name.length < 3) { U.setFieldError(form, 'name', 'Give the listing a name of at least 3 characters.'); bad = true; }
          if (!data.area) { U.setFieldError(form, 'area', 'Enter the suburb or area.'); bad = true; }
          if (data.address.length < 5) { U.setFieldError(form, 'address', 'Enter a street address.'); bad = true; }
          if (!(data.pricePerHour >= 5 && data.pricePerHour <= 2000)) { U.setFieldError(form, 'price', 'Use a rate between R 5 and R 2,000 per hour.'); bad = true; }
          if (!(Number.isInteger(data.capacity) && data.capacity >= 1 && data.capacity <= 200)) { U.setFieldError(form, 'capacity', 'Use a whole number between 1 and 200.'); bad = true; }
          if (!(data.lat >= -90 && data.lat <= 90)) { U.setFieldError(form, 'lat', 'Latitude must be between -90 and 90.'); bad = true; }
          if (!(data.lng >= -180 && data.lng <= 180)) { U.setFieldError(form, 'lng', 'Longitude must be between -180 and 180.'); bad = true; }
          if (bad) return;

          try {
            if (isEdit) {
              DB.updateSpace(s.id, data);
              U.toast('Listing updated.');
            } else {
              DB.addSpace(Object.assign({ ownerId: PE.App.user.id }, data));
              U.toast('Space registered and live for drivers.');
            }
            close();
            PE.App.reload();
          } catch (err) {
            U.formError(form, err.message);
          }
        });
      }
    });
  };

  Owner.availability = function (page) {
    const spaces = ownerSpaces();
    if (!spaces.length) {
      page.innerHTML =
        '<div class="page-head"><div><p class="eyebrow">Owner dashboard</p><h1>Availability</h1>' +
        '<p class="sub">Set capacity, rates and closed dates for each lot.</p></div></div>' +
        '<div class="empty-state card"><span class="empty-icon">' + U.icon('calendar', 26) + '</span>' +
        '<h3>No lots to manage</h3><p>Register a parking space first, then set its availability.</p>' +
        '<a class="btn primary small" href="#/owner/spaces">Go to my spaces</a></div>';
      return;
    }

    if (!Owner.selectedSpace || !spaces.some(s => s.id === Owner.selectedSpace)) {
      Owner.selectedSpace = spaces[0].id;
    }
    const space = spaces.find(s => s.id === Owner.selectedSpace);
    const blackouts = DB.blackouts(space.id).sort((a, b) => a.date.localeCompare(b.date));
    const bookings = DB.reservations().filter(r => r.spaceId === space.id)
      .sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Owner dashboard</p><h1>Availability</h1>' +
          '<p class="sub">Capacity, rate and closed dates. Drivers see these changes right away.</p></div>' +
        '<div class="head-actions"><a class="btn ghost small" href="#/owner/spaces">' + U.icon('pin', 16) + ' All spaces</a></div>' +
      '</div>' +

      '<div class="avail-layout">' +
        '<aside class="card side-list">' +
          '<p class="eyebrow">Your lots</p>' +
          spaces.map(s => '<button class="side-item' + (s.id === space.id ? ' is-on' : '') + '" type="button" data-space="' + s.id + '">' +
            '<span><strong>' + U.esc(s.name) + '</strong><small>' + U.esc(s.area) + ' · ' + s.capacity + ' bays</small></span>' +
            U.statusPill(s.status) + '</button>').join('') +
        '</aside>' +

        '<section class="avail-panel">' +
          '<div class="card pad">' +
            '<div class="panel-head">' +
              '<div><h2>' + U.esc(space.name) + '</h2><p class="muted small">' + U.esc(space.address) + '</p></div>' +
              '<button class="btn ghost small" type="button" id="edit-space">Edit details</button>' +
            '</div>' +
            '<form class="form form-inline" id="rate-form" novalidate>' +
              '<div class="field" data-field="price"><label for="av-price">Price per hour (R)</label><input id="av-price" name="price" type="number" min="5" max="2000" value="' + space.pricePerHour + '" /><p class="field-error"></p></div>' +
              '<div class="field" data-field="capacity"><label for="av-capacity">Bays</label><input id="av-capacity" name="capacity" type="number" min="1" max="200" value="' + space.capacity + '" /><p class="field-error"></p></div>' +
              '<div class="field field-action"><button class="btn primary small" type="submit">Save rate</button></div>' +
              '<div class="field field-action"><button class="btn ghost small" type="button" id="toggle-status">' + (space.status === 'active' ? 'Pause listing' : 'Activate listing') + '</button></div>' +
            '</form>' +
            '<p class="form-error" id="rate-error" role="alert"></p>' +
          '</div>' +

          '<div class="two-col">' +
            '<div class="card pad">' +
              '<div class="panel-head"><div><h2>Closed dates</h2><p class="muted small">Blackout days hide the lot from search.</p></div></div>' +
              '<form class="form blackout-form" id="blackout-form" novalidate>' +
                '<div class="form-grid two">' +
                  '<div class="field" data-field="date"><label for="bo-date">Date</label><input id="bo-date" name="date" type="date" min="' + U.today() + '" /><p class="field-error"></p></div>' +
                  '<div class="field"><label for="bo-note">Reason (optional)</label><input id="bo-note" name="note" placeholder="Maintenance" maxlength="60" /></div>' +
                '</div>' +
                '<p class="form-error" role="alert"></p>' +
                '<button class="btn ghost small" type="submit">' + U.icon('plus', 14) + ' Block this date</button>' +
              '</form>' +
              '<div class="blackout-list">' +
                (blackouts.length ? blackouts.map(b =>
                  '<div class="blackout-row"><div><strong>' + U.fmtDateLong(b.date) + '</strong><span class="muted small">' + U.esc(b.note || 'Closed by owner') + '</span></div>' +
                    '<button class="icon-btn" type="button" data-unblock="' + b.id + '" aria-label="Remove blocked date">&#10005;</button></div>'
                ).join('') : '<p class="muted small">No closed dates. The lot follows its normal hours.</p>') +
              '</div>' +
            '</div>' +

            '<div class="card pad">' +
              '<div class="panel-head"><div><h2>Bookings on this lot</h2><p class="muted small">' + bookings.filter(b => b.status === 'confirmed').length + ' confirmed · ' + bookings.length + ' total</p></div>' +
                '<a class="text-link small" href="#/owner/reservations">Open list →</a></div>' +
              '<div class="mini-booking-list">' +
                (bookings.length ? bookings.slice(0, 6).map(r =>
                  '<div class="mini-booking"><div><strong>' + U.esc(r.driverName) + '</strong><span class="muted small">' + U.esc(r.plate) + ' · ' + U.fmtDate(r.date) + ' ' + r.start + '–' + r.end + '</span></div>' +
                    '<div class="mini-booking-side">' + U.money(r.total) + U.statusPill(r.status) + '</div></div>'
                ).join('') : '<p class="muted small">No bookings yet on this lot.</p>') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</section>' +
      '</div>';

    page.querySelectorAll('[data-space]').forEach(btn => {
      btn.addEventListener('click', () => {
        Owner.selectedSpace = btn.getAttribute('data-space');
        Owner.availability(page);
      });
    });

    page.querySelector('#edit-space').addEventListener('click', () => Owner.spaceForm(space.id));

    const rateForm = page.querySelector('#rate-form');
    rateForm.addEventListener('submit', e => {
      e.preventDefault();
      U.clearErrors(rateForm);
      const price = Number(rateForm.price.value);
      const capacity = Number(rateForm.capacity.value);
      let bad = false;
      if (!(price >= 5 && price <= 2000)) { U.setFieldError(rateForm, 'price', 'Use a rate between R 5 and R 2,000.'); bad = true; }
      if (!(Number.isInteger(capacity) && capacity >= 1 && capacity <= 200)) { U.setFieldError(rateForm, 'capacity', 'Use a whole number from 1 to 200.'); bad = true; }
      if (bad) return;
      const booked = upcomingFor(space.id).length;
      if (capacity < booked) {
        U.formError(page.querySelector('#rate-error'), 'You have ' + booked + ' upcoming booking(s), so capacity cannot drop below that.');
        return;
      }
      DB.updateSpace(space.id, { pricePerHour: price, capacity });
      U.toast('Rate and capacity saved.');
      Owner.availability(page);
    });

    page.querySelector('#toggle-status').addEventListener('click', async () => {
      if (space.status === 'suspended') {
        U.toast('This listing is suspended by an administrator.', 'bad');
        return;
      }
      const next = space.status === 'active' ? 'paused' : 'active';
      if (next === 'paused') {
        const yes = await U.confirm('Pause "' + space.name + '"? Drivers cannot book it until you activate it again.', { title: 'Pause listing', confirmLabel: 'Pause listing' });
        if (!yes) return;
      }
      DB.updateSpace(space.id, { status: next });
      U.toast(next === 'active' ? 'Listing is live.' : 'Listing paused.');
      Owner.availability(page);
    });

    const boForm = page.querySelector('#blackout-form');
    boForm.addEventListener('submit', e => {
      e.preventDefault();
      U.clearErrors(boForm);
      const date = boForm.date.value;
      if (!date || date < U.today()) { U.setFieldError(boForm, 'date', 'Choose today or a later date.'); return; }
      try {
        DB.addBlackout(space.id, date, boForm.note.value);
        U.toast('Date blocked. Drivers cannot book that day.');
        Owner.availability(page);
      } catch (err) {
        U.formError(boForm, err.message);
      }
    });

    page.querySelector('.blackout-list').addEventListener('click', async e => {
      const btn = e.target.closest('[data-unblock]');
      if (!btn) return;
      DB.removeBlackout(btn.getAttribute('data-unblock'));
      U.toast('Blocked date removed.');
      Owner.availability(page);
    });
  };

  Owner.reservations = function (page) {
    const spaces = ownerSpaces();
    const ids = spaces.map(s => s.id);
    const all = DB.reservations().filter(r => ids.includes(r.spaceId));
    const filter = Owner._filter || (Owner._filter = { space: 'all', status: 'all', q: '' });
    const today = U.today();

    const rows = all.filter(r => {
      if (filter.space !== 'all' && r.spaceId !== filter.space) return false;
      if (filter.status !== 'all' && r.status !== filter.status) return false;
      if (filter.q) {
        const space = DB.space(r.spaceId);
        const hay = (r.driverName + ' ' + r.plate + ' ' + (space ? space.name : '')).toLowerCase();
        if (!hay.includes(filter.q.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));

    const upcoming = all.filter(r => r.status === 'confirmed' && r.date >= today);
    const value = all.filter(r => r.status !== 'cancelled').reduce((n, r) => n + r.total, 0);

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Owner dashboard</p><h1>Reservations</h1>' +
          '<p class="sub">Every booking across your lots, newest first.</p></div>' +
      '</div>' +
      '<div class="stat-row">' +
        '<div class="stat card"><span>Upcoming</span><strong>' + upcoming.length + '</strong><small>Confirmed bookings</small></div>' +
        '<div class="stat card"><span>Booked value</span><strong>' + U.money(value) + '</strong><small>All lots, all time</small></div>' +
        '<div class="stat card"><span>Drivers served</span><strong>' + new Set(all.map(r => r.driverId)).size + '</strong><small>Unique drivers</small></div>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-bar">' +
          '<div class="field"><label for="rv-q">Search driver, plate or lot</label><input id="rv-q" type="search" value="' + U.esc(filter.q) + '" placeholder="Ava, CA 418 902…" /></div>' +
          '<div class="field"><label for="rv-space">Lot</label><select id="rv-space"><option value="all">All lots</option>' +
            spaces.map(s => '<option value="' + s.id + '"' + (filter.space === s.id ? ' selected' : '') + '>' + U.esc(s.name) + '</option>').join('') +
          '</select></div>' +
          '<div class="field"><label for="rv-status">Status</label><select id="rv-status">' +
            ['all', 'confirmed', 'completed', 'cancelled'].map(st => '<option value="' + st + '"' + (filter.status === st ? ' selected' : '') + '>' + (st === 'all' ? 'All statuses' : st.charAt(0).toUpperCase() + st.slice(1)) + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        (rows.length
          ? '<div class="table-wrap"><table class="data"><thead><tr><th>Driver</th><th>Lot</th><th>When</th><th class="hide-md">Bays</th><th>Value</th><th>Status</th><th></th></tr></thead><tbody>' +
              rows.map(r => {
                const space = DB.space(r.spaceId);
                return '<tr><td><strong>' + U.esc(r.driverName) + '</strong><br /><span class="muted small">' + U.esc(r.plate) + '</span></td>' +
                  '<td>' + U.esc(space ? space.name : 'Removed') + '</td>' +
                  '<td>' + U.fmtDate(r.date) + '<br /><span class="muted small">' + r.start + '–' + r.end + '</span></td>' +
                  '<td class="hide-md">1</td><td>' + U.money(r.total) + '</td><td>' + U.statusPill(r.status) + '</td>' +
                  '<td>' + (r.status === 'confirmed' ? '<button class="btn ghost tiny" type="button" data-cancel="' + r.id + '">Cancel</button>' : '') + '</td></tr>';
              }).join('') +
            '</tbody></table></div>'
          : '<div class="empty-state"><span class="empty-icon">' + U.icon('calendar', 26) + '</span><h3>No reservations match</h3><p>Change the filters to see more bookings.</p></div>') +
      '</div>';

    const q = page.querySelector('#rv-q');
    q.addEventListener('input', () => { filter.q = q.value; Owner.reservations(page); });
    page.querySelector('#rv-space').addEventListener('change', e => { filter.space = e.target.value; Owner.reservations(page); });
    page.querySelector('#rv-status').addEventListener('change', e => { filter.status = e.target.value; Owner.reservations(page); });

    U.bind(page, 'click', Owner.reservations, async e => {
      const btn = e.target.closest('[data-cancel]');
      if (!btn) return;
      const r = DB.reservation(btn.getAttribute('data-cancel'));
      if (!r) return;
      const yes = await U.confirm('Cancel ' + r.driverName + '’s booking on ' + U.fmtDateLong(r.date) + '? The driver is not charged.', { title: 'Cancel booking', confirmLabel: 'Cancel booking', danger: true });
      if (!yes) return;
      DB.cancelReservation(r.id);
      U.toast('Booking cancelled.');
      Owner.reservations(page);
    });
  };

  PE.Owner = Owner;
})();
