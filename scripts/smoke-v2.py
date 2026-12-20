#!/usr/bin/env python3
"""End-to-end smoke test of the v2 API (masters + document engine).
Usage: python3 scripts/smoke-v2.py [http://127.0.0.1:4000/api]
Creates test records with a unique suffix; safe to run repeatedly on a dev DB."""
import json, sys, time, uuid, urllib.parse, urllib.request, urllib.error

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
s, cust = call('POST', '/masters/customers', {'companyName': f'Smoke Power Ltd {SUF}', 'category': 'END_USER', 'billingAddress': 'Plot 1, GIDC', 'billingCity': 'Surat', 'billingState': 'Gujarat', 'billingPincode': '395003', 'phone': f'98250{SUF[-5:]}', 'creditLimit': '500000'}, expect=201)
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
TODAY_DMY = time.strftime('%d-%m-%Y')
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
s, lead = call('POST', '/docs/LEAD', {'fields': {'source': 'CALL', 'contactName': 'Mehul Shah', 'phone': f'97250{SUF[-5:]}', 'companyName': f'Shah Transformers {SUF}', 'city': 'Bharuch', 'requirement': '4000 LPH machine on rent'}}, expect=201)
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
       f'IM{SUF}1,Anil Desai,"Desai Electricals, Anand",+91-98790{SUF[-5:]},anil{SUF}@example.com,Anand,Transformer Oil Filtration Machine,"Need 2000 LPH, quote ""urgent"""\n'
       f'IM{SUF}2,Duplicate Anil,,98790{SUF[-5:]},,Anand,Oil filter,\n'
       f'IM{SUF}3,No Contact,,,,Surat,Oil filter,\n').encode()
s, dry = upload('/crm/leads/import', 'indiamart.csv', csv)
check('import dry run: 1 new, 2 skipped', s == 201 and dry.get('willCreate') == 1 and len(dry.get('skipped', [])) == 2, dry)
s, real = upload('/crm/leads/import?dryRun=false', 'indiamart.csv', csv)
check('import creates the lead', s == 201 and real.get('created') == 1, real)
s, again = upload('/crm/leads/import?dryRun=false', 'indiamart.csv', csv)
check('re-import skips it', s == 201 and again.get('created') == 0, again)


print('phase 3: order BOM → MRP → indent → RFQ → PO → GRN → bill (3-way match) → debit note → payment')
def lk(kind, q): return call('GET', f'/lookup/{kind}?q={urllib.parse.quote(q)}', expect=200)[1]
fgp = lk('product', 'PRD-0001') or lk('product', '6000 LPH')
raw = [w for w in lk('warehouse', '') if 'Raw' in w['label']][0]
rejw = [w for w in lk('warehouse', '') if 'Rejection' in w['label']][0]
# bring the demo components to a known stock (earlier runs change it): issue all, then return a fixed opening
codes = {'RM-HTR6': 8, 'RM-FH10': 6, 'RM-SSP25': 60, 'RM-VP300': 0, 'RM-MSF6K': 0, 'RM-PNL6K': 0}
outl, inl = [], []
for code, target in codes.items():
    it_ = lk('product', code)[0]
    s, b = call('GET', f"/stores/stock?q={code}&warehouseId={raw['id']}", expect=200)
    have = sum(float(r['qty']) for r in b['rows'])
    if have > 0: outl.append({'itemId': it_['id'], 'description': code, 'qty': f'{have:g}', 'rate': '0'})
    if target > 0: inl.append({'itemId': it_['id'], 'description': code, 'qty': str(target), 'rate': '1000'})
if outl:
    s, mis = call('POST', '/docs/MIS', {'fields': {'warehouseId': raw['id'], 'issuedTo': 'smoke reset'}, 'lines': outl}, expect=201)
    call('POST', f"/docs/MIS/{mis['id']}/submit", {}, expect=201)
s, mrn = call('POST', '/docs/MRN', {'fields': {'warehouseId': raw['id']}, 'lines': inl}, expect=201)
call('POST', f"/docs/MRN/{mrn['id']}/submit", {}, expect=201)
s, v1 = call('POST', '/masters/vendors', {'companyName': f'Smoke Pumps Pvt Ltd {SUF}', 'state': 'Gujarat'}, expect=201)
s, v2 = call('POST', '/masters/vendors', {'companyName': f'Smoke Heaters Co {SUF}', 'state': 'Gujarat'}, expect=201)
s, so3 = call('POST', '/docs/SO', {'customerId': cust2['id'], 'fields': {'deliveryDate': LATER}, 'lines': [{'itemId': fgp[0]['id'], 'description': fgp[0]['label'], 'qty': '1', 'rate': '1850000', 'taxRatePct': '18'}]}, expect=201)
submit_ok = call('POST', f"/docs/SO/{so3['id']}/submit", {}, expect=201)
s, ob = call('POST', f"/docs/SO/{so3['id']}/convert", {'target': 'OBOM'}, expect=201)
check('order BOM filled from the BOM master', len(ob.get('lines', [])) == 6, len(ob.get('lines', [])))
pipe = next((l for l in ob['lines'] if '25 NB' in l['description']), None)
check('BOM wastage applied (36 m + 5%)', pipe and float(pipe['qty']) == 37.8, pipe and pipe['qty'])
call('POST', f"/docs/OBOM/{ob['id']}/submit", {}, expect=201)
s, sh = call('GET', f"/mrp/order-boms/{ob['id']}/shortages", expect=200)
shq = {x['code']: x['shortage'] for x in sh}
check('MRP nets opening stock', shq.get('RM-HTR6') == '4.000' and 'RM-FH10' not in shq and 'RM-SSP25' not in shq and shq.get('RM-VP300') == '1.000', shq)
s, ind = call('POST', f"/docs/OBOM/{ob['id']}/convert", {'target': 'IND'}, expect=201)
check('indent raised for shortages only', len(ind['lines']) == len(sh), (len(ind['lines']), len(sh)))
call('POST', f"/docs/IND/{ind['id']}/submit", {}, expect=201)
s, sh2 = call('GET', f"/mrp/order-boms/{ob['id']}/shortages", expect=200)
check('open indent counts as supply', sh2 == [], sh2)
s, rfq = call('POST', f"/docs/IND/{ind['id']}/convert", {'target': 'RFQ'}, expect=201)
quotes = []
for l in rfq['lines']:
    base = float(l['rate'] or 1000)
    quotes.append({'vendorId': v1['id'], 'lineId': l['id'], 'rate': f'{base:.2f}', 'leadDays': 14})
    quotes.append({'vendorId': v2['id'], 'lineId': l['id'], 'rate': f'{base * 1.08:.2f}', 'leadDays': 5})
s, cmp_ = call('PUT', f"/purchase/rfqs/{rfq['id']}/quotes", {'quotes': quotes}, expect=200)
check('RFQ comparison recommends the cheaper vendor', cmp_.get('recommended') == v1['id'], cmp_.get('totals'))
call('POST', f"/docs/RFQ/{rfq['id']}/submit", {}, expect=201)
s, e = call('POST', f"/docs/RFQ/{rfq['id']}/convert", {'target': 'PO', 'fields': {'dueDate': LATER}}, expect=400)
check('PO needs a vendor', 'vendor' in str(e).lower(), e)
s, po = call('POST', f"/docs/RFQ/{rfq['id']}/convert", {'target': 'PO', 'fields': {'vendorId': v1['id'], 'dueDate': LATER, 'warehouseId': raw['id']}}, expect=201)
htr_po = next(l for l in po['lines'] if 'heater' in l['description'].lower())
check('PO rates taken from the vendor quote', po['vendorId'] == v1['id'] and float(htr_po['rate']) == 7800.0, (po.get('vendorId'), htr_po['rate']))
check('PO lines get GST from the item master', float(htr_po['taxRatePct']) == 18 and float(po['taxTotal']) > 0, (htr_po['taxRatePct'], po['taxTotal']))
r = call('POST', f"/docs/PO/{po['id']}/submit", {}, expect=201)[1]
if r['status'] == 'SUBMITTED': call('POST', f"/docs/PO/{po['id']}/approve", {}, expect=201)
s, ge = call('POST', f"/docs/PO/{po['id']}/convert", {'target': 'GE', 'fields': {'refNo': f'DC-{SUF}', 'vehicleNo': 'GJ06AB1234'}}, expect=201)
s, grn = call('POST', f"/docs/PO/{po['id']}/convert", {'target': 'GRN', 'fields': {'refNo': f'INV-{SUF}', 'warehouseId': raw['id']}}, expect=201)
check('gate entry did not use up the PO quantity', grn and len(grn.get('lines', [])) == len(po['lines']), grn)
gl = grn['lines']
def gline(l, extra=None):
    d = {'id': l['id'], 'itemId': l['itemId'], 'description': l['description'], 'qty': l['qty'], 'rate': l['rate'], 'taxRatePct': l['taxRatePct'], 'sourceLineId': l['sourceLineId'], 'uom': l['uom'], 'data': extra or {}}
    return d
