#!/usr/bin/env python3
"""End-to-end smoke test of the v2 API (masters + document engine).
Usage: python3 scripts/smoke-v2.py [http://127.0.0.1:4000/api]
Creates test records with a unique suffix; safe to run repeatedly on a dev DB."""
import json, sys, time, uuid, urllib.request, urllib.error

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

def upload(path, filename, content, token=None):
    b = uuid.uuid4().hex
    body = (f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\nContent-Type: text/csv\r\n\r\n').encode() + content + f'\r\n--{b}--\r\n'.encode()
    h = {'Content-Type': f'multipart/form-data; boundary={b}', 'Authorization': f'Bearer {token or TOKEN}', 'x-company-id': COMPANY}
    req = urllib.request.Request(BASE + path, method='POST', headers=h, data=body)
    try:
        with urllib.request.urlopen(req) as r: return r.status, json.loads(r.read())
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')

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


TODAY = time.strftime('%Y-%m-%d')
LATER = time.strftime('%Y-%m-%d', time.localtime(time.time() + 30*86400))
def doc(t, i): return call('GET', f'/docs/{t}/{i}', expect=200)[1]
def amt(v): return f'{float(v):.2f}'

print('phase 2: credit limit, proforma, advance, receipts')
if q and so and 'id' in so:
    s, qd = call('GET', f"/docs/QTN/{q['id']}", expect=200)
    check('quotation marked WON after SO', qd['stage'] == 'WON', qd['stage'])
    s, cr = call('GET', f"/sales/customers/{cust['id']}/credit?orderValue=2204240", expect=200)
    check('credit status says over limit', cr['action'] == 'APPROVAL', cr)
    s, sub = call('POST', f"/docs/SO/{so['id']}/submit", {}, expect=201)
    check('SO over credit limit goes to approval', sub['status'] == 'SUBMITTED' and any('Credit limit' in a for a in sub['approvalsNeeded']), sub)
    s, _ = call('POST', f"/docs/SO/{so['id']}/approve", {}, expect=201)
    s, pi = call('POST', f"/docs/SO/{so['id']}/convert", {'target': 'PI', 'fields': {'advancePct': 25}}, expect=201)
    s, _ = call('POST', f"/docs/PI/{pi['id']}/submit", {}, expect=201)
    s, pi2 = call('POST', f"/docs/SO/{so['id']}/convert", {'target': 'PI'}, expect=400)
    check('second full PI on the same SO refused', s == 400, pi2)
    s, adv = call('POST', f"/docs/PI/{pi['id']}/convert", {'target': 'RCPT', 'fields': {'amount': '500000', 'mode': 'NEFT', 'refNo': f'UTR{SUF}', 'isAdvance': True}}, expect=201)
    s, _ = call('POST', f"/docs/RCPT/{adv['id']}/submit", {}, expect=201)
    check('advance is unadjusted on the receipt', amt(doc('RCPT', adv['id'])['balanceDue']) == '500000.00')
    s, ti = call('POST', f"/docs/SO/{so['id']}/convert", {'target': 'TI', 'fields': {'kind': 'MACHINE'}}, expect=201)
    check('PI did not use up the quantity left to invoice', ti and 'id' in ti, ti)
    s, _ = call('POST', f"/docs/TI/{ti['id']}/submit", {}, expect=201)
    t = doc('TI', ti['id'])
    check('advance adjusted on the tax invoice', amt(t['adjustedTotal']) == '500000.00' and amt(t['balanceDue']) == '1704240.00', (t['adjustedTotal'], t['balanceDue']))
    check('advance receipt fully used', amt(doc('RCPT', adv['id'])['balanceDue']) == '0.00')
    s, al = call('GET', f"/sales/docs/{ti['id']}/allocations", expect=200)
    check('allocation recorded (ADJUST)', any(a['kind'] == 'ADJUST' for a in al), al)
    s, r1 = call('POST', f"/docs/TI/{ti['id']}/convert", {'target': 'RCPT', 'fields': {'amount': '1000000', 'mode': 'CHEQUE', 'refNo': f'CHQ{SUF}'}}, expect=201)
    s, _ = call('POST', f"/docs/RCPT/{r1['id']}/submit", {}, expect=201)
    check('receipt against TI settles it', amt(doc('TI', ti['id'])['balanceDue']) == '704240.00')
    s, r2 = call('POST', '/docs/RCPT', {'customerId': cust['id'], 'fields': {'amount': '800000', 'mode': 'UPI'}}, expect=201)
    s, _ = call('POST', f"/docs/RCPT/{r2['id']}/submit", {}, expect=201)
    t = doc('TI', ti['id']); r = doc('RCPT', r2['id'])
    check('plain receipt pays oldest invoice, rest on account', amt(t['balanceDue']) == '0.00' and t['stage'] == 'PAID' and amt(r['balanceDue']) == '95760.00', (t['balanceDue'], t['stage'], r['balanceDue']))
    s, _ = call('POST', f"/docs/RCPT/{r2['id']}/cancel", {'reason': 'bounced UPI test'}, expect=201)
    t = doc('TI', ti['id'])
    check('cancelling the receipt restores the invoice balance', amt(t['balanceDue']) == '704240.00' and t['stage'] != 'PAID', (t['balanceDue'], t['stage']))
    s, r3 = call('POST', '/docs/RCPT', {'customerId': cust['id'], 'fields': {'amount': '100000', 'mode': 'NEFT', 'isAdvance': True}}, expect=201)
    s, _ = call('POST', f"/docs/RCPT/{r3['id']}/submit", {}, expect=201)
    s, al = call('POST', f"/sales/receipts/{r3['id']}/allocate", {'allocations': [{'invoiceId': ti['id'], 'amount': '200000'}]}, expect=400)
    s, al = call('POST', f"/sales/receipts/{r3['id']}/allocate", {'allocations': [{'invoiceId': ti['id'], 'amount': '60000'}]}, expect=201)
    check('manual allocation of on-account money', amt(doc('TI', ti['id'])['balanceDue']) == '644240.00')

    # fully invoiced order: no proforma
    s, cust2 = call('POST', '/masters/customers', {'companyName': f'Smoke Spares Buyer {SUF}', 'billingCity': 'Vadodara', 'billingState': 'Gujarat'}, expect=201)
    s, so2 = call('POST', '/docs/SO', {'customerId': cust2['id'], 'fields': {'deliveryDate': LATER}, 'lines': [{'itemId': spare['id'], 'description': 'Filter element', 'qty': '2', 'rate': '4500', 'taxRatePct': '18'}]}, expect=201)
    s, sub2 = call('POST', f"/docs/SO/{so2['id']}/submit", {}, expect=201)
    check('SO without a credit limit is approved directly', sub2['status'] == 'APPROVED', sub2)
    s, ti2 = call('POST', f"/docs/SO/{so2['id']}/convert", {'target': 'TI', 'fields': {'kind': 'SPARES'}}, expect=201)
    s, _ = call('POST', f"/docs/TI/{ti2['id']}/submit", {}, expect=201)
    s, e = call('POST', f"/docs/SO/{so2['id']}/convert", {'target': 'PI'}, expect=400)
    check('no PI on a fully invoiced SO', 'fully invoiced' in str(e), e)

print('phase 2: lost, leads, follow-ups, import')
s, q3 = call('POST', '/docs/QTN', {'customerId': cust['id'], 'fields': {'kind': 'SPARES', 'subject': 'Spares'}, 'lines': [{'itemId': spare['id'], 'description': 'Filter', 'qty': '1', 'rate': '4500', 'taxRatePct': '18'}]}, expect=201)
s, _ = call('POST', f"/sales/QTN/{q3['id']}/lost", {'reason': 'OTHER'}, expect=400)
s, _ = call('POST', f"/sales/QTN/{q3['id']}/lost", {'reason': 'PRICE', 'competitor': 'Acme Filters', 'competitorPrice': '4000'}, expect=201)
check('quotation marked lost', doc('QTN', q3['id'])['stage'] == 'LOST')
s, lead = call('POST', '/docs/LEAD', {'fields': {'source': 'CALL', 'contactName': 'Mehul Shah', 'phone': f'97250{SUF[:5]}', 'companyName': f'Shah Transformers {SUF}', 'city': 'Bharuch', 'requirement': '4000 LPH machine on rent'}}, expect=201)
s, fu = call('POST', f"/crm/LEAD/{lead['id']}/follow-up", {'note': 'Called, wants a quote next week', 'nextFollowUp': TODAY}, expect=201)
check('follow-up moves lead to CONTACTED', doc('LEAD', lead['id'])['stage'] == 'CONTACTED')
s, due = call('GET', '/crm/follow-ups', expect=200)
check('lead appears in today\'s follow-ups', any(r['id'] == lead['id'] for r in due), len(due))
s, board = call('GET', '/crm/leads/board', expect=200)
check('lead board lists it', any(r['id'] == lead['id'] and r['stage'] == 'CONTACTED' for r in board))
s, _ = call('POST', f"/crm/leads/{lead['id']}/stage", {'stage': 'QUALIFIED'}, expect=201)
s, _ = call('POST', f"/docs/LEAD/{lead['id']}/submit", {}, expect=201)
s, e = call('POST', f"/docs/LEAD/{lead['id']}/convert", {'target': 'ENQ', 'fields': {'kind': 'RENTAL'}}, expect=400)
check('lead without customer cannot become an enquiry', 'customer' in str(e).lower(), e)
s, nc = call('POST', f"/crm/leads/{lead['id']}/customer", expect=201)
s, enq = call('POST', f"/docs/LEAD/{lead['id']}/convert", {'target': 'ENQ', 'fields': {'kind': 'RENTAL'}}, expect=201)
check('lead converted after creating the customer', enq and enq.get('customerId') == nc.get('customerId'), (enq, nc))
check('lead stage ENQUIRY', doc('LEAD', lead['id'])['stage'] == 'ENQUIRY')
csv = ('UNIQUE_QUERY_ID,SENDER_NAME,SENDER_COMPANY,SENDER_MOBILE,SENDER_EMAIL,SENDER_CITY,QUERY_PRODUCT_NAME,QUERY_MESSAGE\n'
       f'IM{SUF}1,Anil Desai,"Desai Electricals, Anand",+91-98790{SUF[:5]},anil{SUF}@example.com,Anand,Transformer Oil Filtration Machine,"Need 2000 LPH, quote ""urgent"""\n'
       f'IM{SUF}2,Duplicate Anil,,98790{SUF[:5]},,Anand,Oil filter,\n'
       f'IM{SUF}3,No Contact,,,,Surat,Oil filter,\n').encode()
s, dry = upload('/crm/leads/import', 'indiamart.csv', csv)
check('import dry run: 1 new, 2 skipped', s == 201 and dry.get('willCreate') == 1 and len(dry.get('skipped', [])) == 2, dry)
s, real = upload('/crm/leads/import?dryRun=false', 'indiamart.csv', csv)
check('import creates the lead', s == 201 and real.get('created') == 1, real)
s, again = upload('/crm/leads/import?dryRun=false', 'indiamart.csv', csv)
check('re-import skips it', s == 201 and again.get('created') == 0, again)

print('permissions')
sales = login('rahul.sharma@sumeshpetroleum.com', 'Sales@123')
s, _ = call('GET', '/settings/series', token=sales, expect=403)
s, _ = call('POST', '/masters/vendors', {'companyName': 'nope'}, token=sales, expect=403)

print()
print('FAILED:' if FAILS else 'ALL PASSED', *FAILS, sep='\n  ')
sys.exit(1 if FAILS else 0)
