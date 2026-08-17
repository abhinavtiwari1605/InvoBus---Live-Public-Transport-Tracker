// frontend/app.js
// const BASE_URL    = "https://invo-bus.onrender.com";
const BASE_URL   = ""; // empty = same origin as frontend
// ── All stops cache (loaded once from API) ──
let allStops = [];

document.addEventListener("DOMContentLoaded", async () => {

  // ── Load all stops for autocomplete ──
  await loadStops();

  // ── Setup autocomplete for both inputs ──
  setupAutocomplete("from-input", "from-dropdown");
  setupAutocomplete("to-input",   "to-dropdown");

  // ── NAV PAGE SWITCHING ──
  const navLinks   = document.querySelectorAll(".nav-link, .mob-link");
  const pages      = document.querySelectorAll(".page");
  const mobileMenu = document.getElementById("mobile-menu");
  const hamburger  = document.getElementById("hamburger");
  

  navLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const target = link.dataset.page;
      pages.forEach((p) => p.classList.remove("active"));
      document.getElementById(`page-${target}`)?.classList.add("active");
      navLinks.forEach((l) => l.classList.remove("active"));
      document.querySelectorAll(`[data-page="${target}"]`).forEach((l) =>
        l.classList.add("active")
      );
      mobileMenu?.classList.remove("open");
      hamburger?.classList.remove("open");
    });
  });

  // ── HAMBURGER ──
  hamburger?.addEventListener("click", () => {
    hamburger.classList.toggle("open");
    mobileMenu?.classList.toggle("open");
  });

  // ── SWAP BUTTON ──
  document.getElementById("swap-btn")?.addEventListener("click", () => {
    const fromInput = document.getElementById("from-input");
    const toInput   = document.getElementById("to-input");
    const temp      = fromInput.value;
    fromInput.value = toInput.value;
    toInput.value   = temp;
  });

  // ── SEARCH ──
  document.getElementById("search-btn")?.addEventListener("click", handleSearch);
  document.getElementById("from-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSearch();
  });
  document.getElementById("to-input")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleSearch();
  });

  // ── BACK BUTTON ──
  document.getElementById("back-btn")?.addEventListener("click", () => {
    document.getElementById("results-panel").style.display = "none";
    document.querySelector(".search-card").style.display   = "block";
    document.getElementById("from-input").value = "";
    document.getElementById("to-input").value   = "";
  });

  // ── Close dropdowns when clicking outside ──
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".autocomplete-wrap")) {
      closeAllDropdowns();
    }
  });

  // ── CONTACT FORM ──
  document.getElementById("contact-send-btn")?.addEventListener("click", () => {
    const success = document.getElementById("contact-success");
    success.style.display = "flex";
    setTimeout(() => { success.style.display = "none"; }, 4000);
  });

});

// ─────────────────────────────────────────────
// LOAD STOPS FROM API
// ─────────────────────────────────────────────
async function loadStops() {
  try {
    const res  = await fetch(`${BASE_URL}/api/buses/stops/all`);
    const data = await res.json();
    allStops   = data.stops || [];
  } catch (err) {
    console.warn("Could not load stops for autocomplete:", err);
  }
}

// ─────────────────────────────────────────────
// AUTOCOMPLETE SETUP
// ─────────────────────────────────────────────
function setupAutocomplete(inputId, dropdownId) {
  const input    = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);

  if (!input || !dropdown) return;

  input.addEventListener("input", () => {
    const query = input.value.trim().toLowerCase();

    if (query.length < 1) {
      closeDropdown(dropdown);
      return;
    }

    // Filter matching stops
    const matches = allStops.filter((stop) =>
      stop.name.toLowerCase().includes(query)
    );

    renderDropdown(dropdown, matches, input);
  });

  input.addEventListener("focus", () => {
    const query = input.value.trim().toLowerCase();
    if (query.length >= 1) {
      const matches = allStops.filter((s) =>
        s.name.toLowerCase().includes(query)
      );
      renderDropdown(dropdown, matches, input);
    }
  });
}

function renderDropdown(dropdown, matches, input) {
  dropdown.innerHTML = "";

  if (matches.length === 0) {
    dropdown.innerHTML = `<div class="ac-empty">No stops found</div>`;
    dropdown.classList.add("open");
    return;
  }

  matches.forEach((stop) => {
    const item = document.createElement("div");
    item.className = "ac-item";
    item.innerHTML = `
      <i class="fa-solid fa-location-dot"></i>
      <span>${stop.name}</span>
    `;
    item.addEventListener("mousedown", (e) => {
      e.preventDefault(); // prevent input blur before click fires
      input.value = stop.name;
      closeDropdown(dropdown);
      hideAlert();
    });
    dropdown.appendChild(item);
  });

  dropdown.classList.add("open");
}

