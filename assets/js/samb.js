// Clean URLs: show /accounts instead of /accounts.html, and / instead of /index.html or /login.
(function () {
  var p = location.pathname, clean = p.replace(/\/(index|login)(\.html)?$/, "/").replace(/\.html$/, "");
  if (clean !== p) history.replaceState(null, "", clean + location.search + location.hash);
})();

/* ==========================================================================
   SAMB e-Billing V1 prototype — shared data, app shell and helpers.
   All data below is FICTIONAL mock data for the prototype.
   Load this BEFORE Alpine (Alpine is loaded with `defer`).
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------------------------------------------------
     Theme (persisted)
     ---------------------------------------------------------------------- */
  const THEME_KEY = "samb-theme";
  const savedTheme = localStorage.getItem(THEME_KEY) || "samb";
  document.documentElement.setAttribute("data-theme", savedTheme);

  /* ----------------------------------------------------------------------
     Mock data
     ---------------------------------------------------------------------- */
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Simple mock domestic tariff: RM0.60/m³ for first 20 m³, RM1.15/m³ after; min charge RM6.00
  function tariff(m3) {
    const t1 = Math.min(m3, 20) * 0.6;
    const t2 = Math.max(m3 - 20, 0) * 1.15;
    return Math.max(6, +(t1 + t2).toFixed(2));
  }

  function fmtDate(d) {
    return String(d.getDate()).padStart(2, "0") + "-" + MONTHS[d.getMonth()] + "-" + d.getFullYear();
  }

  /**
   * Build a ledger (oldest → newest), then return newest first.
   * usage: 12 monthly m³ values ending Nov 2026.
   * payments: { [monthIndex]: {day, amount, ref, channel} }
   */
  function buildLedger(usage, startReading, startBalance, payments, prefix) {
    const rows = [];
    let reading = startReading;
    let balance = startBalance;
    for (let i = 0; i < usage.length; i++) {
      const d = new Date(2025, 11 + i, 28); // Dec 2025 … Nov 2026
      reading += usage[i];
      const amt = tariff(usage[i]);
      balance = +(balance + amt).toFixed(2);
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      rows.push({
        type: "BIL",
        date: fmtDate(d),
        iso: d.toISOString().slice(0, 10),
        docNo: prefix + mm + d.getFullYear(),
        reason: "",
        reading,
        cons: usage[i],
        debit: amt,
        credit: 0,
        balance,
        updated: fmtDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)),
        month: MONTHS[d.getMonth()] + "-" + String(d.getFullYear()).slice(2),
      });
      const p = payments[i];
      if (p) {
        const pd = new Date(d.getFullYear(), d.getMonth() + 1, p.day);
        balance = +(balance - p.amount).toFixed(2);
        rows.push({
          type: "RCP",
          date: fmtDate(pd),
          iso: pd.toISOString().slice(0, 10),
          docNo: p.ref,
          reason: p.channel,
          reading: 0,
          cons: 0,
          debit: 0,
          credit: p.amount,
          balance,
          updated: fmtDate(new Date(pd.getFullYear(), pd.getMonth(), pd.getDate() + 3)),
          month: MONTHS[pd.getMonth()] + "-" + String(pd.getFullYear()).slice(2),
        });
      }
    }
    return rows.reverse();
  }

  const accounts = [
    {
      id: "21298358-31984240",
      category: "OWNER",
      status: "ACTIVE",
      nickname: "Home — Bukit Cheng",
      name: "AHMAD FAIZAL BIN ROSLAN",
      ic: "870512-04-5521",
      meter: "G15AN09943",
      tariff: "Domestic (Residential)",
      address: {
        house: "NO. 2",
        street: "JALAN TBC 20",
        town: "TAMAN BUKIT CHENG",
        city: "AYER KEROH",
        state: "MELAKA",
        postcode: "75250",
      },
      usage: [14, 17, 27, 25, 17, 12, 12, 11, 11, 15, 14, 16],
      ledger: null,
    },
    {
      id: "10701413-21401405",
      category: "TENANT",
      status: "ACTIVE",
      nickname: "Shop — Kota Laksamana",
      name: "AHMAD FAIZAL BIN ROSLAN",
      ic: "870512-04-5521",
      meter: "M12BK44107",
      tariff: "Commercial",
      address: {
        house: "NO. 18",
        street: "JALAN KOTA LAKSAMANA 3/5",
        town: "TAMAN KOTA LAKSAMANA",
        city: "MELAKA",
        state: "MELAKA",
        postcode: "75200",
      },
      usage: [22, 24, 21, 26, 30, 28, 23, 25, 27, 29, 26, 31],
      ledger: null,
    },
  ];

  accounts[0].ledger = buildLedger(accounts[0].usage, 640, 4.95, {
    1: { day: 6, amount: 50.0, ref: "7AGFQSF8", channel: "FPX" },
    5: { day: 9, amount: 40.0, ref: "78TIASBK", channel: "JomPAY" },
    9: { day: 12, amount: 40.0, ref: "8C2KD1QZ", channel: "Card" },
  }, "B");
  accounts[1].ledger = buildLedger(accounts[1].usage, 1180, 0, {
    0: { day: 5, amount: 25.0, ref: "9KQ7ZB21", channel: "Counter" },
    2: { day: 7, amount: 20.0, ref: "9MT4XA90", channel: "FPX" },
    4: { day: 10, amount: 60.0, ref: "A1B3RT55", channel: "FPX" },
    7: { day: 3, amount: 60.0, ref: "A4XK0P12", channel: "JomPAY" },
  }, "C");

  accounts.forEach((a) => {
    const lastBill = a.ledger.find((r) => r.type === "BIL");
    const lastPay = a.ledger.find((r) => r.type === "RCP");
    a.balance = a.ledger[0].balance;
    a.lastUsage = lastBill.cons;
    a.lastReading = lastBill.date;
    a.lastReadingValue = lastBill.reading;
    a.lastPayment = lastPay ? lastPay.date : "—";
    a.lastPaymentAmount = lastPay ? lastPay.credit : 0;
    a.dueDate = "28-Dec-2026";
  });

  const user = {
    name: "AHMAD FAIZAL BIN ROSLAN",
    short: "Ahmad Faizal",
    initials: "AF",
    ic: "870512-04-5521",
    email: "faizal.roslan@example.com",
    mobile: "012-345 6789",
    home: "06-231 4455",
    office: "",
    since: "14-Mar-2021",
  };

  const notifications = [
    { icon: "lucide:receipt-text", tone: "primary", title: "Nov 2026 bill issued", body: "Account 21298358-31984240", time: "6 days ago" },
    { icon: "lucide:alert-triangle", tone: "warning", title: "Outstanding balance — shop account", body: "Please settle by 28-Dec-2026", time: "6 days ago" },
    { icon: "lucide:wrench", tone: "info", title: "Scheduled supply interruption", body: "Ayer Keroh, 10 Dec 2026, 9am – 5pm", time: "2 days ago" },
  ];

  /* ----------------------------------------------------------------------
     Helpers
     ---------------------------------------------------------------------- */
  const rm = (n) =>
    (n < 0 ? "-" : "") + "RM " + Math.abs(n).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const num = (n) => Number(n).toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function toast(message, tone) {
    let wrap = document.getElementById("samb-toasts");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "samb-toasts";
      wrap.className = "toast toast-top toast-end z-[80] no-print";
      document.body.appendChild(wrap);
    }
    const el = document.createElement("div");
    el.className = "alert alert-" + (tone || "success") + " shadow-lg text-sm rise";
    el.innerHTML =
      '<iconify-icon icon="' +
      (tone === "error" ? "lucide:circle-x" : tone === "info" ? "lucide:info" : "lucide:circle-check") +
      '" class="text-lg"></iconify-icon><span></span>';
    el.querySelector("span").textContent = message;
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  /* Account number mask: 8 digits - 8 digits (manual: "pastikan no akaun dimasukkan bersama '-'") */
  function maskAccount(v) {
    const d = String(v).replace(/\D/g, "").slice(0, 16);
    return d.length > 8 ? d.slice(0, 8) + "-" + d.slice(8) : d;
  }

  /* Manual: min 8 chars, 1 uppercase, 1 number */
  function passwordRules(pw, confirm) {
    return {
      length: pw.length >= 8,
      upper: /[A-Z]/.test(pw),
      number: /\d/.test(pw),
      match: pw.length > 0 && pw === confirm,
    };
  }

  /* ----------------------------------------------------------------------
     Alpine store (shared across shell + page)
     ---------------------------------------------------------------------- */
  document.addEventListener("alpine:init", () => {
    const savedAcct = localStorage.getItem("samb-account");
    window.Alpine.store("samb", {
      user,
      accounts,
      notifications,
      accountId: accounts.some((a) => a.id === savedAcct) ? savedAcct : accounts[0].id,
      theme: savedTheme,
      get account() {
        return this.accounts.find((a) => a.id === this.accountId) || this.accounts[0];
      },
      get totalDue() {
        return this.accounts.reduce((s, a) => s + Math.max(a.balance, 0), 0);
      },
      setAccount(id) {
        this.accountId = id;
        localStorage.setItem("samb-account", id);
      },
      toggleTheme() {
        this.theme = this.theme === "samb" ? "samb-dark" : "samb";
        document.documentElement.setAttribute("data-theme", this.theme);
        localStorage.setItem(THEME_KEY, this.theme);
        window.dispatchEvent(new CustomEvent("samb-theme"));
      },
    });
  });

  /* ----------------------------------------------------------------------
     App shell (sidebar + topbar), injected around <div id="page">
     ---------------------------------------------------------------------- */
  const NAV = [
    { section: "My e-Billing" },
    { key: "dashboard", href: "dashboard", icon: "lucide:layout-dashboard", label: "Dashboard" },
    { key: "accounts", href: "accounts", icon: "lucide:droplets", label: "My Accounts" },
    { key: "bills", href: "bills", icon: "lucide:receipt-text", label: "Bills & Payments" },
    { key: "pay", href: "pay", icon: "lucide:wallet", label: "Pay Bill" },
    { section: "Settings" },
    { key: "profile", href: "profile", icon: "lucide:user-round", label: "Profile & Security" },
    { key: "contact", href: "contact", icon: "lucide:life-buoy", label: "Help & Contact" },
    { section: "SAMB Admin (demo)" },
    { key: "admin", href: "admin-approvals", icon: "lucide:shield-check", label: "Pre-Reg Approvals", badge: "4" },
  ];

  function navHTML(active) {
    return NAV.map((n) => {
      if (n.section)
        return '<li class="mt-5 mb-1.5 px-3.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">' + n.section + "</li>";
      return (
        '<li><a href="' + n.href + '" class="nav-link' + (n.key === active ? " active" : "") + '">' +
        '<iconify-icon icon="' + n.icon + '" class="text-lg"></iconify-icon><span class="grow">' + n.label + "</span>" +
        (n.badge ? '<span class="badge badge-sm border-0 bg-accent text-accent-content">' + n.badge + "</span>" : "") +
        "</a></li>"
      );
    }).join("");
  }

  function buildShell() {
    const page = document.getElementById("page");
    if (!page) return;
    const key = document.body.dataset.page || "";
    const title = document.body.dataset.title || "";
    const crumb = document.body.dataset.crumb || title;
    const showSwitcher = document.body.dataset.switcher !== "off";

    const drawer = document.createElement("div");
    drawer.className = "drawer lg:drawer-open min-h-screen";
    drawer.innerHTML = `
      <input id="samb-drawer" type="checkbox" class="drawer-toggle" />
      <div class="drawer-content flex min-h-screen flex-col">
        <header class="samb-topbar no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-base-300 px-3 sm:px-6">
          <label for="samb-drawer" class="btn btn-ghost btn-square btn-sm lg:hidden" aria-label="Open menu">
            <iconify-icon icon="lucide:menu" class="text-xl"></iconify-icon>
          </label>
          <div class="min-w-0 flex-1">
            <div class="breadcrumbs hidden overflow-visible p-0 text-xs text-base-content/60 sm:block">
              <ul><li><a href="dashboard">Home</a></li><li>${crumb}</li></ul>
            </div>
            <h1 class="font-display truncate text-base font-semibold leading-tight sm:text-lg">${title}</h1>
          </div>
          <div class="ms-auto flex items-center gap-1.5 sm:gap-2">
            ${showSwitcher ? `
            <label class="select select-sm hidden w-64 md:flex" title="Active account">
              <iconify-icon icon="lucide:droplet" class="text-primary"></iconify-icon>
              <select x-data :value="$store.samb.accountId" @change="$store.samb.setAccount($event.target.value)" aria-label="Select account">
                <template x-for="a in $store.samb.accounts" :key="a.id">
                  <option :value="a.id" :selected="a.id === $store.samb.accountId" x-text="a.id + ' · ' + a.category"></option>
                </template>
              </select>
            </label>` : ""}
            <button x-data class="btn btn-ghost btn-circle btn-sm" @click="$store.samb.toggleTheme()" aria-label="Toggle theme">
              <iconify-icon x-show="$store.samb.theme === 'samb'" icon="lucide:moon" class="text-lg"></iconify-icon>
              <iconify-icon x-show="$store.samb.theme !== 'samb'" x-cloak icon="lucide:sun" class="text-lg"></iconify-icon>
            </button>
            <div class="dropdown dropdown-end" x-data>
              <div tabindex="0" role="button" class="btn btn-ghost btn-circle btn-sm indicator" aria-label="Notifications">
                <span class="indicator-item badge badge-error badge-xs size-2 p-0 top-1 right-1"></span>
                <iconify-icon icon="lucide:bell" class="text-lg"></iconify-icon>
              </div>
              <div tabindex="0" class="dropdown-content card card-sm z-40 mt-3 w-80 border border-base-300 bg-base-100 shadow-xl">
                <div class="flex items-center justify-between border-b border-base-300 px-4 py-3">
                  <p class="font-medium">Notifications</p><span class="badge badge-sm badge-primary badge-soft">3 new</span>
                </div>
                <ul class="divide-y divide-base-200">
                  <template x-for="n in $store.samb.notifications">
                    <li class="flex gap-3 px-4 py-3 hover:bg-base-200/60">
                      <span class="grid size-9 shrink-0 place-items-center rounded-full" :class="'bg-' + n.tone + '/12 text-' + n.tone">
                        <iconify-icon :icon="n.icon"></iconify-icon>
                      </span>
                      <div class="min-w-0 text-sm">
                        <p class="font-medium leading-snug" x-text="n.title"></p>
                        <p class="text-base-content/60 text-xs" x-text="n.body"></p>
                        <p class="text-base-content/40 mt-0.5 text-[11px]" x-text="n.time"></p>
                      </div>
                    </li>
                  </template>
                </ul>
              </div>
            </div>
            <div class="dropdown dropdown-end">
              <div tabindex="0" role="button" class="btn btn-ghost btn-sm gap-2 px-1.5 sm:px-2">
                <span class="avatar avatar-placeholder"><span class="bg-primary text-primary-content size-8 rounded-full text-xs font-semibold">${user.initials}</span></span>
                <span class="hidden text-start text-xs leading-tight xl:block"><span class="block font-medium">${user.short}</span><span class="text-base-content/60">Customer</span></span>
                <iconify-icon icon="lucide:chevron-down" class="hidden text-base-content/50 xl:inline-block"></iconify-icon>
              </div>
              <ul tabindex="0" class="dropdown-content menu z-40 mt-3 w-56 rounded-box border border-base-300 bg-base-100 p-2 shadow-xl">
                <li class="menu-title"><span class="truncate">${user.email}</span></li>
                <li><a href="profile"><iconify-icon icon="lucide:user-round"></iconify-icon>Profile</a></li>
                <li><a href="accounts"><iconify-icon icon="lucide:droplets"></iconify-icon>My Accounts</a></li>
                <li><a href="contact"><iconify-icon icon="lucide:life-buoy"></iconify-icon>Help</a></li>
                <li class="mt-1 border-t border-base-300 pt-1"><a href="./" class="text-error"><iconify-icon icon="lucide:log-out"></iconify-icon>Log Out</a></li>
              </ul>
            </div>
          </div>
        </header>
        <main id="samb-main" class="flex-1 p-4 sm:p-6 lg:p-8"></main>
        <footer class="no-print flex flex-wrap items-center justify-between gap-2 border-t border-base-300 px-4 py-4 text-xs text-base-content/55 sm:px-8">
          <span>© 2026 Syarikat Air Melaka Berhad · e-Billing SAMB</span>
          <span class="flex gap-4"><a class="link-hover" href="contact">Contact Us</a><a class="link-hover" href="#">Privacy Policy</a><a class="link-hover" href="prototype-map">Prototype map</a></span>
        </footer>
      </div>
      <div class="drawer-side z-40 no-print">
        <label for="samb-drawer" class="drawer-overlay" aria-label="Close menu"></label>
        <aside class="samb-sidebar flex h-full flex-col">
          <a href="dashboard" class="flex items-center gap-3 px-5 pt-5 pb-4">
            <span class="grid size-10 place-items-center rounded-xl bg-white p-1.5"><img src="assets/img/samb-mark.png" alt="SAMB" class="h-full object-contain"/></span>
            <span class="leading-tight"><span class="font-display block text-base font-bold tracking-wide text-white">SAMB</span><span class="text-[11px] text-white/55">e-Billing Portal</span></span>
          </a>
          <div class="mx-4 mb-2 rounded-xl border border-white/10 bg-white/5 p-3" x-data>
            <p class="text-[11px] text-white/50">Total amount due</p>
            <p class="font-display text-xl font-semibold text-white" x-text="'RM ' + $store.samb.totalDue.toFixed(2)"></p>
            <a href="pay" class="btn btn-accent btn-sm mt-2 w-full"><iconify-icon icon="lucide:wallet"></iconify-icon>Pay Now</a>
          </div>
          <ul class="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">${navHTML(key)}</ul>
          <div class="border-t border-white/10 p-3">
            <a href="./" class="nav-link"><iconify-icon icon="lucide:log-out" class="text-lg"></iconify-icon>Log Out</a>
          </div>
        </aside>
      </div>`;

    page.parentNode.insertBefore(drawer, page);
    drawer.querySelector("#samb-main").appendChild(page);
  }

  /* ----------------------------------------------------------------------
     Auth layout brand panel, injected into <aside id="auth-aside">
     ---------------------------------------------------------------------- */
  function buildAuthAside() {
    const el = document.getElementById("auth-aside");
    if (!el) return;
    el.className = "samb-hero samb-wave lg:sticky lg:top-0 lg:h-screen hidden overflow-hidden text-white lg:flex lg:flex-col lg:justify-between p-10 xl:p-14";
    el.innerHTML = `
      <a href="./" class="flex items-center gap-3">
        <span class="grid size-12 place-items-center rounded-2xl bg-white p-2 shadow-lg"><img src="assets/img/samb-mark.png" alt="SAMB" class="h-full object-contain"/></span>
        <span class="leading-tight"><span class="font-display block text-lg font-bold tracking-wider">SAMB</span><span class="text-xs text-white/65">Syarikat Air Melaka Berhad</span></span>
      </a>
      <div class="max-w-md">
        <p class="badge border-0 bg-white/15 text-white backdrop-blur">e-Billing Portal</p>
        <h2 class="font-display mt-4 text-4xl font-semibold leading-tight xl:text-5xl">Your water account, <span class="text-[#5ff5df]">clear as water.</span></h2>
        <p class="mt-4 text-white/75">View bills, track usage and pay for every SAMB account you own or rent — all in one place.</p>
        <ul class="mt-8 space-y-3 text-sm text-white/85">
          <li class="flex items-center gap-3"><span class="grid size-8 place-items-center rounded-lg bg-white/10"><iconify-icon icon="lucide:file-text"></iconify-icon></span>Download a copy of any bill, anytime</li>
          <li class="flex items-center gap-3"><span class="grid size-8 place-items-center rounded-lg bg-white/10"><iconify-icon icon="lucide:chart-spline"></iconify-icon></span>Monthly usage &amp; billing vs payment trends</li>
          <li class="flex items-center gap-3"><span class="grid size-8 place-items-center rounded-lg bg-white/10"><iconify-icon icon="lucide:layers"></iconify-icon></span>Manage multiple accounts (owner &amp; tenant)</li>
        </ul>
      </div>
      <p class="text-xs text-white/50">© 2026 Syarikat Air Melaka Berhad · samb.com.my</p>`;
  }

  buildShell();
  buildAuthAside();

  window.SAMB = { accounts, user, rm, num, toast, maskAccount, passwordRules, tariff };
})();