bad = [gline(l, {'acceptedQty': '4', 'rejectedQty': '1'} if 'heater' in l['description'].lower() else None) for l in gl]
s, e = call('PUT', f"/docs/GRN/{grn['id']}", {'vendorId': v1['id'], 'fields': {'refNo': f'INV-{SUF}', 'warehouseId': raw['id']}, 'lines': bad}, expect=400)
check('GRN accepted + rejected must equal received', 'must equal' in str(e), e)
good = [gline(l, {'acceptedQty': '3', 'rejectedQty': '1'} if 'heater' in l['description'].lower() else None) for l in gl]
s, _ = call('PUT', f"/docs/GRN/{grn['id']}", {'vendorId': v1['id'], 'fields': {'refNo': f'INV-{SUF}', 'warehouseId': raw['id']}, 'lines': good}, expect=200)
call('POST', f"/docs/GRN/{grn['id']}/submit", {}, expect=201)
s, st = call('GET', f"/stores/stock?q=RM-HTR6", expect=200)
by_wh = {r['warehouseId']: r['qty'] for r in st['rows']}
check('accepted heaters in raw store, rejected in rejection store', float(by_wh.get(raw['id'], 0)) == 11 and float(by_wh.get(rejw['id'], 0)) >= 1, by_wh)
htr_id = next(l['itemId'] for l in gl if 'heater' in l['description'].lower())
s, led = call('GET', f"/stores/stock/ledger?itemId={htr_id}", expect=200)
check('stock ledger shows opening and GRN', any(m['docType'] == 'OPENING' for m in led) and any(m['docType'] == 'GRN' for m in led), [m['docType'] for m in led])
s, pb = call('POST', f"/docs/GRN/{grn['id']}/convert", {'target': 'PB', 'fields': {'refNo': f'V/INV/{SUF}', 'refDate': TODAY}}, expect=201)
pbl = [gline(l) for l in pb['lines']]
for l in pbl:
    if 'heater' in l['description'].lower(): l['rate'] = str(float(l['rate']) * 1.10)
call('PUT', f"/docs/PB/{pb['id']}", {'vendorId': v1['id'], 'fields': {'refNo': f'V/INV/{SUF}', 'refDate': TODAY}, 'lines': pbl}, expect=200)
s, m = call('GET', f"/bills/purchase-bills/{pb['id']}/match", expect=200)
check('3-way match flags qty over accepted and rate over PO', not m['ok'] and any(any('accepted' in i for i in l['issues']) and any('above PO rate' in i for i in l['issues']) for l in m['lines']), m.get('summary'))
s, sub = call('POST', f"/docs/PB/{pb['id']}/submit", {}, expect=201)
check('mismatched bill goes to approval', sub['status'] == 'SUBMITTED' and any('3-way' in a for a in sub['approvalsNeeded']), sub)
call('POST', f"/docs/PB/{pb['id']}/approve", {}, expect=201)
s, e = call('POST', '/docs/PB', {'vendorId': v1['id'], 'fields': {'refNo': f'v-inv-{SUF}'}, 'lines': [{'description': 'x', 'qty': '1', 'rate': '1', 'taxRatePct': '0'}]}, expect=400)
check('duplicate vendor bill number refused', 'already passed' in str(e), e)
pbd = doc('PB', pb['id'])
s, dn = call('POST', f"/docs/PB/{pb['id']}/convert", {'target': 'PDN', 'fields': {'kind': 'RATE'}, 'lines': [{'lineId': next(l['id'] for l in pbd['lines'] if 'heater' in l['description'].lower()), 'qty': '1'}]}, expect=201)
call('POST', f"/docs/PDN/{dn['id']}/submit", {}, expect=201)
after_dn = doc('PB', pb['id'])
check('debit note reduces the bill balance', float(after_dn['balanceDue']) < float(pbd['balanceDue']), (pbd['balanceDue'], after_dn['balanceDue']))
s, pay = call('POST', f"/docs/PB/{pb['id']}/convert", {'target': 'PAY', 'fields': {'amount': after_dn['balanceDue'], 'mode': 'NEFT', 'refNo': f'UTR{SUF}P'}}, expect=201)
call('POST', f"/docs/PAY/{pay['id']}/submit", {}, expect=201)
pbf = doc('PB', pb['id'])
check('payment settles the bill', float(pbf['balanceDue']) == 0 and pbf['stage'] == 'PAID', (pbf['balanceDue'], pbf['stage']))
s, ro = call('GET', '/mrp/reorder', expect=200)
check('reorder list works', isinstance(ro, list))
print('phase 3: job work and ITC-04')
pipe_item = lk('product', 'RM-SSP25')[0]
s, jo = call('POST', '/docs/JWC', {'vendorId': v2['id'], 'fields': {'kind': 'OUT', 'warehouseId': raw['id'], 'process': 'Bending'}, 'lines': [{'itemId': pipe_item['id'], 'description': 'SS304 pipe 25 NB', 'qty': '10', 'rate': '640', 'uom': 'MTR'}]}, expect=201)
call('POST', f"/docs/JWC/{jo['id']}/submit", {}, expect=201)
s, ji = call('POST', f"/docs/JWC/{jo['id']}/convert", {'target': 'JWC', 'lines': [{'lineId': jo['lines'][0]['id'], 'qty': '6'}]}, expect=201)
check('receive-back challan is IN', ji.get('kind') == 'IN', ji.get('kind'))
call('POST', f"/docs/JWC/{ji['id']}/submit", {}, expect=201)
fy = time.strftime('%Y') + '-' + str(int(time.strftime('%y')) + 1) if int(time.strftime('%m')) >= 4 else str(int(time.strftime('%Y')) - 1) + '-' + time.strftime('%y')
qn = {1: 'Q4', 2: 'Q4', 3: 'Q4', 4: 'Q1', 5: 'Q1', 6: 'Q1', 7: 'Q2', 8: 'Q2', 9: 'Q2', 10: 'Q3', 11: 'Q3', 12: 'Q3'}[int(time.strftime('%m'))]
s, it = call('GET', f'/stores/job-work/itc04?fy={fy}&period={qn}', expect=200)
row = next((r for r in it['rows'] if r['challanNo'] == jo['docNo']), None)
check('ITC-04 shows 4 m pending with the job worker', row and row['pending'] == '4.000' and row['state'] == 'OPEN', row)

print('phase 4: job card → FAT → TC → PL → DC → TI (IRN, EWB) → ICR, credit / debit notes')
def gstin(first14):
    cs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; t = 0
    for i, ch in enumerate(first14):
        p = cs.index(ch) * (1 if i % 2 == 0 else 2); t += p // 36 + p % 36
    return first14 + cs[(36 - t % 36) % 36]
