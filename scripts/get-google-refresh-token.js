/* eslint-disable @typescript-eslint/no-require-imports */
// One-time script: run this locally (never on a server) to get a refresh
// token for the Fitness API. Run with:
//   node scripts/get-google-refresh-token.js
//
// Prereqs: GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET set in your shell
// (or paste them directly below), from a Desktop-app OAuth client you
// created in Google Cloud Console (see README.md).
//
// Uses the "loopback" flow: this script starts a tiny local web server,
// opens the consent screen in your default browser, and Google redirects
// back to http://localhost:<port> with the authorization code — no manual
// copy-paste needed.

const { google } = require("googleapis");
const http = require("http");
const { URL } = require("url");
const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "PASTE_CLIENT_ID_HERE";
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "PASTE_CLIENT_SECRET_HERE";
const PORT = process.env.GOOGLE_OAUTH_REDIRECT_PORT
  ? Number(process.env.GOOGLE_OAUTH_REDIRECT_PORT)
  : 0;

if (CLIENT_ID === "PASTE_CLIENT_ID_HERE" || CLIENT_SECRET === "PASTE_CLIENT_SECRET_HERE") {
  console.error(
    "\n❌ GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET not found in .env.local (or your shell env)."
  );
  console.error("Add them to .env.local, or export them in this terminal first, then rerun.\n");
  process.exit(1);
}

const SCOPES = [
  "https://www.googleapis.com/auth/fitness.activity.read",
  "https://www.googleapis.com/auth/fitness.sleep.read",
  "https://www.googleapis.com/auth/fitness.body.read",
  "https://www.googleapis.com/auth/fitness.nutrition.read",
];

function createServer() {
  let oauth2Client;
  let redirectUri;
  const server = http.createServer(async (req, res) => {
    console.log(`\n[${new Date().toLocaleTimeString()}] Incoming request: ${req.url}`);
    try {
      const url = new URL(req.url, redirectUri);
      const code = url.searchParams.get("code");

      if (!code) {
        res.writeHead(400, { "Content-Type": "text/plain" });
        res.end("No code in request — close this tab and check the terminal.");
        console.log("No ?code= param found on this request — ignoring (probably a favicon request).\n");
        return;
      }

      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<h2>Success -- you can close this tab and go back to the terminal.</h2>");

      console.log("Got the authorization code. Exchanging it with Google now...");

      const timeoutMs = 15000;
      const tokenPromise = oauth2Client.getToken(code);
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error(`Timed out after ${timeoutMs / 1000}s talking to Google's token endpoint — likely blocked by antivirus/firewall/proxy on this network.`)),
          timeoutMs
        )
      );

      const { tokens } = await Promise.race([tokenPromise, timeoutPromise]);

      console.log("\n✅ Success. Add these to your .env.local:\n");
      console.log(`GOOGLE_CLIENT_ID=${CLIENT_ID}`);
      console.log(`GOOGLE_CLIENT_SECRET=${CLIENT_SECRET}`);
      console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}`);
      console.log("\nThis refresh token doesn't expire until you revoke it — safe to reuse indefinitely.");
      server.close();
      process.exit(0);
    } catch (err) {
      console.error("\n❌ Failed to exchange code for tokens:", err.message);
      if (err.response?.data) {
        console.error("Google's response:", JSON.stringify(err.response.data));
      }
      server.close();
      process.exit(1);
    }
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(
        `\n❌ Port ${PORT || "requested"} is already in use — likely a previous run of this script still open in another terminal. Close it, then rerun.\n`
      );
    } else {
      console.error("\n❌ Server error:", err.message);
    }
    process.exit(1);
  });

  return {
    server,
    setRedirect(uri) {
      redirectUri = uri;
      oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, redirectUri);
    },
  };
}

const { server, setRedirect } = createServer();

server.listen(PORT, "127.0.0.1", () => {
  const address = server.address();
  if (!address || typeof address === "string") {
    console.error("\n❌ Failed to bind local redirect server.");
    process.exit(1);
  }

  const portInUse = address.port;
  const redirectUri = `http://127.0.0.1:${portInUse}`;
  setRedirect(redirectUri);

  const authUrl = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, redirectUri).generateAuthUrl({
    access_type: "offline",
    prompt: "consent",
    scope: SCOPES,
  });

  console.log(`\nUsing Client ID: ${CLIENT_ID}`);
  console.log("(double-check this matches Cloud Console exactly if you get 'invalid_client' again)\n");
  console.log("1. Open this URL, sign in, and approve access:\n");
  console.log(authUrl);
  console.log("\n2. It'll redirect back here automatically — no code to paste. Waiting...\n");
});
