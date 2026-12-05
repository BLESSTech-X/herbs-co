const SITE = "https://wellness-a3c.pages.dev";
const COOKIE = "hbw_oauth_state";
function page(message) {
  const safe = JSON.stringify(message).replace(/</g, "\\u003c");
  return new Response("<!doctype html><meta charset=utf-8><title>GitHub authorisation</title><p>Completing secure sign-in…</p><script>if(window.opener){window.opener.postMessage(" + safe + "," + JSON.stringify(SITE) + ");}window.close();</script>", {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
  });
}
export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const state = (request.headers.get("Cookie") || "").split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  const clear = COOKIE + "=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";
  if (url.searchParams.has("error")) return new Response(page("authorization:github:failure:" + (url.searchParams.get("error_description") || url.searchParams.get("error"))).body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "Set-Cookie": clear } });
  const code = url.searchParams.get("code"), returnedState = url.searchParams.get("state");
  if (!code || !state || !returnedState || state !== returnedState) {
    const r = page("authorization:github:failure:OAuth state validation failed. Please close this window and try again.");
    r.headers.set("Set-Cookie", clear); return r;
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    const r = page("authorization:github:failure:GitHub OAuth is not configured."); r.headers.set("Set-Cookie", clear); return r;
  }
  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Accept": "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ client_id: env.GITHUB_CLIENT_ID, client_secret: env.GITHUB_CLIENT_SECRET, code })
  });
  const data = await tokenResponse.json();
  if (!tokenResponse.ok || !data.access_token) {
    const r = page("authorization:github:failure:" + (data.error_description || data.error || "GitHub token exchange failed."));
    r.headers.set("Set-Cookie", clear); return r;
  }
  const r = page("authorization:github:success:" + JSON.stringify({ token: data.access_token }));
  r.headers.set("Set-Cookie", clear); return r;
}