L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
pan = 'AA' + 'C' + L[int(SUF[-2:]) % 24] + L[int(SUF[-4:-2]) % 24] + SUF[-4:] + L[int(SUF[-1]) % 24]
g4 = gstin('24' + pan + '1Z')
s, c4 = call('POST', '/masters/customers', {'companyName': f'GETCO Smoke {SUF}', 'gstin': g4, 'billingAddress': 'Sardar Patel Vidyut Bhavan, Race Course', 'billingCity': 'Vadodara', 'billingState': 'Gujarat', 'billingPincode': '390007', 'creditLimit': '9000000', 'phone': f'98790{SUF[-5:]}'}, expect=201)
s, site4 = call('POST', f"/masters/customers/{c4['id']}/sites", {'name': 'Jambuva 220 kV substation', 'city': 'Vadodara', 'state': 'Gujarat', 'pincode': '390021', 'isPrimary': True}, expect=201)
s, it4 = call('POST', '/masters/items', {'name': f'Filtration plant 6KL {SUF}', 'productType': 'FINISHED', 'uom': 'NOS', 'hsnCode': '84212300', 'gstRate': '18', 'sellingPrice': '1850000', 'capacity': '6000 LPH', 'trackSerial': True}, expect=201)
s, so4 = call('POST', '/docs/SO', {'customerId': c4['id'], 'fields': {'siteId': site4['id'], 'refNo': f'GETCO/PO/{SUF}', 'deliveryDate': time.strftime('%Y-%m-%d')}, 'lines': [
    {'itemId': it4['id'], 'description': 'Transformer oil filtration plant 6000 LPH', 'qty': '1', 'rate': '1850000', 'taxRatePct': '18', 'uom': 'NOS', 'hsn': '84212300'},
    {'itemId': spare['id'], 'description': 'Filter element', 'qty': '2', 'rate': '4500', 'taxRatePct': '18', 'uom': 'NOS', 'hsn': '84219900'}]}, expect=201)
call('POST', f"/docs/SO/{so4['id']}/submit", {}, expect=201)
s, jc = call('POST', f"/docs/SO/{so4['id']}/convert", {'target': 'JC'}, expect=201)
check('job card gets a newly allotted machine serial', bool(jc.get('machineId')), jc.get('machineId'))
s, e = call('POST', f"/docs/SO/{so4['id']}/convert", {'target': 'JC'}, expect=400)
check('no second job card beyond the order quantity', 'job card' in (e.get('message') or ''), e)
mid = jc['machineId']
call('POST', f"/docs/JC/{jc['id']}/submit", {}, expect=201)
s, e = call('POST', f"/production/job-cards/{jc['id']}/stage", {'stage': 'WIRING'}, expect=400)
check('stages cannot be skipped', 'Finish FABRICATION' in (e.get('message') or ''), e)
for st in ['FABRICATION', 'ASSEMBLY', 'WIRING', 'TESTING', 'PAINTING']:
    call('POST', f"/production/job-cards/{jc['id']}/stage", {'stage': st}, expect=201)
s, e = call('POST', f"/docs/JC/{jc['id']}/convert", {'target': 'FAT'}, expect=400)
check('no FAT before the job card is completed', 'Complete the job card' in (e.get('message') or ''), e)
htr = lk('product', 'RM-HTR6')[0]
s, mis = call('POST', '/docs/MIS', {'fields': {'warehouseId': raw['id'], 'machineId': mid, 'issuedTo': 'Assembly'}, 'lines': [{'itemId': htr['id'], 'description': 'Heater 6 kW', 'qty': '1', 'rate': '0', 'uom': 'NOS'}]}, expect=201)
call('POST', f"/docs/MIS/{mis['id']}/submit", {}, expect=201)
s, done = call('POST', f"/production/job-cards/{jc['id']}/stage", {'stage': 'COMPLETED'}, expect=201)
check('completion records material cost', done and float(done['materialCost']) > 0, done)
s, prog = call('GET', f"/production/job-cards/{jc['id']}/progress", expect=200)
check('progress shows the material issue', any(i['docNo'] == mis['docNo'] for i in prog['issues']), prog.get('issues'))
fat_in = {'vacuumMbar': '0.8', 'flowLph': '5000', 'outletBdvKv': '55', 'outletPpm': '8', 'heaterOk': True, 'witness': 'GETCO QA'}
s, fat1 = call('POST', f"/docs/JC/{jc['id']}/convert", {'target': 'FAT', 'fields': fat_in}, expect=201)
call('POST', f"/docs/FAT/{fat1['id']}/submit", {}, expect=201)
f1 = doc('FAT', fat1['id'])
check('FAT with low BDV and flow fails', f1['stage'] == 'FAIL' and 'Outlet BDV' in f1['data']['result']['summary'], (f1['stage'], f1['data'].get('result')))
s, e = call('POST', f"/docs/FAT/{fat1['id']}/convert", {'target': 'TC'}, expect=400)
check('no test certificate from a failed FAT', 'did not pass' in (e.get('message') or ''), e)
s, rw = call('POST', f"/docs/FAT/{fat1['id']}/convert", {'target': 'RWK', 'fields': {'action': 'Replaced fine filter, re-tested'}}, expect=201)
s, fat2 = call('POST', f"/docs/JC/{jc['id']}/convert", {'target': 'FAT', 'fields': {**fat_in, 'flowLph': '5800', 'outletBdvKv': '72'}}, expect=201)
call('POST', f"/docs/FAT/{fat2['id']}/submit", {}, expect=201)
check('second FAT passes', doc('FAT', fat2['id'])['stage'] == 'PASS')
s, tc = call('POST', f"/docs/FAT/{fat2['id']}/convert", {'target': 'TC'}, expect=201)
call('POST', f"/docs/TC/{tc['id']}/submit", {}, expect=201)
s, pl = call('POST', f"/docs/TC/{tc['id']}/convert", {'target': 'PL'}, expect=201)
check('packing list carries the machine serial', pl['lines'] and pl['lines'][0]['machineId'] == mid, pl.get('lines'))
call('POST', f"/docs/PL/{pl['id']}/submit", {}, expect=201)
s, dc = call('POST', f"/docs/PL/{pl['id']}/convert", {'target': 'DC', 'fields': {'vehicleNo': 'GJ06AB1234', 'transporter': 'VRL', 'lrNo': f'LR{SUF}'}}, expect=201)
call('POST', f"/docs/DC/{dc['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mid}/record", expect=200)
m = rec['machine']
check('machine dispatched to the customer', m['status'] == 'DISPATCHED' and m['currentCustomerId'] == c4['id'], (m['status'], m.get('currentCustomerId')))
check('timeline: BUILT, FAT, DISPATCHED', {'BUILT', 'FAT', 'DISPATCHED'} <= {e['eventType'] for e in m['events']}, [e['eventType'] for e in m['events']])
s, dc2 = call('POST', '/docs/DC', {'customerId': c4['id'], 'fields': {'warehouseId': dc['warehouseId']}, 'lines': [{'itemId': it4['id'], 'description': 'again', 'qty': '1', 'rate': '1', 'taxRatePct': '18', 'machineId': mid}]}, expect=201)
s, e = call('POST', f"/docs/DC/{dc2['id']}/submit", {}, expect=400)
check('a dispatched serial cannot be dispatched again', 'cannot be dispatched' in (e.get('message') or ''), e)
s, dc3 = call('POST', '/docs/DC', {'customerId': c4['id'], 'fields': {'warehouseId': dc['warehouseId']}, 'lines': [{'itemId': it4['id'], 'description': 'no serial', 'qty': '1', 'rate': '1', 'taxRatePct': '18'}]}, expect=201)
s, e = call('POST', f"/docs/DC/{dc3['id']}/submit", {}, expect=400)
check('a machine line needs its serial', 'choose the machine serial' in (e.get('message') or ''), e)
s, ti = call('POST', f"/docs/DC/{dc['id']}/convert", {'target': 'TI', 'fields': {'kind': 'MACHINE', 'dueDate': time.strftime('%Y-%m-%d')}}, expect=201)
call('POST', f"/docs/TI/{ti['id']}/submit", {}, expect=201)
s, ei = call('GET', f"/billing/TI/{ti['id']}/einvoice", expect=200)
check('IRN required for a B2B invoice; preflight clean', ei['required'] and ei['preflight'] == [] and not ei['finalPrint'], (ei['required'], ei['preflight']))
check('EWB needed above ₹50,000', ei['ewbRequired'] is True)
s, e = call('POST', f"/billing/invoices/{ti['id']}/ewb", {'distanceKm': 40, 'vehicleNo': 'GJ06AB1234'}, expect=400)
check('EWB waits for the IRN', 'IRN first' in (e.get('message') or ''), e)
s, irn = call('POST', f"/billing/TI/{ti['id']}/irn", {}, expect=201)
check('sandbox IRN is a 64-char hash', irn and len(irn['irn']) == 64, irn)
call('POST', f"/billing/TI/{ti['id']}/irn", {}, expect=400)
s, ew = call('POST', f"/billing/invoices/{ti['id']}/ewb", {'distanceKm': 450, 'vehicleNo': 'gj 06 ab 1234'}, expect=201)
check('EWB generated', ew and len(ew['ewbNo']) == 12, ew)
s, pdf = call('GET', f"/docs/TI/{ti['id']}/pdf", raw=True, expect=200)
check('invoice PDF renders', pdf[:4] == b'%PDF')
s, e = call('POST', f"/docs/TI/{ti['id']}/cancel", {'reason': 'Wrong rate billed'}, expect=400)
check('invoice with a live IRN cannot be cancelled', 'IRN' in (e.get('message') or ''), e)
s, rec = call('GET', f"/machines/{mid}/record", expect=200)
check('timeline: SOLD with revenue', any(e['eventType'] == 'SOLD' for e in rec['machine']['events']))
# credit note: price difference ₹10,000 + GST on the machine line
tid = doc('TI', ti['id'])
s, cn = call('POST', f"/docs/TI/{ti['id']}/convert", {'target': 'CN', 'fields': {'reason': 'Price difference agreed'}, 'lines': [{'lineId': tid['lines'][0]['id'], 'qty': '1'}]}, expect=201)
cnl = [{**gline(cn['lines'][0]), 'rate': '10000'}]
call('PUT', f"/docs/CN/{cn['id']}", {'customerId': c4['id'], 'fields': {'reason': 'Price difference agreed', 'refNo': tid['docNo']}, 'lines': cnl}, expect=200)
call('POST', f"/docs/CN/{cn['id']}/submit", {}, expect=201)
ti_after = doc('TI', ti['id'])
check('credit note reduces the invoice balance by ₹11,800', abs(float(tid['balanceDue']) - float(ti_after['balanceDue']) - 11800) < 0.01, (tid['balanceDue'], ti_after['balanceDue']))
s, cn2 = call('POST', f"/docs/TI/{ti['id']}/convert", {'target': 'CN', 'fields': {'reason': 'Too much'}}, expect=201)
s, e = call('POST', f"/docs/CN/{cn2['id']}/submit", {}, expect=400)
check('credit notes cannot exceed the invoice', 'more than the' in (e.get('message') or ''), e)
s, dn = call('POST', f"/docs/TI/{ti['id']}/convert", {'target': 'DN', 'fields': {'reason': 'Freight recoverable'}, 'lines': [{'lineId': tid['lines'][0]['id'], 'qty': '1'}]}, expect=201)
dnl = [{**gline(dn['lines'][0]), 'rate': '5000', 'description': 'Freight'}]
call('PUT', f"/docs/DN/{dn['id']}", {'customerId': c4['id'], 'fields': {'reason': 'Freight recoverable', 'refNo': tid['docNo']}, 'lines': dnl}, expect=200)
call('POST', f"/docs/DN/{dn['id']}/submit", {}, expect=201)
s, nt = call('GET', f"/billing/invoices/{ti['id']}/notes", expect=200)
check('net receivable = invoice balance + debit note', amt(nt['netReceivable']) == amt(float(ti_after['balanceDue']) + 5900), nt)
s, oi = call('GET', f"/sales/customers/{c4['id']}/open-invoices", expect=200)
check('debit note is an open receivable', any(r['docNo'] == doc('DN', dn['id'])['docNo'] for r in (oi if isinstance(oi, list) else oi.get('rows', []))), oi)
s, icr = call('POST', f"/docs/TI/{ti['id']}/convert", {'target': 'ICR', 'fields': {'installedOn': time.strftime('%Y-%m-%d'), 'commissionedOn': time.strftime('%Y-%m-%d'), 'engineer': 'Field team'}}, expect=201)
call('POST', f"/docs/ICR/{icr['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mid}/record", expect=200)
m = rec['machine']
check('commissioning starts the warranty', m['status'] == 'SOLD_INSTALLED' and m['warrantyStart'] and m['warrantyEnd'] and m['warrantyMonths'] == 12, (m['status'], m.get('warrantyStart'), m.get('warrantyEnd')))
s, irc = call('POST', f"/billing/TI/{ti['id']}/irn/cancel", {'reasonCode': '2', 'remark': 'smoke'}, expect=201)
s, e = call('POST', f"/docs/TI/{ti['id']}/cancel", {'reason': 'Wrong rate billed'}, expect=400)
check('after IRN cancel, live notes still block invoice cancel', 'first' in (e.get('message') or ''), e)
s, e = call('POST', f"/billing/TI/{ti['id']}/irn", {}, expect=400)
check('a cancelled IRN number cannot be reused', 'cancelled' in (e.get('message') or ''), e)

