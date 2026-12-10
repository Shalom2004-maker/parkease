/* ParkEase data layer. A browser-only prototype store: all records live in
   localStorage, so there is no server and no real payment processing. */
window.PE = window.PE || {};

(function () {
  const KEY = 'parkease.v1';

  const FEATURES = [
    '24/7 access', 'Covered', 'CCTV', 'EV charging',
    'Near beach', 'Security guard', 'Wheelchair access', 'Card only'
  ];

  let state = null;

  function day(offset) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  }

  function seed() {
    return {
      counters: { u: 8, s: 9, r: 11, b: 2 },
      sessionUserId: null,
      users: [
        { id: 'u_1', name: 'Ava Daniels', email: 'driver@parkease.test', password: 'driver123', role: 'driver', phone: '+27 82 555 0181', plate: 'CA 418 902', status: 'active', joined: day(-71) },
        { id: 'u_2', name: 'Lena Mokoena', email: 'owner@parkease.test', password: 'owner123', role: 'owner', phone: '+27 83 210 7744', company: 'Coastal Parking Co.', status: 'active', joined: day(-190) },
        { id: 'u_3', name: 'Thabo Nkosi', email: 'thabo@example.com', password: 'driver123', role: 'driver', phone: '+27 84 330 2299', plate: 'CJ 552 118', status: 'active', joined: day(-44) },
        { id: 'u_4', name: 'Priya Raman', email: 'priya@example.com', password: 'driver123', role: 'driver', phone: '+27 81 774 6612', plate: 'CY 903 447', status: 'active', joined: day(-21) },
        { id: 'u_5', name: 'Riaan Botha', email: 'riaan@harbourside.test', password: 'owner123', role: 'owner', phone: '+27 82 118 0034', company: 'Harbour Side Parking', status: 'active', joined: day(-310) },
        { id: 'u_6', name: 'Sam Fielding', email: 'admin@parkease.test', password: 'admin123', role: 'admin', phone: '+27 21 555 0100', company: 'ParkEase Operations', status: 'active', joined: day(-420) },
        { id: 'u_7', name: 'Nomsa Khumalo', email: 'nomsa@example.com', password: 'driver123', role: 'driver', phone: '+27 79 442 8871', plate: 'CF 221 806', status: 'active', joined: day(-9) },
        { id: 'u_8', name: 'Gary Petersen', email: 'gary@example.com', password: 'driver123', role: 'driver', phone: '+27 76 900 5512', plate: 'CB 774 129', status: 'suspended', joined: day(-120) }
      ],
      spaces: [
        { id: 's_1', ownerId: 'u_2', name: 'Sea Point Promenade Deck', address: 'Beach Road, Sea Point', area: 'Sea Point', lat: -33.9180, lng: 18.3850, pricePerHour: 32, capacity: 12, features: ['24/7 access', 'CCTV', 'Near beach'], description: 'Open-air bays metres from the promenade. Level access, lit at night.', status: 'active', rating: 4.8, reviews: 214, created: day(-160) },
        { id: 's_2', ownerId: 'u_2', name: 'Camps Bay Tidal Pool Lot', address: 'Victoria Road, Camps Bay', area: 'Camps Bay', lat: -33.9508, lng: 18.3776, pricePerHour: 55, capacity: 8, features: ['Near beach', 'Security guard', 'Card only'], description: 'Small premium lot opposite the tidal pools. Best for beach days.', status: 'active', rating: 4.7, reviews: 168, created: day(-140) },
        { id: 's_3', ownerId: 'u_5', name: 'Waterfront Pier Garage', address: 'Dock Road, V&A Waterfront', area: 'Waterfront', lat: -33.9036, lng: 18.4207, pricePerHour: 45, capacity: 40, features: ['Covered', 'CCTV', 'EV charging', '24/7 access'], description: 'Covered multi-level garage a short walk from the mall and the pier.', status: 'active', rating: 4.9, reviews: 402, created: day(-300) },
        { id: 's_4', ownerId: 'u_5', name: 'Muizenberg Surf Lot', address: 'Beach Road, Muizenberg', area: 'Muizenberg', lat: -34.1085, lng: 18.4728, pricePerHour: 22, capacity: 20, features: ['Near beach', 'Card only'], description: 'Gravel and tar bays beside the surf beach. Board rinse tap on site.', status: 'active', rating: 4.5, reviews: 96, created: day(-95) },
        { id: 's_5', ownerId: 'u_5', name: "Simon's Town Harbour Yard", address: 'Wharf Street, Simon\'s Town', area: "Simon's Town", lat: -34.1920, lng: 18.4330, pricePerHour: 28, capacity: 15, features: ['Security guard', 'CCTV'], description: 'Gated yard by the naval harbour, two minutes from the penguin boardwalk.', status: 'active', rating: 4.6, reviews: 74, created: day(-120) },
        { id: 's_6', ownerId: 'u_2', name: 'Green Point Lighthouse Park', address: 'Mouille Point, Green Point', area: 'Green Point', lat: -33.9013, lng: 18.4030, pricePerHour: 38, capacity: 10, features: ['Near beach', 'Wheelchair access'], description: 'Ten bays along the lighthouse promenade. Temporarily closed for resurfacing.', status: 'paused', rating: 4.4, reviews: 51, created: day(-80) },
        { id: 's_7', ownerId: 'u_5', name: 'Kalk Bay Station Yard', address: 'Main Road, Kalk Bay', area: 'Kalk Bay', lat: -34.1276, lng: 18.4480, pricePerHour: 25, capacity: 18, features: ['24/7 access', 'Card only'], description: 'Commuter bays next to the station and the harbour restaurants.', status: 'active', rating: 4.3, reviews: 63, created: day(-60) },
        { id: 's_8', ownerId: 'u_2', name: 'Blouberg Beachfront Bays', address: 'Otto du Plessis Road, Bloubergstrand', area: 'Bloubergstrand', lat: -33.8037, lng: 18.4620, pricePerHour: 30, capacity: 24, features: ['Near beach', 'CCTV', 'EV charging'], description: 'Wide bays with the best Table Mountain view across the bay.', status: 'active', rating: 4.7, reviews: 132, created: day(-100) },
        { id: 's_9', ownerId: 'u_5', name: 'Hout Bay Harbour Deck', address: 'Harbour Road, Hout Bay', area: 'Hout Bay', lat: -34.0480, lng: 18.3550, pricePerHour: 26, capacity: 14, features: ['Security guard', 'Near beach'], description: 'Deck parking beside the fishing harbour. Listing under review.', status: 'suspended', rating: 4.2, reviews: 38, created: day(-30) }
      ],
      reservations: [
        { id: 'r_1', spaceId: 's_1', driverId: 'u_1', driverName: 'Ava Daniels', plate: 'CA 418 902', date: day(0), start: '09:00', end: '11:00', total: 64, status: 'confirmed', createdAt: day(-1) },
        { id: 'r_2', spaceId: 's_3', driverId: 'u_1', driverName: 'Ava Daniels', plate: 'CA 418 902', date: day(1), start: '10:00', end: '13:00', total: 135, status: 'confirmed', createdAt: day(-2) },
        { id: 'r_3', spaceId: 's_2', driverId: 'u_3', driverName: 'Thabo Nkosi', plate: 'CJ 552 118', date: day(0), start: '12:00', end: '15:00', total: 165, status: 'confirmed', createdAt: day(-1) },
        { id: 'r_4', spaceId: 's_4', driverId: 'u_4', driverName: 'Priya Raman', plate: 'CY 903 447', date: day(0), start: '08:00', end: '10:00', total: 44, status: 'confirmed', createdAt: day(-2) },
        { id: 'r_5', spaceId: 's_3', driverId: 'u_4', driverName: 'Priya Raman', plate: 'CY 903 447', date: day(2), start: '09:00', end: '11:30', total: 112.5, status: 'confirmed', createdAt: day(-1) },
        { id: 'r_6', spaceId: 's_5', driverId: 'u_3', driverName: 'Thabo Nkosi', plate: 'CJ 552 118', date: day(-1), start: '10:00', end: '12:00', total: 56, status: 'completed', createdAt: day(-3) },
        { id: 'r_7', spaceId: 's_1', driverId: 'u_4', driverName: 'Priya Raman', plate: 'CY 903 447', date: day(-3), start: '15:00', end: '18:00', total: 96, status: 'completed', createdAt: day(-4) },
        { id: 'r_8', spaceId: 's_2', driverId: 'u_1', driverName: 'Ava Daniels', plate: 'CA 418 902', date: day(-8), start: '11:00', end: '13:00', total: 110, status: 'cancelled', createdAt: day(-9) },
        { id: 'r_9', spaceId: 's_7', driverId: 'u_3', driverName: 'Thabo Nkosi', plate: 'CJ 552 118', date: day(3), start: '07:00', end: '09:00', total: 50, status: 'confirmed', createdAt: day(0) },
        { id: 'r_10', spaceId: 's_8', driverId: 'u_4', driverName: 'Priya Raman', plate: 'CY 903 447', date: day(1), start: '14:00', end: '17:00', total: 90, status: 'confirmed', createdAt: day(-1) },
        { id: 'r_11', spaceId: 's_1', driverId: 'u_3', driverName: 'Thabo Nkosi', plate: 'CJ 552 118', date: day(0), start: '18:00', end: '20:00', total: 64, status: 'confirmed', createdAt: day(-1) }
      ],
      blackouts: [
        { id: 'b_1', spaceId: 's_1', date: day(2), note: 'Promenade fun run — bays closed' },
        { id: 'b_2', spaceId: 's_5', date: day(4), note: 'Harbour festival' }
      ]
    };
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage may be blocked */ }
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      state = raw ? JSON.parse(raw) : null;
    } catch (e) { state = null; }
    if (!state || !Array.isArray(state.users) || !Array.isArray(state.spaces)) {
      state = seed();
      persist();
    }
  }

  function nextId(kind) {
    state.counters[kind] = (state.counters[kind] || 0) + 1;
    return kind + '_' + state.counters[kind];
  }

  function userById(id) { return state.users.find(u => u.id === id) || null; }
  function publicUser(u) { return u ? { ...u } : null; }

  const DB = {
    FEATURES,
    init: load,

    reset() {
      state = seed();
      persist();
    },

    session() {
      if (!state.sessionUserId) return null;
      const u = userById(state.sessionUserId);
      if (!u || u.status === 'suspended') { state.sessionUserId = null; persist(); return null; }
      return publicUser(u);
    },

    login(email, password) {
      const user = state.users.find(u => u.email.toLowerCase() === String(email).trim().toLowerCase());
      if (!user) throw new Error('No account found for that email address.');
      if (user.password !== password) throw new Error('That password is incorrect.');
      if (user.status === 'suspended') throw new Error('This account is suspended. Contact the administrator.');
      state.sessionUserId = user.id;
      persist();
      return publicUser(user);
    },

    signup(data) {
      const email = String(data.email).trim().toLowerCase();
      if (state.users.some(u => u.email.toLowerCase() === email)) {
        throw new Error('An account with this email already exists.');
      }
      const user = {
        id: nextId('u'),
        name: String(data.name).trim(),
        email,
        password: data.password,
        role: data.role === 'owner' ? 'owner' : 'driver',
        phone: String(data.phone || '').trim(),
        plate: data.role === 'driver' ? String(data.plate || '').trim().toUpperCase() : '',
        company: data.role === 'owner' ? String(data.company || '').trim() : '',
        status: 'active',
        joined: day(0)
      };
      state.users.push(user);
      state.sessionUserId = user.id;
      persist();
      return publicUser(user);
    },

    logout() {
      state.sessionUserId = null;
      persist();
    },

    users() { return state.users.map(publicUser); },
    user(id) { const u = userById(id); return publicUser(u); },

    updateUser(id, patch) {
      const u = userById(id);
      if (!u) throw new Error('User not found.');
      Object.assign(u, patch);
      persist();
      return publicUser(u);
    },

    deleteUser(id) {
      const u = userById(id);
      if (!u) return;
      state.reservations.forEach(r => {
        if (r.driverId === id && r.status === 'confirmed') r.status = 'cancelled';
      });
      if (u.role === 'owner') {
        state.spaces.filter(s => s.ownerId === id).forEach(s => this.deleteSpace(s.id));
      }
      state.users = state.users.filter(x => x.id !== id);
      if (state.sessionUserId === id) state.sessionUserId = null;
      persist();
    },

    spaces() { return state.spaces.map(s => ({ ...s })); },
    space(id) { const s = state.spaces.find(x => x.id === id); return s ? { ...s } : null; },

    addSpace(data) {
      const space = {
        id: nextId('s'),
        ownerId: data.ownerId,
        name: String(data.name).trim(),
        address: String(data.address).trim(),
        area: String(data.area || '').trim(),
        lat: Number(data.lat),
        lng: Number(data.lng),
        pricePerHour: Number(data.pricePerHour),
        capacity: Number(data.capacity),
        features: Array.isArray(data.features) ? data.features.slice() : [],
        description: String(data.description || '').trim(),
        status: 'active',
        rating: 0,
        reviews: 0,
        created: day(0)
      };
      state.spaces.push(space);
      persist();
      return { ...space };
    },

    updateSpace(id, patch) {
      const s = state.spaces.find(x => x.id === id);
      if (!s) throw new Error('Listing not found.');
      Object.assign(s, patch);
      persist();
      return { ...s };
    },

    deleteSpace(id) {
      state.reservations.forEach(r => {
        if (r.spaceId === id && r.status === 'confirmed') r.status = 'cancelled';
      });
      state.blackouts = state.blackouts.filter(b => b.spaceId !== id);
      state.spaces = state.spaces.filter(s => s.id !== id);
      persist();
    },

    reservations() { return state.reservations.map(r => ({ ...r })); },
    reservation(id) { const r = state.reservations.find(x => x.id === id); return r ? { ...r } : null; },

    reservationsForDriver(id) { return state.reservations.filter(r => r.driverId === id).map(r => ({ ...r })); },
    reservationsForOwner(ownerId) {
      const ids = state.spaces.filter(s => s.ownerId === ownerId).map(s => s.id);
      return state.reservations.filter(r => ids.includes(r.spaceId)).map(r => ({ ...r }));
    },

    addReservation(data) {
      const space = state.spaces.find(s => s.id === data.spaceId);
      if (!space) throw new Error('That parking space no longer exists.');
      if (space.status !== 'active') throw new Error('This space is not taking reservations right now.');
      const free = this.availableFor(space, data.date, data.start, data.end);
      if (free < 1) throw new Error('No bays are free for that time. Try another time or space.');
      const res = {
        id: nextId('r'),
        spaceId: space.id,
        driverId: data.driverId,
        driverName: data.driverName,
        plate: String(data.plate).trim().toUpperCase(),
        date: data.date,
        start: data.start,
        end: data.end,
        total: Number(data.total),
        status: 'confirmed',
        createdAt: day(0)
      };
      state.reservations.push(res);
      persist();
      return { ...res };
    },

    cancelReservation(id) {
      const r = state.reservations.find(x => x.id === id);
      if (!r) throw new Error('Reservation not found.');
      if (r.status !== 'confirmed') throw new Error('Only confirmed reservations can be cancelled.');
      r.status = 'cancelled';
      persist();
      return { ...r };
    },

    blackouts(spaceId) {
      if (!spaceId) return state.blackouts.map(b => ({ ...b }));
      return state.blackouts.filter(b => b.spaceId === spaceId).map(b => ({ ...b }));
    },

    addBlackout(spaceId, date, note) {
      const dup = state.blackouts.some(b => b.spaceId === spaceId && b.date === date);
      if (dup) throw new Error('That date is already blocked for this space.');
      const count = state.reservations.filter(
        r => r.spaceId === spaceId && r.date === date && r.status === 'confirmed'
      ).length;
      if (count > 0) throw new Error('There are ' + count + ' confirmed booking(s) on that date. Cancel them first.');
      const b = { id: nextId('b'), spaceId, date, note: String(note || '').trim() };
      state.blackouts.push(b);
      persist();
      return { ...b };
    },

    removeBlackout(id) {
      state.blackouts = state.blackouts.filter(b => b.id !== id);
      persist();
    },

    /* Bays still free for a time window. Capacity minus overlapping bookings,
       and zero when the owner has blocked the date. */
    availableFor(space, date, start, end) {
      if (!space) return 0;
      if (space.status !== 'active') return 0;
      if (state.blackouts.some(b => b.spaceId === space.id && b.date === date)) return 0;
      const used = state.reservations.filter(r =>
        r.spaceId === space.id && r.date === date && r.status === 'confirmed' &&
        r.start < end && start < r.end
      ).length;
      return Math.max(0, space.capacity - used);
    },

    isBlackout(spaceId, date) {
      return state.blackouts.some(b => b.spaceId === spaceId && b.date === date);
    },

    stats() {
      const spaces = state.spaces;
      const reservations = state.reservations;
      const confirmed = reservations.filter(r => r.status === 'confirmed');
      return {
        users: state.users.length,
        drivers: state.users.filter(u => u.role === 'driver').length,
        owners: state.users.filter(u => u.role === 'owner').length,
        suspendedUsers: state.users.filter(u => u.status === 'suspended').length,
        spaces: spaces.length,
        activeSpaces: spaces.filter(s => s.status === 'active').length,
        pendingSpaces: spaces.filter(s => s.status !== 'active').length,
        capacity: spaces.reduce((n, s) => n + (s.status === 'active' ? s.capacity : 0), 0),
        reservations: reservations.length,
        confirmed: confirmed.length,
        completed: reservations.filter(r => r.status === 'completed').length,
        cancelled: reservations.filter(r => r.status === 'cancelled').length,
        revenue: reservations.filter(r => r.status !== 'cancelled').reduce((n, r) => n + r.total, 0)
      };
    }
  };

  load();
  DB.data = function () { return JSON.parse(JSON.stringify(state)); };
  window.PE.DB = DB;
})();
