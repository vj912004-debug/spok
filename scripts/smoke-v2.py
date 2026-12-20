#!/usr/bin/env python3
"""End-to-end smoke test of the v2 API (masters + document engine).
Usage: python3 scripts/smoke-v2.py [http://127.0.0.1:4000/api]
Creates test records with a unique suffix; safe to run repeatedly on a dev DB."""
import json, sys, time, urllib.request, urllib.error

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4000/api'
SUF = str(int(time.time()))[-6:]
TOKEN = None
COMPANY = None
FAILS = []

def call(method, path, body=None, raw=False, expect=None, token=None):
    h = {'Content-Type': 'application/json'}
    t = token or TOKEN
    if t: h['Authorization'] = f'Bearer {t}'
    if COMPANY: h['x-company-id'] = COMPANY
    req = urllib.request.Request(BASE + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req) as r:
            data = r.read()
            status = r.status
    except urllib.error.HTTPError as e:
        data = e.read(); status = e.code
    out = data if raw else (json.loads(data) if data and not raw else None)
    if expect is not None and status != expect:
        FAILS.append(f'{method} {path}: expected {expect}, got {status}: {data[:300]!r}')
        print('  FAIL', method, path, status, data[:300])
    return status, out

def check(name, cond, detail=''):
    print(('  ok   ' if cond else '  FAIL ') + name + ('' if cond else f' — {detail}'))
    if not cond: FAILS.append(name + ' ' + str(detail))

def login(email, pw):
    s, r = call('POST', '/auth/login', {'email': email, 'password': pw, 'totpCode': '000000'}, token='-')
    return r['accessToken']

print('auth + context')
TOKEN = login('admin@sumeshpetroleum.com', 'Admin@123')
s, ctx = call('GET', '/context', expect=200)
COMPANY = ctx['company']['id']
check('two companies visible', len(ctx['companies']) >= 2, ctx.get('companies'))

print('masters')
s, cust = call('POST', '/masters/customers', {'companyName': f'Smoke Power Ltd {SUF}', 'category': 'END_USER', 'billingAddress': 'Plot 1, GIDC', 'billingCity': 'Surat', 'billingState': 'Gujarat', 'billingPincode': '395003', 'phone': f'98250{SUF[:5]}', 'creditLimit': '500000'}, expect=201)
s, bad = call('POST', '/masters/customers', {'companyName': 'X', 'gstin': '24AAACS1234A1Z0'}, expect=400)
check('bad GSTIN rejected with field error', 'gstin' in (bad.get('fieldErrors') or {}), bad)
s, site = call('POST', f"/masters/customers/{cust['id']}/sites", {'name': 'Kosamba substation', 'city': 'Kosamba', 'state': 'Gujarat', 'pincode': '394120', 'isPrimary': True}, expect=201)
s, item = call('POST', '/masters/items', {'name': f'Oil filtration machine 6000 LPH {SUF}', 'productType': 'FINISHED', 'uom': 'NOS', 'hsnCode': '84212300', 'gstRate': '18', 'sellingPrice': '1850000', 'trackSerial': True}, expect=201)
s, spare = call('POST', '/masters/items', {'name': f'Filter element {SUF}', 'productType': 'SPARE', 'uom': 'NOS', 'hsnCode': '84219900', 'gstRate': '18', 'sellingPrice': '4500'}, expect=201)
s, mach = call('POST', '/masters/machines', {'serialNumber': f'SP-6K-{SUF}', 'name': '6000 LPH oil filtration', 'productId': item['id'], 'capacityLph': 6000, 'ownershipType': 'RENTAL_FLEET', 'monthlyRate': '185000'}, expect=201)
s, dup = call('POST', '/masters/machines', {'serialNumber': f'SP-6K-{SUF}', 'name': 'dup', 'ownershipType': 'STOCK'}, expect=409)
s, rec = call('GET', f"/machines/{mach['id']}/record", expect=200)
check('machine timeline has REGISTERED', any(e['eventType'] == 'REGISTERED' for e in rec['machine']['events']))
s, lst = call('GET', f'/masters/customers?q=Smoke%20Power%20Ltd%20{SUF}', expect=200)
check('customer list search', lst['meta']['total'] == 1, lst['meta'])
s, x = call('GET', '/masters/items/export.xlsx', raw=True, expect=200)
check('xlsx export is a zip', x[:2] == b'PK')

print('document engine: QTN → SO → PI')
s, form = call('GET', '/docs/forms/QTN', expect=200)
s, q = call('POST', '/docs/QTN', {'customerId': cust['id'], 'docDate': time.strftime('%Y-%m-%d'), 'fields': {'kind': 'NEW', 'siteId': site['id'], 'subject': 'Supply of oil filtration machine'}, 'lines': [
    {'itemId': item['id'], 'description': 'Oil filtration machine 6000 LPH', 'qty': '1', 'rate': '1850000', 'taxRatePct': '18', 'uom': 'NOS', 'hsn': '84212300'},
    {'itemId': spare['id'], 'description': 'Filter element', 'qty': '4', 'rate': '4500', 'taxRatePct': '18', 'uom': 'NOS', 'hsn': '84219900'}]}, expect=201)
if q and 'docNo' in q:
    check('docNo has company/prefix/FY', q['docNo'].startswith('SP/QTN/'), q['docNo'])
    check('intra-state CGST+SGST', q['cgstTotal'] != '0' and q['igstTotal'] in ('0', '0.00'), (q['cgstTotal'], q['igstTotal']))
    check('grand total', q['grandTotal'] in ('2204240', '2204240.00'), q['grandTotal'])
    s, _ = call('POST', f"/docs/QTN/{q['id']}/submit", {}, expect=201)
    s, a = call('POST', f"/docs/QTN/{q['id']}/approve", {}, expect=400)
    check('approve on an already-approved doc is a 400 with a message', 'cannot be approved' in str(a), a)
    s, so = call('POST', f"/docs/QTN/{q['id']}/convert", {'target': 'SO', 'fields': {'deliveryDate': time.strftime('%Y-%m-%d', time.localtime(time.time() + 30*86400)), 'customerPoNo': f'PO-{SUF}'}}, expect=201)
    if so and 'id' in so:
        s, chain = call('GET', f"/documents/SO/{so['id']}/chain", expect=200)
        check('chain links QTN→SO', any(n.get('type') == 'QTN' for n in chain.get('nodes', [])), chain)
        s, pdf = call('GET', f"/docs/QTN/{q['id']}/pdf", raw=True, expect=200)
        check('PDF renders', pdf[:4] == b'%PDF')
        if len(sys.argv) > 2: open(sys.argv[2], 'wb').write(pdf)
        s, c2 = call('POST', f"/docs/QTN/{q['id']}/cancel", {'reason': 'test cancel'}, expect=400)
        check('cannot cancel a quotation with a live SO', s == 400)
    s, srch = call('GET', f'/search?q={SUF}', expect=200)
    check('global search finds records', len(json.dumps(srch)) > 50)

print('permissions')
sales = login('rahul.sharma@sumeshpetroleum.com', 'Sales@123')
s, _ = call('GET', '/settings/series', token=sales, expect=403)
s, _ = call('POST', '/masters/vendors', {'companyName': 'nope'}, token=sales, expect=403)

print()
print('FAILED:' if FAILS else 'ALL PASSED', *FAILS, sep='\n  ')
sys.exit(1 if FAILS else 0)