print('phase 5: rental — booking, yard dispatch, deposit, monthly rent invoices, return, inspection')
TODAY = time.strftime('%Y-%m-%d')
yard = [w for w in lk('warehouse', '') if 'Yard' in w['label']][0]
rent_item = lk('product', 'RENT-OFM')[0]
s, mR = call('POST', '/masters/machines', {'serialNumber': f'SP-R-{SUF}', 'name': '6000 LPH oil filtration (rental)', 'productId': item['id'], 'capacityLph': 6000, 'ownershipType': 'RENTAL_FLEET', 'monthlyRate': '185000', 'warehouseId': yard['id']}, expect=201)
def ra_body(mid, start, end, deposit='200000'):
    return {'customerId': cust['id'], 'fields': {'siteId': site['id'], 'startDate': start, 'endDate': end, 'minDays': 30, 'deposit': deposit, 'billingDay': 'MONTH_END'},
            'lines': [{'itemId': rent_item['id'], 'description': 'Rent — 6000 LPH oil filtration machine', 'qty': '1', 'rate': '185000', 'taxRatePct': '18', 'hsn': '997319', 'machineId': mid, 'data': {'basis': 'MONTH'}}]}
s, ra = call('POST', '/docs/RA', ra_body(mR['id'], '2026-10-12', '2027-03-31'), expect=201)
call('POST', f"/docs/RA/{ra['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mR['id']}/record", expect=200)
check('agreement reserves the machine', rec['machine']['status'] == 'RESERVED', rec['machine']['status'])
s, ra2 = call('POST', '/docs/RA', ra_body(mR['id'], '2027-01-01', '2027-01-31'), expect=201)
s, e = call('POST', f"/docs/RA/{ra2['id']}/submit", {}, expect=400)
check('no double booking of a machine', 'already booked' in (e.get('message') or ''), e)
s, sd = call('POST', f"/docs/RA/{ra['id']}/convert", {'target': 'SD', 'fields': {'refNo': f'UTR-SD-{SUF}'}}, expect=201)
check('deposit defaults to the agreed amount', sd.get('kind') == 'RECEIVED' and amt(doc('SD', sd['id'])['fields']['amount']) == '200000.00', (sd.get('kind'), sd.get('fields', {}).get('amount')))
call('POST', f"/docs/SD/{sd['id']}/submit", {}, expect=201)
s, sdx = call('POST', f"/docs/RA/{ra['id']}/convert", {'target': 'SD', 'fields': {'kind': 'REFUNDED', 'amount': '250000'}}, expect=201)
s, e = call('POST', f"/docs/SD/{sdx['id']}/submit", {}, expect=400)
check('cannot refund more deposit than held', 'Only ₹2,00,000.00' in (e.get('message') or ''), e)
s, rdc = call('POST', f"/docs/RA/{ra['id']}/convert", {'target': 'RDC', 'fields': {'dispatchDate': '2026-10-12', 'vehicleNo': 'GJ06XY4321'}}, expect=201)
check('rental dispatch from the yard with the serial', rdc['warehouseId'] == yard['id'] and rdc['lines'][0]['machineId'] == mR['id'], (rdc.get('warehouseId'), rdc.get('lines')))
call('POST', f"/docs/RDC/{rdc['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mR['id']}/record", expect=200)
check('machine on rent', rec['machine']['status'] == 'RENTED' and any(e['eventType'] == 'RENTED_OUT' for e in rec['machine']['events']), rec['machine']['status'])
s, ra3 = call('POST', '/docs/RA', ra_body(mach['id'], '2027-06-01', '2027-06-30'), expect=201)
call('POST', f"/docs/RA/{ra3['id']}/submit", {}, expect=201)
s, rdc3 = call('POST', f"/docs/RA/{ra3['id']}/convert", {'target': 'RDC', 'fields': {'dispatchDate': TODAY}}, expect=201)
s, e = call('POST', f"/docs/RDC/{rdc3['id']}/submit", {}, expect=400)
check('no dispatch unless the machine is in the rental yard', 'not in the rental yard' in (e.get('message') or ''), e)
s, due = call('GET', '/rental/billing/due?asOf=2026-12-20', expect=200)
row = next((r for r in due['rows'] if r['rdcId'] == rdc['id']), None)
check('two rent periods due (part October, November)', row and [(p['from'], p['to'], p['amount']) for p in row['periods']] == [('2026-10-12', '2026-10-31', '119354.84'), ('2026-11-01', '2026-11-30', '185000.00')], row)
s, run = call('POST', '/rental/billing/run', {'asOf': '2026-12-20'}, expect=201)
mine = [m for m in run['made'] if m['rdcNo'] == rdc['docNo']]
check('auto-billing raises one invoice per period', len(mine) == 2 and mine[0]['periodTo'] == '2026-10-31', mine)
inv1 = doc('TI', mine[0]['id']) if mine else {}
check('rent invoice: kind RENT, SAC 997319, GST 18%, draft', inv1.get('kind') == 'RENT' and inv1['lines'][0]['hsn'] == '997319' and amt(inv1['taxableTotal']) == '119354.84' and inv1['status'] == 'DRAFT', (inv1.get('kind'), inv1.get('taxableTotal'), inv1.get('status')))
s, run2 = call('POST', '/rental/billing/run', {'asOf': '2026-12-20'}, expect=201)
check('running again bills nothing twice', not [m for m in run2['made'] if m['rdcNo'] == rdc['docNo']], run2['made'])
s, e = call('POST', f"/docs/RDC/{rdc['id']}/convert", {'target': 'TI'}, expect=400)
check('a running month is not billed early', 'Nothing is due yet' in (e.get('message') or ''), e)
for m in mine: call('POST', f"/docs/TI/{m['id']}/submit", {}, expect=201)
s, rrc = call('POST', f"/docs/RDC/{rdc['id']}/convert", {'target': 'RRC', 'fields': {'returnDate': TODAY, 'hourMeter': '1520'}}, expect=201)
call('POST', f"/docs/RRC/{rrc['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mR['id']}/record", expect=200)
check('return puts the machine back in the yard', rec['machine']['status'] == 'RETURNED' and rec['machine']['warehouseId'] == yard['id'], (rec['machine']['status'], rec['machine'].get('warehouseId')))
s, summ = call('GET', f"/rental/agreements/{ra['id']}/summary", expect=200)
final = [i for i in summ['invoices'] if i['periodTo'] == TODAY]
check('final rent invoice up to the return date raised on return', len(final) == 1 and final[0]['periodFrom'] == '2026-12-01', summ['invoices'])
check('billed up to the return date, nothing more due', summ['dispatches'][0]['billedUpTo'] == TODAY and summ['dispatches'][0]['duePeriods'] == [], summ['dispatches'])
s, rin = call('POST', f"/docs/RRC/{rrc['id']}/convert", {'target': 'RIN', 'fields': {'inspector': 'Yard supervisor'}}, expect=201)
check('inspection checklist prefilled', len(rin['lines']) == 6 and rin['machineId'] == mR['id'], len(rin.get('lines', [])))
rl = [{'description': l['description'], 'qty': '1', 'rate': '0', 'data': ({'result': 'DAMAGED', 'damageCost': '15000'} if i == 3 else {'result': 'OK'})} for i, l in enumerate(rin['lines'])]
call('PUT', f"/docs/RIN/{rin['id']}", {'customerId': cust['id'], 'fields': {'machineId': mR['id'], 'inspector': 'Yard supervisor'}, 'lines': rl}, expect=200)
call('POST', f"/docs/RIN/{rin['id']}/submit", {}, expect=201)
s, rec = call('GET', f"/machines/{mR['id']}/record", expect=200)
check('damage found: machine marked damaged', rec['machine']['status'] == 'DAMAGED', rec['machine']['status'])
s, dmg = call('POST', f"/docs/RIN/{rin['id']}/convert", {'target': 'TI'}, expect=201)
check('damage invoice ₹15,000 + GST', dmg.get('kind') == 'DAMAGE' and amt(dmg['grandTotal']) == '17700.00', (dmg.get('kind'), dmg.get('grandTotal')))
call('POST', f"/docs/TI/{dmg['id']}/submit", {}, expect=201)
s, sdr = call('POST', f"/docs/RA/{ra['id']}/convert", {'target': 'SD', 'fields': {'refNo': f'UTR-REF-{SUF}'}}, expect=201)
check('next deposit entry defaults to refunding what is held', sdr.get('kind') == 'REFUNDED' and amt(doc('SD', sdr['id'])['fields']['amount']) == '200000.00', (sdr.get('kind'), sdr.get('fields')))
call('POST', f"/docs/SD/{sdr['id']}/submit", {}, expect=201)
s, summ = call('GET', f"/rental/agreements/{ra['id']}/summary", expect=200)
check('deposit fully refunded', amt(summ['depositHeld']) == '0.00', summ['depositHeld'])
s, av = call('GET', '/rental/availability', expect=200)
check('availability board lists the fleet', any(m['id'] == mR['id'] for m in av) and any(m['free'] for m in av), len(av))

