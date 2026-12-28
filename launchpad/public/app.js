import { validate } from "./schema.mjs";
const $ = (s) => document.querySelector(s),
  cards = $("#cards"),
  category = $("#category"),
  search = $("#search"),
  modal = $("dialog"),
  content = $("#content");
const el = (tag, text, cls) => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function button(label, action) {
  const b = el("button", label);
  b.onclick = action;
  return b;
}
function link(label, url) {
  const a = el("a", label);
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  return a;
}
function show(title, ...items) {
  content.replaceChildren(el("h2", title), ...items);
  modal.showModal();
}
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || [];
  } catch {
    return [];
  }
};
let apps = [],
  observations = {},
  owner = false,
  tab = 0,
  favorites = read("favorites"),
  recent = read("recent"),
  list = read("list") === true;
function save(k, v) {
  if (!owner)
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
}
function details(a) {
  const items = [
    a.category,
    a.description,
    a.status + (a.code ? " · HTTP " + a.code : ""),
    a.checked
      ? "Checked " + new Date(a.checked).toLocaleString()
      : "No recorded check",
    a.provider,
    a.url,
    a.version && "Version " + a.version,
    a.updated &&
      "Repository updated " + new Date(a.updated).toLocaleDateString(),
    a.sha && "Source HEAD " + a.sha,
    "PWA · " + (a.pwa || "Unknown"),
  ]
    .filter(Boolean)
    .map((t) => el("p", t));
  if (a.repo)
    items.push(link("GitHub ↗", "https://github.com/bamussel23/" + a.repo));
  if (a.docs) items.push(link("Docs ↗", a.docs));
  if (a.url)
    items.push(
      button("Copy URL", async (e) => {
        const b = e.target;
        try {
          await navigator.clipboard.writeText(a.url);
          b.textContent = "Copied";
        } catch {
          b.textContent = "Select the URL above";
        }
      }),
    );
  show(a.name, ...items);
}
function render() {
  document
    .querySelectorAll("nav button")
    .forEach((b, i) => b.setAttribute("aria-pressed", tab === i));
  cards.classList.toggle("list", list);
  $("#view").textContent = list ? "⊞ Grid" : "☷ List";
  const rows = apps
    .map((a) => {
      const o = observations[a.id];
      return o?.url === a.url &&
        o?.checked &&
        ["Live", "Unreachable", "Unverified"].includes(a.status)
        ? { ...a, ...o }
        : a;
    })
    .filter(
      (a) =>
        (!category.value || category.value === a.category) &&
        [a.name, a.category, a.description]
          .join(" ")
          .toLowerCase()
          .includes(search.value.trim().toLowerCase()) &&
        (!tab ||
          (tab === 1 && favorites.includes(a.id)) ||
          (tab === 2 && recent.includes(a.id)) ||
          (tab === 3 && a.updated)),
    );
  if (tab === 2)
    rows.sort((a, b) => recent.indexOf(a.id) - recent.indexOf(b.id));
  if (tab === 3)
    rows.sort((a, b) => Date.parse(b.updated) - Date.parse(a.updated));
  $("#summary").textContent =
    (navigator.onLine ? "" : "Offline · ") +
    rows.length +
    " apps · " +
    rows.filter((a) => a.status === "Live").length +
    " live at last check";
  cards.replaceChildren();
  for (const a of rows) {
    const card = el("article", ""),
      top = el("div", "", "top"),
      actions = el("div", "", "actions");
    const fav = favorites.includes(a.id);
    const star = button(fav ? "★" : "☆", () => {
      favorites = fav
        ? favorites.filter((id) => id !== a.id)
        : favorites.concat(a.id);
      save("favorites", favorites);
      render();
    });
    star.setAttribute("aria-label", "Favorite " + a.name);
    star.setAttribute("aria-pressed", fav);
    top.append(
      el(
        "b",
        a.name
          .split(" ")
          .map((x) => x[0])
          .join("")
          .slice(0, 3)
          .toUpperCase(),
      ),
      el("span", "● " + a.status, a.status === "Live" ? "live" : ""),
      star,
    );
    if (a.url) {
      const launch = link("Launch ↗", a.url);
      launch.onclick = () => {
        recent = [a.id, ...recent.filter((id) => id !== a.id)].slice(0, 20);
        save("recent", recent);
      };
      actions.append(launch);
    }
    actions.append(button("Details", () => details(a)));
    card.append(top, el("h2", a.name), el("p", a.description), actions);
    cards.append(card);
  }
  if (!rows.length) cards.append(el("p", "No applications in this selection."));
}
function reset(rows) {
  apps = rows;
  tab = 0;
  search.value = "";
  category.replaceChildren(
    new Option("All categories", ""),
    ...[...new Set(rows.map((a) => a.category))].map((c) => new Option(c, c)),
  );
  render();
}
document.querySelectorAll("nav button").forEach(
  (b, i) =>
    (b.onclick = () => {
      tab = i;
      render();
    }),
);
category.onchange =
  search.oninput =
  window.ononline =
  window.onoffline =
    render;
