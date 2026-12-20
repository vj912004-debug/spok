# Workflow and Architecture Diagrams

**Updated:** 2026-12-12  
Companion narratives: `docs/BUSINESS_WORKFLOWS.md`

---

## 1. Complete system architecture

```mermaid
flowchart TB
  subgraph UI["Access channels"]
    WEB[ERP Web / PWA]
    PORTAL[Customer Portal]
    AIUI[Sumesh AI Assistant]
  end

  subgraph CORE["20 core modules"]
    M1[01 Admin]
    M2[02 Masters]
    M3[03 Documents]
    M4[04 CRM]
    M5[05 Quotation]
    M6[06 Sales Order]
    M7[07 Purchase]
    M8[08 Inventory]
    M9[09 Production]
    M10[10 Quality]
    M11[11 Dispatch]
    M12[12 Machine]
    M13[13 Rental]
    M14[14 Service]
    M15[15 Accounts]
    M16[16 Costing]
    M17[17 AI]
    M18[18 Notifications]
    M19[19 Dashboards]
    M20[20 Mobile/Portal]
  end

  subgraph X["Cross-cutting engines"]
    APPR[Approvals]
    AUD[Audit]
    PERM[Permissions]
    NOTIF[Notifications]
    WF[Workflow / Next Action]
  end

  DB[(PostgreSQL)]

  WEB --> CORE
  PORTAL --> CORE
  AIUI --> M17
  CORE --> X
  X --> DB
  CORE --> DB
```

---

## 2. Twenty-module relationships

```mermaid
flowchart LR
  M4[CRM] --> M5[Quotation]
  M5 --> M6[Sales Order]
  M6 --> M9[Production]
  M9 --> M8[Inventory]
  M7[Purchase] --> M8
  M8 --> M9
  M9 --> M10[Quality]
  M10 --> M12[Machine]
  M6 --> M11[Dispatch]
  M12 --> M13[Rental]
  M12 --> M14[Service]
  M11 --> M15[Accounts]
  M13 --> M15
  M14 --> M15
  M15 --> M16[Costing]
  M2[Masters] --> M4
  M2 --> M7
  M2 --> M12
  M1[Admin] --> M4
  M3[Documents] --> M5
  M17[AI] -.-> M4
  M17 -.-> M5
  M18[Notify] -.-> M4
  M19[Reports] --> M15
  M20[PWA] --> M14
```

---

## 3. Manufacturing workflow

```mermaid
flowchart TD
  A[Enquiry / Lead] --> B[Qualify]
  B --> C[Quotation]
  C --> D{Approved?}
  D -->|No| C
  D -->|Yes| E[Sales Order]
  E --> F[Drawing Approval]
  F --> G[Production Plan]
  G --> H[MRP]
  H --> I{Shortage?}
  I -->|Yes| J[PR → RFQ → PO → GRN → QC]
  I -->|No| K[Work Order]
  J --> K
  K --> L[Material Issue]
  L --> M[Job Cards / Production]
  M --> N[Final QC]
  N --> O[FG + Machine Register]
  O --> P[Dispatch / Commission]
  P --> Q[Invoice]
  Q --> R[Payment]
  R --> S[Warranty / Service]
```

---

## 4. Purchase workflow

```mermaid
flowchart TD
  PR[Purchase Requisition] --> APR{Approved?}
  APR -->|No| PR
  APR -->|Yes| RFQ[RFQ]
  RFQ --> VQ[Vendor Quotations]
  VQ --> CMP[Comparison]
  CMP --> PO[Purchase Order]
  PO --> POA{Approved?}
  POA -->|No| PO
  POA -->|Yes| GRN[GRN]
  GRN --> QC[Incoming QC]
  QC --> BILL[Vendor Bill]
  BILL --> PAY[Payment]
```

---

## 5. Inventory workflow

```mermaid
flowchart LR
  GRN[GRN In] --> STK[Stock Ledger]
  STK --> RSV[Reserve]
  RSV --> ISS[Issue to WO / Service]
  ISS --> RET[Return / Scrap]
  STK --> XFER[Transfer]
  STK --> ADJ[Adjustment + Approval]
  QCFAIL[QC Reject] --> QUAR[Quarantine]
  QUAR -->|Clearance| STK
```