print('phase 6: service — ticket, cover, engineer visit, spares, oil test, service invoice approval, AMC')
YEAR_AGO = time.strftime('%Y-%m-%d', time.localtime(time.time() - 200*86400))
NEXT_YEAR = time.strftime('%Y-%m-%d', time.localtime(time.time() + 160*86400))
s, mW = call('POST', '/masters/machines', {'serialNumber': f'SP-W-{SUF}', 'name': '3000 LPH oil filtration (sold)', 'productId': item['id'], 'capacityLph': 3000, 'ownershipType': 'SOLD', 'currentCustomerId': cust['id'], 'warrantyStart': YEAR_AGO, 'warrantyEnd': NEXT_YEAR, 'warrantyMonths': 12}, expect=201)
s, mX = call('POST', '/masters/machines', {'serialNumber': f'SP-X-{SUF}', 'name': '2000 LPH oil filtration (old)', 'productId': item['id'], 'capacityLph': 2000, 'ownershipType': 'SOLD', 'currentCustomerId': cust['id'], 'warrantyEnd': '2024-03-31'}, expect=201)
s, cov = call('GET', f"/service/coverage/{mW['id']}", expect=200)
check('machine in warranty shows cover', cov['coverage']['kind'] == 'WARRANTY' and cov['coverage']['until'] == NEXT_YEAR, cov)
s, cov = call('GET', f"/service/coverage/{mX['id']}", expect=200)
check('machine out of warranty has no cover', cov['coverage']['kind'] == 'NONE', cov)
ENG = login('vikram.patel@sumeshpetroleum.com', 'Service@123')
s, me = call('GET', '/auth/me', token=ENG)
eng_id = (me.get('user') or me).get('id')
s, st = call('POST', '/docs/ST', {'customerId': cust['id'], 'fields': {'machineId': mW['id'], 'siteId': site['id'], 'source': 'CALL', 'kind': 'BREAKDOWN', 'complaint': 'Vacuum not building up beyond 5 mbar', 'transformerRef': '10 MVA, Sr. T-4411', 'priority': 'HIGH'}}, expect=201)
check('ticket records the warranty cover', doc('ST', st['id'])['fields'].get('coverage', {}).get('kind') == 'WARRANTY', doc('ST', st['id'])['fields'].get('coverage'))
call('POST', f"/docs/ST/{st['id']}/submit", {}, expect=201)
s, asg = call('POST', f"/service/tickets/{st['id']}/assign", {'engineerId': eng_id, 'visitDate': TODAY}, expect=201)
check('ticket assigned to engineer', asg.get('stage') == 'ASSIGNED', asg)
s, jobs = call('GET', '/service/my-jobs', token=ENG, expect=200)
check("engineer sees the job on the mobile list", any(j['id'] == st['id'] for j in jobs), [j['docNo'] for j in jobs])
store = [w for w in lk('warehouse', '') if 'Main' in w['label'] or 'MAIN' in w['label'].upper()][0]
s, mrn6 = call('POST', '/docs/MRN', {'fields': {'warehouseId': store['id']}, 'lines': [{'itemId': spare['id'], 'description': 'Filter element', 'qty': '10', 'rate': '1800', 'uom': 'NOS'}]}, expect=201)
call('POST', f"/docs/MRN/{mrn6['id']}/submit", {}, expect=201)
s, v = call('POST', f"/service/tickets/{st['id']}/visit", {'workDone': 'Replaced filter elements, cleaned vacuum pump, filtration done', 'arrivedAt': '10:15', 'leftAt': '17:40', 'litresFiltered': '9500', 'customerSignedBy': 'R. Desai', 'warehouseId': store['id'], 'spares': [{'itemId': spare['id'], 'qty': '2'}], 'oil': {'bdvBefore': '32', 'bdvAfter': '72', 'ppmBefore': '38', 'ppmAfter': '8'}}, token=ENG, expect=201)
svr = doc('SVR', v['svr']['id']) if v.get('svr') else {}
check('quick visit report submitted with spares', svr.get('status') == 'APPROVED' and len(svr.get('lines', [])) == 1, (svr.get('status'), len(svr.get('lines', []))))
check('oil test passes against limits', v.get('otr') and doc('OTR', v['otr']['id']).get('stage') == 'PASS', v.get('otr'))
st2 = doc('ST', st['id'])
check('ticket moves to VISITED', st2.get('stage') == 'VISITED', st2.get('stage'))
s, rec = call('GET', f"/machines/{mW['id']}/record", expect=200)
ev = [e['eventType'] for e in rec['machine']['events']]
check('timeline has SERVICE and OIL_TEST', 'SERVICE' in ev and 'OIL_TEST' in ev, ev)
s, otrF = call('POST', f"/docs/SVR/{v['svr']['id']}/convert", {'target': 'OTR', 'fields': {'transformerRef': 'T-4412', 'bdvAfter': '45', 'ppmAfter': '25'}}, expect=201)
call('POST', f"/docs/OTR/{otrF['id']}/submit", {}, expect=201)
check('oil test below 60 kV fails', doc('OTR', otrF['id']).get('stage') == 'FAIL', doc('OTR', otrF['id']).get('fields', {}).get('verdict'))
s, ti = call('POST', f"/docs/SVR/{v['svr']['id']}/convert", {'target': 'TI'}, expect=201)
check('service invoice from visit report', ti.get('kind') == 'SERVICE', ti.get('kind'))
tl = [{'itemId': l.get('itemId'), 'description': l['description'], 'qty': l['qty'], 'rate': '4500', 'taxRatePct': '18', 'uom': l.get('uom') or 'NOS', 'hsn': '84219900'} for l in ti['lines']] + [{'description': 'Service charges (1 day)', 'qty': '1', 'rate': '6000', 'taxRatePct': '18', 'uom': 'DAY', 'hsn': '998719'}]
call('PUT', f"/docs/TI/{ti['id']}", {'customerId': cust['id'], 'fields': {'kind': 'SERVICE', 'machineId': mW['id']}, 'lines': tl}, expect=200)
call('POST', f"/docs/TI/{ti['id']}/submit", {}, expect=201)
t2 = doc('TI', ti['id'])
check('chargeable invoice under warranty needs approval', t2['status'] == 'SUBMITTED' and 'warranty' in json.dumps(t2.get('approvals') or t2.get('pendingApprovals') or t2).lower(), t2['status'])
# AMC
s, amcI = call('GET', '/lookup/product?q=AMC-OFM', expect=200)
import datetime as _dt
_as = _dt.date.today().replace(day=1)
AS, AE = _as.isoformat(), (_as.replace(year=_as.year + 1) - _dt.timedelta(days=1)).isoformat()
amc_body = lambda mid: {'customerId': cust['id'], 'fields': {'startDate': AS, 'endDate': AE, 'visitsPerYear': 4, 'billing': 'QUARTERLY'}, 'lines': [{'itemId': amcI[0]['id'], 'description': 'AMC — 2000 LPH oil filtration machine', 'qty': '1', 'rate': '60000', 'taxRatePct': '18', 'hsn': '998719', 'machineId': mid}]}
s, amc = call('POST', '/docs/AMC', amc_body(mX['id']), expect=201)
call('POST', f"/docs/AMC/{amc['id']}/submit", {}, expect=201)
a2 = doc('AMC', amc['id'])
check('AMC approved with plan', a2['status'] == 'APPROVED' and a2.get('stage') == 'ACTIVE', (a2['status'], a2.get('stage')))
s, plan = call('GET', f"/service/amc/{amc['id']}/plan", expect=200)
check('4 visits and 4 quarterly instalments', len(plan['visits']) == 4 and len(plan['instalments']) == 4 and amt(sum(float(i['amount']) for i in plan['instalments'])) == '60000.00', plan)
s, cov = call('GET', f"/service/coverage/{mX['id']}", expect=200)
check('AMC gives the old machine cover', cov['coverage']['kind'] == 'AMC', cov['coverage'])
s, amcB = call('POST', '/docs/AMC', amc_body(mX['id']), expect=201)
s, e = call('POST', f"/docs/AMC/{amcB['id']}/submit", {}, expect=400)
check('no overlapping AMC on a machine', 'already under AMC' in (e.get('message') or ''), e)
s, sv = call('POST', f"/docs/AMC/{amc['id']}/convert", {'target': 'ST'}, expect=201)
svd = doc('ST', sv['id'])
check('AMC visit ticket prefilled', svd['kind'] == 'AMC_VISIT' and svd['machineId'] == mX['id'] and 'visit 1 of 4' in svd['fields']['complaint'], (svd.get('kind'), svd['fields'].get('complaint')))
s, ai1 = call('POST', f"/docs/AMC/{amc['id']}/convert", {'target': 'TI'}, expect=201)
check('first AMC instalment invoice ₹15,000 + GST', ai1.get('kind') == 'AMC' and amt(ai1['grandTotal']) == '17700.00', (ai1.get('kind'), ai1.get('grandTotal')))
s, ai2 = call('POST', f"/docs/AMC/{amc['id']}/convert", {'target': 'TI'}, expect=201)
check('next conversion bills the next instalment', doc('TI', ai2['id'])['fields'].get('amcInstalment') == 2 or (ai2.get('data') or {}).get('amcInstalment') == 2, ai2.get('data'))
s, due = call('GET', '/service/amc/due?days=400', expect=200)
check('AMC visits due list', any(x['amcId'] == amc['id'] and x['no'] == 2 for x in due['visits']), due['visits'][:3])

