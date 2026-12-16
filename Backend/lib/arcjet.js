// arcjet.js
import arcjet, { tokenBucket, shield, detectBot } from "@arcjet/node";
import "dotenv/config";

const isDev = process.env.NODE_ENV !== "production";

// Initialize arcjet
export const aj = arcjet({
  key: process.env.ARCJET_KEY,
  // Use "ip.src" (not "ip.scr" — that was a typo causing fingerprint errors)
  // In development, IP is 127.0.0.1 so we fall back to no custom characteristic
  characteristics: isDev ? [] : ["ip.src"],
  rules: [
    // Shield: protect from common web attacks (SQLi, XSS, etc.)
    shield({ mode: isDev ? "DRY_RUN" : "LIVE" }),
    // Bot detection — block scrapers, allow search engines
    detectBot({
      mode: isDev ? "DRY_RUN" : "LIVE",
      allow: [
        "CATEGORY:SEARCH_ENGINE",
        // See full list: https://arcjet.com/bot-list
      ],
    }),
    // Rate limiting per IP. A single page load (products, orders, notifications,
    // conversations, messages) plus background refreshes needs more than the old
    // 5 req/10s, which throttled normal users. 30 req/10s with a burst of 60
    // still blocks scraping/brute-force bursts.
    tokenBucket({
      mode: isDev ? "DRY_RUN" : "LIVE",
      refillRate: 30,
      capacity: 60,
      interval: 10,
    }),
  ],
});