---

## 6. Rental workflow

```mermaid
flowchart TD
  E[Rental Enquiry] --> A[Availability]
  A --> Q[Quotation]
  Q --> B[Booking]
  B --> C[Contract + Deposit]
  C --> H[Handover Inspection]
  H --> D[Dispatch]
  D --> ACT[Active Rental + Site Logs]
  ACT --> BILL[Recurring Billing]
  ACT --> EXT{Extension?}
  EXT -->|Yes| A
  EXT -->|No| RET[Return]
  RET --> INSP[Return Inspection]
  INSP --> REC{Recondition?}
  REC -->|Yes| RECOND[Reconditioning]
  REC -->|No| SET[Settlement]
  RECOND --> SET
  SET --> AVAIL[Available for Rental]
```

---

## 7. Service workflow

```mermaid
flowchart TD
  T[Service Ticket] --> H[Machine History]
  H --> E[Warranty / AMC Check]
  E --> AS[Assessment]
  AS --> Q{Billable?}
  Q -->|Yes| QU[Quotation]
  QU --> SO[Service Order]
  Q -->|No| SO
  SO --> ASG[Engineer Assignment]
  ASG --> JC[Job Card / Site Visit]
  JC --> PARTS[Spare Issue]
  PARTS --> DONE[Completion + Ack]
  DONE --> INV{Invoice?}
  INV -->|Yes| BILL[Invoice + Payment]
  INV -->|No| UPD[Update Machine History]
  BILL --> UPD
```

---

## 8. Accounting workflow

```mermaid
flowchart TD
  SRC[SO / Rental / Service / GRN] --> INV[Invoice / Vendor Bill]
  INV --> POST[Post Journal - balanced]
  POST --> ALLOC[Receipt / Payment Allocation]
  ALLOC --> AGE[Ageing / Statements]
  POST --> GST[GST / TDS reports]
  CORR[Reversal / Credit Note] --> POST
```

---

## 9. Machine lifecycle

```mermaid
flowchart LR
  P[Production] --> Q[QC Pass + Serial]
  Q --> R[Register Machine]
  R --> S{Ownership}
  S -->|Sold| D[Dispatch / Install]
  S -->|Rental fleet| F[Available]
  D --> W[Warranty / AMC / Service]
  F --> REN[On Rental]
  REN --> RET[Return / Recond]
  RET --> F
  W --> SVC[Service History]
  SVC --> W
```

---

## 10. AI automation workflow

```mermaid
flowchart TD
  IN[Employee input / document / voice] --> AI[AI interpretation]
  AI --> RET[Permission-aware ERP retrieval]
  RET --> SUG[Structured suggestions]
  SUG --> REV[Employee review / edit]
  REV --> VAL[Backend validation]
  VAL --> CONF[Employee confirm]
  CONF --> APR{Approval needed?}
  APR -->|Yes| HUMAN[Human approve]
  APR -->|No| POST[Transaction post]
  HUMAN --> POST
  POST --> AUD[Audit trail]
```

---

## 11. Approval workflow

```mermaid
flowchart TD
  DRAFT[Draft / Submit] --> MATCH[Match approval rules]
  MATCH --> INBOX[Approver inbox]
  INBOX --> DEC{Decide}
  DEC -->|Approve| NEXT[Next level or release]
  DEC -->|Reject| BACK[Return to draft]
  DEC -->|Correct| BACK
  NEXT --> DONE[Approved + audit]
```

---

## 12. Mobile synchronization

```mermaid
flowchart TD
  OFF[Offline draft local store] --> SYNC[Sync when online]
  SYNC --> SERV[Server validate]
  SERV --> OK{Conflict?}
  OK -->|No| COMMIT[Commit + ack]
  OK -->|Yes| RESOLVE[Show conflict - no silent overwrite]
  RESOLVE --> COMMIT
  NOTE[Financial / stock posts always server-side]
```