print('phase 7: ledger postings, statements, ageing, GST returns, machine costing, HR')
s, tb = call('GET', '/finance/trial-balance', expect=200)
check('trial balance balances', tb['balanced'] and tb['totalDebit'] == tb['totalCredit'], (tb['totalDebit'], tb['totalCredit']))
s, st7 = call('GET', f"/finance/party/CUSTOMER/{cust['id']}", expect=200)
kinds = {e['docType'] for e in st7['entries']}
check('customer statement has invoices and receipts', {'TI', 'RCPT'} <= kinds, kinds)
open_docs = call('GET', f"/docs/TI?customerId={cust['id']}&pageSize=200", expect=200)[1]['items']
check('deposit fully refunded shows nil held', amt(st7['depositHeld']) == '0.00', st7['depositHeld'])
s, cm = call('GET', f"/costing/machines/{mR['id']}", expect=200)
inc = {i['name']: i['amount'] for i in cm['income']}
check('rental machine costing: rent and damage income', float(inc.get('Rent income — machines', 0)) > 300000 and amt(inc.get('Other income (damage recovery etc.)', 0)) == '15000.00', inc)
s, acc = call('GET', '/finance/accounts', expect=200)
check('chart of accounts has the control accounts', {'DEBTORS', 'GST_OUT_CGST', 'DEPOSITS', 'RENT_INCOME'} <= {a['systemKey'] for a in acc}, len(acc))
jv_lines = lambda a, b: [{'description': 'Office stationery', 'qty': '1', 'rate': '0', 'data': {'account': '5230', 'debit': a}}, {'description': 'Paid in cash', 'qty': '1', 'rate': '0', 'data': {'account': '1110', 'credit': b}}]
s, jv = call('POST', '/docs/JV', {'fields': {'narration': f'Stationery {SUF}'}, 'lines': jv_lines('750', '700')}, expect=201)
s, e = call('POST', f"/docs/JV/{jv['id']}/submit", {}, expect=400)
check('unbalanced journal voucher refused', 'must be equal' in (e.get('message') or ''), e)
call('PUT', f"/docs/JV/{jv['id']}", {'fields': {'narration': f'Stationery {SUF}'}, 'lines': jv_lines('750', '750')}, expect=200)
call('POST', f"/docs/JV/{jv['id']}/submit", {}, expect=201)
if doc('JV', jv['id'])['status'] == 'SUBMITTED': call('POST', f"/docs/JV/{jv['id']}/approve", {}, expect=201)
s, l1 = call('GET', '/finance/ledger/5230', expect=200)
check('journal voucher posted to the office expenses ledger', any(x['docId'] == jv['id'] and amt(x['debit']) == '750.00' for x in l1['entries']), l1['entries'][-2:])
call('POST', f"/docs/JV/{jv['id']}/cancel", {'reason': 'entered twice'}, expect=201)
s, l2 = call('GET', '/finance/ledger/5230', expect=200)
check('cancelling reverses the posting', any(x['docId'] == jv['id'] and amt(x['credit']) == '750.00' for x in l2['entries']) and l2['closing'] == l1['closing'] or amt(float(l2['closing'])) == amt(float(l1['closing']) - 750), (l1['closing'], l2['closing']))
s, ag = call('GET', '/finance/ageing?type=CUSTOMER', expect=200)
check('receivables ageing lists the customer', any(r['partyId'] == cust['id'] for r in ag['rows']) or not any(float(d.get('balanceDue') or 0) for d in open_docs), [r['party'] for r in ag['rows']][:5])
MONTH = TODAY[:7]
s, g1 = call('GET', f'/statutory/gstr1?month={MONTH}', expect=200)
check('GSTR-1 has this month\'s invoices with rent SAC in HSN summary', float(g1['total']['taxable']) > 0 and any(h['hsn'] == '997319' for h in g1['hsn']), (g1['total'], g1['counts']))
s, g3 = call('GET', f'/statutory/gstr3b?month={MONTH}', expect=200)
check('GSTR-3B outward tax equals GSTR-1 tax', g3['outward']['tax'] == g1['total']['tax'], (g3['outward']['tax'], g1['total']['tax']))
s, gj = call('GET', f'/statutory/gstr1.json?month={MONTH}', expect=200)
check('GSTR-1 JSON for upload', gj.get('gstin') == g1['gstin'] and gj.get('fp') == MONTH[5:] + MONTH[:4] and 'hsn' in gj, list(gj)[:6])
s, fl = call('GET', '/costing/machines', expect=200)
check('fleet costing lists rental machines', any(r['id'] == mR['id'] for r in fl), len(fl))
# HR
ENG = login('vikram.patel@sumeshpetroleum.com', 'Service@123')
s, att = call('GET', f'/hr/attendance?date={TODAY}', expect=200)
vik = next(r for r in att['rows'] if r['code'] == 'EMP-0003')
s, mk = call('POST', '/hr/attendance', {'date': TODAY, 'entries': [{'employeeId': vik['employeeId'], 'status': 'PRESENT'}]}, expect=201)
s, fut = call('POST', '/hr/attendance', {'date': LATER, 'entries': [{'employeeId': vik['employeeId'], 'status': 'PRESENT'}]}, expect=400)
check('attendance cannot be marked in the future', 'future' in (fut.get('message') or ''), fut)
import datetime as _d2
import random as _rnd
nxt = _d2.date(_rnd.randint(2030, 2400), _rnd.randint(1, 11), 1)  # a random year each run, so repeated runs do not use up one year's allowance
while nxt.weekday() != 0: nxt += _d2.timedelta(days=1)
lv_from, lv_to = nxt.isoformat(), (nxt + _d2.timedelta(days=6)).isoformat()
s, lv = call('POST', '/hr/leaves', {'leaveType': 'CASUAL', 'from': lv_from, 'to': lv_to, 'reason': 'Family function'}, token=ENG)
check('engineer applies leave; Sunday not counted', s == 201 and lv.get('days') == 6, (s, lv))
if s == 201:
    s, own = call('POST', f"/hr/leaves/{lv['id']}/decide", {'approve': True}, token=ENG)
    check('engineer cannot approve leave', s in (400, 403), s)
    call('POST', f"/hr/leaves/{lv['id']}/decide", {'approve': True}, expect=201)
    s, att2 = call('GET', f'/hr/attendance?date={lv_from}', expect=200)
    check('approved leave shows on the attendance register', next(r for r in att2['rows'] if r['code'] == 'EMP-0003')['status'] == 'LEAVE')
    s, dup = call('POST', '/hr/leaves', {'leaveType': 'SICK', 'from': lv_from, 'to': lv_from}, token=ENG)
    check('overlapping leave refused', s == 400, (s, dup))

