import type { HttpMethod, Severity } from "@/lib/api/types"

export interface DemoFinding {
  id: string
  severity: Severity
  title: string
  path: string
  /** What a scan takes off the score for this severity. */
  cost: number
  fix: string
}

const get = (path: string) => ({ method: "GET" as HttpMethod, path })
const skip = (method: HttpMethod, path: string) => ({ method, path })

/** Made up, and in the order in which a real scan would go through it. */
export const DEMO_ENDPOINTS = [
  get("/basket"),
  skip("DELETE", "/basket"),
  get("/brands"),
  get("/categories"),
  get("/coupons"),
  get("/customers"),
  skip("POST", "/customers"),
  get("/deliveries"),
  get("/health"),
  get("/invoices"),
  get("/orders"),
  skip("POST", "/orders"),
  get("/payments"),
  get("/products"),
  get("/profile"),
  get("/refunds"),
  get("/reports"),
  get("/reviews"),
  get("/search"),
  get("/stock"),
  get("/stores"),
  get("/users"),
  skip("PATCH", "/users"),
  get("/vouchers"),
].map((endpoint) => ({
  ...endpoint,
  id: `${endpoint.method} ${endpoint.path}`,
}))

export const DEMO_FINDINGS: DemoFinding[] = [
  {
    id: "GET /orders",
    severity: "CRITICAL",
    title: "Answers without a login",
    path: "/orders",
    cost: 25,
    fix: "Now refuses requests without a key",
  },
  {
    id: "GET /reports",
    severity: "MEDIUM",
    title: "Code details in the response",
    path: "/reports",
    cost: 5,
    fix: "Now sends a short error",
  },
  {
    id: "GET /stores",
    severity: "MEDIUM",
    title: "Personal data that anyone can read",
    path: "/stores",
    cost: 5,
    fix: "Email addresses removed",
  },
  {
    id: "GET /users",
    severity: "HIGH",
    title: "Password in the response",
    path: "/users",
    cost: 15,
    fix: "Field removed",
  },
]
