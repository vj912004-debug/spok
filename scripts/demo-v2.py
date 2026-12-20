#!/usr/bin/env python3
"""Creates demo document chains through the API, one per business lane, so every screen has data.
Usage: python3 scripts/demo-v2.py [http://127.0.0.1:4000/api]   (run after db:seed, API running)
Each run adds a new set; safe on a dev database."""
import json, sys, time, urllib.request, urllib.error

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:4000/api'
TOKEN = COMPANY = None
TODAY = time.strftime('%Y-%m-%d')
LATER = time.strftime('%Y-%m-%d', time.localtime(time.time() + 45 * 86400))

def call(method, path, body=None):
    h = {'Content-Type': 'application/json'}
    if TOKEN: h['Authorization'] = f'Bearer {TOKEN}'
    if COMPANY: h['x-company-id'] = COMPANY
    req = urllib.request.Request(BASE + path, method=method, headers=h, data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req) as r: return json.loads(r.read() or b'null')
    except urllib.error.HTTPError as e:
        raise SystemExit(f'{method} {path} -> {e.code}: {e.read()[:400]!r}')

def first(kind, q):
    hits = call('GET', f'/lookup/{kind}?q={urllib.parse.quote(q)}')
    if not hits: raise SystemExit(f'No {kind} matching {q!r} — run npm run db:seed first')
    return hits[0]

def submit(t, d):
    r = call('POST', f'/docs/{t}/{d["id"]}/submit', {})
    if r['status'] == 'SUBMITTED': call('POST', f'/docs/{t}/{d["id"]}/approve', {})
    return d

def convert(t, d, target, fields=None, lines=None):
    body = {'target': target, 'fields': fields or {}}
    if lines: body['lines'] = lines
    return call('POST', f'/docs/{t}/{d["id"]}/convert', body)

import urllib.parse
TOKEN = call('POST', '/auth/login', {'email': 'admin@sumeshpetroleum.com', 'password': 'Admin@123', 'totpCode': '000000'})['accessToken']
COMPANY = call('GET', '/context')['company']['id']
cust = first('customer', 'Gujarat')
item = first('product', 'Transformer') if call('GET', '/lookup/product?q=Transformer') else first('product', '')

print('Sales lane: lead → enquiry → quotation → SO → PI → advance → tax invoice → receipt')
lead = call('POST', '/docs/LEAD', {'customerId': cust['id'], 'fields': {'source': 'INDIAMART', 'contactName': 'Purchase Manager', 'phone': '9825000001', 'requirement': '6000 LPH transformer oil filtration machine', 'expectedValue': '2200000'}})
submit('LEAD', lead)
enq = submit('ENQ', convert('LEAD', lead, 'ENQ', {'kind': 'NEW', 'requirement': '6000 LPH oil filtration machine for 100 MVA transformer', 'capacityLph': 6000}))
qtn = convert('ENQ', enq, 'QTN', {'kind': 'NEW', 'subject': 'Supply of 6000 LPH oil filtration machine'})
call('PUT', f'/docs/QTN/{qtn["id"]}', {'customerId': cust['id'], 'fields': {'kind': 'NEW', 'subject': 'Supply of 6000 LPH oil filtration machine', 'deliveryWeeks': 8, 'paymentTerms': '30% advance, balance before dispatch'},
    'lines': [{'itemId': item['id'], 'description': item['label'], 'qty': '1', 'rate': '1850000', 'taxRatePct': '18'}]})
submit('QTN', qtn)
so = submit('SO', convert('QTN', qtn, 'SO', {'deliveryDate': LATER, 'customerPoNo': f'GPTL/PO/{int(time.time()) % 100000}', 'advancePct': 30}))
pi = submit('PI', convert('SO', so, 'PI', {'advancePct': 30}))
adv = submit('RCPT', convert('PI', pi, 'RCPT', {'amount': '654900', 'mode': 'NEFT', 'refNo': 'UTR-DEMO-ADV', 'isAdvance': True}))
ti = submit('TI', convert('SO', so, 'TI', {'kind': 'MACHINE'}))
t = call('GET', f'/docs/TI/{ti["id"]}')
rc = submit('RCPT', convert('TI', ti, 'RCPT', {'amount': t['balanceDue'], 'mode': 'NEFT', 'refNo': 'UTR-DEMO-BAL'}))
print(f'  {lead["docNo"]} → {enq["docNo"]} → {qtn["docNo"]} → {so["docNo"]} → {pi["docNo"]} → {adv["docNo"]} → {ti["docNo"]} (advance {t["adjustedTotal"]} adjusted) → {rc["docNo"]}')

