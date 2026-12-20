# Automation Rules — Configuration Centre

**Product:** Sumesh Petroleum Pvt. Ltd. — ERP + CRM  
**Related:** `docs/SMART_AUTOMATION.md` (F-SA-28), `docs/AI_SECURITY.md`  
**Principle:** Configurable, validated, rule-based automation. **No arbitrary code execution.** AI may suggest rule text later; engines remain deterministic.

---

## 1. Purpose

Give administrators a safe way to:

- Create reminders and tasks from business events  
- Notify the right roles when thresholds or dates hit  
- Connect departmental hand-offs without custom scripts  

Automation **assists** workflows. It does **not** approve money, post inventory, or send external customer messages unless an explicit, audited, permission-checked action is selected from the allow-list (and messaging still respects credential/`SKIPPED` behaviour).

---

## 2. Existing building blocks (reuse)

| Building block | Use in rules |
|----------------|--------------|
| Domain status machines (quotation, PO, leave, BOM, …) | Triggers |
| `Notification` model | `CREATE_NOTIFICATION` action |
| `AuditLog` | Execution evidence |
| Future `UserTask` | `CREATE_TASK` action |
| Existing approve/convert endpoints | **Not** called by automation unless action is explicitly allow-listed and still goes through service methods with actor = system + policy |

Do **not** invent a second notifications system.

---

## 3. Data model (new)

```prisma
enum AutomationTriggerType {
  RECORD_CREATED
  RECORD_UPDATED
  STATUS_CHANGED
  DATE_OFFSET          // e.g. expires in N days
  THRESHOLD            // e.g. stock <= reorder
  SCHEDULE_CRON        // periodic scan
  MANUAL_TEST
}

enum AutomationActionType {
  CREATE_NOTIFICATION
  CREATE_TASK
  UPDATE_STATUS        // only allow-listed safe transitions
  CREATE_DRAFT_DOCUMENT // e.g. draft recurring invoice — never posted
  ASSIGN_USER
  ESCALATE_APPROVAL
  // intentionally no RUN_SCRIPT / RAW_SQL / HTTP_WEBHOOK_UNSIGNED
}

model AutomationRule {
  id                    String   @id @default(cuid())
  name                  String
  description           String?
  module                String   // purchase | rental | inventory | service | finance | hr | crm | production
  businessVertical      String?  // MANUFACTURING | RENTAL | SERVICES | ALL
  triggerType           AutomationTriggerType
  triggerConfig         Json     // entity, fromStatus, toStatus, field, daysBefore, cron, threshold
  conditions            Json?    // AND/OR field predicates (validated schema)
  actionType            AutomationActionType
  actionConfig          Json     // template, roleCodes, userIds, draftType, statusTo
  responsibleDepartment String?
  assignedEmployeeId    String?
  notificationUserIds   Json?    // string[]
  notificationRoleCodes Json?    // string[]
  requiresApproval      Boolean  @default(false)
  enabled               Boolean  @default(false)
  priority              Int      @default(100)
  createdById           String?
  updatedById           String?
  createdAt             DateTime @default(now())
  updatedAt             DateTime @updatedAt
  executions            AutomationExecution[]
}

model AutomationExecution {
  id           String   @id @default(cuid())
  ruleId       String
  status       String   // SUCCESS | FAILED | SKIPPED
  entityType   String?
  entityId     String?
  message      String?
  detail       Json?
  createdAt    DateTime @default(now())
  rule         AutomationRule @relation(fields: [ruleId], references: [id], onDelete: Cascade)

  @@index([ruleId, createdAt])
  @@index([entityType, entityId])
}
```

**Validation:** `triggerConfig` / `conditions` / `actionConfig` validated with Zod (or class-validator) against per-type schemas before save. Reject unknown keys.

---

## 4. Feature definition

### F-AR-01 — Automation Configuration Centre

| Field | Spec |
|-------|------|
| **Module** | Admin / Settings |
| **Roles** | SUPER_ADMIN, ADMIN, DIRECTOR |
| **UI** | `/admin/automations` — list, enable toggle, create/edit wizard, execution history |
| **Backend** | `apps/api/src/automation/` Nest module |
| **DB** | `AutomationRule`, `AutomationExecution` |
| **Trigger** | Admin save; runtime engine on events/cron |
| **Input** | Name, trigger, module, vertical, conditions, action, recipients, enabled |
| **Output** | Persisted rule; test-run dry result |
| **Permissions** | New `automation:view` / `automation:edit` (seed for admin roles) |
| **Validation** | Allow-listed enums only; condition schema; cannot enable invalid rule |
| **Errors** | Show which config field failed; failed executions logged, not retried infinitely |
| **Tests** | Invalid actionType rejected; disabled rule never fires; history lists runs |

---

## 5. Allowed triggers (catalog)

| Trigger | Example config | Modules |
|---------|----------------|---------|
| `STATUS_CHANGED` | PR `APPROVED` | Purchase |
| `DATE_OFFSET` | Rental contract end − 3 days | Rental |
| `DATE_OFFSET` | AMC visit due | Service |
| `THRESHOLD` | `InventoryItem.quantityOnHand <= reorderLevel` | Inventory |
| `DATE_OFFSET` | Invoice due + 1 day overdue | Finance |
| `RECORD_CREATED` | Service request created | Service |
| `STATUS_CHANGED` | Production order `RELEASED` | Production |
| `SCHEDULE_CRON` | Daily 06:00 certificate expiry scan | Rental / HR |
| `DATE_OFFSET` | Employee cert expiry − 14 days | HR |

