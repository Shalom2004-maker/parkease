/* Shared helpers: formatting, validation, modal and toast UI. */
window.PE = window.PE || {};

(function () {
  const U = {};

  U.esc = function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  };

  U.money = function (n) {
    const v = Math.round(Number(n) * 100) / 100;
    const s = Number.isInteger(v) ? String(v) : v.toFixed(2);
    return 'R ' + s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  };

  U.today = function () {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    return d.toISOString().slice(0, 10);
  };

  U.dateAt = function (offset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };

  U.parseDate = function (iso) {
    return new Date(String(iso) + 'T12:00:00');
  };

  U.fmtDate = function (iso) {
    if (!iso) return '';
    const d = U.parseDate(iso);
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  U.fmtDateLong = function (iso) {
    if (!iso) return '';
    const d = U.parseDate(iso);
    return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  };

  U.relativeDay = function (iso) {
    const diff = Math.round((U.parseDate(iso) - U.parseDate(U.today())) / 86400000);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff === -1) return 'Yesterday';
    return U.fmtDate(iso);
  };

  U.mins = function (hhmm) {
    const parts = String(hhmm || '0:0').split(':');
    return Number(parts[0]) * 60 + Number(parts[1] || 0);
  };

  U.hours = function (start, end) {
    return Math.max(0, (U.mins(end) - U.mins(start)) / 60);
  };

  U.duration = function (start, end) {
    const h = U.hours(start, end);
    const whole = Math.floor(h);
    const mins = Math.round((h - whole) * 60);
    if (!whole && !mins) return '0h';
    return (whole ? whole + 'h' : '') + (mins ? ' ' + mins + 'm' : '');
  };

  U.priceFor = function (pricePerHour, start, end) {
    return Math.round(U.hours(start, end) * Number(pricePerHour) * 100) / 100;
  };

  U.initials = function (name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');
  };

  U.isEmail = function (value) {
    return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(value || '').trim());
  };

  U.isPlate = function (value) {
    return /^[A-Z0-9][A-Z0-9 -]{3,9}$/i.test(String(value || '').trim());
  };

  U.isPhone = function (value) {
    return /^[+()\d][\d\s()+-]{7,19}$/.test(String(value || '').trim());
  };

  U.featureIcon = function (feature) {
    return {
      '24/7 access': '🕒', 'Covered': '🏠', 'CCTV': '📹', 'EV charging': '⚡',
      'Near beach': '🌊', 'Security guard': '🛡️', 'Wheelchair access': '♿', 'Card only': '💳'
    }[feature] || '•';
  };

  /* Bind one handler per view, so repeated re-renders of a screen do not
     stack duplicate listeners (which used to open several dialogs at once). */
  U.bind = function (el, type, owner, handler) {
    if (!el.__peBind) el.__peBind = {};
    let bucket = el.__peBind[type];
    if (!bucket) {
      bucket = el.__peBind[type] = new Map();
      el.addEventListener(type, function (event) {
        Array.from(bucket.values()).forEach(function (fn) { fn(event); });
      });
    }
    bucket.set(owner, handler);
  };

  let confirmOpen = false;

  U.toast = function (message, type) {
    const root = document.getElementById('toast-root');
    if (!root) return;
    const el = document.createElement('div');
    el.className = 'toast ' + (type || 'ok');
    el.innerHTML = '<span class="toast-dot"></span><span>' + U.esc(message) + '</span>';
    root.appendChild(el);
    setTimeout(() => { el.classList.add('out'); }, 2600);
    setTimeout(() => { el.remove(); }, 3200);
  };

  U.modal = function (opts) {
    const root = document.getElementById('modal-root');
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.innerHTML =
      '<div class="modal ' + (opts.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
        '<div class="modal-head">' +
          '<div>' +
            (opts.eyebrow ? '<p class="eyebrow">' + U.esc(opts.eyebrow) + '</p>' : '') +
            '<h2 id="modal-title">' + U.esc(opts.title) + '</h2>' +
          '</div>' +
          '<button class="icon-btn" type="button" data-close aria-label="Close dialog">&#10005;</button>' +
        '</div>' +
        '<div class="modal-body"></div>' +
      '</div>';
    document.body.classList.add('modal-open');
    root.appendChild(backdrop);
    const body = backdrop.querySelector('.modal-body');
    body.innerHTML = opts.body || '';

    function close() {
      backdrop.classList.add('closing');
      document.body.classList.remove('modal-open');
      setTimeout(() => backdrop.remove(), 140);
      document.removeEventListener('keydown', onKey);
      if (opts.onClose) opts.onClose();
    }
    function onKey(e) {
      if (e.key === 'Escape') close();
    }
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop || e.target.closest('[data-close]')) close();
    });
    document.addEventListener('keydown', onKey);
    if (opts.onMount) opts.onMount(body, close);
    return close;
  };

  U.confirm = function (message, options) {
    if (confirmOpen) return Promise.resolve(false);
    confirmOpen = true;
    const opts = Object.assign({ title: 'Please confirm', confirmLabel: 'Confirm', danger: false }, options || {});
    return new Promise(resolve => {
      let settled = false;
      const close = U.modal({
        title: opts.title,
        body: '<p class="modal-text">' + U.esc(message) + '</p>' +
          '<div class="modal-actions">' +
            '<button class="btn ghost" type="button" data-close>Cancel</button>' +
            '<button class="btn ' + (opts.danger ? 'danger' : 'primary') + '" type="button" id="confirm-yes">' + U.esc(opts.confirmLabel) + '</button>' +
          '</div>',
        onClose: () => { confirmOpen = false; if (!settled) resolve(false); },
        onMount: body => {
          body.querySelector('#confirm-yes').addEventListener('click', () => {
            settled = true;
            resolve(true);
            close();
          });
        }
      });
    });
  };

  U.statusPill = function (status) {
    const map = {
      active: 'ok', confirmed: 'ok', completed: 'neutral',
      paused: 'warn', pending: 'warn', suspended: 'bad', cancelled: 'bad'
    };
    const label = String(status || '').charAt(0).toUpperCase() + String(status || '').slice(1);
    return '<span class="pill ' + (map[status] || 'neutral') + '">' + U.esc(label) + '</span>';
  };

  U.setFieldError = function (form, name, message) {
    const field = form.querySelector('[data-field="' + name + '"]');
    if (!field) return;
    const box = field.querySelector('.field-error');
    field.classList.toggle('has-error', !!message);
    if (box) box.textContent = message || '';
  };

  U.clearErrors = function (form) {
    form.querySelectorAll('.field').forEach(f => f.classList.remove('has-error'));
    form.querySelectorAll('.field-error').forEach(e => { e.textContent = ''; });
    const general = form.querySelector('.form-error');
    if (general) { general.textContent = ''; general.classList.remove('show'); }
  };

  U.formError = function (form, message) {
    const general = form.querySelector('.form-error');
    if (!general) return;
    general.textContent = message;
    general.classList.add('show');
  };

  U.icon = function (name, size) {
    const paths = {
      search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
      car: '<path d="M3 13h18l-1.5-5a2 2 0 0 0-2-1.5h-11a2 2 0 0 0-2 1.5L3 13Z"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
      pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>',
      users: '<circle cx="9" cy="8" r="3.2"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M17 5.2a3 3 0 0 1 0 5.6M18 20a6 6 0 0 0-2-4.5"/>',
      grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
      clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
      plus: '<path d="M12 5v14M5 12h14"/>',
      logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
      chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
    };
    return '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  };

  window.PE.U = U;
})();