print('Purchase lane: order BOM → indent (MRP shortages) → PO → GRN → purchase bill (3-way match) → payment')
vend = first('vendor', '')
raw = [w for w in call('GET', '/lookup/warehouse?q=') if 'Raw' in w['label']][0]
ob = submit('OBOM', convert('SO', so, 'OBOM'))
try:
    ind = submit('IND', convert('OBOM', ob, 'IND', {'department': 'Production'}))
    po = submit('PO', convert('IND', ind, 'PO', {'vendorId': vend['id'], 'dueDate': LATER, 'warehouseId': raw['id']}))
    grn = submit('GRN', convert('PO', po, 'GRN', {'refNo': 'VINV-DEMO', 'warehouseId': raw['id']}))
    pb = submit('PB', convert('GRN', grn, 'PB', {'refNo': f'VB-{int(time.time())}', 'refDate': TODAY}))
    b = call('GET', f'/docs/PB/{pb["id"]}')
    pay = submit('PAY', convert('PB', pb, 'PAY', {'amount': b['balanceDue'], 'mode': 'NEFT', 'refNo': 'UTR-DEMO-PAY'}))
    print(f'  {ob["docNo"]} → {ind["docNo"]} → {po["docNo"]} → {grn["docNo"]} → {pb["docNo"]} → {pay["docNo"]}')
except SystemExit as e:
    print('  stopped:', e)

print('Production lane: SO → job card (stages, material) → FAT → test certificate → packing list → delivery challan → tax invoice (IRN, e-way bill) → installation')
try:
    so2 = submit('SO', call('POST', '/docs/SO', {'customerId': cust['id'], 'fields': {'deliveryDate': LATER, 'refNo': f'PO/{int(time.time()) % 100000}'},
        'lines': [{'itemId': item['id'], 'description': item['label'], 'qty': '1', 'rate': '1850000', 'taxRatePct': '18'}]}))
    jc = submit('JC', convert('SO', so2, 'JC', {'quotedCost': '1100000'}))
    for st in ['FABRICATION', 'ASSEMBLY', 'WIRING', 'TESTING', 'PAINTING']:
        call('POST', f'/production/job-cards/{jc["id"]}/stage', {'stage': st})
    htr = first('product', 'RM-HTR6')
    try:
        submit('MIS', call('POST', '/docs/MIS', {'fields': {'warehouseId': raw['id'], 'machineId': jc['machineId'], 'issuedTo': 'Assembly bay'}, 'lines': [{'itemId': htr['id'], 'description': htr['label'], 'qty': '1', 'rate': '0'}]}))
    except SystemExit as e:
        print('  (material issue skipped:', str(e)[:80], ')')
    call('POST', f'/production/job-cards/{jc["id"]}/stage', {'stage': 'COMPLETED'})
    fat = submit('FAT', convert('JC', jc, 'FAT', {'vacuumMbar': '0.7', 'flowLph': '5900', 'outletBdvKv': '74', 'outletPpm': '6', 'heaterOk': True, 'witness': 'Customer QA'}))
    tc = submit('TC', convert('FAT', fat, 'TC', {'warrantyMonths': 12}))
    pl = submit('PL', convert('TC', tc, 'PL'))
    dc = submit('DC', convert('PL', pl, 'DC', {'vehicleNo': 'GJ06AB1234', 'transporter': 'VRL Logistics', 'lrNo': 'LR-DEMO'}))
    ti2 = submit('TI', convert('DC', dc, 'TI', {'kind': 'MACHINE', 'dueDate': LATER}))
    extra = ''
    try:
        irn = call('POST', f'/billing/TI/{ti2["id"]}/irn', {})
        ewb = call('POST', f'/billing/invoices/{ti2["id"]}/ewb', {'distanceKm': 120, 'vehicleNo': 'GJ06AB1234'})
        extra = f' (IRN {irn["irn"][:12]}…, EWB {ewb["ewbNo"]})'
    except SystemExit as e:
        extra = f' (IRN not generated: {str(e)[:120]})'
    icr = submit('ICR', convert('TI', ti2, 'ICR', {'installedOn': TODAY, 'commissionedOn': TODAY, 'engineer': 'Service team'}))
    print(f'  {so2["docNo"]} → {jc["docNo"]} → {fat["docNo"]} → {tc["docNo"]} → {pl["docNo"]} → {dc["docNo"]} → {ti2["docNo"]}{extra} → {icr["docNo"]}')
