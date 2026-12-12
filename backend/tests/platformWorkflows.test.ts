import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { signAccessToken } from '../src/middleware/auth';
import { createApp } from '../src/app';

// Mock Prisma & Resend so all 18 critical workflows and edge cases execute deterministically without external Postgres/Redis
const mockDb = vi.hoisted(() => ({
  users: new Map<string, any>(),
  hoardings: new Map<string, any>(),
  contracts: new Map<string, any>(),
  contractRenewals: [] as any[],
  enquiries: [] as any[],
  bookings: new Map<string, any>(),
  reservations: new Map<string, any>(),
  emailLogs: new Map<string, any>(),
  notifications: [] as any[],
  auditLogs: [] as any[],
  settings: {
    id: 'global',
    reminderDays: [90, 60, 30, 7, 0, -1],
    timezone: 'Asia/Kolkata',
    reservationHoldHours: 48,
    supportEmail: 'support@hoardspace.in',
    supportPhone: '+91 22 4890 1200',
  },
}));

vi.mock('../src/config/prisma', () => {
  const prismaMock: any = {
    $queryRaw: vi.fn(async () => []),
    $transaction: vi.fn(async (cb: any) => cb(prismaMock)),
    platformSetting: {
      findUnique: vi.fn(async () => mockDb.settings),
      upsert: vi.fn(async () => mockDb.settings),
    },
    user: {
      findUnique: vi.fn(async ({ where }: any) => {
        if (where.id) return mockDb.users.get(where.id) ?? null;
        if (where.email) {
          return [...mockDb.users.values()].find((u) => u.email === where.email) ?? null;
        }
        return null;
      }),
      findMany: vi.fn(async ({ where }: any) => {
        const list = [...mockDb.users.values()];
        if (where?.role) return list.filter((u) => u.role === where.role);
        return list;
      }),
      create: vi.fn(async ({ data }: any) => {
        const id = `usr_${mockDb.users.size + 1}`;
        const user = { id, ...data, createdAt: new Date() };
        mockDb.users.set(id, user);
        return user;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const u = mockDb.users.get(where.id);
        const updated = { ...u, ...data };
        mockDb.users.set(where.id, updated);
        return updated;
      }),
    },
    hoarding: {
      findFirst: vi.fn(async ({ where }: any) => {
        const h = mockDb.hoardings.get(where.id);
        return h && !h.deletedAt ? h : null;
      }),
      findUnique: vi.fn(async ({ where }: any) => mockDb.hoardings.get(where.id) ?? null),
      findMany: vi.fn(async ({ where }: any) => {
        let items = [...mockDb.hoardings.values()].filter((h) => !h.deletedAt);
        if (where?.ownerId) items = items.filter((h) => h.ownerId === where.ownerId);
        if (where?.listingStatus) items = items.filter((h) => h.listingStatus === where.listingStatus);
        return items.map((h) => ({
          ...h,
          images: h.images || [],
          owner: mockDb.users.get(h.ownerId) || { id: h.ownerId, fullName: 'Owner', ownerProfile: {} },
          contracts: [...mockDb.contracts.values()].filter(
            (c) => c.hoardingId === h.id && ['ACTIVE', 'RENEWAL_IN_PROGRESS'].includes(c.contractStatus)
          ),
          bookings: [...mockDb.bookings.values()].filter(
            (b) => b.hoardingId === h.id && b.status === 'CONFIRMED'
          ),
          reservations: [...mockDb.reservations.values()].filter(
            (r) => r.hoardingId === h.id && r.status === 'ACTIVE' && r.expiresAt > new Date()
          ),
          reviews: [],
        }));
      }),
      create: vi.fn(async ({ data }: any) => {
        const id = `hrd_${mockDb.hoardings.size + 1}`;
        const hoarding = {
          id,
          ...data,
          images: data.images?.create || [],
          createdAt: new Date(),
          deletedAt: null,
        };
        mockDb.hoardings.set(id, hoarding);
        return hoarding;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const h = mockDb.hoardings.get(where.id);
        const updated = { ...h, ...data };
        mockDb.hoardings.set(where.id, updated);
        return updated;
      }),
    },
    contract: {
      findFirst: vi.fn(async ({ where }: any) => mockDb.contracts.get(where.id) ?? null),
      findUnique: vi.fn(async ({ where }: any) => mockDb.contracts.get(where.id) ?? null),
      findMany: vi.fn(async ({ where }: any) => {
        let list = [...mockDb.contracts.values()];
        if (where?.hoardingId) list = list.filter((c) => c.hoardingId === where.hoardingId);
        if (where?.ownerId) list = list.filter((c) => c.ownerId === where.ownerId);
        if (where?.contractStatus?.in) {
          list = list.filter((c) => where.contractStatus.in.includes(c.contractStatus));
        }
        return list.map((c) => ({
          ...c,
          hoarding: mockDb.hoardings.get(c.hoardingId),
          owner: mockDb.users.get(c.ownerId),
          advertiser: mockDb.users.get(c.advertiserId),
          documents: [],
          renewalsAsOld: [],
        }));
      }),
      create: vi.fn(async ({ data }: any) => {
        const id = `cnt_${mockDb.contracts.size + 1}`;
        const c = { id, ...data, createdAt: new Date(), deletedAt: null };
        mockDb.contracts.set(id, c);
        return c;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const c = mockDb.contracts.get(where.id);
        const updated = { ...c, ...data };
        mockDb.contracts.set(where.id, updated);
        return updated;
      }),
    },
    contractRenewal: {
      create: vi.fn(async ({ data }: any) => {
        const r = { id: `ren_${mockDb.contractRenewals.length + 1}`, ...data };
        mockDb.contractRenewals.push(r);
        return r;
      }),
    },
    enquiry: {
      create: vi.fn(async ({ data }: any) => {
        const e = { id: `enq_${mockDb.enquiries.length + 1}`, ...data };
        mockDb.enquiries.push(e);
        return e;
      }),
    },
    booking: {
      findUnique: vi.fn(async ({ where }: any) => {
        const b = mockDb.bookings.get(where.id);
        return b ? { ...b, hoarding: mockDb.hoardings.get(b.hoardingId) } : null;
      }),
      findMany: vi.fn(async ({ where }: any) => {
        let list = [...mockDb.bookings.values()];
        if (where?.hoardingId) list = list.filter((b) => b.hoardingId === where.hoardingId);
        if (where?.status) list = list.filter((b) => b.status === where.status);
        if (where?.id?.not) list = list.filter((b) => b.id !== where.id.not);
        return list;
      }),
      create: vi.fn(async ({ data }: any) => {
        const id = `bkg_${mockDb.bookings.size + 1}`;
        const b = { id, ...data, createdAt: new Date() };
        mockDb.bookings.set(id, b);
        return b;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        const b = mockDb.bookings.get(where.id);
        const updated = { ...b, ...data };
        mockDb.bookings.set(where.id, updated);
        return updated;
      }),
    },
    reservation: {
      findMany: vi.fn(async ({ where }: any) => {
        let list = [...mockDb.reservations.values()];
        if (where?.hoardingId) list = list.filter((r) => r.hoardingId === where.hoardingId);
        if (where?.status) list = list.filter((r) => r.status === where.status);
        if (where?.expiresAt?.gt) list = list.filter((r) => r.expiresAt > where.expiresAt.gt);
        return list;
      }),
      create: vi.fn(async ({ data }: any) => {
        const id = `res_${mockDb.reservations.size + 1}`;
        const r = { id, ...data };
        mockDb.reservations.set(id, r);
        return r;
      }),
      updateMany: vi.fn(async ({ where, data }: any) => {
        let count = 0;
        for (const [id, r] of mockDb.reservations.entries()) {
          if (r.status === where.status && r.expiresAt < where.expiresAt.lt) {
            mockDb.reservations.set(id, { ...r, ...data });
            count += 1;
          }
        }
        return { count };
      }),
    },
    emailLog: {
      findUnique: vi.fn(async ({ where }: any) => mockDb.emailLogs.get(where.notificationKey) ?? null),
      create: vi.fn(async ({ data }: any) => {
        const row = { id: `eml_${mockDb.emailLogs.size + 1}`, retryCount: 0, ...data };
        mockDb.emailLogs.set(data.notificationKey, row);
        return row;
      }),
      update: vi.fn(async ({ where, data }: any) => {
        for (const [key, row] of mockDb.emailLogs.entries()) {
          if (row.id === where.id) {
            const updated = { ...row, ...data };
            mockDb.emailLogs.set(key, updated);
            return updated;
          }
        }
        return null;
      }),
    },
    notification: {
      create: vi.fn(async ({ data }: any) => {
        mockDb.notifications.push(data);
        return data;
      }),
      createMany: vi.fn(async ({ data }: any) => {
        mockDb.notifications.push(...data);
        return { count: data.length };
      }),
    },
    auditLog: {
      create: vi.fn(async ({ data }: any) => {
        mockDb.auditLogs.push(data);
        return data;
      }),
    },
    contractDocument: {
      findUnique: vi.fn(async () => null),
    },
    review: {
      create: vi.fn(async ({ data }: any) => ({ id: 'rev_1', ...data })),
      aggregate: vi.fn(async () => ({ _avg: { rating: 5 }, _count: { rating: 1 } })),
    },
  };
  return { prisma: prismaMock };
});

