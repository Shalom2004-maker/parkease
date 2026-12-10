/* Leaflet helpers: the search map, markers and the coordinate picker. */
window.PE = window.PE || {};

(function () {
  const MapKit = {};
  let map = null;
  let layer = null;
  let markers = {};

  MapKit.hasLeaflet = function () { return !!window.L; };

  MapKit.create = function (el, options) {
    const opts = options || {};
    MapKit.reset();
    if (!el) return null;
    if (!window.L) {
      el.innerHTML = '<div class="map-fallback"><strong>Map unavailable</strong><span>Check the internet connection and reload.</span></div>';
      return null;
    }
    map = L.map(el, {
      zoomControl: true,
      scrollWheelZoom: opts.scrollWheelZoom !== false,
      attributionControl: true
    }).setView(opts.center || [-33.935, 18.425], opts.zoom || 11);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    layer = L.layerGroup().addTo(map);
    if (opts.onClick) map.on('click', e => opts.onClick(e.latlng));
    setTimeout(() => { if (map) map.invalidateSize(); }, 120);
    return map;
  };

  MapKit.reset = function () {
    if (map) {
      try { map.remove(); } catch (e) { /* already gone */ }
    }
    map = null;
    layer = null;
    markers = {};
  };

  function pinIcon(price, tone) {
    return L.divIcon({
      className: 'map-pin-wrap',
      html: '<span class="map-pin ' + (tone || '') + '">' + price + '</span>',
      iconSize: [58, 30],
      iconAnchor: [29, 15]
    });
  }

  /* spaces: array of {space, free}. onReserve receives a space id. */
  MapKit.showSpaces = function (items, options) {
    if (!map || !layer) return;
    const opts = options || {};
    layer.clearLayers();
    markers = {};

    const points = [];
    items.forEach(item => {
      const s = item.space;
      const free = item.free;
      const tone = free > 0 ? '' : 'full';
      const marker = L.marker([s.lat, s.lng], { icon: pinIcon('R' + s.pricePerHour, tone), title: s.name });
      marker.bindPopup(
        '<div class="popup">' +
          '<strong>' + PE.U.esc(s.name) + '</strong>' +
          '<span class="popup-sub">' + PE.U.esc(s.address) + '</span>' +
          '<div class="popup-row"><span>' + PE.U.money(s.pricePerHour) + ' / hour</span><span>' +
            (free > 0 ? free + ' of ' + s.capacity + ' free' : 'Fully booked') + '</span></div>' +
          (free > 0
            ? '<button class="btn primary tiny" type="button" data-reserve="' + s.id + '">Reserve this bay</button>'
            : '<span class="popup-note">Change the time to see bays</span>') +
        '</div>',
        { closeButton: true, minWidth: 210 }
      );
      marker.on('click', () => { if (opts.onSelect) opts.onSelect(s.id); });
      marker.addTo(layer);
      markers[s.id] = marker;
      points.push([s.lat, s.lng]);
    });

    if (points.length && opts.fit !== false) {
      map.fitBounds(points, { padding: [40, 40], maxZoom: 13 });
    }
  };

  MapKit.focus = function (id) {
    const marker = markers[id];
    if (!marker || !map) return;
    map.setView(marker.getLatLng(), Math.max(map.getZoom(), 14), { animate: true });
    marker.openPopup();
  };

  /* Small map for choosing a listing coordinate. */
  MapKit.picker = function (el, lat, lng, onChange) {
    if (!el || !window.L) return;
    const startLat = Number(lat) || -33.935;
    const startLng = Number(lng) || 18.425;
    const m = L.map(el).setView([startLat, startLng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(m);
    const marker = L.marker([startLat, startLng], { draggable: true }).addTo(m);
    m.on('click', e => {
      marker.setLatLng(e.latlng);
      onChange(e.latlng.lat, e.latlng.lng);
    });
    marker.on('dragend', () => {
      const ll = marker.getLatLng();
      onChange(ll.lat, ll.lng);
    });
    setTimeout(() => m.invalidateSize(), 150);
  };

  window.PE.Map = MapKit;
})();
