# AI Feature Registry (AI001–AI100)

Generated for Phase 0 of the 350-feature master brief.

**Architecture note:** Sumesh ERP is a live NestJS + Next.js + Prisma monorepo.
Do not introduce a parallel IndexedDB mock ERP. Prefer live Nest APIs;
label simulated AI predictions clearly.

Status key: `existing_verified` · `frontend_implemented` · `simulation_implemented` · `in_progress` · `backend_required` · `not_started`

| ID | Name | Status | Route / notes |
|----|------|--------|---------------|
| AI001 | AI document scanning | simulation_implemented | Contextual UI / assist; models backend |
| AI002 | Intelligent OCR data extraction | simulation_implemented | Contextual UI / assist; models backend |
| AI003 | Automatic document classification | simulation_implemented | Contextual UI / assist; models backend |
| AI004 | Customer purchase order extraction | backend_required | Contextual UI / assist; models backend |
| AI005 | Supplier invoice extraction | backend_required | Contextual UI / assist; models backend |
| AI006 | Supplier quotation extraction | backend_required | Contextual UI / assist; models backend |
| AI007 | Delivery challan extraction | backend_required | Contextual UI / assist; models backend |
| AI008 | Business card scanning | backend_required | Contextual UI / assist; models backend |
| AI009 | Expense receipt extraction | backend_required | Contextual UI / assist; models backend |
| AI010 | Tender document analysis | backend_required | Contextual UI / assist; models backend |
| AI011 | Technical specification extraction | backend_required | Contextual UI / assist; models backend |
| AI012 | Document-to-transaction draft conversion | simulation_implemented | Contextual UI / assist; models backend |
| AI013 | Intelligent document validation | backend_required | Contextual UI / assist; models backend |
| AI014 | AI document summarization | simulation_implemented | Contextual UI / assist; models backend |
| AI015 | AI extraction confidence scoring | simulation_implemented | Contextual UI / assist; models backend |
| AI016 | Email inquiry understanding | backend_required | Contextual UI / assist; models backend |
| AI017 | WhatsApp inquiry understanding | backend_required | Contextual UI / assist; models backend |
| AI018 | Intelligent lead classification | backend_required | Contextual UI / assist; models backend |
| AI019 | AI lead scoring | frontend_implemented | Contextual UI / assist; models backend |
| AI020 | Customer requirement extraction | backend_required | Contextual UI / assist; models backend |
| AI021 | Customer segmentation | backend_required | Contextual UI / assist; models backend |
| AI022 | Customer purchase pattern analysis | backend_required | Contextual UI / assist; models backend |
| AI023 | Repeat order prediction | backend_required | Contextual UI / assist; models backend |
| AI024 | Customer retention prediction | backend_required | Contextual UI / assist; models backend |
| AI025 | Sales opportunity detection | backend_required | Contextual UI / assist; models backend |
| AI026 | Historical pricing recommendations | backend_required | Contextual UI / assist; models backend |
| AI027 | Quotation conversion prediction | backend_required | Contextual UI / assist; models backend |
| AI028 | Intelligent follow-up message drafting | frontend_implemented | Contextual UI / assist; models backend |
| AI029 | Sales forecasting | backend_required | Contextual UI / assist; models backend |
| AI030 | Customer credit risk prediction | backend_required | Contextual UI / assist; models backend |
| AI031 | Similar product and design recognition | backend_required | Contextual UI / assist; models backend |
| AI032 | Intelligent engineering drawing comparison | backend_required | Contextual UI / assist; models backend |
| AI033 | Technical document understanding | backend_required | Contextual UI / assist; models backend |
| AI034 | Approved alternative material recommendations | backend_required | Contextual UI / assist; models backend |
| AI035 | Engineering change impact analysis | backend_required | Contextual UI / assist; models backend |
| AI036 | Production delay prediction | backend_required | Contextual UI / assist; models backend |
| AI037 | Production bottleneck detection | backend_required | Contextual UI / assist; models backend |
| AI038 | Intelligent production scheduling | backend_required | Contextual UI / assist; models backend |
| AI039 | Machine capacity optimization | backend_required | Contextual UI / assist; models backend |
| AI040 | Manpower allocation recommendations | backend_required | Contextual UI / assist; models backend |
| AI041 | Job work delay prediction | backend_required | Contextual UI / assist; models backend |
| AI042 | Abnormal scrap and wastage detection | backend_required | Contextual UI / assist; models backend |
| AI043 | Production cost forecasting | backend_required | Contextual UI / assist; models backend |
| AI044 | Dynamic production replanning | backend_required | Contextual UI / assist; models backend |
| AI045 | Cross-module manufacturing risk analysis | backend_required | Contextual UI / assist; models backend |
| AI046 | Intelligent vendor ranking | backend_required | Contextual UI / assist; models backend |
| AI047 | Supplier delivery risk prediction | backend_required | Contextual UI / assist; models backend |
| AI048 | Abnormal purchase price detection | backend_required | Contextual UI / assist; models backend |
| AI049 | Alternative vendor recommendations | backend_required | Contextual UI / assist; models backend |
| AI050 | Intelligent purchase quantity recommendations | backend_required | Contextual UI / assist; models backend |
| AI051 | Material shortage forecasting | backend_required | Contextual UI / assist; models backend |
| AI052 | Inventory demand forecasting | backend_required | Contextual UI / assist; models backend |
| AI053 | Intelligent reorder quantity recommendations | backend_required | Contextual UI / assist; models backend |
| AI054 | Slow-moving stock prediction | backend_required | Contextual UI / assist; models backend |
| AI055 | Dead stock risk prediction | backend_required | Contextual UI / assist; models backend |
| AI056 | Abnormal stock movement detection | backend_required | Contextual UI / assist; models backend |
| AI057 | Inventory allocation optimization | backend_required | Contextual UI / assist; models backend |
| AI058 | Late material return prediction | backend_required | Contextual UI / assist; models backend |
| AI059 | Vendor return risk analysis | backend_required | Contextual UI / assist; models backend |
| AI060 | Intelligent material return prioritization | backend_required | Contextual UI / assist; models backend |
| AI061 | Outward and return photo comparison | backend_required | Contextual UI / assist; models backend |
| AI062 | Visual material damage detection | backend_required | Contextual UI / assist; models backend |
| AI063 | Pending challan risk scoring | backend_required | Contextual UI / assist; models backend |
| AI064 | Production impact prediction for delayed returns | backend_required | Contextual UI / assist; models backend |
| AI065 | Intelligent challan follow-up drafting | backend_required | Contextual UI / assist; models backend |
| AI066 | Computer vision defect detection | backend_required | Contextual UI / assist; models backend |
| AI067 | Repeated defect pattern analysis | backend_required | Contextual UI / assist; models backend |
| AI068 | Intelligent root cause recommendations | backend_required | Contextual UI / assist; models backend |
| AI069 | AI CAPA draft generation | backend_required | Contextual UI / assist; models backend |
| AI070 | Quality failure prediction | backend_required | Contextual UI / assist; models backend |
| AI071 | Supplier quality risk prediction | backend_required | Contextual UI / assist; models backend |
| AI072 | Automatic complaint classification | backend_required | Contextual UI / assist; models backend |
| AI073 | Intelligent service priority scoring | backend_required | Contextual UI / assist; models backend |
| AI074 | Intelligent engineer allocation | backend_required | Contextual UI / assist; models backend |
| AI075 | Equipment troubleshooting using approved manuals | backend_required | Contextual UI / assist; models backend |
| AI076 | Compatible spare part recommendations | backend_required | Contextual UI / assist; models backend |
| AI077 | Voice-to-service notes | backend_required | Contextual UI / assist; models backend |
| AI078 | Automatic service report drafting | backend_required | Contextual UI / assist; models backend |
| AI079 | Repeat breakdown prediction | backend_required | Contextual UI / assist; models backend |
| AI080 | Service scheduling optimization | backend_required | Contextual UI / assist; models backend |
| AI081 | Intelligent AMC renewal opportunity prediction | backend_required | Contextual UI / assist; models backend |
| AI082 | Intelligent equipment matching | backend_required | Contextual UI / assist; models backend |
| AI083 | Equipment suitability scoring | backend_required | Contextual UI / assist; models backend |
| AI084 | Intelligent rental pricing recommendations | backend_required | Contextual UI / assist; models backend |
| AI085 | Rental demand forecasting | backend_required | Contextual UI / assist; models backend |
| AI086 | Rental fleet utilization optimization | backend_required | Contextual UI / assist; models backend |
| AI087 | Rental equipment condition analysis | backend_required | Contextual UI / assist; models backend |
| AI088 | Rental equipment damage detection | backend_required | Contextual UI / assist; models backend |
| AI089 | Rental extension prediction | backend_required | Contextual UI / assist; models backend |
| AI090 | Intelligent replacement equipment recommendations | backend_required | Contextual UI / assist; models backend |
| AI091 | Predictive equipment maintenance | backend_required | Contextual UI / assist; models backend |
| AI092 | Equipment health scoring | backend_required | Contextual UI / assist; models backend |
| AI093 | Equipment lifespan estimation | backend_required | Contextual UI / assist; models backend |
| AI094 | IoT sensor data analysis | backend_required | Contextual UI / assist; models backend |
| AI095 | Maintenance cost forecasting | backend_required | Contextual UI / assist; models backend |
| AI096 | Intelligent bank reconciliation suggestions | backend_required | Contextual UI / assist; models backend |
| AI097 | Cash flow forecasting | backend_required | Contextual UI / assist; models backend |
| AI098 | Customer payment delay prediction | backend_required | Contextual UI / assist; models backend |
| AI099 | Financial anomaly and fraud risk detection | backend_required | Contextual UI / assist; models backend |
| AI100 | Business revenue and profitability forecasting | backend_required | Contextual UI / assist; models backend |
