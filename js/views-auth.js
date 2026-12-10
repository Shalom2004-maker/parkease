/* Public screens: landing page, login and sign-up. */
window.PE = window.PE || {};

(function () {
  const U = PE.U;
  const DB = PE.DB;

  const DEMOS = [
    { role: 'Driver', email: 'driver@parkease.test', password: 'driver123', note: 'Ava Daniels · 3 bookings' },
    { role: 'Parking owner', email: 'owner@parkease.test', password: 'owner123', note: 'Lena Mokoena · 4 listings' },
    { role: 'Administrator', email: 'admin@parkease.test', password: 'admin123', note: 'Sam Fielding · full access' }
  ];

  const Auth = {};
  Auth.prefill = null;

  Auth.landing = function (root) {
    const stats = DB.stats();
    root.innerHTML =
      '<div class="landing">' +
        '<header class="landing-nav">' +
          '<a class="brand" href="#/">' +
            '<span class="brand-mark">P</span><span class="brand-word">ParkEase</span>' +
          '</a>' +
          '<div class="landing-nav-actions">' +
            '<a class="btn ghost small" href="#/login">Log in</a>' +
            '<a class="btn primary small" href="#/signup">Create an account</a>' +
          '</div>' +
        '</header>' +

        '<section class="hero">' +
          '<div class="hero-inner">' +
            '<span class="tag light">Cape Town · coastal parking prototype</span>' +
            '<h1>Reserve the bay.<br />Skip the circling.</h1>' +
            '<p class="hero-lede">Drivers book verified seaside parking by the hour. Owners fill empty bays. Operators keep one clear view of every lot.</p>' +
            '<div class="hero-actions">' +
              '<a class="btn sand" href="#/login">Find parking</a>' +
              '<a class="btn ghost-light" href="#/signup">List your space</a>' +
            '</div>' +
            '<dl class="hero-stats">' +
              '<div><dt>' + stats.activeSpaces + '</dt><dd>live lots</dd></div>' +
              '<div><dt>' + stats.capacity + '</dt><dd>bays on the platform</dd></div>' +
              '<div><dt>' + stats.confirmed + '</dt><dd>reservations now</dd></div>' +
            '</dl>' +
          '</div>' +
        '</section>' +

        '<section class="section">' +
          '<div class="section-head">' +
            '<p class="eyebrow">One platform, three roles</p>' +
            '<h2>Made for everyone at the kerb</h2>' +
            '<p class="muted">Every role gets its own dashboard, its own permissions and its own data view.</p>' +
          '</div>' +
          '<div class="role-grid">' +
            '<article class="role-card">' +
              '<span class="role-icon">' + U.icon('car', 22) + '</span>' +
              '<h3>Drivers</h3>' +
              '<ul><li>Search bays by area, date and time</li><li>See every lot on the live map</li><li>Reserve, review and cancel bookings</li></ul>' +
              '<a class="text-link" href="#/login">Book a bay →</a>' +
            '</article>' +
            '<article class="role-card">' +
              '<span class="role-icon">' + U.icon('pin', 22) + '</span>' +
              '<h3>Parking owners</h3>' +
              '<ul><li>Register lots with map coordinates</li><li>Set price, capacity and blocked dates</li><li>See every booking on your bays</li></ul>' +
              '<a class="text-link" href="#/login">List a space →</a>' +
            '</article>' +
            '<article class="role-card">' +
              '<span class="role-icon">' + U.icon('users', 22) + '</span>' +
              '<h3>Administrators</h3>' +
              '<ul><li>Manage drivers and owners</li><li>Approve or suspend listings</li><li>Watch platform health</li></ul>' +
              '<a class="text-link" href="#/login">Open admin →</a>' +
            '</article>' +
          '</div>' +
        '</section>' +

        '<section class="section demo-section">' +
          '<div class="demo-panel">' +
            '<div class="demo-copy">' +
              '<p class="eyebrow">Try it now</p>' +
              '<h2>Three demo accounts</h2>' +
              '<p class="muted">No sign-up needed. Pick a role to load its dashboard with sample coastal data. All changes stay in this browser.</p>' +
            '</div>' +
            '<div class="demo-list">' +
              DEMOS.map(d =>
                '<button class="demo-row" type="button" data-demo="' + d.email + '|' + d.password + '">' +
                  '<span class="demo-role">' + U.esc(d.role) + '</span>' +
                  '<span class="demo-email">' + U.esc(d.email) + '</span>' +
                  '<span class="demo-note">' + U.esc(d.note) + '</span>' +
                  '<span class="demo-arrow">→</span>' +
                '</button>'
              ).join('') +
            '</div>' +
          '</div>' +
        '</section>' +

        '<footer class="landing-foot">' +
          '<span>ParkEase prototype</span><span>Demo data only · no real payments</span>' +
        '</footer>' +
      '</div>';

    root.querySelectorAll('[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.getAttribute('data-demo').split('|');
        Auth.prefill = { email: parts[0], password: parts[1] };
        PE.App.go('/login');
      });
    });
  };

  function authLayout(root, formHTML, sideTitle, sideText) {
    root.innerHTML =
      '<div class="auth">' +
        '<aside class="auth-aside">' +
          '<a class="brand on-image" href="#/"><span class="brand-mark">P</span><span class="brand-word">ParkEase</span></a>' +
          '<div class="auth-quote">' +
            '<h2>' + U.esc(sideTitle) + '</h2>' +
            '<p>' + U.esc(sideText) + '</p>' +
          '</div>' +
          '<p class="auth-foot">Cape Town · sample data · prototype</p>' +
        '</aside>' +
        '<main class="auth-main">' + formHTML + '</main>' +
      '</div>';
  }

  Auth.login = function (root) {
    const pre = Auth.prefill || { email: '', password: '' };
    Auth.prefill = null;
    authLayout(root,
      '<div class="auth-card">' +
        '<p class="eyebrow">Welcome back</p>' +
        '<h1>Log in to ParkEase</h1>' +
        '<p class="muted">Use a demo account below, or your own sign-up.</p>' +
        '<form id="login-form" class="form" novalidate>' +
          '<div class="field" data-field="email">' +
            '<label for="login-email">Email address</label>' +
            '<input id="login-email" name="email" type="email" autocomplete="username" placeholder="you@example.com" value="' + U.esc(pre.email) + '" />' +
            '<p class="field-error"></p>' +
          '</div>' +
          '<div class="field" data-field="password">' +
            '<label for="login-password">Password</label>' +
            '<input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Your password" value="' + U.esc(pre.password) + '" />' +
            '<p class="field-error"></p>' +
          '</div>' +
          '<p class="form-error" role="alert"></p>' +
          '<button class="btn primary full" type="submit">Log in</button>' +
        '</form>' +
        '<div class="demo-strip">' +
          '<p class="eyebrow">Demo logins</p>' +
          DEMOS.map(d => '<button class="mini-demo" type="button" data-demo="' + d.email + '|' + d.password + '">' +
            '<strong>' + U.esc(d.role) + '</strong><span>' + U.esc(d.email) + ' · ' + U.esc(d.password) + '</span></button>').join('') +
        '</div>' +
        '<p class="auth-switch">New to ParkEase? <a href="#/signup">Create an account</a></p>' +
        '<p class="auth-note">Administrator accounts are created by ParkEase operations.</p>' +
      '</div>',
      'The coast, on your schedule.',
      'Book a bay at Sea Point before sunrise, or hold a spot at the Waterfront garage all afternoon.'
    );

    const form = root.querySelector('#login-form');
    form.addEventListener('submit', e => {
      e.preventDefault();
      U.clearErrors(form);
      const email = form.email.value.trim();
      const password = form.password.value;
      let bad = false;
      if (!email) { U.setFieldError(form, 'email', 'Enter your email address.'); bad = true; }
      else if (!U.isEmail(email)) { U.setFieldError(form, 'email', 'Enter a valid email address, for example name@example.com.'); bad = true; }
      if (!password) { U.setFieldError(form, 'password', 'Enter your password.'); bad = true; }
      if (bad) return;
      try {
        const user = DB.login(email, password);
        U.toast('Welcome back, ' + user.name.split(' ')[0] + '.');
        PE.App.go(PE.App.home(user.role));
      } catch (err) {
        U.formError(form, err.message);
      }
    });

    root.querySelectorAll('[data-demo]').forEach(btn => {
      btn.addEventListener('click', () => {
        const parts = btn.getAttribute('data-demo').split('|');
        form.email.value = parts[0];
        form.password.value = parts[1];
        form.email.focus();
      });
    });
  };

  Auth.signup = function (root) {
    authLayout(root,
      '<div class="auth-card">' +
        '<p class="eyebrow">Create an account</p>' +
        '<h1>Join ParkEase</h1>' +
        '<p class="muted">Drivers book bays. Owners list them. Same account, different tools.</p>' +
        '<form id="signup-form" class="form" novalidate>' +
          '<div class="role-toggle" role="radiogroup" aria-label="Account type">' +
            '<label class="role-option"><input type="radio" name="role" value="driver" checked /><span><strong>Driver</strong><small>Book parking</small></span></label>' +
            '<label class="role-option"><input type="radio" name="role" value="owner" /><span><strong>Owner</strong><small>List a space</small></span></label>' +
          '</div>' +
          '<div class="form-grid two">' +
            '<div class="field" data-field="name"><label for="su-name">Full name</label><input id="su-name" name="name" placeholder="Ava Daniels" /><p class="field-error"></p></div>' +
            '<div class="field" data-field="phone"><label for="su-phone">Phone</label><input id="su-phone" name="phone" placeholder="+27 82 555 0181" /><p class="field-error"></p></div>' +
          '</div>' +
          '<div class="field" data-field="email"><label for="su-email">Email address</label><input id="su-email" name="email" type="email" placeholder="you@example.com" /><p class="field-error"></p></div>' +
          '<div class="field" data-field="company" data-role="owner" hidden><label for="su-company">Company name</label><input id="su-company" name="company" placeholder="Coastal Parking Co." /><p class="field-error"></p></div>' +
          '<div class="field" data-field="plate" data-role="driver"><label for="su-plate">Vehicle plate</label><input id="su-plate" name="plate" placeholder="CA 418 902" /><p class="field-error"></p></div>' +
          '<div class="form-grid two">' +
            '<div class="field" data-field="password"><label for="su-password">Password</label><input id="su-password" name="password" type="password" autocomplete="new-password" placeholder="At least 8 characters" /><p class="field-error"></p></div>' +
            '<div class="field" data-field="confirm"><label for="su-confirm">Confirm password</label><input id="su-confirm" name="confirm" type="password" autocomplete="new-password" placeholder="Repeat password" /><p class="field-error"></p></div>' +
          '</div>' +
          '<label class="check"><input type="checkbox" name="terms" /> <span>I agree to the demo terms and understand no real payment is taken.</span></label>' +
          '<p class="form-error" role="alert"></p>' +
          '<button class="btn primary full" type="submit">Create account</button>' +
        '</form>' +
        '<p class="auth-switch">Already registered? <a href="#/login">Log in</a></p>' +
      '</div>',
      'Turn empty bays into income.',
      'Owners set their own rate and hours. Drivers see live availability before they drive down.'
    );

    const form = root.querySelector('#signup-form');

    function syncRole() {
      const role = form.querySelector('input[name="role"]:checked').value;
      form.querySelectorAll('[data-role]').forEach(el => {
        el.hidden = el.getAttribute('data-role') !== role;
      });
    }
    form.querySelectorAll('input[name="role"]').forEach(r => r.addEventListener('change', syncRole));
    syncRole();

    form.addEventListener('submit', e => {
      e.preventDefault();
      U.clearErrors(form);
      const role = form.querySelector('input[name="role"]:checked').value;
      const data = {
        role,
        name: form.name.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        password: form.password.value,
        confirm: form.confirm.value,
        plate: form.plate.value.trim(),
        company: form.company.value.trim()
      };
      let bad = false;
      if (data.name.length < 2) { U.setFieldError(form, 'name', 'Enter your full name.'); bad = true; }
      if (!U.isPhone(data.phone)) { U.setFieldError(form, 'phone', 'Enter a phone number with at least 8 digits.'); bad = true; }
      if (!U.isEmail(data.email)) { U.setFieldError(form, 'email', 'Enter a valid email address.'); bad = true; }
      if (role === 'driver' && !U.isPlate(data.plate)) { U.setFieldError(form, 'plate', 'Enter a plate such as CA 418 902.'); bad = true; }
      if (role === 'owner' && data.company.length < 2) { U.setFieldError(form, 'company', 'Enter your company or trading name.'); bad = true; }
      if (data.password.length < 8) { U.setFieldError(form, 'password', 'Use at least 8 characters.'); bad = true; }
      if (data.confirm !== data.password) { U.setFieldError(form, 'confirm', 'The passwords do not match.'); bad = true; }
      if (!form.terms.checked) { U.formError(form, 'Please accept the demo terms to continue.'); bad = true; }
      if (bad) return;
      try {
        const user = DB.signup(data);
        U.toast('Account created. Welcome, ' + user.name.split(' ')[0] + '.');
        PE.App.go(PE.App.home(user.role));
      } catch (err) {
        U.formError(form, err.message);
      }
    });

    form.addEventListener('input', e => {
      const field = e.target.closest('.field');
      if (field) {
        field.classList.remove('has-error');
        const err = field.querySelector('.field-error');
        if (err) err.textContent = '';
      }
    });
  };

  PE.Auth = Auth;
})();
