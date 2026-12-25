import type { Severity } from "@/lib/api/types"

export interface Check {
  severity: Severity
  title: string
  /** What panga did. */
  request: string
  /** What came back. The lines that start with "!" are the problem. */
  answer: string[]
  advice: string
}

const JSON_TYPE = "Content-Type: application/json"

export const CHECKS: Check[] = [
  {
    severity: "CRITICAL",
    title: "Answers without a login",
    request: "GET /orders, without a key",
    answer: ["!200 OK", JSON_TYPE, "", '[{ "id": 812, "total": 49.9 }, …]'],
    advice: "Check the key or token before returning any data.",
  },
  {
    severity: "CRITICAL",
    title: "Accepts a made-up key",
    request: "GET /invoices, with a made-up key",
    answer: ["!200 OK", JSON_TYPE, "", '[{ "id": 77, "paid": true }, …]'],
    advice: "Check that the key is a real one, not only that there is one.",
  },
  {
    severity: "CRITICAL",
    title: "Secret key in the response",
    request: "GET /settings",
    answer: [
      "200 OK",
      JSON_TYPE,
      "",
      "{",
      '  "currency": "EUR",',
      '!  "paymentKey": "sk_live_••••••••"',
      "}",
    ],
    advice: "Replace this key now, then remove it from the response.",
  },
  {
    severity: "HIGH",
    title: "Password in the response",
    request: "GET /users",
    answer: [
      "200 OK",
      JSON_TYPE,
      "",
      "{",
      '  "name": "Ada",',
      '!  "password": "$2b$10$••••••••"',
      "}",
    ],
    advice: "Return only the fields the client needs. Never return passwords.",
  },
  {
    severity: "HIGH",
    title: "Login token in the response",
    request: "GET /sessions",
    answer: [
      "200 OK",
      JSON_TYPE,
      "",
      "{",
      '  "device": "iPhone",',
      '!  "token": "eyJhbGci••••••••"',
      "}",
    ],
    advice: "Remove it. Anyone who copies the token can act as that user.",
  },
  {
    severity: "HIGH",
    title: "Any website can read a logged-in user's data",
    request: "GET /profile, from another website",
    answer: [
      "200 OK",
      "!Access-Control-Allow-Origin: https://panga-check.example",
      "!Access-Control-Allow-Credentials: true",
    ],
    advice: "Allow only the websites you know.",
  },
  {
    severity: "MEDIUM",
    title: "Crashes instead of refusing",
    request: "GET /refunds, without a key",
    answer: ["!500 Internal Server Error", JSON_TYPE],
    advice: "Answer 401 when the key or token is missing or wrong.",
  },
  {
    severity: "MEDIUM",
    title: "Code details in the response",
    request: "GET /reports",
    answer: [
      "500 Internal Server Error",
      "",
      "TypeError: Cannot read properties of undefined",
      "!    at buildReport (/app/src/reports.js:42:17)",
    ],
    advice: "Return a short error, and keep the details in your own logs.",
  },
  {
    severity: "MEDIUM",
    title: "Database error in the response",
    request: "GET /search",
    answer: [
      "500 Internal Server Error",
      "",
      '!ERROR: syntax error at or near "ORDER"',
    ],
    advice: "Keep the details in your logs, and use query parameters.",
  },
  {
    severity: "MEDIUM",
    title: "Personal data that anyone can read",
    request: "GET /stores, without a key",
    answer: ["200 OK", "", "{", '!  "owner": "a•••@shop.example"', "}"],
    advice: "Ask for a login, or remove the emails and phone numbers.",
  },
  {
    severity: "MEDIUM",
    title: "Also answers without encryption",
    request: "GET http://api.shop.example",
    answer: ["!200 OK", JSON_TYPE],
    advice: "Redirect http to https, or close port 80.",
  },
  {
    severity: "LOW",
    title: "Browsers may use it without encryption",
    request: "GET /products",
    answer: ["200 OK", JSON_TYPE, "!No Strict-Transport-Security"],
    advice: "Send that header, so browsers always use https.",
  },
  {
    severity: "LOW",
    title: "Browsers may guess the type of a response",
    request: "GET /products",
    answer: ["200 OK", JSON_TYPE, "!No X-Content-Type-Options"],
    advice: "Send “nosniff”, so data is never treated as a web page.",
  },
  {
    severity: "LOW",
    title: "Shows which software it runs",
    request: "GET /products",
    answer: ["200 OK", JSON_TYPE, "!X-Powered-By: Express"],
    advice: "Remove it. It tells attackers which weaknesses to try.",
  },
  {
    severity: "INFO",
    title: "Personal data in the response",
    request: "GET /customers",
    answer: ["200 OK", "", "{", '!  "phone": "+31 6 •••• ••12"', "}"],
    advice: "Check that the client really needs it.",
  },
  {
    severity: "INFO",
    title: "No sign of a rate limit",
    request: "GET /products",
    answer: ["200 OK", JSON_TYPE, "!No RateLimit headers"],
    advice: "Check that you limit how many requests one client can send.",
  },
]
