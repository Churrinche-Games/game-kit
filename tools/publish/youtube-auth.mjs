#!/usr/bin/env node
// Signs in to YouTube once, as the studio's channel, and keeps the refresh token for the tools.
//
//   node tools/publish/youtube-auth.mjs
//
// Reads the Desktop OAuth client from ~/keys/churrinche-youtube-client.json
// (YOUTUBE_CLIENT_FILE) and writes ~/keys/churrinche-youtube-token.json (YOUTUBE_TOKEN_FILE).
// Opens Google's sign-in in the browser: pick the Churrinche Games channel in the account picker.
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { pkcePair, authUrl, exchangeCode, readClient, saveToken, youtubeClient } from "./youtube.mjs";

const clientFile = process.env.YOUTUBE_CLIENT_FILE ?? join(homedir(), "keys", "churrinche-youtube-client.json");
const tokenFile = process.env.YOUTUBE_TOKEN_FILE ?? join(homedir(), "keys", "churrinche-youtube-token.json");
const WAIT_MS = 5 * 60 * 1000;

const client = readClient(clientFile);
const { verifier, challenge } = pkcePair();
const state = randomBytes(16).toString("hex");

// Google sends the browser back to this one-shot server on 127.0.0.1 with the code.
let redirect = "";
const code = await new Promise((resolve, reject) => {
  const timer = setTimeout(() => {
    server.close();
    reject(new Error("no answer from the browser in 5 minutes"));
  }, WAIT_MS);
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    if (url.pathname !== "/") {
      res.writeHead(404).end();
      return;
    }
    const ok = url.searchParams.get("state") === state && url.searchParams.get("code");
    res.writeHead(ok ? 200 : 400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(ok ? "Listo: you can close this tab." : `Sign-in failed: ${url.searchParams.get("error") ?? "bad answer"}`);
    clearTimeout(timer);
    server.close();
    if (ok) resolve(url.searchParams.get("code"));
    else reject(new Error(`sign-in failed: ${url.searchParams.get("error") ?? "state or code missing"}`));
  });
  server.listen(0, "127.0.0.1", () => {
    redirect = `http://127.0.0.1:${server.address().port}`;
    const link = authUrl(client, redirect, challenge, state);
    console.log(`Opening Google's sign-in. If no browser opens, visit:\n${link}\n`);
    execFile("open", [link], () => {});
  });
});

const token = await exchangeCode(client, code, verifier, redirect);
saveToken(tokenFile, token);
const channel = await youtubeClient({ clientFile, tokenFile }).channel();
console.log(`Signed in as the channel "${channel.title}" (${channel.id}). Token saved to ${tokenFile}.`);