---

## 6. Allowed actions (catalog)

| Action | Behaviour | Forbidden side effects |
|--------|-----------|------------------------|
| `CREATE_NOTIFICATION` | Insert `Notification` for users/roles | Does not mark source approved |
| `CREATE_TASK` | Insert `UserTask` with deep link | Does not change money |
| `CREATE_DRAFT_DOCUMENT` | Create **DRAFT** recurring invoice / PR suggestion | Never POSTED / never stock move |
| `ASSIGN_USER` | Set assignee on allow-listed entities | No permission elevation |
| `UPDATE_STATUS` | Only pairs in `SAFE_STATUS_TRANSITIONS` map | No skip of approval states |
| `ESCALATE_APPROVAL` | Notify higher role; optional priority bump | Does not auto-approve |

### Explicitly forbidden actions

- Raw SQL / shell / eval  
- Arbitrary HTTP webhooks without future signed, admin-reviewed integration module  
- Auto-approve quotations, POs, payments, production release  
- Auto-dispatch rental equipment  
- Auto-send WhatsApp/email to customers (draft + notify internal user only in v1)  
- Modify RBAC, salaries, or company settings  
- AI model calls as a required step of Layer-1 automation (optional later “suggest rule” only)

---

## 7. Example rules (seed candidates)

### Example A — Rental expiry reminder

| Field | Value |
|-------|-------|
| Name | Rental contract expires in 3 days |
| Trigger | `DATE_OFFSET` · entity `RentalAgreement` · field `endDate` · daysBefore `3` |
| Action | `CREATE_NOTIFICATION` + `CREATE_TASK` |
| Recipients | Role `RENTAL_MANAGER` |
| Enabled | true after UAT |

### Example B — Reorder level

| Field | Value |
|-------|-------|
| Name | Stock below reorder |
| Trigger | `THRESHOLD` · inventory qty ≤ reorder |
| Action | Notify Store + Purchase managers; optional draft PR task |
| Dedup | One execution per item per day |

### Example C — AMC due

| Field | Value |
|-------|-------|
| Name | AMC maintenance visit due |
| Trigger | `DATE_OFFSET` on AMC schedule |
| Action | `CREATE_TASK` for Service Manager |

### Example D — Workflow hand-off

| Field | Value |
|-------|-------|
| Name | PR approved → purchase task |
| Trigger | `STATUS_CHANGED` · PurchaseRequisition → `APPROVED` |
| Action | `CREATE_TASK` assigned to Purchase Executive role |

### Example E — Overdue invoice follow-up

| Field | Value |
|-------|-------|
| Name | Invoice overdue |
| Trigger | `DATE_OFFSET` · dueDate + 1 |
| Action | Task for Accounts + internal notification (reminder draft via template, not auto-send) |

---

## 8. Runtime engine

| Field | Spec |
|-------|------|
| **Service** | `AutomationEngineService` |
| **Event path** | Domain services emit `AutomationEvent` after successful commit (or subscribe via lightweight internal EventEmitter) |
| **Cron path** | Nest schedule / external cron hitting `POST /automation/run-due` (admin/system auth) |
| **Actor** | System user id recorded in execution + audit; actions still respect target user permissions for visibility |
| **Idempotency** | Key = `ruleId + entityId + bucket(date)` for date/threshold rules |
| **Ordering** | Lower `priority` number runs first |
| **Failure** | Log `FAILED`; do not roll back original business transaction |
| **Test** | Dry-run endpoint evaluates conditions without side effects |

---

## 9. Permissions & security

| Rule | Detail |
|------|--------|
| Who edits rules | `automation:edit` |
| Who views history | `automation:view` |
| Secrets | None in rule JSON |
| Multi-tenant future | Scope by company id when added |
| AI | Must not enable/disable rules without admin; must not invent new action types |

---

## 10. UI wizard steps

1. Name + module + vertical  
2. Choose trigger type + config  
3. Conditions builder (field, op, value)  
4. Choose action + recipients  
5. Review + test dry-run  
6. Enable  

Show execution history: time, entity link, status, message.

---

## 11. Test cases (required)

1. Creating rule with `actionType=RUN_SCRIPT` → validation error.  
2. Disabled rule + matching event → no execution row (or SKIPPED).  
3. Reorder threshold → one notification; second cron same day → dedup SKIPPED.  
4. PR approve → purchase `UserTask` with link to PR.  
5. `CREATE_DRAFT_DOCUMENT` invoice → status DRAFT; stock/ledger unchanged.  
6. Non-admin cannot POST `/automation/rules`.  
7. Failed action leaves source PO approval intact.  

---

## 12. Implementation phase

- **Phase B** — schema, engine, admin UI, seed examples A–E.  
- Wire emitters into purchase, rental, inventory, service, finance, production services as those modules deepen.  
- Phase C — optional AI “describe this rule in plain language” / “suggest condition” — still saves only allow-listed JSON.
