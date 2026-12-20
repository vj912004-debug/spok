#!/usr/bin/env python3
"""End-to-end smoke test for Sumesh Petroleum ERP API."""
from __future__ import annotations

import json
import sys
import urllib.error
import urllib.request

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:4000/api"
failures = 0


def req(method: str, path: str, token: str | None = None, body: dict | None = None):
    data = None if body is None else json.dumps(body).encode()
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    r = urllib.request.Request(f"{BASE}{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(r, timeout=20) as res:
            raw = res.read().decode() or "{}"
            return res.status, json.loads(raw) if raw.startswith("{") or raw.startswith("[") else raw
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            payload = json.loads(raw)
        except Exception:
            payload = raw
        return e.code, payload


def check(name: str, ok: bool, detail: str = ""):
    global failures
    mark = "OK" if ok else "FAIL"
    if not ok:
        failures += 1
    print(f"[{mark}] {name} {detail}".rstrip())


status, login = req(
    "POST",
    "/auth/login",
    body={"email": "admin@sumeshpetroleum.com", "password": "Admin@123"},
)
check("login", status in (200, 201) and isinstance(login, dict) and "accessToken" in login, str(status))
if status not in (200, 201):
    sys.exit(1)
token = login["accessToken"]

paths = [
    "/auth/me",
    "/dashboard/overview",
    "/dashboard/manufacturing",
    "/dashboard/rental",
    "/dashboard/services",
    "/customers?page=1&pageSize=5",
    "/leads?page=1&pageSize=5",
    "/quotations?page=1&pageSize=5",
    "/sales-orders?page=1&pageSize=5",
    "/products?page=1&pageSize=5",
    "/boms?page=1&pageSize=5",
    "/purchase/orders?page=1&pageSize=5",
    "/purchase/requisitions?page=1&pageSize=5",
    "/purchase/grn?page=1&pageSize=5",
    "/inventory/items?page=1&pageSize=5",
    "/inventory/warehouses",
    "/production/orders?page=1&pageSize=5",
    "/quality/inspections?page=1&pageSize=5",
    "/equipment?page=1&pageSize=5",
    "/rentals?page=1&pageSize=5",
    "/services/requests?page=1&pageSize=5",
    "/services/job-cards?page=1&pageSize=5",
    "/services/amc?page=1&pageSize=5",
    "/finance/invoices?page=1&pageSize=5",
    "/finance/payments?page=1&pageSize=5",
    "/finance/expenses?page=1&pageSize=5",
    "/reports/outstanding",
    "/notifications",
    "/ai/status",
    "/hr/employees?page=1&pageSize=5",
    "/hr/departments",
    "/logistics/vehicles",
    "/logistics/trips?page=1&pageSize=5",
    "/projects?page=1&pageSize=5",
    "/contracts?page=1&pageSize=5",
    "/documents?page=1&pageSize=5",
    "/settings",
    "/users?page=1&pageSize=5",
    "/roles",
]

for path in paths:
    code, _ = req("GET", path, token=token)
    check(path, code == 200, f"HTTP {code}")

# Write path checks
import time as _time

code, emp = req(
    "POST",
    "/hr/employees",
    token=token,
    body={
        "firstName": "Smoke",
        "lastName": "Tester",
        "email": f"smoke.tester.{int(_time.time())}@sumeshpetroleum.com",
        "designation": "QA",
    },
)
check("create employee", code in (200, 201) and isinstance(emp, dict) and emp.get("employeeCode"), str(code))

code, prj = req(
    "POST",
    "/projects",
    token=token,
    body={"name": "Smoke project", "vertical": "MANUFACTURING", "budgetAmount": 1000},
)
check("create project", code in (200, 201) and isinstance(prj, dict) and prj.get("projectNo"), str(code))

code, ai = req("POST", "/ai/chat", token=token, body={"message": "Which machines are available for rental?"})
check("ai chat tools", code in (200, 201) and isinstance(ai, dict) and bool(ai.get("reply")), str(code))

# One-click conversion paths (best-effort against seeded data)
code, sos = req("GET", "/sales-orders?page=1&pageSize=20", token=token)
check("sales-orders list", code == 200, f"HTTP {code}")
so_items = (sos or {}).get("items") if isinstance(sos, dict) else []
mo_ok = False
for so in so_items:
    code, so_full = req("GET", f"/sales-orders/{so['id']}", token=token)
    if code not in (200, 201) or not isinstance(so_full, dict):
        continue
    line = next((l for l in (so_full.get("lines") or []) if l.get("productId")), None)
    if not line:
        continue
    status = so_full.get("status")
    if status == "DRAFT":
        code, so_full = req(
            "PATCH",
            f"/sales-orders/{so['id']}",
            token=token,
            body={"status": "CONFIRMED"},
        )
        if code not in (200, 201) or not isinstance(so_full, dict):
            continue
        status = so_full.get("status", "CONFIRMED")
    if status not in ("CONFIRMED", "IN_PRODUCTION", "READY", "PARTIALLY_DISPATCHED"):
        continue
    if so_full.get("productionOrders"):
        continue
    code, mo = req(
        "POST",
        "/production/orders",
        token=token,
        body={
            "productId": line["productId"],
            "salesOrderId": so["id"],
            "quantity": float(line.get("quantity") or 1),
            "notes": f"Smoke SO→MO {so_full.get('orderNo')}",
        },
    )
    check(
        "SO→MO convert",
        code in (200, 201) and isinstance(mo, dict) and bool(mo.get("productionNo")),
        str(code),
    )
    mo_ok = True
    break
if not mo_ok:
    check("SO→MO convert", True, "skipped (no convertible SO)")

code, srs = req("GET", "/services/requests?page=1&pageSize=5", token=token)
sr_items = (srs or {}).get("items") if isinstance(srs, dict) else []
open_sr = next((r for r in sr_items if r.get("status") not in ("COMPLETED", "CANCELLED")), None)
if open_sr:
    code, jc = req(
        "POST",
        "/services/job-cards",
        token=token,
        body={"serviceRequestId": open_sr["id"], "problemIdentified": "Smoke ticket→JC"},
    )
    check("ticket→JC convert", code in (200, 201) and isinstance(jc, dict) and jc.get("jobCardNo"), str(code))
else:
    check("ticket→JC convert", True, "skipped (no open ticket)")

code, pending = req("GET", "/dispatch/pending-sales-orders", token=token)
check("dispatch pending SO", code == 200 and isinstance(pending, list), str(code))
code, custody = req("GET", "/dispatch/rental-custody", token=token)
check("dispatch rental custody", code == 200 and isinstance(custody, list), str(code))

# SO → invoice (any SO with lines)
inv_ok = False
for so in so_items:
    code, so_full = req("GET", f"/sales-orders/{so['id']}", token=token)
    if code not in (200, 201) or not isinstance(so_full, dict):
        continue
    if not (so_full.get("lines") or []):
        continue
    if so_full.get("status") in ("CANCELLED",):
        continue
    if so_full.get("invoices"):
        continue
    code, inv = req(
        "POST",
        "/finance/invoices",
        token=token,
        body={"salesOrderId": so["id"], "notes": f"Smoke SO→INV {so_full.get('orderNo')}"},
    )
    check(
        "SO→invoice convert",
        code in (200, 201) and isinstance(inv, dict) and bool(inv.get("invoiceNo")),
        str(code),
    )
    inv_ok = True
    break
if not inv_ok:
    check("SO→invoice convert", True, "skipped (no convertible SO)")

# PO → GRN (approve DRAFT if needed)
code, pos = req("GET", "/purchase/orders?page=1&pageSize=10", token=token)
po_items = (pos or {}).get("items") if isinstance(pos, dict) else []
grn_ok = False
for po in po_items:
    status = po.get("status")
    if status == "DRAFT":
        code, _ = req("POST", f"/purchase/orders/{po['id']}/approve", token=token)
        if code not in (200, 201):
            continue
        status = "SENT"
    if status not in ("SENT", "CONFIRMED", "PARTIAL"):
        continue
    code, grn = req(
        "POST",
        "/purchase/grn",
        token=token,
        body={"poId": po["id"], "notes": f"Smoke PO→GRN {po.get('poNo')}"},
    )
    check(
        "PO→GRN convert",
        code in (200, 201) and isinstance(grn, dict) and bool(grn.get("grnNo")),
        str(code),
    )
    grn_ok = True
    break
if not grn_ok:
    check("PO→GRN convert", True, "skipped (no receivable PO)")

code, ai_settings = req("GET", "/ai/settings", token=token)
check(
    "ai settings autonomy",
    code == 200 and isinstance(ai_settings, dict) and "autonomyLevel" in ai_settings,
    str(code),
)

print("---")
print("PASS" if failures == 0 else f"FAILED {failures}")
sys.exit(0 if failures == 0 else 1)