function closeDropdown(dropdown) {
  dropdown.classList.remove("open");
  dropdown.innerHTML = "";
}

function closeAllDropdowns() {
  document.querySelectorAll(".autocomplete-dropdown").forEach(closeDropdown);
}

// ─────────────────────────────────────────────
// SEARCH HANDLER
// ─────────────────────────────────────────────
async function handleSearch() {
  closeAllDropdowns();

  const from = document.getElementById("from-input").value.trim();
  const to   = document.getElementById("to-input").value.trim();

  if (!from || !to) {
    showAlert("Please enter both From and To stop names.");
    return;
  }
  if (from.toLowerCase() === to.toLowerCase()) {
    showAlert("From and To stops cannot be the same.");
    return;
  }
  hideAlert();

  const searchBtn = document.getElementById("search-btn");
  searchBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Searching...`;
  searchBtn.disabled  = true;

  try {
    const res  = await fetch(
      `${BASE_URL}/api/buses?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    );
    const data = await res.json();

    if (!res.ok) {
      showAlert(data.message || "Something went wrong.");
      return;
    }

    renderResults(data.buses, from, to);

  } catch (err) {
    showAlert("Could not connect to server. Is the backend running?");
  } finally {
    searchBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> Search Buses`;
    searchBtn.disabled  = false;
  }
}

// ─────────────────────────────────────────────
// RENDER RESULTS
// ─────────────────────────────────────────────
function renderResults(buses, from, to) {
  const panel      = document.getElementById("results-panel");
  const container  = document.getElementById("bus-container");
  const routeLabel = document.getElementById("route-label");

  routeLabel.innerHTML = `
    <span style="color:var(--text);font-weight:700">${from}</span>
    <i class="fa-solid fa-arrow-right" style="color:var(--teal);font-size:11px;margin:0 7px"></i>
    <span style="color:var(--text);font-weight:700">${to}</span>
  `;

  document.querySelector(".search-card").style.display = "none";
  panel.style.display = "block";

  if (!buses || buses.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-bus-slash"></i>
        <p>No buses found</p>
        <small>No buses run between these stops. Try different names.</small>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <p style="font-size:12px;color:var(--muted);margin-bottom:12px;font-weight:600">
      ${buses.length} BUS${buses.length > 1 ? "ES" : ""} FOUND
    </p>
  `;

  const list = document.createElement("div");
  list.className = "bus-list";

  buses.forEach((bus) => {
    const isLive   = bus.isLive && bus.isOnTrip;
    const lastSeen = bus.lastSeen ? timeAgo(bus.lastSeen) : "No data";

    const item = document.createElement("div");
    item.className = "bus-item";
    item.innerHTML = `
      <div>
        <div class="bus-number">${bus.busNumber}</div>
        <div class="bus-time">Route ${bus.route.routeNumber} · ${bus.route.routeName}</div>
        <div style="margin-top:5px">
          <span style="
            display:inline-flex;align-items:center;gap:4px;
            font-size:11px;font-weight:600;padding:3px 9px;border-radius:20px;
            ${isLive
              ? "background:var(--teal-bg);color:var(--teal)"
              : "background:var(--bg);color:var(--muted);border:1px solid var(--border)"}
          ">
            <span style="
              width:6px;height:6px;border-radius:50%;
              background:${isLive ? "var(--teal)" : "var(--muted)"};
              display:inline-block;
              ${isLive ? "animation:livePulse 1.5s infinite" : ""}
            "></span>
            ${isLive ? "Live" : "Offline · " + lastSeen}
          </span>
        </div>
      </div>
      <button
        class="track-btn"
        onclick="goToTracking('${bus._id}','${encodeURIComponent(from)}','${encodeURIComponent(to)}')"
      >
        Track <i class="fa-solid fa-arrow-right" style="font-size:10px"></i>
      </button>
    `;
    list.appendChild(item);
  });

  container.appendChild(list);
}

// ─────────────────────────────────────────────
// GO TO TRACKING PAGE
// ─────────────────────────────────────────────
function goToTracking(busId, from, to) {
  window.location.href = `tracking.html?busId=${busId}&from=${from}&to=${to}`;
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function showAlert(msg) {
  const box = document.getElementById("alert-box");
  document.getElementById("alert-text").textContent = msg;
  box.style.display = "flex";
}
function hideAlert() {
  document.getElementById("alert-box").style.display = "none";
}
function timeAgo(dateStr) {
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60)   return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}