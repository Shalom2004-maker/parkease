/* App shell, hash router, role guards and the shared profile screen. */
window.PE = window.PE || {};

(function () {
  const U = PE.U;
  const DB = PE.DB;
  const App = {};

  const NAV = {
    driver: [
      { path: '/search', label: 'Find parking', icon: 'search' },
      { path: '/reservations', label: 'My reservations', icon: 'calendar' }
    ],
    owner: [
      { path: '/owner/spaces', label: 'My spaces', icon: 'pin' },
      { path: '/owner/availability', label: 'Availability', icon: 'clock' },
      { path: '/owner/reservations', label: 'Reservations', icon: 'calendar' }
    ],
    admin: [
      { path: '/admin/overview', label: 'Overview', icon: 'chart' },
      { path: '/admin/users', label: 'Users', icon: 'users' },
      { path: '/admin/spaces', label: 'Listings', icon: 'grid' }
    ]
  };

  const ROLE_LABEL = { driver: 'Driver', owner: 'Parking owner', admin: 'Administrator' };

  const ROUTES = {
    '/search': { roles: ['driver'], view: () => PE.Driver.search },
    '/reservations': { roles: ['driver'], view: () => PE.Driver.reservations },
    '/owner/spaces': { roles: ['owner'], view: () => PE.Owner.spaces },
    '/owner/availability': { roles: ['owner'], view: () => PE.Owner.availability },
    '/owner/reservations': { roles: ['owner'], view: () => PE.Owner.reservations },
    '/admin/overview': { roles: ['admin'], view: () => PE.Admin.overview },
    '/admin/users': { roles: ['admin'], view: () => PE.Admin.users },
    '/admin/spaces': { roles: ['admin'], view: () => PE.Admin.spaces },
    '/profile': { roles: ['driver', 'owner', 'admin'], view: () => App.profile }
  };

  App.home = function (role) {
    return { driver: '/search', owner: '/owner/spaces', admin: '/admin/overview' }[role] || '/search';
  };

  function currentPath() {
    const raw = (location.hash || '').replace(/^#/, '');
    return raw || '/';
  }

  App.go = function (path) {
    if (currentPath() === path) {
      render();
      return;
    }
    location.hash = path;
  };

  App.reload = function () { render(); };

  function shellHTML(user) {
    const nav = NAV[user.role] || [];
    const path = currentPath();
    return '<div class="shell">' +
      '<aside class="sidebar">' +
        '<a class="brand" href="#' + App.home(user.role) + '"><span class="brand-mark">P</span><span class="brand-word">ParkEase</span></a>' +
        '<p class="nav-label">' + U.esc(ROLE_LABEL[user.role]) + ' workspace</p>' +
        '<nav class="nav" aria-label="Main navigation">' +
          nav.map(item =>
            '<a class="nav-item' + (path === item.path ? ' is-on' : '') + '" href="#' + item.path + '"' + (path === item.path ? ' aria-current="page"' : '') + '>' +
              U.icon(item.icon, 18) + '<span>' + U.esc(item.label) + '</span>' +
            '</a>'
          ).join('') +
        '</nav>' +
        '<div class="sidebar-spacer"></div>' +
        '<div class="sidebar-card">' +
          '<div class="user-mini">' +
            '<span class="avatar">' + U.esc(U.initials(user.name)) + '</span>' +
            '<div><strong>' + U.esc(user.name) + '</strong><span>' + U.esc(user.company || user.email) + '</span></div>' +
          '</div>' +
          '<div class="sidebar-actions">' +
            '<a class="btn ghost small" href="#/profile">Profile</a>' +
            '<button class="btn ghost small" type="button" id="logout">Log out</button>' +
          '</div>' +
          '<button class="link-btn" type="button" id="reset-demo">Reset demo data</button>' +
        '</div>' +
      '</aside>' +
      '<main class="main"><div class="page" id="page"></div></main>' +
    '</div>';
  }

  function render() {
    const path = currentPath();
    const user = DB.session();
    App.user = user;
    PE.Map.reset();

    const root = document.getElementById('app');
    if (!user) {
      if (path === '/login') PE.Auth.login(root);
      else if (path === '/signup') PE.Auth.signup(root);
      else PE.Auth.landing(root);
      return;
    }

    if (path === '/' || path === '/login' || path === '/signup') {
      App.go(App.home(user.role));
      return;
    }

    const route = ROUTES[path];
    if (!route) {
      App.go(App.home(user.role));
      return;
    }
    if (!route.roles.includes(user.role)) {
      U.toast('That page belongs to another role.', 'bad');
      App.go(App.home(user.role));
      return;
    }

    root.innerHTML = shellHTML(user);
    root.querySelector('#logout').addEventListener('click', () => {
      DB.logout();
      U.toast('You are logged out.');
      App.go('/login');
    });
    root.querySelector('#reset-demo').addEventListener('click', async () => {
      const yes = await U.confirm(
        'Reset all demo data? New listings, bookings and account changes made in this browser will be removed.',
        { title: 'Reset demo data', confirmLabel: 'Reset everything', danger: true }
      );
      if (!yes) return;
      DB.reset();
      PE.Map.reset();
      App.go('/login');
      U.toast('Demo data restored.');
    });

    const page = root.querySelector('#page');
    try {
      route.view()(page);
    } catch (err) {
      console.error(err);
      page.innerHTML = '<div class="empty-state card"><h3>Something went wrong on this page</h3>' +
        '<p>' + U.esc(err.message) + '</p><a class="btn ghost small" href="#' + App.home(user.role) + '">Back to my dashboard</a></div>';
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  App.profile = function (page) {
    const user = DB.user(App.user.id);
    if (!user) { App.go('/login'); return; }
    const bookingCount = user.role === 'owner'
      ? DB.reservationsForOwner(user.id).length
      : user.role === 'driver' ? DB.reservationsForDriver(user.id).length : 0;

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Account</p><h1>Your profile</h1>' +
          '<p class="sub">Details that appear on bookings and listings.</p></div>' +
      '</div>' +
      '<div class="profile-grid">' +
        '<div class="card pad">' +
          '<div class="card-head"><div><h2>Personal details</h2><p class="muted small">Keep your contact details current.</p></div></div>' +
          '<form class="form" id="profile-form" novalidate>' +
            '<div class="field" data-field="name"><label for="pf-name">Full name</label><input id="pf-name" name="name" value="' + U.esc(user.name) + '" /><p class="field-error"></p></div>' +
            '<div class="form-grid two">' +
              '<div class="field" data-field="phone"><label for="pf-phone">Phone</label><input id="pf-phone" name="phone" value="' + U.esc(user.phone) + '" /><p class="field-error"></p></div>' +
              '<div class="field"><label>Email</label><input value="' + U.esc(user.email) + '" disabled /><p class="hint">Email changes are handled by support in this prototype.</p></div>' +
            '</div>' +
            (user.role === 'driver'
              ? '<div class="field" data-field="plate"><label for="pf-plate">Default vehicle plate</label><input id="pf-plate" name="plate" value="' + U.esc(user.plate || '') + '" /><p class="field-error"></p></div>'
              : user.role === 'owner'
                ? '<div class="field" data-field="company"><label for="pf-company">Company</label><input id="pf-company" name="company" value="' + U.esc(user.company || '') + '" /><p class="field-error"></p></div>'
                : '') +
            '<p class="form-error" role="alert"></p>' +
            '<button class="btn primary small" type="submit">Save changes</button>' +
          '</form>' +
        '</div>' +
        '<div class="card pad">' +
          '<div class="card-head"><div><h2>Account</h2><p class="muted small">Role and access level</p></div></div>' +
          '<dl class="detail-list">' +
            '<div><dt>Role</dt><dd>' + U.esc(ROLE_LABEL[user.role]) + '</dd></div>' +
            '<div><dt>Status</dt><dd>' + U.statusPill(user.status) + '</dd></div>' +
            '<div><dt>Member since</dt><dd>' + U.fmtDateLong(user.joined) + '</dd></div>' +
            '<div><dt>' + (user.role === 'admin' ? 'Platform users' : user.role === 'owner' ? 'Bookings on my lots' : 'My reservations') + '</dt><dd>' +
              (user.role === 'admin' ? DB.users().length : bookingCount) + '</dd></div>' +
          '</dl>' +
          '<div class="notice">This is a prototype. Data lives in this browser only. No card is charged and no personal data leaves the device.</div>' +
          '<button class="btn ghost small" type="button" id="profile-reset">Reset demo data</button>' +
        '</div>' +
      '</div>';

    const form = page.querySelector('#profile-form');
    form.addEventListener('submit', e => {
      e.preventDefault();
      U.clearErrors(form);
      const name = form.name.value.trim();
      const phone = form.phone.value.trim();
      let bad = false;
      if (name.length < 2) { U.setFieldError(form, 'name', 'Enter your full name.'); bad = true; }
      if (!U.isPhone(phone)) { U.setFieldError(form, 'phone', 'Enter a phone number with at least 8 digits.'); bad = true; }
      if (user.role === 'driver' && !U.isPlate(form.plate.value)) { U.setFieldError(form, 'plate', 'Enter a plate such as CA 418 902.'); bad = true; }
      if (user.role === 'owner' && form.company.value.trim().length < 2) { U.setFieldError(form, 'company', 'Enter your company name.'); bad = true; }
      if (bad) return;
      const patch = { name, phone };
      if (user.role === 'driver') patch.plate = form.plate.value.trim().toUpperCase();
      if (user.role === 'owner') patch.company = form.company.value.trim();
      DB.updateUser(user.id, patch);
      U.toast('Profile saved.');
      App.reload();
    });

    page.querySelector('#profile-reset').addEventListener('click', async () => {
      const yes = await U.confirm('Reset all demo data and return to the login screen?', { title: 'Reset demo data', confirmLabel: 'Reset everything', danger: true });
      if (!yes) return;
      DB.reset();
      App.go('/login');
      U.toast('Demo data restored.');
    });
  };

  App.init = function () {
    window.addEventListener('hashchange', render);
    if (!location.hash) location.replace('#/');
    render();
  };

  PE.App = App;
  document.addEventListener('DOMContentLoaded', App.init);
  if (document.readyState !== 'loading') App.init();
})();
