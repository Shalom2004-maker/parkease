/* Administrator screens: platform overview, user management, listings. */
window.PE = window.PE || {};

(function () {
  const U = PE.U;
  const DB = PE.DB;
  const Admin = {};

  Admin.overview = function (page) {
    const stats = DB.stats();
    const today = U.today();
    const spaces = DB.spaces();
    const reservations = DB.reservations();
    const recent = reservations.slice().sort((a, b) => (b.createdAt + b.id).localeCompare(a.createdAt + a.id)).slice(0, 6);
    const suspendedSpaces = spaces.filter(s => s.status === 'suspended');
    const suspendedUsers = DB.users().filter(u => u.status === 'suspended');

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Administrator</p><h1>Platform overview</h1>' +
          '<p class="sub">Users, listings and booking health across the whole coast.</p></div>' +
        '<div class="head-actions"><a class="btn ghost small" href="#/admin/spaces">' + U.icon('pin', 16) + ' Review listings</a></div>' +
      '</div>' +

      '<div class="stat-grid">' +
        '<div class="stat card"><span>Users</span><strong>' + stats.users + '</strong><small>' + stats.drivers + ' drivers · ' + stats.owners + ' owners</small></div>' +
        '<div class="stat card"><span>Listings</span><strong>' + stats.spaces + '</strong><small>' + stats.activeSpaces + ' live · ' + (stats.spaces - stats.activeSpaces) + ' off sale</small></div>' +
        '<div class="stat card"><span>Reservations</span><strong>' + stats.reservations + '</strong><small>' + stats.confirmed + ' confirmed</small></div>' +
        '<div class="stat card"><span>Booking value</span><strong>' + U.money(stats.revenue) + '</strong><small>Simulated, excluding cancellations</small></div>' +
      '</div>' +

      '<div class="admin-grid">' +
        '<div class="card table-card">' +
          '<div class="card-head"><div><h2>Latest reservations</h2><p class="muted small">Newest activity on the platform</p></div>' +
            '<span class="pill neutral">Live data</span></div>' +
          '<div class="table-wrap"><table class="data"><thead><tr><th>Driver</th><th>Lot</th><th>When</th><th>Value</th><th>Status</th></tr></thead><tbody>' +
            recent.map(r => {
              const space = DB.space(r.spaceId);
              return '<tr><td>' + U.esc(r.driverName) + '</td><td>' + U.esc(space ? space.name : 'Removed') + '</td>' +
                '<td>' + U.fmtDate(r.date) + ' · ' + r.start + '–' + r.end + '</td><td>' + U.money(r.total) + '</td><td>' + U.statusPill(r.status) + '</td></tr>';
            }).join('') +
          '</tbody></table></div>' +
        '</div>' +

        '<div class="admin-side">' +
          '<div class="card pad">' +
            '<div class="card-head"><div><h2>Needs attention</h2><p class="muted small">Open items for review</p></div></div>' +
            '<div class="attention-list">' +
              '<div class="attention-row"><span>Listings off sale</span><strong>' + (stats.spaces - stats.activeSpaces) + '</strong></div>' +
              '<div class="attention-row"><span>Suspended accounts</span><strong>' + suspendedUsers.length + '</strong></div>' +
              '<div class="attention-row"><span>Blocked dates</span><strong>' + DB.blackouts().length + '</strong></div>' +
              '<div class="attention-row"><span>Cancelled bookings</span><strong>' + stats.cancelled + '</strong></div>' +
            '</div>' +
            (suspendedSpaces.length ? '<p class="small muted">Under review: ' + suspendedSpaces.map(s => U.esc(s.name)).join(', ') + '</p>' : '') +
          '</div>' +
          '<div class="card pad">' +
            '<div class="card-head"><div><h2>Occupancy today</h2><p class="muted small">Confirmed bays against capacity</p></div></div>' +
            '<div class="occ-list">' +
              spaces.filter(s => s.status === 'active').slice(0, 6).map(s => {
                const used = reservations.filter(r => r.spaceId === s.id && r.date === today && r.status === 'confirmed').length;
                const pct = Math.min(100, Math.round((used / s.capacity) * 100));
                return '<div class="occ-row"><div class="occ-label"><span>' + U.esc(s.name) + '</span><small>' + used + '/' + s.capacity + '</small></div>' +
                  '<div class="bar"><span style="width:' + pct + '%"></span></div></div>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
  };

  Admin.users = function (page) {
    const filter = Admin._users || (Admin._users = { q: '', role: 'all' });
    const me = PE.App.user;
    const users = DB.users().filter(u => {
      if (filter.role !== 'all' && u.role !== filter.role) return false;
      if (filter.q) {
        const hay = (u.name + ' ' + u.email + ' ' + (u.company || '')).toLowerCase();
        if (!hay.includes(filter.q.toLowerCase())) return false;
      }
      return true;
    }).sort((a, b) => a.name.localeCompare(b.name));

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Administrator</p><h1>Users</h1>' +
          '<p class="sub">Manage access for drivers, parking owners and other administrators.</p></div>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-bar">' +
          '<div class="field grow"><label for="us-q">Search name, email or company</label><input id="us-q" type="search" value="' + U.esc(filter.q) + '" placeholder="Search users…" /></div>' +
          '<div class="field"><label for="us-role">Role</label><select id="us-role">' +
            ['all', 'driver', 'owner', 'admin'].map(r => '<option value="' + r + '"' + (filter.role === r ? ' selected' : '') + '>' + (r === 'all' ? 'All roles' : r.charAt(0).toUpperCase() + r.slice(1)) + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>User</th><th>Role</th><th class="hide-md">Joined</th><th>Status</th><th>Change role</th><th></th></tr></thead><tbody>' +
        users.map(u => {
          const isMe = u.id === me.id;
          const roleOptions = ['driver', 'owner', 'admin'].map(r => '<option value="' + r + '"' + (u.role === r ? ' selected' : '') + '>' + r.charAt(0).toUpperCase() + r.slice(1) + '</option>').join('');
          return '<tr>' +
            '<td><div class="user-cell"><span class="avatar sm">' + U.esc(U.initials(u.name)) + '</span><div><strong>' + U.esc(u.name) + (isMe ? ' <span class="pill neutral tiny">you</span>' : '') + '</strong><br /><span class="muted small">' + U.esc(u.email) + '</span></div></div></td>' +
            '<td><span class="pill neutral">' + u.role.charAt(0).toUpperCase() + u.role.slice(1) + '</span></td>' +
            '<td class="hide-md">' + U.fmtDate(u.joined) + '</td>' +
            '<td>' + U.statusPill(u.status) + '</td>' +
            '<td>' + (isMe ? '<span class="muted small">—</span>' : '<select class="mini-select" data-role-for="' + u.id + '" aria-label="Role for ' + U.esc(u.name) + '">' + roleOptions + '</select>') + '</td>' +
            '<td class="row-actions">' +
              (isMe ? '' :
                '<button class="btn ghost tiny" type="button" data-suspend="' + u.id + '">' + (u.status === 'active' ? 'Suspend' : 'Reactivate') + '</button>' +
                '<button class="btn ghost tiny danger-text" type="button" data-delete-user="' + u.id + '">Delete</button>') +
            '</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
        (users.length ? '' : '<div class="empty-state"><h3>No users match</h3><p>Try a different search or role.</p></div>') +
      '</div>';

    const q = page.querySelector('#us-q');
    q.addEventListener('input', () => { filter.q = q.value; Admin.users(page); });
    page.querySelector('#us-role').addEventListener('change', e => { filter.role = e.target.value; Admin.users(page); });

    U.bind(page, 'change', Admin.users, async e => {
      const sel = e.target.closest('[data-role-for]');
      if (!sel) return;
      const user = DB.user(sel.getAttribute('data-role-for'));
      if (!user) return;
      const yes = await U.confirm('Change ' + user.name + '’s role to ' + sel.value + '? Their dashboard and permissions change immediately.', { title: 'Change role', confirmLabel: 'Change role' });
      if (!yes) { Admin.users(page); return; }
      DB.updateUser(user.id, { role: sel.value });
      U.toast('Role updated to ' + sel.value + ' for ' + user.name + '.');
      Admin.users(page);
    });

    U.bind(page, 'click', Admin.users, async e => {
      const sus = e.target.closest('[data-suspend]');
      if (sus) {
        const user = DB.user(sus.getAttribute('data-suspend'));
        if (!user) return;
        const next = user.status === 'active' ? 'suspended' : 'active';
        if (next === 'suspended') {
          const yes = await U.confirm('Suspend ' + user.name + '? They cannot log in until you reactivate the account.', { title: 'Suspend account', confirmLabel: 'Suspend account', danger: true });
          if (!yes) return;
        }
        DB.updateUser(user.id, { status: next });
        U.toast(next === 'active' ? 'Account reactivated.' : 'Account suspended.');
        Admin.users(page);
        return;
      }

      const del = e.target.closest('[data-delete-user]');
      if (del) {
        const user = DB.user(del.getAttribute('data-delete-user'));
        if (!user) return;
        const yes = await U.confirm('Delete ' + user.name + '? Their confirmed bookings and listings are removed too. This cannot be undone.', { title: 'Delete account', confirmLabel: 'Delete account', danger: true });
        if (!yes) return;
        DB.deleteUser(user.id);
        U.toast('Account deleted.');
        Admin.users(page);
      }
    });
  };

  /* Flash the row that just changed, so the result is easy to see. */
  function markChanged(page, id) {
    const row = page.querySelector('tr[data-row="' + id + '"]');
    if (!row) return;
    row.classList.add('is-updated');
    if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  }

  Admin.spaces = function (page) {
    const filter = Admin._spaces || (Admin._spaces = { q: '', status: 'all' });
    const spaces = DB.spaces().filter(s => {
      if (filter.status !== 'all' && s.status !== filter.status) return false;
      if (filter.q) {
        const owner = DB.user(s.ownerId);
        const hay = (s.name + ' ' + s.address + ' ' + s.area + ' ' + (owner ? owner.name : '')).toLowerCase();
        if (!hay.includes(filter.q.toLowerCase())) return false;
      }
      return true;
    });

    page.innerHTML =
      '<div class="page-head">' +
        '<div><p class="eyebrow">Administrator</p><h1>Parking listings</h1>' +
          '<p class="sub">Approve, suspend or remove lots. Suspended lots stay in the database but disappear from driver search.</p></div>' +
        '<div class="head-actions"><a class="btn ghost small" href="#/admin/overview">' + U.icon('chart', 16) + ' Overview</a></div>' +
      '</div>' +
      '<div class="card table-card">' +
        '<div class="table-bar">' +
          '<div class="field grow"><label for="as-q">Search lot, area or owner</label><input id="as-q" type="search" value="' + U.esc(filter.q) + '" placeholder="Sea Point, Lena…" /></div>' +
          '<div class="field"><label for="as-status">Status</label><select id="as-status">' +
            ['all', 'active', 'paused', 'suspended'].map(s => '<option value="' + s + '"' + (filter.status === s ? ' selected' : '') + '>' + (s === 'all' ? 'All statuses' : s.charAt(0).toUpperCase() + s.slice(1)) + '</option>').join('') +
          '</select></div>' +
        '</div>' +
        '<div class="table-wrap"><table class="data"><thead><tr><th>Listing</th><th>Owner</th><th>Rate</th><th class="hide-md">Bays</th><th>Bookings</th><th>Status</th><th></th></tr></thead><tbody>' +
        spaces.map(s => {
          const owner = DB.user(s.ownerId);
          const count = DB.reservations().filter(r => r.spaceId === s.id && r.status === 'confirmed').length;
          return '<tr data-row="' + s.id + '">' +
            '<td><strong>' + U.esc(s.name) + '</strong><br /><span class="muted small">' + U.esc(s.address) + '</span></td>' +
            '<td>' + U.esc(owner ? owner.name : 'Unknown') + '<br /><span class="muted small">' + U.esc(owner ? owner.company || owner.role : '') + '</span></td>' +
            '<td>' + U.money(s.pricePerHour) + '</td><td class="hide-md">' + s.capacity + '</td><td>' + count + '</td>' +
            '<td>' + U.statusPill(s.status) + '</td>' +
            '<td class="row-actions">' +
              (s.status === 'active'
                ? '<button class="btn ghost tiny" type="button" data-suspend-space="' + s.id + '">Suspend</button>'
                : '<button class="btn ghost tiny" type="button" data-approve-space="' + s.id + '">Approve</button>') +
              '<button class="btn ghost tiny danger-text" type="button" data-delete-space="' + s.id + '">Delete</button>' +
            '</td></tr>';
        }).join('') +
        '</tbody></table></div>' +
        (spaces.length ? '' : '<div class="empty-state"><h3>No listings match</h3><p>Change the status filter or search term.</p></div>') +
      '</div>';

    const q = page.querySelector('#as-q');
    q.addEventListener('input', () => { filter.q = q.value; Admin.spaces(page); });
    page.querySelector('#as-status').addEventListener('change', e => { filter.status = e.target.value; Admin.spaces(page); });

    U.bind(page, 'click', Admin.spaces, async e => {
      const sus = e.target.closest('[data-suspend-space]');
      if (sus) {
        const space = DB.space(sus.getAttribute('data-suspend-space'));
        if (!space) return;
        const yes = await U.confirm('Suspend “' + space.name + '”? It will be removed from driver search and the owner cannot reactivate it.', { title: 'Suspend listing', confirmLabel: 'Suspend listing', danger: true });
        if (!yes) return;
        DB.updateSpace(space.id, { status: 'suspended' });
        U.toast('Listing suspended.');
        Admin.spaces(page);
        markChanged(page, space.id);
        return;
      }

      const approve = e.target.closest('[data-approve-space]');
      if (approve) {
        const space = DB.space(approve.getAttribute('data-approve-space'));
        if (!space) return;
        const yes = await U.confirm('Approve “' + space.name + '”? It goes live and drivers can book it straight away.', { title: 'Approve listing', confirmLabel: 'Approve listing' });
        if (!yes) return;
        DB.updateSpace(space.id, { status: 'active' });
        U.toast('Listing approved and live.');
        Admin.spaces(page);
        markChanged(page, space.id);
        return;
      }

      const del = e.target.closest('[data-delete-space]');
      if (del) {
        const space = DB.space(del.getAttribute('data-delete-space'));
        if (!space) return;
        const yes = await U.confirm('Delete “' + space.name + '” and cancel its bookings? This cannot be undone.', { title: 'Delete listing', confirmLabel: 'Delete listing', danger: true });
        if (!yes) return;
        DB.deleteSpace(space.id);
        U.toast('Listing deleted.');
        Admin.spaces(page);
      }
    });
  };

  PE.Admin = Admin;
})();
