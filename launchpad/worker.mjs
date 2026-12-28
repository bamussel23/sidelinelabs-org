import { validate } from "./public/schema.mjs";
export default {
  async fetch(req, env) {
    const headers = {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
    };
    const deny = () => new Response("{}", { status: 403, headers });
    if (
      new URL(req.url).pathname != "/api/owner" ||
      req.method !== "POST" ||
      !env.OWNER_KEY ||
      env.OWNER_KEY.length < 32 ||
      !env.OWNER_DIRECTORY
    )
      return deny();
    const bytes = (s) => new TextEncoder().encode(s);
    const token = bytes(req.headers.get("authorization") || "");
    const expected = bytes("Bearer " + env.OWNER_KEY);
    if (
      token.length !== expected.length ||
      !crypto.subtle.timingSafeEqual(token, expected)
    )
      return deny();
    try {
      return Response.json(
        validate(
          JSON.parse(await env.OWNER_DIRECTORY.get("registry")),
          "owner",
        ),
        { headers },
      );
    } catch {
      return deny();
    }
  },
};