except SystemExit as e:
    print('  stopped:', e)

print('Rental lane: agreement → deposit → dispatch from yard → monthly rent invoices (machine stays on rent)')
try:
    free = [m for m in call('GET', '/rental/availability') if m['free']]
    if not free: raise SystemExit('no free machine in the rental yard')
    rent = first('product', 'RENT-OFM')
    start = time.strftime('%Y-%m-05', time.localtime(time.time() - 40 * 86400))
    ra = submit('RA', call('POST', '/docs/RA', {'customerId': cust['id'], 'fields': {'startDate': start, 'endDate': LATER, 'minDays': 30, 'deposit': '200000', 'billingDay': 'MONTH_END'},
        'lines': [{'itemId': rent['id'], 'description': f"Rent — {free[0]['name']}", 'qty': '1', 'rate': free[0]['monthlyRate'] if float(free[0]['monthlyRate']) else '185000', 'taxRatePct': '18', 'machineId': free[0]['id'], 'data': {'basis': 'MONTH'}}]}))
    sd = submit('SD', convert('RA', ra, 'SD', {'refNo': 'UTR-DEMO-SD'}))
    rdc = submit('RDC', convert('RA', ra, 'RDC', {'dispatchDate': start, 'vehicleNo': 'GJ06XY4321'}))
    run = call('POST', '/rental/billing/run', {})
    mine = [m['docNo'] for m in run['made'] if m['rdcNo'] == rdc['docNo']]
    print(f'  {ra["docNo"]} → {sd["docNo"]} → {rdc["docNo"]} ({free[0]["serial"]}) → rent invoices {", ".join(mine) or "none due yet"}')
except SystemExit as e:
    print('  stopped:', e)
print('Service lane: AMC → instalment invoice → AMC visit ticket → engineer assigned → visit report (+ oil test) from the phone screen')
try:
    mach = [m for m in call('GET', '/masters/machines?pageSize=50')['items'] if m.get('ownershipType') == 'SOLD'] or call('GET', '/masters/machines?pageSize=5')['items']
    m0 = next((m for m in mach if call('GET', f"/service/coverage/{m['id']}")['coverage']['kind'] != 'AMC'), mach[0])
    amcp = first('product', 'AMC-OFM')
    y0 = time.strftime('%Y-%m-01')
    y1 = time.strftime('%Y-%m-%d', time.localtime(time.mktime(time.strptime(y0, '%Y-%m-%d')) + 364 * 86400))
    amc = call('POST', '/docs/AMC', {'customerId': cust['id'], 'fields': {'startDate': y0, 'endDate': y1, 'visitsPerYear': 4, 'billing': 'QUARTERLY'},
        'lines': [{'itemId': amcp['id'], 'description': f"AMC — {m0['name']}", 'qty': '1', 'rate': '60000', 'taxRatePct': '18', 'hsn': '998719', 'machineId': m0['id']}]})
    try:
        amc = submit('AMC', amc)
        inv = submit('TI', convert('AMC', amc, 'TI'))
        st = submit('ST', convert('AMC', amc, 'ST', {'source': 'CALL'}))
        amc_txt = f"{amc['docNo']} → instalment {inv['docNo']} → visit {st['docNo']}"
    except SystemExit as e:
        amc_txt = 'AMC not made (' + (str(e).split('message":"')[-1][:90]) + ')'
        st = submit('ST', call('POST', '/docs/ST', {'customerId': cust['id'], 'fields': {'machineId': m0['id'], 'source': 'CALL', 'kind': 'BREAKDOWN', 'complaint': 'Vacuum not building up'}}))
    eng = first('user', 'vikram')
    call('POST', f"/service/tickets/{st['id']}/assign", {'engineerId': eng['id'], 'visitDate': TODAY})
    v = call('POST', f"/service/tickets/{st['id']}/visit", {'workDone': 'Cleaned vacuum pump, replaced gaskets, filtration done', 'arrivedAt': '10:00', 'leftAt': '17:30', 'litresFiltered': '8000', 'oil': {'bdvBefore': '30', 'bdvAfter': '70', 'ppmBefore': '35', 'ppmAfter': '9'}})
    print(f"  {amc_txt} → assigned to {eng['label']} → {v['svr']['docNo']}{(' + ' + v['otr']['docNo']) if v.get('otr') else ''}")
