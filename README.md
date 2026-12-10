# ParkEase

A parking reservation prototype for Cape Town's coast. Three roles share one data store: drivers, parking owners and administrators.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Driver | driver@parkease.test | driver123 |
| Parking owner | owner@parkease.test | owner123 |
| Administrator | admin@parkease.test | admin123 |

The landing page and login screen have one-click buttons for each account.

## Try these flows

**Driver**
1. Log in as the driver.
2. Change the date, time or price filter. The list and map update together.
3. Click "Reserve" on a lot, pick a time and confirm.
4. Open "My reservations" and cancel the booking. The bay goes back on sale.

**Owner**
1. Log in as the owner.
2. "Add parking space" opens a form with a map picker. Click the map to set coordinates.
3. Open "Availability" to change the rate, pause the lot or block a date.
4. "Reservations" lists every booking on your lots.

**Administrator**
1. Log in as the admin.
2. "Users" lets you change roles, suspend accounts and delete users.
3. "Listings" lets you approve or suspend lots. A suspended lot disappears from driver search.

## Notes

- This is a prototype. Data is stored in your browser only (localStorage).
- No payment is taken and no card details are collected.
- "Reset demo data" in the sidebar restores the sample data.
- The map uses OpenStreetMap tiles and needs an internet connection.

## Files

- `index.html` — app shell
- `css/app.css` — coastal-blue design system
- `js/db.js` — data store, seed data, availability rules
- `js/utils.js` — formatting, validation helpers, modal and toast
- `js/map.js` — Leaflet map, pins and coordinate picker
- `js/views-auth.js` — landing, login, sign-up
- `js/views-driver.js` — search, booking, reservations
- `js/views-owner.js` — listings, availability, bookings
- `js/views-admin.js` — overview, users, listings
- `js/app.js` — router, role guards, profile