$("#view").onclick = () => {
  list = !list;
  save("list", list);
  render();
};
$("#install").onclick = () =>
  show(
    "Install Launchpad",
    el(
      "p",
      "iPhone · Open in Safari, tap Share, then Add to Home Screen and Add.",
    ),
    el(
      "p",
      "Android or desktop · Open the Chrome or Edge menu and choose Install app or Add to Home screen.",
    ),
    el(
      "p",
      "Only the public directory is available offline. Opening apps requires a connection.",
    ),
  );
$("#owner").onclick = () => {
  if (owner) {
    location.reload();
    return;
  }
  const key = el("input", "");
  key.type = "password";
  key.placeholder = "Owner key";
  key.autocomplete = "off";
  const msg = el("p", "Access requires an owner key.");
  show(
    "Owner directory",
    msg,
    key,
    button("Unlock", async () => {
      try {
        const res = await fetch("/api/owner", {
          method: "POST",
          headers: { Authorization: "Bearer " + key.value },
          cache: "no-store",
          redirect: "error",
        });
        if (!res.ok) throw Error();
        const rows = validate(await res.json(), "owner");
        if (!modal.open || !key.isConnected) return;
        owner = true;
        observations = {};
        favorites = [];
        recent = [];
        $("#owner").textContent = "Lock";
        modal.close();
        reset(rows);
      } catch {
        msg.textContent = "Access denied or unavailable.";
      } finally {
        key.value = "";
      }
    }),
  );
};
modal.onclose = () => content.replaceChildren();
window.onpagehide = () => {
  if (owner) {
    cards.replaceChildren();
    content.replaceChildren();
    category.replaceChildren();
    search.value = "";
  }
};
window.onpageshow = (e) => {
  if (e.persisted && owner) location.reload();
};
$("#manage").onclick = () => {
  const file = el("input", "");
  file.type = "file";
  file.accept = ".json";
  const note = el(
    "p",
    "Import previews a replacement in memory. Reload to discard. Publish only after review.",
  );
  file.onchange = async () => {
    try {
      const rows = validate(
        JSON.parse(await file.files[0].text()),
        owner ? "owner" : "public",
      );
      observations = {};
      reset(rows);
      modal.close();
    } catch {
      note.textContent = "Invalid registry. Check the schema and access class.";
    }
  };
  show(
    "Registry",
    note,
    file,
    button("Export JSON", () => {
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(apps, null, 2)], { type: "application/json" }),
      );
      const a = el("a", "");
      a.href = url;
      a.download = (owner ? "owner" : "registry") + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }),
  );
};
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js");
try {
  const rows = validate(await (await fetch("/registry.json")).json());
  observations = await fetch("/status.json")
    .then((r) => r.json())
    .catch(() => ({}));
  if (!owner) reset(rows);
} catch {
  $("#summary").textContent = "Directory unavailable. Reconnect and reload.";
}
