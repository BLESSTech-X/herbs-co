const SITE = "https://wellness-a3c.pages.dev";
const COOKIE = "hbw_oauth_state";

function page(message) {
  const payload = JSON.stringify(message).replace(/</g, "\\u003c");
  const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>GitHub authorisation</title></head>
<body><p id="status">Completing secure sign-in…</p>
<script>
(function () {
  const opener = window.opener;
  const payload = ${payload};
  if (!opener) {
    document.getElementById("status").textContent = "The sign-in window lost its connection to the admin page. Close this window and try again.";
    return;
  }
  let completed = false;
  window.addEventListener("message", function (event) {
    if (event.source !== opener || event.origin !== ${JSON.stringify(SITE)} || completed) return;
    if (event.data !== "authorizing:github") return;
    completed = true;
    opener.postMessage(payload, event.origin);
    document.getElementById("status").textContent = "Sign-in complete. You can close this window.";
    window.close();
  });
  opener.postMessage("authorizing:github", "*");
  setTimeout(function () {
    if (!completed) document.getElementById("status").textContent = "Waiting for the admin page. If this stays open, close it and reload the admin page before trying again.";
  }, 2500);
})();
</script></body></html>`;
  return new Response(html, {
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }
  });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const state = (request.headers.get("Cookie") || "")
    .split(";")
    .map(x => x.trim())
    .find(x => x.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  const clear = COOKIE + "=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0";

  if (url.searchParams.has("error")) {
    const r = page("authorization:github:failure:" + (url.searchParams.get("error_description") || url.searchParams.get("error")));
    r.headers.set("Set-Cookie", clear);
    return r;
  }

  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  if (!code || !state || !returnedState || state !== returnedState) {
    const r = page("authorization:github:failure:OAuth state validation failed. Please close this window and try again.");
    r.headers.set("Set-Cookie", clear);
    return r;
  }

  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    const r = page("authorization:github:failure:GitHub OAuth credentials are unavailable to this deployment.");
    r.headers.set("Set-Cookie", clear);
    return r;
  }

  const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Accept": "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code
    })
  });
  const data = await tokenResponse.json();

  if (!tokenResponse.ok || !data.access_token) {
    const r = page("authorization:github:failure:" + (data.error_description || data.error || "GitHub token exchange failed."));
    r.headers.set("Set-Cookie", clear);
    return r;
  }

  const r = page("authorization:github:success:" + JSON.stringify({ token: data.access_token, provider: "github" }));
  r.headers.set("Set-Cookie", clear);
  return r;
}
