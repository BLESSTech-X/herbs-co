const SITE = "https://wellness-a3c.pages.dev";
const COOKIE = "hbw_oauth_state";
export async function onRequestGet({ request, env }) {
  const missing = ["GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET"].filter((key) => !env[key]);
  if (missing.length) {
    return new Response("GitHub OAuth is missing: " + missing.join(", ") + ". Check the Production environment for this Pages project, then redeploy.", {
      status: 503,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" }
    });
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