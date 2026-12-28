export function validate(rows, access = "public") {
  const ids = new Set();
  for (const a of rows) {
    if (
      !a ||
      Object.keys(a).some(
        (k) =>
          !"id name category description access status repo sha updated pwa url provider version docs"
            .split(" ")
            .includes(k) ||
          typeof a[k] !== "string" ||
          a[k].length > 500,
      ) ||
      !a.name ||
      !a.category ||
      !a.description ||
      a.access !== access ||
      !a.id ||
      a.id in Object.prototype ||
      !/^[\w-]+$/.test(a.id) ||
      ids.has(a.id) ||
      ![
        "Live",
        "Unreachable",
        "Unverified",
        "Local",
        "Archived",
        "In Development",
      ].includes(a.status) ||
      (a.repo && !/^[\w-][\w.-]*$/.test(a.repo)) ||
      (a.sha && !/^[a-f0-9]{40}$/.test(a.sha)) ||
      (a.updated && !Number.isFinite(Date.parse(a.updated)))
    )
      throw Error("Invalid registry entry");
    for (const link of [a.url, a.docs])
      if (link) {
        const u = new URL(link);
        if (
          u.protocol !== "https:" ||
          u.username ||
          u.password ||
          u.search ||
          u.hash ||
          u.port ||
          u.href !== link
        )
          throw Error("Invalid URL");
      }
    ids.add(a.id);
  }
  if (!Array.isArray(rows)) throw Error("Expected array");
  return rows;
}
