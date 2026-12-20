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
      gstin: '24AABCG1234A1Z5',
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
      gstin: '24AABCR5678B1Z2',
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
      gstin: '24AABCW9012C1Z9',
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
    update: {},
    create: {
      productCode: 'PRD-0001',
      name: 'Transformer Oil Filtration Machine 6000 LPH',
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

  console.log('Seed complete.');
  console.log('Login: admin@sumeshpetroleum.com / Admin@123');
  console.log('Login: rahul.sharma@sumeshpetroleum.com / Sales@123');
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