print('phase 8: notifications, sending, alerts, dashboard')
s, al = call('GET', '/dashboard/alerts', expect=200)
check('smart alerts come with a link and a level', isinstance(al, list) and all(a.get('href') and a.get('level') in ('critical', 'warning', 'info') for a in al), al[:2])
SALES = login('rahul.sharma@sumeshpetroleum.com', 'Sales@123')
s, al_s = call('GET', '/dashboard/alerts', token=SALES, expect=200)
check('sales user does not see stores / finance alerts', not any(a['key'] in ('reorder', 'bills', 'overdue') for a in al_s), [a['key'] for a in al_s])
s, ins = call('GET', '/dashboard/insights', expect=200)
check('insights: 13 months of billing, cash and fleet', len(ins.get('monthly', [])) == 13 and 'cash' in ins and 'fleet' in ins, list(ins))
s, ins_s = call('GET', '/dashboard/insights', token=SALES, expect=200)
check('sales user gets no cash balance', 'cash' not in ins_s, list(ins_s))
if q.get('id'):
    s, sd = call('GET', f"/send/QTN/{q['id']}", expect=200)
    check('send defaults: message with document no. and Indian amount', q['docNo'] in sd['emailMsg']['body'] and '₹' in sd['whatsappMsg']['body'], sd['emailMsg'])
    s, bad = call('POST', f"/send/QTN/{q['id']}", {'channel': 'EMAIL', 'to': 'buyer@example.com, not-an-email', 'message': 'Hi'})
    check('bad e-mail address refused', s == 400 and 'not-an-email' in bad.get('message', ''), bad)
    s, wa = call('POST', f"/send/QTN/{q['id']}", {'channel': 'WHATSAPP', 'to': '98250 12345', 'message': 'Please find our quotation.'}, expect=201)
    check('WhatsApp send (sandbox) normalises the number', wa.get('ok') and wa['to'] == ['919825012345'], wa)
    s, em = call('POST', f"/send/QTN/{q['id']}", {'channel': 'EMAIL', 'to': 'buyer@example.com', 'subject': 'Quotation', 'message': 'Please find attached.'}, expect=201)
    s, sd2 = call('GET', f"/send/QTN/{q['id']}", expect=200)
    check('sends are recorded on the document', len([h for h in sd2['history'] if h['status'] == 'SENT']) >= 2, sd2['history'][:3])
