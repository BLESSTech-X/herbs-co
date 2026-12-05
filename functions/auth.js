const SITE = "https://wellness-a3c.pages.dev";
const COOKIE = "hbw_oauth_state";
export async function onRequestGet({ request, env }) {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return new Response("GitHub OAuth is not configured. Add GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET in Cloudflare Pages environment variables.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
  const state = crypto.randomUUID();
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  url.searchParams.set("redirect_uri", SITE + "/callback");
  url.searchParams.set("scope", "repo,user");
  url.searchParams.set("state", state);
  return new Response(null, { status: 302, headers: {
    "Location": url.toString(),
    "Set-Cookie": COOKIE + "=" + state + "; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600",
    "Cache-Control": "no-store"
  }});
}