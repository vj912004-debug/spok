import { PrismaClient, PermissionAction, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const ROLES = [
  { code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Full system access' },
  { code: 'DIRECTOR', name: 'Director / Management', description: 'Executive oversight' },
  { code: 'ADMIN', name: 'Admin', description: 'Administrative access' },
  { code: 'SALES_MANAGER', name: 'Sales Manager', description: 'CRM and sales leadership' },
  { code: 'SALES_EXECUTIVE', name: 'Sales Executive', description: 'Lead and quotation handling' },
  { code: 'PURCHASE_MANAGER', name: 'Purchase Manager', description: 'Purchase leadership' },
  { code: 'PURCHASE_EXECUTIVE', name: 'Purchase Executive', description: 'Purchase operations' },
  { code: 'PRODUCTION_MANAGER', name: 'Production Manager', description: 'Manufacturing leadership' },
  { code: 'PRODUCTION_SUPERVISOR', name: 'Production Supervisor', description: 'Shop floor supervision' },
  { code: 'STORE_MANAGER', name: 'Store Manager', description: 'Inventory and stores' },
  { code: 'QUALITY_CONTROL', name: 'Quality Control', description: 'QC inspections and approvals' },
  { code: 'RENTAL_MANAGER', name: 'Rental Manager', description: 'Equipment rental operations' },
  { code: 'SERVICE_MANAGER', name: 'Service Manager', description: 'Field service leadership' },
  { code: 'SERVICE_ENGINEER', name: 'Service Engineer', description: 'On-site service execution' },
  { code: 'ACCOUNTS_MANAGER', name: 'Accounts Manager', description: 'Finance and accounts' },
  { code: 'HR_MANAGER', name: 'HR Manager', description: 'Human resources' },
  { code: 'EMPLOYEE', name: 'Employee', description: 'Basic employee access' },
] as const;

const MODULES = [
  'dashboard',
  'users',
  'roles',
  'customers',
  'vendors',
  'leads',
  'quotations',
  'sales_orders',
  'products',
  'bom',
  'purchase',
  'inventory',
  'production',
  'quality',
  'rental',
  'service',
  'finance',
  'hr',
  'dispatch',
  'documents',
  'reports',
  'audit',
  'lab',
  'tenders',
  'export',
  // v2 document-engine modules (see packages/domain/src/doc-types.ts)
  'masters',
  'machines',
  'settings',
  'crm',
  'sales',
  'engineering',
  'mrp',
  'stores',
  'qc',
  'bills',
  'billing',
  'costing',
  'statutory',
  'ai',
] as const;

const ACTIONS: PermissionAction[] = [
  'VIEW',
  'CREATE',
  'EDIT',
  'DELETE',
  'APPROVE',
  'EXPORT',
  'PRINT',
];

async function main() {
  console.log('Seeding Sumesh Petroleum ERP…');

  for (const role of ROLES) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: { name: role.name, description: role.description },
      create: role,
    });
  }

  for (const module of MODULES) {
    for (const action of ACTIONS) {
      const code = `${module}:${action.toLowerCase()}`;
      await prisma.permission.upsert({
        where: { code },
        update: {},
        create: {
          module,
          action,
          code,
          description: `${action} on ${module}`,
        },
      });
    }
  }

  const allPermissions = await prisma.permission.findMany();
  const superAdmin = await prisma.role.findUniqueOrThrow({ where: { code: 'SUPER_ADMIN' } });
  const admin = await prisma.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
  const director = await prisma.role.findUniqueOrThrow({ where: { code: 'DIRECTOR' } });
  const salesManager = await prisma.role.findUniqueOrThrow({ where: { code: 'SALES_MANAGER' } });
  const salesExec = await prisma.role.findUniqueOrThrow({ where: { code: 'SALES_EXECUTIVE' } });
  const purchaseManager = await prisma.role.findUniqueOrThrow({
    where: { code: 'PURCHASE_MANAGER' },
  });
  const employee = await prisma.role.findUniqueOrThrow({ where: { code: 'EMPLOYEE' } });

  async function grant(roleId: string, codes: string[] | 'ALL') {
    const perms =
      codes === 'ALL'
        ? allPermissions
        : allPermissions.filter((p) => codes.includes(p.code));
    for (const perm of perms) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId, permissionId: perm.id },
        },
        update: {},
        create: { roleId, permissionId: perm.id },
      });
    }
  }

  await grant(superAdmin.id, 'ALL');
  await grant(director.id, 'ALL');
  await grant(admin.id, allPermissions.filter((p) => !p.code.startsWith('roles:')).map((p) => p.code));

  const crmView = allPermissions
    .filter(
      (p) =>
        ['dashboard', 'customers', 'leads', 'quotations', 'sales_orders', 'reports'].includes(
          p.module,
        ),
    )
    .map((p) => p.code);
  await grant(salesManager.id, crmView);
  await grant(
    salesExec.id,
    crmView.filter((c) => !c.includes(':delete') && !c.includes(':approve')),
  );

  const purchasePerms = allPermissions
    .filter((p) => ['dashboard', 'vendors', 'purchase', 'inventory', 'reports'].includes(p.module))
    .map((p) => p.code);
  await grant(purchaseManager.id, purchasePerms);
  await grant(employee.id, ['dashboard:view', 'documents:view']);

  const byCode = async (code: string) =>
    prisma.role.findUniqueOrThrow({ where: { code } });

  const grantModules = async (roleCode: string, modules: string[]) => {
    const role = await byCode(roleCode);
    const codes = allPermissions.filter((p) => modules.includes(p.module)).map((p) => p.code);
    await grant(role.id, codes);
  };

  await grantModules('PURCHASE_EXECUTIVE', ['dashboard', 'vendors', 'purchase', 'inventory']);
  await grantModules('PRODUCTION_MANAGER', [
    'dashboard',
    'products',
    'bom',
    'production',
    'quality',
    'inventory',
    'reports',
  ]);
  await grantModules('PRODUCTION_SUPERVISOR', ['dashboard', 'production', 'quality', 'inventory']);
  await grantModules('STORE_MANAGER', ['dashboard', 'inventory', 'purchase', 'vendors', 'reports']);
  await grantModules('QUALITY_CONTROL', ['dashboard', 'quality', 'production', 'products']);
  await grantModules('RENTAL_MANAGER', ['dashboard', 'rental', 'customers', 'finance', 'dispatch', 'reports']);
  await grantModules('SERVICE_MANAGER', [
    'dashboard',
    'service',
    'customers',
    'hr',
    'finance',
    'reports',
    'lab',
  ]);
  await grantModules('SERVICE_ENGINEER', ['dashboard', 'service', 'documents', 'lab']);
  await grantModules('ACCOUNTS_MANAGER', [
    'dashboard',
    'finance',
    'reports',
    'customers',
    'vendors',
    'documents',
    'export',
  ]);
  await grantModules('SALES_MANAGER', ['tenders', 'export']);
  await grantModules('SALES_EXECUTIVE', ['tenders']);
  await grantModules('HR_MANAGER', ['dashboard', 'hr', 'users', 'documents', 'reports']);

  // v2 module grants (document engine). Masters are readable by every staff role.
  const V2: Record<string, string[]> = {
    SALES_MANAGER: ['crm', 'sales', 'billing', 'machines', 'masters', 'ai'],
    SALES_EXECUTIVE: ['crm', 'sales', 'machines', 'ai'],
    PURCHASE_MANAGER: ['purchase', 'mrp', 'stores', 'bills', 'masters', 'machines', 'ai'],
    PURCHASE_EXECUTIVE: ['purchase', 'mrp', 'stores', 'ai'],
    PRODUCTION_MANAGER: ['engineering', 'mrp', 'production', 'qc', 'stores', 'dispatch', 'machines', 'costing', 'ai'],
    PRODUCTION_SUPERVISOR: ['production', 'qc', 'stores', 'machines'],
    STORE_MANAGER: ['stores', 'mrp', 'dispatch', 'machines', 'ai'],
    QUALITY_CONTROL: ['qc', 'machines'],
    RENTAL_MANAGER: ['rental', 'billing', 'dispatch', 'machines', 'ai'],
    SERVICE_MANAGER: ['service', 'billing', 'machines', 'stores', 'ai'],
    SERVICE_ENGINEER: ['service', 'machines'],
    ACCOUNTS_MANAGER: ['finance', 'billing', 'bills', 'statutory', 'costing', 'masters', 'machines', 'ai'],
    HR_MANAGER: ['hr'],
  };
  for (const [roleCode, mods] of Object.entries(V2)) {
    const role = await byCode(roleCode);
    let codes = allPermissions.filter((p) => mods.includes(p.module)).map((p) => p.code);
    if (roleCode.endsWith('_EXECUTIVE') || roleCode === 'SERVICE_ENGINEER' || roleCode === 'PRODUCTION_SUPERVISOR') {
      codes = codes.filter((c) => !c.endsWith(':approve') && !c.endsWith(':delete'));
    }
    await grant(role.id, codes);
  }
  for (const roleCode of ROLES.map((r) => r.code).filter((c) => !['SUPER_ADMIN', 'DIRECTOR', 'ADMIN'].includes(c))) {
    const role = await byCode(roleCode);
    await grant(role.id, ['customers:view', 'vendors:view', 'products:view', 'machines:view', 'inventory:view', 'masters:view']);
  }


  const departments = [
    { code: 'MGMT', name: 'Management' },
    { code: 'SALES', name: 'Sales & CRM' },
    { code: 'PURCHASE', name: 'Purchase' },
    { code: 'PROD', name: 'Production' },
    { code: 'STORE', name: 'Stores' },
    { code: 'QC', name: 'Quality Control' },
    { code: 'RENTAL', name: 'Rental' },
    { code: 'SERVICE', name: 'Services' },
    { code: 'ACCTS', name: 'Accounts' },
    { code: 'HR', name: 'Human Resources' },
  ];

  for (const dept of departments) {
    await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name },
      create: dept,
    });
  }

  const mgmt = await prisma.department.findUniqueOrThrow({ where: { code: 'MGMT' } });
  const salesDept = await prisma.department.findUniqueOrThrow({ where: { code: 'SALES' } });

  const adminEmployee = await prisma.employee.upsert({
    where: { employeeCode: 'EMP-0001' },
    update: {},
    create: {
      employeeCode: 'EMP-0001',
      firstName: 'System',
      lastName: 'Administrator',
      email: 'admin@sumeshpetroleum.com',
      phone: '+91-9876543210',
      departmentId: mgmt.id,
      designation: 'System Administrator',
      joinDate: new Date('2020-01-01'),
    },
  });

  const salesEmployee = await prisma.employee.upsert({
    where: { employeeCode: 'EMP-0002' },
    update: {},
    create: {
      employeeCode: 'EMP-0002',
      firstName: 'Rahul',
      lastName: 'Sharma',
      email: 'rahul.sharma@sumeshpetroleum.com',
      phone: '+91-9876543211',
      departmentId: salesDept.id,
      designation: 'Sales Manager',
      joinDate: new Date('2021-06-15'),
    },
  });

  const passwordHash = await bcrypt.hash('Admin@123', 12);

  await prisma.user.upsert({
    where: { email: 'admin@sumeshpetroleum.com' },
    update: {
      passwordHash,
      status: UserStatus.ACTIVE,
      roleId: superAdmin.id,
      employeeId: adminEmployee.id,
    },
    create: {
      email: 'admin@sumeshpetroleum.com',
      passwordHash,
      firstName: 'System',
      lastName: 'Administrator',
      phone: '+91-9876543210',
      status: UserStatus.ACTIVE,
      roleId: superAdmin.id,
      employeeId: adminEmployee.id,
      passwordChangedAt: new Date(),
    },
  });

  const salesHash = await bcrypt.hash('Sales@123', 12);
  await prisma.user.upsert({
    where: { email: 'rahul.sharma@sumeshpetroleum.com' },
    update: {
      passwordHash: salesHash,
      status: UserStatus.ACTIVE,
      roleId: salesManager.id,
      employeeId: salesEmployee.id,
    },
    create: {
      email: 'rahul.sharma@sumeshpetroleum.com',
      passwordHash: salesHash,
      firstName: 'Rahul',
      lastName: 'Sharma',
      phone: '+91-9876543211',
      status: UserStatus.ACTIVE,
      roleId: salesManager.id,
      employeeId: salesEmployee.id,
      passwordChangedAt: new Date(),
    },
  });

  const sampleCustomers = [
    {
      customerCode: 'CUST-0001',
      companyName: 'Gujarat Power Transmission Ltd.',
      gstin: '24AABCG1234A1ZJ',
      billingAddress: 'GIDC Estate, Makarpura',
      billingCity: 'Vadodara',
      billingState: 'Gujarat',
      billingPincode: '390010',
      industry: 'Power Transmission',
      category: 'OEM' as const,
      email: 'procurement@gptl.example.com',
      phone: '+91-265-1234567',
      creditLimit: 2500000,
    },
    {
      customerCode: 'CUST-0002',
      companyName: 'Reliance Infrastructure Services',
      gstin: '24AABCR5678B1ZI',
      billingAddress: 'Refinery Complex',
      billingCity: 'Jamnagar',
      billingState: 'Gujarat',
      billingPincode: '361142',
      industry: 'Oil & Gas',
      category: 'END_USER' as const,
      email: 'maintenance@ris.example.com',
      phone: '+91-288-7654321',
      creditLimit: 5000000,
    },
    {
      customerCode: 'CUST-0003',
      companyName: 'Western India Transformers Pvt. Ltd.',
      gstin: '24AABCW9012C1ZR',
      billingAddress: 'Industrial Area, Waghodia',
      billingCity: 'Vadodara',
      billingState: 'Gujarat',
      billingPincode: '391760',
      industry: 'Transformer Manufacturing',
      category: 'OEM' as const,
      email: 'purchase@wit.example.com',
      phone: '+91-2668-234567',
      creditLimit: 1500000,
    },
  ];

  for (const c of sampleCustomers) {
    await prisma.customer.upsert({
      where: { customerCode: c.customerCode },
      update: {
        companyName: c.companyName,
        gstin: c.gstin,
        email: c.email,
        phone: c.phone,
      },
      create: c,
    });
  }

  const gptl = await prisma.customer.findUniqueOrThrow({ where: { customerCode: 'CUST-0001' } });
  await prisma.customerContact.deleteMany({ where: { customerId: gptl.id } });
  await prisma.customerContact.create({
    data: {
      customerId: gptl.id,
      name: 'Amit Patel',
      designation: 'Purchase Head',
      email: 'amit.patel@gptl.example.com',
      mobile: '+91-9825012345',
      isPrimary: true,
    },
  });

  const sampleVendors = [
    {
      vendorCode: 'VEND-0001',
      companyName: 'Steel India Traders',
      gstin: '24AABCS1111A1Z1',
      contactPerson: 'Suresh Mehta',
      email: 'sales@steelindia.example.com',
      phone: '+91-265-2223344',
      mobile: '+91-9876500011',
      address: 'Karelibaug',
      city: 'Vadodara',
      state: 'Gujarat',
      pincode: '390018',
      materialsSupplied: 'MS Plates, Channels, Angles',
      bankName: 'HDFC Bank',
      bankAccountNo: '50100123456789',
      bankIfsc: 'HDFC0001234',
    },
    {
      vendorCode: 'VEND-0002',
      companyName: 'Electro Motors Gujarat',
      gstin: '24AABCE2222B1Z2',
      contactPerson: 'Nisha Shah',
      email: 'orders@electromotors.example.com',
      phone: '+91-265-4455667',
      mobile: '+91-9876500022',
      address: 'Makarpura GIDC',
      city: 'Vadodara',
      state: 'Gujarat',
      pincode: '390010',
      materialsSupplied: 'Motors, Pumps, Electrical components',
      bankName: 'ICICI Bank',
      bankAccountNo: '024201234567',
      bankIfsc: 'ICIC0000242',
    },
  ];

  for (const v of sampleVendors) {
    await prisma.vendor.upsert({
      where: { vendorCode: v.vendorCode },
      update: {
        companyName: v.companyName,
        gstin: v.gstin,
        email: v.email,
      },
      create: v,
    });
  }

  const salesUser = await prisma.user.findUniqueOrThrow({
    where: { email: 'rahul.sharma@sumeshpetroleum.com' },
  });

  const sampleLeads = [
    {
      leadCode: 'LEAD-0001',
      companyName: 'Torrent Power Ltd.',
      contactPerson: 'Kiran Desai',
      mobile: '+91-9898011111',
      email: 'kiran.desai@torrent.example.com',
      city: 'Ahmedabad',
      state: 'Gujarat',
      industry: 'Power Utility',
      source: 'Website',
      category: 'MANUFACTURING' as const,
      interestedProduct: 'Transformer Oil Filtration Machine 6000 LPH',
      assignedToId: salesUser.id,
      priority: 'HIGH' as const,
      status: 'QUALIFIED' as const,
      followUpDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      expectedValue: 1850000,
      notes: 'Interested in dual-stage filtration plant for substation maintenance.',
    },
    {
      leadCode: 'LEAD-0002',
      companyName: 'Adani Green Energy',
      contactPerson: 'Priya Nair',
      mobile: '+91-9898022222',
      email: 'priya.nair@adani.example.com',
      city: 'Kutch',
      state: 'Gujarat',
      industry: 'Renewable Energy',
      source: 'Referral',
      category: 'RENTAL' as const,
      interestedProduct: 'Oil Filtration Machine – Rental 3 months',
      assignedToId: salesUser.id,
      priority: 'MEDIUM' as const,
      status: 'NEW' as const,
      followUpDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
      expectedValue: 450000,
    },
  ];

  for (const lead of sampleLeads) {
    await prisma.lead.upsert({
      where: { leadCode: lead.leadCode },
      update: {
        status: lead.status,
        followUpDate: lead.followUpDate,
        assignedToId: lead.assignedToId,
      },
      create: lead,
    });
  }


  // ─── Phase 2–7 sample masters ───
  const cat = await prisma.productCategory.upsert({
    where: { code: 'TOFM' },
    update: {},
    create: { code: 'TOFM', name: 'Transformer Oil Filtration Machines' },
  });
  await prisma.productCategory.upsert({
    where: { code: 'SPARE' },
    update: {},
    create: { code: 'SPARE', name: 'Spare Parts' },
  });

  const product = await prisma.product.upsert({
    where: { productCode: 'PRD-0001' },
    update: { hsnCode: '84212300' },
    create: {
      productCode: 'PRD-0001',
      name: 'Transformer Oil Filtration Machine 6000 LPH',
      hsnCode: '84212300',
      categoryId: cat.id,
      modelNumber: 'SP-TOF-6000',
      capacity: '6000 LPH',
      uom: 'NOS',
      standardCost: 950000,
      sellingPrice: 1850000,
      description: 'Dual-stage high vacuum oil filtration plant',
    },
  });
  // Keep NumberSeries ahead of seeded codes so API creates never collide.
  await prisma.numberSeries.upsert({
    where: { documentType: 'PRODUCT' },
    update: { nextNumber: 2, prefix: 'PRD', yearPrefix: false },
    create: { documentType: 'PRODUCT', prefix: 'PRD', yearPrefix: false, nextNumber: 2, padLength: 4 },
  });

  const wh = await prisma.warehouse.upsert({
    where: { code: 'WH-VAD' },
    update: {},
    create: { code: 'WH-VAD', name: 'Vadodara Main Store', location: 'Makarpura GIDC' },
  });

  await prisma.inventoryItem.upsert({
    where: { sku: 'SKU-0001' },
    update: {},
    create: {
      sku: 'SKU-0001',
      name: 'MS Plate 6mm',
      warehouseId: wh.id,
      category: 'RAW_MATERIAL',
      quantityOnHand: 120,
      reorderLevel: 40,
      unit: 'KG',
      unitCost: 65,
      rackBin: 'A-01',
    },
  });

  await prisma.inventoryItem.upsert({
    where: { sku: 'SKU-0002' },
    update: {},
    create: {
      sku: 'SKU-0002',
      name: 'Filter Cartridge Set',
      warehouseId: wh.id,
      category: 'CONSUMABLE',
      quantityOnHand: 35,
      reorderLevel: 10,
      unit: 'SET',
      unitCost: 4200,
      rackBin: 'B-12',
    },
  });

  const eq = await prisma.machine.upsert({
    where: { equipmentCode: 'EQP-0001' },
    update: {},
    create: {
      equipmentCode: 'EQP-0001',
      name: 'Mobile Oil Filtration Unit 3000 LPH',
      model: 'SP-MOB-3000',
      serialNumber: 'SN-MOB-3000-001',
      capacity: '3000 LPH',
      productId: product.id,
      originalCost: 780000,
      bookValue: 650000,
      dailyRate: 8500,
      weeklyRate: 45000,
      monthlyRate: 150000,
      currentLocation: 'Vadodara Yard',
      condition: 'Good',
      status: 'AVAILABLE',
    },
  });

  const cust = await prisma.customer.findUniqueOrThrow({ where: { customerCode: 'CUST-0001' } });
  const vend = await prisma.vendor.findUniqueOrThrow({ where: { vendorCode: 'VEND-0001' } });

  const existingBooking = await prisma.rentalBooking.findUnique({ where: { bookingNo: 'RNT-0001' } });
  if (!existingBooking) {
    const start = new Date();
    const end = new Date(Date.now() + 30 * 86400000);
    await prisma.rentalBooking.create({
      data: {
        bookingNo: 'RNT-0001',
        customerId: cust.id,
        equipmentId: eq.id,
        status: 'CONFIRMED',
        billingCycle: 'MONTHLY',
        startDate: start,
        endDate: end,
        rentalRate: 150000,
        transportCharge: 15000,
        installCharge: 10000,
        securityDeposit: 50000,
        totalAmount: 175000,
        agreement: {
          create: {
            agreementNo: 'RAG-0001',
            terms: 'Standard rental terms — Sumesh Petroleum Pvt. Ltd.',
          },
        },
      },
    });
    await prisma.machine.update({ where: { id: eq.id }, data: { status: 'RESERVED' } });
  }

  const sr = await prisma.serviceRequest.upsert({
    where: { requestNo: 'SR-0001' },
    update: {},
    create: {
      requestNo: 'SR-0001',
      customerId: cust.id,
      equipmentName: 'Transformer 10 MVA',
      siteLocation: 'GPTL Substation, Vadodara',
      serviceType: 'OIL_FILTRATION',
      description: 'On-site transformer oil filtration required urgently',
      priority: 'HIGH',
      status: 'OPEN',
    },
  });

  const jcExisting = await prisma.jobCard.findUnique({ where: { jobCardNo: 'JC-0001' } });
  if (!jcExisting) {
    await prisma.jobCard.create({
      data: {
        jobCardNo: 'JC-0001',
        serviceRequestId: sr.id,
        plannedVisitDate: new Date(Date.now() + 2 * 86400000),
        status: 'PLANNED',
      },
    });
  }

  await prisma.amcContract.upsert({
    where: { contractNo: 'AMC-0001' },
    update: {},
    create: {
      contractNo: 'AMC-0001',
      customerId: cust.id,
      title: 'Annual Maintenance — Oil Filtration Plants',
      coverage: '4 preventive visits + breakdown support',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      visitCount: 4,
      contractValue: 240000,
    },
  });

  await prisma.bom.upsert({
    where: { bomNo: 'BOM-0001' },
    update: {},
    create: {
      bomNo: 'BOM-0001',
      productId: product.id,
      status: 'APPROVED',
      materialCost: 520000,
      labourCost: 180000,
      overheadCost: 95000,
      totalCost: 795000,
      approvedAt: new Date(),
      components: {
        create: [
          { description: 'MS Frame Structure', quantity: 1, unit: 'SET', unitCost: 85000 },
          { description: 'Vacuum Pump Assembly', quantity: 2, unit: 'NOS', unitCost: 120000 },
          { description: 'Filter Housing', quantity: 4, unit: 'NOS', unitCost: 18000 },
        ],
      },
    },
  });

  const poExisting = await prisma.purchaseOrder.findUnique({ where: { poNo: 'PO-0001' } });
  if (!poExisting) {
    await prisma.purchaseOrder.create({
      data: {
        poNo: 'PO-0001',
        vendorId: vend.id,
        status: 'SENT',
        subtotal: 78000,
        gstAmount: 14040,
        totalAmount: 92040,
        lines: {
          create: [
            { description: 'MS Plate 6mm', quantity: 1000, unit: 'KG', unitPrice: 65, lineTotal: 65000 },
            { description: 'Electrodes', quantity: 50, unit: 'PKT', unitPrice: 260, lineTotal: 13000 },
          ],
        },
      },
    });
  }

  const invExisting = await prisma.invoice.findUnique({ where: { invoiceNo: 'INV-0001' } });
  if (!invExisting) {
    await prisma.invoice.create({
      data: {
        invoiceNo: 'INV-0001',
        type: 'SALES',
        status: 'ISSUED',
        customerId: cust.id,
        taxableAmount: 1850000,
        cgst: 166500,
        sgst: 166500,
        igst: 0,
        gstRate: 18,
        totalAmount: 2183000,
        dueDate: new Date(Date.now() + 30 * 86400000),
        lines: {
          create: [
            {
              description: 'Transformer Oil Filtration Machine 6000 LPH',
              quantity: 1,
              unitPrice: 1850000,
              lineTotal: 1850000,
            },
          ],
        },
      },
    });
  }

  await prisma.expense.upsert({
    where: { expenseNo: 'EXP-0001' },
    update: {},
    create: {
      expenseNo: 'EXP-0001',
      category: 'Utilities',
      costCentre: 'MANUFACTURING',
      amount: 45000,
      description: 'Factory electricity — March',
    },
  });

  const adminUser = await prisma.user.findUniqueOrThrow({ where: { email: 'admin@sumeshpetroleum.com' } });
  await prisma.notification.create({
    data: {
      userId: adminUser.id,
      channel: 'IN_APP',
      title: 'Welcome to Sumesh Petroleum ERP',
      body: 'Smart automation, workspace, approvals, and optional AI are ready. ERP works with AI off.',
      module: 'dashboard',
      category: 'INFORMATION',
      status: 'SENT',
      sentAt: new Date(),
    },
  });

  await prisma.helpArticle.upsert({
    where: { slug: 'create-grn' },
    update: {},
    create: {
      slug: 'create-grn',
      title: 'How to create a GRN',
      module: 'purchase',
      body: '1. Open Purchase.\n2. Select an approved Purchase Order.\n3. Create Goods Receipt (GRN) with received quantities.\n4. Confirm to update stock — scanning alone never posts inventory.\n5. Attach documents if needed.',
    },
  });
  await prisma.helpArticle.upsert({
    where: { slug: 'rental-booking' },
    update: {},
    create: {
      slug: 'rental-booking',
      title: 'How to book rental equipment',
      module: 'rental',
      body: '1. Search availability by dates and capacity.\n2. Create booking from available equipment.\n3. Confirm contract, then dispatch.\n4. Use the rental calendar for conflicts.\n5. AI may suggest alternatives but never reserves equipment.',
    },
  });
  await prisma.helpArticle.upsert({
    where: { slug: 'operator-jobs' },
    update: {},
    create: {
      slug: 'operator-jobs',
      title: 'Production operator daily jobs',
      module: 'production',
      body: 'Open Operator screen → Start / Pause / Complete assigned stages. You do not need the full ERP menu.',
    },
  });

  await prisma.documentTemplate.upsert({
    where: { code: 'PAYMENT_REMINDER' },
    update: {},
    create: {
      code: 'PAYMENT_REMINDER',
      name: 'Payment reminder',
      module: 'finance',
      channel: 'EMAIL',
      subject: 'Payment reminder — {{invoiceNo}}',
      body: 'Dear {{customerName}},\n\nThis is a polite reminder regarding invoice {{invoiceNo}} amounting to {{amount}}.\nKindly arrange payment at the earliest.\n\nRegards,\nAccounts — Sumesh Petroleum',
    },
  });
  await prisma.documentTemplate.upsert({
    where: { code: 'RENTAL_DISPATCH' },
    update: {},
    create: {
      code: 'RENTAL_DISPATCH',
      name: 'Rental dispatch notification',
      module: 'rental',
      channel: 'WHATSAPP',
      body: 'Hello {{customerName}}, equipment {{equipmentName}} is scheduled for dispatch on {{dispatchDate}}. — Sumesh Petroleum',
    },
  });

  const existingRule = await prisma.automationRule.findFirst({
    where: { name: '029 MRP & Stock reorder threshold' },
  });
  if (!existingRule) {
    await prisma.automationRule.create({
      data: {
        name: '029 MRP & Stock reorder threshold',
        description: 'Notify store and purchase when stock hits reorder level (triggers 040 PR)',
        module: 'inventory',
        triggerType: 'THRESHOLD',
        triggerConfig: { field: 'reorderLevel' },
        actionType: 'CREATE_NOTIFICATION',
        actionConfig: {
          title: 'Low stock alert',
          body: 'Inventory item is at or below reorder level. Review 040 Purchase Requisition.',
        },
        notificationRoleCodes: ['STORE_MANAGER', 'PURCHASE_MANAGER'],
        enabled: true,
        priority: 10,
        createdById: adminUser.id,
        updatedById: adminUser.id,
      },
    });
  }

  await prisma.userTask.create({
    data: {
      title: 'Review approval inbox',
      description: 'Check pending quotations, POs, and leave requests',
      module: 'dashboard',
      href: '/approvals',
      assigneeId: adminUser.id,
      createdById: adminUser.id,
      priority: 'HIGH',
    },
  });

  await prisma.aiSettings.upsert({
    where: { key: 'default' },
    update: {},
    create: {
      key: 'default',
      enabled: false,
      extractionEnabled: true,
      retentionDays: 90,
    },
  });

  const series = [
    { documentType: 'QUOTATION', prefix: 'QT', yearPrefix: true },
    { documentType: 'SALES_ORDER', prefix: 'SO', yearPrefix: true },
    { documentType: 'WORK_ORDER', prefix: 'WO', yearPrefix: true },
    { documentType: 'PRODUCTION', prefix: 'MO', yearPrefix: true },
    { documentType: 'PURCHASE_ORDER', prefix: 'PO', yearPrefix: true },
    { documentType: 'GRN', prefix: 'GRN', yearPrefix: true },
    { documentType: 'INVOICE', prefix: 'INV', yearPrefix: true },
    { documentType: 'INVOICE_RENTAL', prefix: 'RINV', yearPrefix: true },
    { documentType: 'INVOICE_SERVICE', prefix: 'SINV', yearPrefix: true },
    { documentType: 'INVOICE_PURCHASE', prefix: 'PINV', yearPrefix: true },
    { documentType: 'RECEIPT', prefix: 'RC', yearPrefix: true },
    { documentType: 'PAYMENT', prefix: 'PAY', yearPrefix: true },
    { documentType: 'EXPENSE', prefix: 'EXP', yearPrefix: true },
    { documentType: 'JOURNAL', prefix: 'JV', yearPrefix: true },
    { documentType: 'TICKET', prefix: 'TKT', yearPrefix: true },
    { documentType: 'AMC', prefix: 'AMC', yearPrefix: true },
    { documentType: 'JOB_WORK', prefix: 'JW', yearPrefix: true },
    { documentType: 'JOB_CARD', prefix: 'JC', yearPrefix: true },
    { documentType: 'LEAD', prefix: 'LEAD', yearPrefix: true },
    { documentType: 'CUSTOMER', prefix: 'CUST', yearPrefix: false },
    { documentType: 'PRODUCT', prefix: 'PRD', yearPrefix: false },
    { documentType: 'CHALLAN', prefix: 'DC', yearPrefix: true },
    { documentType: 'QC', prefix: 'QC', yearPrefix: true },
    { documentType: 'EQUIPMENT', prefix: 'EQP', yearPrefix: false },
    { documentType: 'BOM', prefix: 'BOM', yearPrefix: true },
    { documentType: 'PR', prefix: 'PR', yearPrefix: true },
    { documentType: 'RFQ', prefix: 'RFQ', yearPrefix: true },
    { documentType: 'VENDOR_QUOTE', prefix: 'VQ', yearPrefix: true },
    { documentType: 'RENTAL_BOOKING', prefix: 'RNT', yearPrefix: true },
    { documentType: 'RENTAL_AGREEMENT', prefix: 'RAG', yearPrefix: true },
    { documentType: 'STOCK', prefix: 'STK', yearPrefix: true },
    { documentType: 'SKU', prefix: 'SKU', yearPrefix: false },
    { documentType: 'ACTIVITY', prefix: 'ACT', yearPrefix: true },
    { documentType: 'MATERIAL_ISSUE', prefix: 'MI', yearPrefix: true },
    { documentType: 'FG_RECEIPT', prefix: 'FG', yearPrefix: true },
    { documentType: 'CREDIT_NOTE', prefix: 'CN', yearPrefix: true },
    { documentType: 'DEBIT_NOTE', prefix: 'DN', yearPrefix: true },
  ];
  for (const s of series) {
    await prisma.numberSeries.upsert({
      where: { documentType: s.documentType },
      update: { prefix: s.prefix, yearPrefix: s.yearPrefix },
      create: { ...s, nextNumber: 1, padLength: 4 },
    });
  }

  const approvalDefaults = [
    {
      code: 'QUOTE_DISCOUNT_5',
      name: 'Quotation discount ≥ 5%',
      documentType: 'QUOTATION',
      field: 'discountPct',
      threshold: 5,
      roles: ['SALES_MANAGER', 'DIRECTOR', 'SUPER_ADMIN'],
    },
    {
      code: 'PO_VALUE_100K',
      name: 'PO value ≥ ₹1,00,000',
      documentType: 'PURCHASE_ORDER',
      field: 'totalAmount',
      threshold: 100000,
      roles: ['PURCHASE_MANAGER', 'DIRECTOR', 'SUPER_ADMIN'],
    },
  ];
  for (const r of approvalDefaults) {
    await prisma.approvalRule.upsert({
      where: { code: r.code },
      update: {},
      create: {
        code: r.code,
        name: r.name,
        documentType: r.documentType,
        field: r.field,
        operator: 'GTE',
        threshold: r.threshold,
        approverRoleCodes: r.roles,
        preventSelfApproval: true,
        enabled: true,
      },
    });
  }

  await prisma.inspectionTemplate.upsert({
    where: { code: 'FINAL_MACHINE' },
    update: {},
    create: {
      code: 'FINAL_MACHINE',
      name: 'Final machine test',
      qcType: 'FINAL',
      parameters: [
        { name: 'Vacuum level', unit: 'mbar' },
        { name: 'Flow rate', unit: 'LPH' },
        { name: 'Heater', unit: '°C' },
        { name: 'Oil BDV before', unit: 'kV' },
        { name: 'Oil BDV after', unit: 'kV' },
        { name: 'Moisture before', unit: 'ppm' },
        { name: 'Moisture after', unit: 'ppm' },
      ],
    },
  });

  // Customer portal demo user (linked to GPTL customer)
  const portalHash = await bcrypt.hash('Portal@123', 12);
  const gptlCustomer = await prisma.customer.findFirst({ where: { customerCode: 'CUST-0001' } });
  if (gptlCustomer) {
    await prisma.user.upsert({
      where: { email: 'portal@gptl.example.com' },
      update: {
        passwordHash: portalHash,
        status: UserStatus.ACTIVE,
        roleId: employee.id,
        customerId: gptlCustomer.id,
      },
      create: {
        email: 'portal@gptl.example.com',
        passwordHash: portalHash,
        firstName: 'Portal',
        lastName: 'GPTL',
        status: UserStatus.ACTIVE,
        roleId: employee.id,
        customerId: gptlCustomer.id,
        passwordChangedAt: new Date(),
      },
    });
  }

  await seedV2(adminUserId());

  console.log('Seed complete.');
  console.log('Login: admin@sumeshpetroleum.com / Admin@123');
  console.log('Login: rahul.sharma@sumeshpetroleum.com / Sales@123');
  console.log('Login: vikram.patel@sumeshpetroleum.com / Service@123 (service engineer)');
  console.log('Portal: portal@gptl.example.com / Portal@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

const LEGACY_DOC_TABLES = ['Lead', 'Quotation', 'SalesOrder', 'ProformaInvoice', 'Invoice', 'Payment', 'Expense', 'JournalEntry', 'PurchaseRequisition', 'RequestForQuotation', 'PurchaseOrder', 'GoodsReceipt', 'SupplierBill', 'GateInward', 'ReturnReceipt', 'MaterialIssue', 'FinishedGoodsReceipt', 'StockTransaction', 'ProductionOrder', 'WorkOrder', 'QualityInspection', 'RentalBooking', 'RentalAgreement', 'RentalSettlement', 'ServiceRequest', 'JobCard', 'AmcContract', 'DispatchChallan', 'CommissioningReport', 'Tender', 'OilSample', 'ExportOrder', 'CommercialContract', 'EmdLedger', 'VendorQuotation'] as const;

/** Admin user id for created-by fields (looked up lazily). */
function adminUserId() {
  return prisma.user.findUniqueOrThrow({ where: { email: 'admin@sumeshpetroleum.com' }, select: { id: true } }).then((u) => u.id);
}

/**
 * v2 demo data: stores of every kind, terms templates, approval rules for the
 * document engine, customer sites and a machine register (rental fleet + sold).
 * Idempotent: safe to run again.
 */
async function seedV2(adminIdP: Promise<string>) {
  const adminId = await adminIdP;

  // Company access: every staff user works in the Pvt Ltd; directors and super admins also in the firm.
  // (The migration does this for databases that already had users; a fresh install gets it here.)
  await prisma.$executeRawUnsafe(`INSERT INTO "UserCompany" ("id","userId","companyId","isDefault","createdAt")
    SELECT 'uc_' || u."id" || '_sp', u."id", 'co_sp_pvt', true, now() FROM "User" u WHERE u."customerId" IS NULL
    ON CONFLICT ("userId","companyId") DO NOTHING`);
  await prisma.$executeRawUnsafe(`INSERT INTO "UserCompany" ("id","userId","companyId","isDefault","createdAt")
    SELECT 'uc_' || u."id" || '_spf', u."id", 'co_sp_firm', false, now() FROM "User" u JOIN "Role" r ON r."id" = u."roleId"
    WHERE r."code" IN ('SUPER_ADMIN','DIRECTOR','ACCOUNTS_MANAGER') AND u."customerId" IS NULL
    ON CONFLICT ("userId","companyId") DO NOTHING`);
  // Legacy demo documents belong to the Pvt Ltd.
  for (const t of LEGACY_DOC_TABLES) {
    await prisma.$executeRawUnsafe(`UPDATE "${t}" SET "companyId" = 'co_sp_pvt' WHERE "companyId" IS NULL`);
  }
  const stores = [
    ['WH-VAD', 'Vadodara Main Store', 'MAIN', 'Plot 226–227, GIDC Makarpura'],
    ['WH-RAW', 'Raw Material Store', 'RAW', 'Plot 226, bay 1'],
    ['WH-WIP', 'Shop Floor (WIP)', 'WIP', 'Plot 227, assembly bay'],
    ['WH-FG', 'Finished Goods', 'FG', 'Plot 227, dispatch bay'],
    ['WH-YARD', 'Rental Yard', 'RENTAL_YARD', 'Plot 227, rear yard'],
    ['WH-REJ', 'Rejection Store', 'REJECTION', 'Plot 226, QC cage'],
    ['WH-JW', 'At Job-workers', 'JOBWORK', 'Virtual — material at sub-contractors'],
    ['WH-SCRAP', 'Scrap', 'SCRAP', 'Plot 226, scrap yard'],
  ] as const;
  for (const [code, name, kind, location] of stores) {
    await prisma.warehouse.upsert({ where: { code }, update: { kind }, create: { code, name, kind, location, isActive: true } });
  }
  const yard = await prisma.warehouse.findUniqueOrThrow({ where: { code: 'WH-YARD' } });

  const terms: [string, string, string, string][] = [
    ['QTN-STD', 'Quotation — standard', 'QTN', [
      '1. Prices are ex-works Vadodara. Packing, freight and insurance extra unless stated.',
      '2. GST extra as applicable at the time of invoicing.',
      '3. Payment: 30% advance with order, balance against proforma before dispatch.',
      '4. Delivery: as stated, from receipt of techno-commercially clear order and advance.',
      '5. Warranty: 12 months from commissioning or 18 months from dispatch, whichever is earlier.',
      '6. Validity: 30 days from the date of this quotation.',
      '7. Subject to Vadodara jurisdiction.',
    ].join('\n')],
    ['SO-STD', 'Sales order — standard', 'SO', 'As per our quotation and your purchase order. Delivery and payment as agreed above. Subject to Vadodara jurisdiction.'],
    ['PO-STD', 'Purchase order — standard', 'PO', [
      '1. Material must match the specification and drawing revision on this order.',
      '2. Test certificate required with every supply.',
      '3. Bills must quote this PO number; quantities beyond the PO will not be accepted.',
      '4. Payment within the agreed credit period after acceptance at our stores.',
    ].join('\n')],
    ['TI-STD', 'Tax invoice — standard', 'TI', 'Interest @18% p.a. on payments beyond the due date. Goods once sold will not be taken back. Subject to Vadodara jurisdiction.'],
    ['RQ-STD', 'Rental — standard', 'RQ', [
      '1. Rent is charged from the date of dispatch to the date the machine is back at our yard.',
      '2. Rent is billed monthly in advance. Minimum rental period: one month.',
      '3. Refundable security deposit payable before dispatch.',
      '4. Transport both ways, operator, power and consumables in the customer\'s scope unless stated.',
      '5. Any damage beyond normal wear is charged at actuals.',
    ].join('\n')],
    ['SQ-STD', 'Service quotation — standard', 'SQ', 'Engineer charges per day plus travel and lodging at actuals. Spares billed extra. GST extra.'],
  ];
  for (const [code, name, docType, body] of terms) {
    await prisma.termsTemplate.upsert({ where: { code }, update: {}, create: { code, name, docType, body, isDefault: true, isActive: true } });
  }

  // approval rules on the v2 document codes
  const rules = [
    { code: 'V2_QTN_DISC', name: 'Quotation discount above 10%', documentType: 'QTN', field: 'maxDiscountPct', threshold: 10, roles: ['SALES_MANAGER', 'DIRECTOR'] },
    { code: 'V2_QTN_VALUE', name: 'Quotation above ₹50 lakh', documentType: 'QTN', field: 'grandTotal', threshold: 5000000, roles: ['DIRECTOR'] },
    { code: 'V2_PO_VALUE', name: 'Purchase order above ₹5 lakh', documentType: 'PO', field: 'grandTotal', threshold: 500000, roles: ['PURCHASE_MANAGER', 'DIRECTOR'] },
    { code: 'V2_PB_VALUE', name: 'Purchase bill above ₹5 lakh', documentType: 'PB', field: 'grandTotal', threshold: 500000, roles: ['ACCOUNTS_MANAGER', 'DIRECTOR'] },
  ];
  for (const r of rules) {
    await prisma.approvalRule.upsert({
      where: { code: r.code }, update: {},
      create: { code: r.code, name: r.name, documentType: r.documentType, field: r.field, operator: 'GTE', threshold: r.threshold, approverRoleCodes: r.roles, preventSelfApproval: true, enabled: true },
    });
  }

  // customer sites (place of supply comes from the site state)
  const gptl = await prisma.customer.findFirst({ where: { customerCode: 'CUST-0001' } });
  if (gptl && !(await prisma.customerSite.count({ where: { customerId: gptl.id } }))) {
    await prisma.customerSite.createMany({ data: [
      { customerId: gptl.id, code: 'KOS', name: '220 kV Kosamba substation', address: 'Kosamba, Surat', city: 'Kosamba', state: 'Gujarat', pincode: '394120', isPrimary: true },
      { customerId: gptl.id, code: 'JAM', name: '400 kV Jambuva substation', address: 'Jambuva, Vadodara', city: 'Vadodara', state: 'Gujarat', pincode: '390019' },
    ] });
  }
  const witl = await prisma.customer.findFirst({ where: { customerCode: 'CUST-0003' } });

  // machine register: legacy ownership values → v2 values
  await prisma.machine.updateMany({ where: { ownershipType: 'COMPANY_RENTAL' }, data: { ownershipType: 'RENTAL_FLEET' } });
  const fg = await prisma.product.findFirst({ where: { productCode: 'PRD-0001' } });
  const machines = [
    { serialNumber: 'SP-OFM-6K-2401', name: 'Transformer oil filtration machine 6000 LPH', capacityLph: 6000, yearOfMfg: 2024, ownershipType: 'RENTAL_FLEET', status: 'AVAILABLE', warehouseId: yard.id, monthlyRate: 185000, dailyRate: 7500, securityDeposit: 300000 },
    { serialNumber: 'SP-OFM-6K-2402', name: 'Transformer oil filtration machine 6000 LPH', capacityLph: 6000, yearOfMfg: 2024, ownershipType: 'RENTAL_FLEET', status: 'AVAILABLE', warehouseId: yard.id, monthlyRate: 185000, dailyRate: 7500, securityDeposit: 300000 },
    { serialNumber: 'SP-OFM-4K-2307', name: 'Transformer oil filtration machine 4000 LPH', capacityLph: 4000, yearOfMfg: 2023, ownershipType: 'RENTAL_FLEET', status: 'UNDER_MAINTENANCE', warehouseId: yard.id, monthlyRate: 140000, dailyRate: 5800, securityDeposit: 250000 },
    { serialNumber: 'SP-OFM-6K-2511', name: 'Transformer oil filtration machine 6000 LPH', capacityLph: 6000, yearOfMfg: 2025, ownershipType: 'SOLD', status: 'SOLD_INSTALLED', customerId: gptl?.id, site: '220 kV Kosamba substation', installed: '2025-08-12', warrantyEnd: '2026-08-11' },
    { serialNumber: 'SP-OFM-2K-2604', name: 'Oil filtration machine 2000 LPH', capacityLph: 2000, yearOfMfg: 2026, ownershipType: 'SOLD', status: 'SOLD_INSTALLED', customerId: witl?.id, site: 'Makarpura works', installed: '2026-06-02', warrantyEnd: '2027-06-01' },
  ];
  let n = await prisma.machine.count();
  for (const m of machines) {
    if (await prisma.machine.findFirst({ where: { serialNumber: m.serialNumber } })) continue;
    let code: string;
    do { n++; code = `EQP-${String(n).padStart(4, '0')}`; } while (await prisma.machine.findUnique({ where: { equipmentCode: code } }));
    const created = await prisma.machine.create({ data: {
      equipmentCode: code, serialNumber: m.serialNumber, name: m.name, capacityLph: m.capacityLph, capacity: String(m.capacityLph), capacityUnit: 'LPH', yearOfMfg: m.yearOfMfg,
      manufacturer: 'Sumesh Petroleum', ownershipType: m.ownershipType, status: m.status as never, productId: fg?.id ?? null, warehouseId: m.warehouseId ?? null,
      monthlyRate: m.monthlyRate ?? 0, dailyRate: m.dailyRate ?? 0, securityDeposit: m.securityDeposit ?? 0,
      currentCustomerId: m.customerId ?? null, currentSiteName: m.site ?? null,
      installedAt: m.installed ? new Date(m.installed) : null, warrantyStart: m.installed ? new Date(m.installed) : null, warrantyEnd: m.warrantyEnd ? new Date(m.warrantyEnd) : null, warrantyMonths: m.installed ? 12 : null,
    } });
    await prisma.machineEvent.create({ data: { equipmentId: created.id, eventType: 'REGISTERED', title: `Machine ${m.serialNumber} registered`, actorId: adminId } });
    if (m.installed) await prisma.machineEvent.create({ data: { equipmentId: created.id, eventType: 'INSTALLED', title: `Installed at ${m.site}`, occurredAt: new Date(m.installed), actorId: adminId } });
  }
  // keep the legacy code series ahead of the register
  const max = await prisma.machine.count();
  await prisma.numberSeries.upsert({ where: { documentType: 'EQUIPMENT' }, update: {}, create: { documentType: 'EQUIPMENT', prefix: 'EQP', yearPrefix: false, nextNumber: max + 1, padLength: 4 } });

  await seedPhase3(fg?.id ?? null);
  await seedPhase5();
  await seedPhase6();
}

/** Phase 3 demo: bought-out components with reorder levels, a BOM for the 6000 LPH machine and opening stock. */
async function seedPhase3(machineProductId: string | null) {
  const comps = [
    { productCode: 'RM-VP300', name: 'Vacuum pump 300 m³/h (rotary + booster)', productType: 'RAW', uom: 'NOS', hsnCode: '84141000', purchaseCost: 118000, reorderLevel: 1, reorderQty: 2, leadTimeDays: 21 },
    { productCode: 'RM-HTR6', name: 'Immersion heater 6 kW', productType: 'RAW', uom: 'NOS', hsnCode: '85161000', purchaseCost: 7800, reorderLevel: 12, reorderQty: 24, leadTimeDays: 10 },
    { productCode: 'RM-FH10', name: 'Filter housing 10 micron (SS304)', productType: 'RAW', uom: 'NOS', hsnCode: '84219900', purchaseCost: 17500, reorderLevel: 4, reorderQty: 8, leadTimeDays: 14 },
    { productCode: 'RM-MSF6K', name: 'MS skid frame 6000 LPH (fabricated)', productType: 'SEMI', uom: 'SET', hsnCode: '73089090', purchaseCost: 82000, reorderLevel: 0, reorderQty: 0, leadTimeDays: 15 },
    { productCode: 'RM-PNL6K', name: 'Control panel with PLC, 6000 LPH', productType: 'SEMI', uom: 'NOS', hsnCode: '85371000', purchaseCost: 145000, reorderLevel: 0, reorderQty: 0, leadTimeDays: 25 },
    { productCode: 'RM-SSP25', name: 'SS304 pipe 25 NB (metre)', productType: 'RAW', uom: 'MTR', hsnCode: '73064000', purchaseCost: 640, reorderLevel: 40, reorderQty: 100, leadTimeDays: 7 },
  ];
  const ids: Record<string, string> = {};
  for (const c of comps) {
    const p = await prisma.product.upsert({ where: { productCode: c.productCode }, update: {}, create: { ...c, gstRate: 18, procurementMethod: 'BUY', sellingPrice: 0 } });
    ids[c.productCode] = p.id;
  }
  if (machineProductId && !(await prisma.bom.findUnique({ where: { bomNo: 'BOM-6K-V2' } }))) {
    await prisma.bom.create({ data: {
      bomNo: 'BOM-6K-V2', productId: machineProductId, revision: 2, status: 'APPROVED', approvedAt: new Date(), wastagePct: 0,
      notes: 'v2 BOM with item-linked components (used by Order BOM / MRP)',
      components: { create: [
        { componentProductId: ids['RM-MSF6K'], description: 'MS skid frame 6000 LPH', quantity: 1, unit: 'SET' },
        { componentProductId: ids['RM-VP300'], description: 'Vacuum pump 300 m³/h', quantity: 1, unit: 'NOS' },
        { componentProductId: ids['RM-HTR6'], description: 'Immersion heater 6 kW', quantity: 12, unit: 'NOS' },
        { componentProductId: ids['RM-FH10'], description: 'Filter housing 10 micron', quantity: 2, unit: 'NOS' },
        { componentProductId: ids['RM-PNL6K'], description: 'Control panel with PLC', quantity: 1, unit: 'NOS' },
        { componentProductId: ids['RM-SSP25'], description: 'SS304 pipe 25 NB', quantity: 36, unit: 'MTR', wastagePct: 5 },
      ] },
    } });
    // the old BOM-0001 has free-text components only; supersede it so v2 explodes the item-linked one
    await prisma.bom.updateMany({ where: { bomNo: 'BOM-0001' }, data: { status: 'SUPERSEDED' } });
  }
  // opening stock in the raw-material store (Pvt Ltd)
  const raw = await prisma.warehouse.findFirst({ where: { code: 'WH-RAW' } });
  if (!raw) return;
  const opening: [string, number][] = [['RM-HTR6', 8], ['RM-FH10', 6], ['RM-SSP25', 60], ['RM-VP300', 0]];
  for (const [code, qty] of opening) {
    if (!qty) continue;
    const itemId = ids[code]!;
    const exists = await prisma.stockMove.findFirst({ where: { companyId: 'co_sp_pvt', itemId, docType: 'OPENING' } });
    if (exists) continue;
    const rate = comps.find((c) => c.productCode === code)!.purchaseCost;
    await prisma.stockMove.create({ data: { companyId: 'co_sp_pvt', itemId, warehouseId: raw.id, moveDate: new Date('2026-04-01'), docType: 'OPENING', docNo: 'Opening stock', qtyIn: qty, qtyOut: 0, rate, value: qty * rate, balanceQty: qty } });
    await prisma.stockBalance.upsert({
      where: { companyId_itemId_warehouseId: { companyId: 'co_sp_pvt', itemId, warehouseId: raw.id } },
      update: { qty: { increment: qty }, value: { increment: qty * rate } },
      create: { companyId: 'co_sp_pvt', itemId, warehouseId: raw.id, qty, value: qty * rate },
    });
  }
}

/** Phase 5: rent charge item (SAC 997319) so rental agreements and rent invoices carry the right SAC. */
async function seedPhase5() {
  await prisma.product.upsert({
    where: { productCode: 'RENT-OFM' },
    update: {},
    create: { productCode: 'RENT-OFM', name: 'Rent — oil filtration machine', productType: 'RENT', uom: 'MONTH', hsnCode: '997319', gstRate: 18, sellingPrice: 185000, description: 'Hire charges of transformer oil filtration machine (without operator)' },
  });
  // rental fleet machines with no location are kept in the rental yard
  const yard = await prisma.warehouse.findFirst({ where: { kind: 'RENTAL_YARD' } });
  if (yard) await prisma.machine.updateMany({ where: { ownershipType: 'RENTAL_FLEET', warehouseId: null, status: 'AVAILABLE' }, data: { warehouseId: yard.id } });
}

/** Phase 6: a field service engineer for the mobile job screens. */
async function seedPhase6() {
  const role = await prisma.role.findUniqueOrThrow({ where: { code: 'SERVICE_ENGINEER' } });
  const dept = await prisma.department.findFirst({ where: { code: 'SERVICE' } });
  const emp = await prisma.employee.upsert({
    where: { employeeCode: 'EMP-0003' },
    update: {},
    create: { employeeCode: 'EMP-0003', firstName: 'Vikram', lastName: 'Patel', email: 'vikram.patel@sumeshpetroleum.com', phone: '+91-9876543212', departmentId: dept?.id, designation: 'Service Engineer', joinDate: new Date('2022-04-01') },
  });
  const passwordHash = await bcrypt.hash('Service@123', 12);
  const eng = await prisma.user.upsert({
    where: { email: 'vikram.patel@sumeshpetroleum.com' },
    update: { passwordHash, status: UserStatus.ACTIVE, roleId: role.id, employeeId: emp.id },
    create: { email: 'vikram.patel@sumeshpetroleum.com', passwordHash, firstName: 'Vikram', lastName: 'Patel', phone: '+91-9876543212', status: UserStatus.ACTIVE, roleId: role.id, employeeId: emp.id, passwordChangedAt: new Date() },
  });
  for (const c of await prisma.company.findMany({ where: { isActive: true }, orderBy: { code: 'asc' } })) {
    await prisma.userCompany.upsert({ where: { userId_companyId: { userId: eng.id, companyId: c.id } }, update: {}, create: { userId: eng.id, companyId: c.id, isDefault: c.id === 'co_sp_pvt' } });
  }
  await prisma.product.upsert({
    where: { productCode: 'AMC-OFM' },
    update: {},
    create: { productCode: 'AMC-OFM', name: 'Annual maintenance contract — oil filtration machine', productType: 'SERVICE', uom: 'YEAR', hsnCode: '998719', gstRate: 18, sellingPrice: 60000, description: 'Preventive visits, labour and inspection (spares extra)' },
  });
}