import { expireStaleReservations, runDailyContractExpirySweep } from '../src/jobs/contractExpiryJob';

describe('HoardSpace End-to-End Platform Workflows & Edge Cases', () => {
  const app = createApp();
  const adminToken = signAccessToken({
    userId: 'admin_1',
    email: 'admin@hoardspace.in',
    role: 'ADMIN',
    fullName: 'Platform Admin',
  });
  const owner1Token = signAccessToken({
    userId: 'owner_1',
    email: 'owner1@skyline.in',
    role: 'OWNER',
    fullName: 'Owner One',
  });
  const owner2Token = signAccessToken({
    userId: 'owner_2',
    email: 'owner2@metro.in',
    role: 'OWNER',
    fullName: 'Owner Two',
  });
  const advertiserToken = signAccessToken({
    userId: 'adv_1',
    email: 'brand@apex.in',
    role: 'ADVERTISER',
    fullName: 'Apex Brand',
  });

  beforeEach(() => {
    mockDb.users.clear();
    mockDb.hoardings.clear();
    mockDb.contracts.clear();
    mockDb.contractRenewals.length = 0;
    mockDb.enquiries.length = 0;
    mockDb.bookings.clear();
    mockDb.reservations.clear();
    mockDb.emailLogs.clear();
    mockDb.notifications.length = 0;
    mockDb.auditLogs.length = 0;

    mockDb.users.set('admin_1', {
      id: 'admin_1',
      fullName: 'Platform Admin',
      email: 'admin@hoardspace.in',
      role: 'ADMIN',
      status: 'ACTIVE',
    });
    mockDb.users.set('owner_1', {
      id: 'owner_1',
      fullName: 'Owner One',
      email: 'owner1@skyline.in',
      role: 'OWNER',
      status: 'ACTIVE',
      ownerProfile: { companyName: 'Skyline', verificationStatus: 'APPROVED' },
    });
    mockDb.users.set('owner_2', {
      id: 'owner_2',
      fullName: 'Owner Two',
      email: 'owner2@metro.in',
      role: 'OWNER',
      status: 'ACTIVE',
      ownerProfile: { companyName: 'Metro', verificationStatus: 'APPROVED' },
    });
    mockDb.users.set('adv_1', {
      id: 'adv_1',
      fullName: 'Apex Brand',
      email: 'brand@apex.in',
      role: 'ADVERTISER',
      status: 'ACTIVE',
    });
  });

  it('enforces full lifecycle: owner creates hoarding -> admin approves -> map search -> enquiry -> contract -> 90d 3-recipient email & duplicate prevention -> renewal preserves history', async () => {
    // 1. Owner creates hoarding
    const createRes = await request(app)
      .post('/api/v1/hoardings')
      .set('Authorization', `Bearer ${owner1Token}`)
      .send({
        title: 'Bandra Kurla Complex Prime Billboard',
        description: 'High impact illuminated billboard facing BKC main arterial junction.',
        city: 'Mumbai',
        state: 'Maharashtra',
        locality: 'BKC',
        fullAddress: 'G Block, Bandra Kurla Complex, Mumbai',
        pinCode: '400051',
        latitude: 19.065,
        longitude: 72.868,
        widthFt: 40,
        heightFt: 20,
        hoardingType: 'BILLBOARD',
        monthlyPrice: 250000,
        yearlyPrice: 2700000,
        lightingStatus: 'FRONT_LIT',
        trafficVisibility: '150k daily vehicles',
        nearbyLandmarks: 'Jio World Centre',
        advertisingPermissions: 'MCGM Approved',
      });
    expect(createRes.status).toBe(201);
    const hoardingId = createRes.body.data.id;
    expect(createRes.body.data.listingStatus).toBe('PENDING_APPROVAL');

    // 2. Owner 2 cannot modify Owner 1's hoarding (owner isolation)
    const isolationRes = await request(app)
      .patch(`/api/v1/hoardings/${hoardingId}`)
      .set('Authorization', `Bearer ${owner2Token}`)
      .send({ monthlyPrice: 1000 });
    expect(isolationRes.status).toBe(403);

    // 3. Admin approves hoarding
    const approveRes = await request(app)
      .patch(`/api/v1/hoardings/${hoardingId}/approval`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ decision: 'APPROVED' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.listingStatus).toBe('APPROVED');

    // 4. Advertiser finds hoarding via public search
    const searchRes = await request(app).get('/api/v1/hoardings?city=Mumbai');
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.items.length).toBe(1);

    // 5. Advertiser submits enquiry
    const enqRes = await request(app)
      .post('/api/v1/enquiries')
      .set('Authorization', `Bearer ${advertiserToken}`)
      .send({
        hoardingId,
        name: 'Siddharth Mehta',
        company: 'Apex Retail',
        email: 'brand@apex.in',
        phone: '+91 98111 77889',
        campaignStartDate: '2026-04-01',
        campaignEndDate: '2026-06-30',
        budget: 750000,
        requirements: 'Need front-lit display for summer campaign.',
      });
    expect(enqRes.status).toBe(201);
    expect(enqRes.body.data.enquiryNumber).toMatch(/^ENQ-/);

    // 6. Admin creates contract expiring in exactly 90 days from 2026-04-01 (i.e. 2026-06-30)
    const contractRes = await request(app)
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        hoardingId,
        advertiserId: 'adv_1',
        clientCompanyName: 'Apex Retail',
        contactPerson: 'Siddharth Mehta',
        email: 'brand@apex.in',
        phone: '+91 98111 77889',
        startDate: '2026-01-01',
        endDate: '2026-06-30',
        monthlyRentalAmount: 250000,
        totalContractValue: 1500000,
        securityDeposit: 500000,
      });
    expect(contractRes.status).toBe(201);
    const oldContractId = contractRes.body.data.id;

    // 7. Daily scheduler runs on 2026-04-01 (90 days before 2026-06-30) -> sends to all 3 recipients
    const sweep1 = await runDailyContractExpirySweep(new Date('2026-04-01T08:00:00+05:30'));
    expect(sweep1.checkedContracts).toBe(1);
    expect(sweep1.emailsSent).toBe(3); // Advertiser + Owner + Admin
    expect(sweep1.duplicatesSkipped).toBe(0);

    // 8. Re-running on same day prevents duplicate emails
    const sweep2 = await runDailyContractExpirySweep(new Date('2026-04-01T14:00:00+05:30'));
    expect(sweep2.emailsSent).toBe(0);
    expect(sweep2.duplicatesSkipped).toBe(3);

    // 9. Renewing contract creates NEW contract linked to oldContractId and retains old contract history
    const renewRes = await request(app)
      .post(`/api/v1/contracts/${oldContractId}/renew`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        renewalStatus: 'RENEWED',
        newStartDate: '2026-07-01',
        newEndDate: '2027-06-30',
        newMonthlyRentalAmount: 275000,
        newTotalContractValue: 3300000,
      });
    expect(renewRes.status).toBe(200);
    expect(renewRes.body.data.newContract.previousContractId).toBe(oldContractId);
    expect(mockDb.contracts.get(oldContractId).contractStatus).toBe('RENEWED');
    expect(mockDb.contracts.size).toBe(2);
  });

  it('rejects conflicting simultaneous booking requests and expires stale reservations', async () => {
    const createRes = await request(app)
      .post('/api/v1/hoardings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ownerId: 'owner_1',
        title: 'Indiranagar 100ft Road Unipole',
        description: 'Prime unipole overlooking Indiranagar commercial street.',
        city: 'Bengaluru',
        state: 'Karnataka',
        locality: 'Indiranagar',
        fullAddress: '100 Feet Road, Indiranagar, Bengaluru',
        pinCode: '560038',
        latitude: 12.978,
        longitude: 77.64,
        widthFt: 30,
        heightFt: 15,
        hoardingType: 'UNIPOLE',
        monthlyPrice: 180000,
        yearlyPrice: 1950000,
        lightingStatus: 'FRONT_LIT',
        trafficVisibility: '120k daily',
        nearbyLandmarks: 'Indiranagar Metro',
        advertisingPermissions: 'BBMP Approved',
      });
    const hoardingId = createRes.body.data.id;

    // Booking 1 created & confirmed for Oct 1 - Oct 31
    const b1 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${advertiserToken}`)
      .send({ hoardingId, startDate: '2026-10-01', endDate: '2026-10-31' });
    expect(b1.status).toBe(201);

    const confirm1 = await request(app)
      .patch(`/api/v1/bookings/${b1.body.data.id}/confirm`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(confirm1.status).toBe(200);

    // Overlapping Booking 2 for Oct 15 - Nov 15 MUST be rejected with 409 CONFLICT
    const b2 = await request(app)
      .post('/api/v1/bookings')
      .set('Authorization', `Bearer ${advertiserToken}`)
      .send({ hoardingId, startDate: '2026-10-15', endDate: '2026-11-15' });
    expect(b2.status).toBe(409);

    // Stale reservation expiration test
    mockDb.reservations.set('res_stale', {
      id: 'res_stale',
      hoardingId,
      advertiserId: 'adv_1',
      startDate: new Date('2026-12-01'),
      endDate: new Date('2026-12-15'),
      status: 'ACTIVE',
      expiresAt: new Date(Date.now() - 60_000),
    });

    const expiredCount = await expireStaleReservations();
    expect(expiredCount).toBe(1);
    expect(mockDb.reservations.get('res_stale').status).toBe('EXPIRED');
  });

  it('logs failed email delivery when recipient address in contract is invalid', async () => {
    mockDb.hoardings.set('hrd_bad', {
      id: 'hrd_bad',
      hoardingCode: 'HS-ERR-01',
      ownerId: 'owner_1',
      title: 'Test Hoarding',
      city: 'Pune',
      locality: 'Kothrud',
    });
    mockDb.contracts.set('cnt_bad', {
      id: 'cnt_bad',
      contractNumber: 'CNT-BAD-1',
      hoardingId: 'hrd_bad',
      ownerId: 'owner_1',
      advertiserId: 'adv_1',
      clientCompanyName: 'Bad Email Co',
      contactPerson: 'Tester',
      email: 'not-an-email',
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-04-08'),
      totalContractValue: 100000,
      contractStatus: 'ACTIVE',
    });

    const summary = await runDailyContractExpirySweep(new Date('2026-04-01T08:00:00+05:30'));
    expect(summary.failures).toBe(1);
    const failedLog = [...mockDb.emailLogs.values()].find((l) => l.deliveryStatus === 'FAILED');
    expect(failedLog).toBeDefined();
    expect(failedLog.failureReason).toContain('Invalid recipient email');
  });

  it('enforces RBAC, handles missing contract documents, and restricts reviews to completed bookings', async () => {
    // 1. Advertiser cannot access admin user directory
    const rbacRes = await request(app)
      .get('/api/v1/auth/users')
      .set('Authorization', `Bearer ${advertiserToken}`);
    expect(rbacRes.status).toBe(403);

    // 2. Missing contract document returns 404
    const missingDocRes = await request(app)
      .get('/api/v1/contracts/cnt_missing/documents/doc_missing/download')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(missingDocRes.status).toBe(404);

    // 3. Review on non-completed booking is rejected; completed booking succeeds
    mockDb.hoardings.set('hrd_rev', {
      id: 'hrd_rev',
      ownerId: 'owner_1',
      title: 'Review Site',
    });
    mockDb.bookings.set('bkg_req', {
      id: 'bkg_req',
      hoardingId: 'hrd_rev',
      advertiserId: 'adv_1',
      status: 'REQUESTED',
    });

    const badRev = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${advertiserToken}`)
      .send({
        hoardingId: 'hrd_rev',
        bookingId: 'bkg_req',
        rating: 5,
        comment: 'Great hoarding visibility on main road!',
      });
    expect(badRev.status).toBe(400);

    mockDb.bookings.set('bkg_done', {
      id: 'bkg_done',
      hoardingId: 'hrd_rev',
      advertiserId: 'adv_1',
      status: 'COMPLETED',
    });
    const okRev = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${advertiserToken}`)
      .send({
        hoardingId: 'hrd_rev',
        bookingId: 'bkg_done',
        rating: 5,
        comment: 'Great hoarding visibility on main road!',
      });
    expect(okRev.status).toBe(201);
  });
});
