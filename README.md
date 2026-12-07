# SAMB e-Billing — Re-design Prototype V1

Clickable HTML prototype of the redesigned SAMB e-Billing portal. It is based on
`../USER MANUAL EBILLING.pdf` and uses the Nexus design system in
`../laravel/nexus-html@4.0.0` (Tailwind CSS v4 + daisyUI 5 + Alpine.js + Lucide icons).

All names, IC numbers, account numbers and amounts are **fictional mock data**.

## Run

Links use clean URLs (`/accounts`, not `/accounts.html`), which GitHub Pages serves automatically. The root `/` is the login page, and `/prototype-map` lists every screen. The pages load Tailwind, daisyUI, Alpine,
Iconify and ApexCharts from CDNs, so you need an internet connection.

```bash
python3 /Users/macintosh/Sites/samb/V1/serve.py 8771
```

Then go to http://localhost:8771/ (`serve.py` maps `/accounts` to `accounts.html`, like GitHub Pages; plain `http.server` does not).

**Demo login:** `demo@samb.com.my` / `Demo1234` (pre-filled on the login page, `index.html`; any other combination shows an error).

## Screens

| Area     | File                    | Source                           |
| -------- | ----------------------- | -------------------------------- |
| Public   | `index.html` (login)    | Manual                           |
| Public   | `pre-register.html`     | Manual p.2–3 (Pre-Registration)  |
| Public   | `register.html`         | Manual p.5 (Registration Form)   |
| Public   | `forgot-password.html`  | Manual p.7                       |
| Public   | `reset-password.html`   | Manual p.8 (Password Recovery)   |
| Email    | `emails.html`           | Manual p.4, 6, 8 (emails)        |
| Customer | `dashboard.html`        | Manual p.9 (Dashboard)           |
| Customer | `bill.html`             | "Copy Bill" column on dashboard  |
| Customer | `bills.html`            | Proposed: full statement         |
| Customer | `pay.html`              | "Pay Now" button (expanded flow) |
| Customer | `accounts.html`         | Proposed: multi-account          |
| Customer | `profile.html`          | Proposed: profile & security     |
| Customer | `contact.html`          | Proposed: help / FAQ             |
| Admin    | `admin-approvals.html`  | Manual p.5 (SAMB admin approval) |

## Structure

```
assets/css/samb.css   SAMB daisyUI themes (light "samb" + "samb-dark"), shell and brand styles
assets/js/samb.js     Mock data, Alpine store, sidebar/topbar shell, auth brand panel, helpers
assets/img/           SAMB logo (from the manual cover)
```

App pages put their content in `<div id="page">` and set `data-page`, `data-title`, `data-crumb`
on `<body>`. `samb.js` wraps it in the sidebar and topbar. The theme tokens use the same variable
names as Nexus `src/styles/daisyui.css`, so they can move into the Laravel/Vite build as a
`@plugin "daisyui/theme"` block.

When you change `samb.css` or `samb.js`, bump the `?v=` query in the pages so browsers load the new file.