except SystemExit as e:
    print('  stopped:', e)
print('Books: post anything missing, then the trial balance')
try:
    rp = call('POST', '/finance/repost', {})
    tb = call('GET', '/finance/trial-balance')
    print(f"  {rp['posted']} posted now · debit {tb['totalDebit']} = credit {tb['totalCredit']} · profit {tb['pnl']['profit']}")
except SystemExit as e:
    print('  stopped:', e)
print('Engage: send the quotation on WhatsApp (sandbox unless keys are set), today\'s alerts, daily digest')
try:
    w = call('POST', f"/send/QTN/{qtn['id']}", {'channel': 'WHATSAPP', 'to': '9825012345', 'message': f"Dear customer, please find our quotation {qtn['docNo']}."})
    al = call('GET', '/dashboard/alerts')
    dg = call('POST', '/dashboard/digest', {})
    print(f"  {qtn['docNo']} sent ({w['mode']}) · {len(al)} alert(s): {', '.join(a['title'] for a in al[:3])} · digest to {dg['users']} user(s)")
except SystemExit as e:
    print('  stopped:', e)
print('Data import: an outstanding ST-ERP bill brought in (dry run, then import) and the old-table archive count')
try:
    import uuid
    def upload(path, name, content):
        b = uuid.uuid4().hex
        body = (f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{name}"\r\nContent-Type: text/csv\r\n\r\n').encode() + content + f'\r\n--{b}--\r\n'.encode()
        req = urllib.request.Request(BASE + path, method='POST', data=body, headers={'Content-Type': f'multipart/form-data; boundary={b}', 'Authorization': f'Bearer {TOKEN}', 'x-company-id': COMPANY})
        try:
            with urllib.request.urlopen(req) as r: return json.loads(r.read())
        except urllib.error.HTTPError as e: raise SystemExit(f'POST {path} -> {e.code}: {e.read()[:300]!r}')
    code = call('GET', f"/masters/customers/{cust['id']}").get('customerCode')
    csv = f'Party type,Party code or GSTIN,Bill no.,Bill date,Due date,Amount outstanding\nCUSTOMER,{code},STERP/{int(time.time()) % 100000},15-03-2026,14-04-2026,"2,36,000"\n'.encode()
    dry = upload('/import/opening-balances?dryRun=true&cutOver=2026-04-01', 'ob.csv', csv)
    done = upload('/import/opening-balances?dryRun=false&cutOver=2026-04-01', 'ob.csv', csv)
    lg = call('POST', '/import/legacy')
    print(f"  checked {dry['ready']} ready / {len(dry['errors'])} with problems → {done['note']} · old tables: " + ', '.join(f"{k} {v['found']}" for k, v in lg['byTable'].items()))
except SystemExit as e:
    print('  stopped:', e)
print('Done.')