s, draft = call('POST', '/docs/QTN', {'customerId': cust['id'], 'docDate': TODAY, 'fields': {'kind': 'NEW', 'subject': 'draft'}, 'lines': [{'description': 'x', 'qty': '1', 'rate': '100', 'taxRatePct': '18', 'uom': 'NOS'}]}, expect=201)
s, nd = call('POST', f"/send/QTN/{draft['id']}", {'channel': 'EMAIL', 'to': 'buyer@example.com', 'message': 'x'})
check('a draft cannot be sent', s == 400 and 'Approve' in nd.get('message', ''), nd)
s, dg = call('POST', '/dashboard/digest', expect=201)
check('daily digest reaches users', dg.get('users', 0) >= 1, dg)
s, nb = call('GET', '/notifications?take=5', expect=200)
check('digest lands in the inbox', any(n['title'].startswith('Today') for n in nb['items']), [n['title'] for n in nb['items']])
first = nb['items'][0]
s, rd = call('POST', f"/notifications/{first['id']}/read", expect=201)
s, sn = call('POST', f"/notifications/{first['id']}/snooze", {'hours': 2}, expect=201)
s, nb2 = call('GET', '/notifications?take=50', expect=200)
check('snoozed notification is hidden', all(n['id'] != first['id'] for n in nb2['items']))
s, dg_s = call('POST', '/dashboard/digest', token=SALES)
check('only an admin can run the digest by hand', s == 403, s)
s, pr = call('PUT', '/notifications/preferences', {'dailySummary': True}, token=SALES, expect=200)
check('user turns on the daily e-mail', pr.get('dailySummary') is True, pr)
call('PUT', '/notifications/preferences', {'dailySummary': False}, token=SALES, expect=200)

print('phase 9: AI assistant (Claude, drafts only)')
s, ast = call('GET', '/assistant/status', expect=200)
check('assistant status names the Claude model', ast.get('model', '').startswith('claude-'), ast)
if not ast.get('enabled'):
    s, off = call('POST', '/assistant/chat', {'message': 'What needs my attention today?'})
    check('with AI off, chat explains how to switch it on', s == 400 and 'ANTHROPIC_API_KEY' in off.get('message', ''), off)
else:
    s, ch = call('POST', '/assistant/chat', {'message': 'What needs my attention today?'}, expect=201)
    check('assistant answers from ERP tools', bool(ch.get('reply')) and isinstance(ch.get('steps'), list), ch)
s, lg = call('GET', '/assistant/logs?take=5', expect=200)
check('every AI request is logged with user and time', len(lg) >= 1 and all(r.get('createdAt') and r.get('user') for r in lg), lg[:1])
s, nf = call('POST', '/assistant/proposals/does-not-exist/confirm')
check('only a real proposal of mine can become a draft', s == 404, s)
s, lg_s = call('GET', '/assistant/logs', token=SALES)
check('sales user cannot read the AI log', s in (400, 403), s)
s, _ = call('POST', '/assistant/chat', {'message': ''})
check('empty question refused', s == 400, s)

print('phase 10: data import')
s, kinds = call('GET', '/import/kinds', expect=200)
check('import kinds include opening data and open documents', {'opening-stock', 'opening-balances', 'doc-SO'} <= {k['kind'] for k in kinds}, [k['kind'] for k in kinds])
s, tpl = call('GET', '/import/template/doc-SO', raw=True, expect=200)
check('import template is an xlsx', tpl[:2] == b'PK')
ccode, scode = cust.get('customerCode'), spare.get('productCode')
csv = f'Item code *,Store *,Quantity *,Rate *\n{scode},WH-RAW,5,"1,200.50"\nNO-SUCH-{SUF},WH-RAW,1,1\n'.encode()
s, r1 = upload('/import/opening-stock?dryRun=false', 'os.csv', csv)
check('a file with one bad row imports nothing', s == 201 and r1['written'] == 0 and r1['errors'][0]['row'] == 3, r1)
csv = f'Item code *,Store *,Quantity *,Rate *\n{scode},WH-RAW,5,"1,200.50"\n'.encode()
s, r2 = upload('/import/opening-stock?dryRun=true', 'os.csv', csv)
check('dry run checks without writing', r2.get('ready') == 1 and r2.get('written') == 0, r2)
s, r3 = upload('/import/opening-stock?dryRun=false', 'os.csv', csv)
check('opening stock imported', r3.get('written') == 1, r3)
s, r4 = upload('/import/opening-stock?dryRun=false', 'os.csv', csv)
check('opening stock cannot be imported twice', r4.get('written') == 0 and 'already has opening stock' in json.dumps(r4['errors']), r4)
ob = f'Party type * (CUSTOMER / VENDOR),Party code or GSTIN *,Bill no. *,Bill date *,Due date,Amount outstanding *\nCUSTOMER,{ccode},OLD-{SUF},01-02-2026,03-03-2026,"1,18,000"\n'.encode()
s, r5 = upload('/import/opening-balances?dryRun=false&cutOver=2026-04-01', 'ob.csv', ob)
check('outstanding customer bill brought in', r5.get('written') == 1, r5)
s, obl = call('GET', f'/docs/TI?search=OB/OLD-{SUF}', expect=200)
obd = obl['items'][0] if obl['items'] else {}
check('opening bill is approved with the full amount due', obd.get('status') == 'APPROVED' and amt(obd.get('balanceDue', 0)) == '118000.00', obd)
s, r6 = upload('/import/opening-balances?dryRun=false&cutOver=2026-04-01', 'ob.csv', ob)
check('the same bill is refused the second time', r6.get('written') == 0, r6)
so = (f'Reference *,Date *,Customer code or GSTIN *,Delivery date * [deliveryDate],Item code,Description,Quantity,Rate,GST %\n'
      f'IMP-{SUF},{TODAY_DMY},{ccode},31-03-2027,{scode},,2,4500,18\nIMP-{SUF},{TODAY_DMY},{ccode},31-03-2027,,Installation,1,15000,18\n').encode()
s, r7 = upload('/import/doc-SO?dryRun=false', 'so.csv', so)
check('open sales order imported as one draft with two lines', r7.get('written') == 1, r7)
if r7.get('created'):
    d7 = doc('SO', r7['created'][0]['id'])
    check('imported order is a draft', d7['status'] == 'DRAFT' and len(d7['lines']) == 2, d7['status'])
s, r8 = upload('/import/doc-SO?dryRun=false', 'so.csv', so)
check('same reference is not imported twice', r8.get('written') == 0, r8)
s, lg = call('POST', '/import/legacy', expect=201)
check('legacy archive dry run counts old tables', 'Invoice' in lg.get('byTable', {}), lg)
s, r9 = upload('/import/opening-stock?dryRun=true', 'os.csv', csv, token=SALES)
check('sales user cannot import opening stock', s == 403, s)

print('permissions')
sales = login('rahul.sharma@sumeshpetroleum.com', 'Sales@123')
s, _ = call('GET', '/settings/series', token=sales, expect=403)
s, _ = call('POST', '/masters/vendors', {'companyName': 'nope'}, token=sales, expect=403)

print()
print('FAILED:' if FAILS else 'ALL PASSED', *FAILS, sep='\n  ')
sys.exit(1 if FAILS else 0)
