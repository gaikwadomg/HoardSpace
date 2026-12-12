import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding HoardSpace database (development demo data)...');

  await prisma.platformSetting.upsert({
    where: { id: 'global' },
    update: {},
    create: {
      id: 'global',
      reminderDays: [90, 60, 30, 7, 0, -1],
      timezone: 'Asia/Kolkata',
      reservationHoldHours: 48,
      supportEmail: 'support@hoardspace.in',
      supportPhone: '+91 22 4890 1200',
    },
  });

  const adminPass = await bcrypt.hash('Admin@1234', 10);
  const ownerPass = await bcrypt.hash('Owner@1234', 10);
  const advPass = await bcrypt.hash('Advertiser@1234', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@hoardspace.in' },
    update: {},
    create: {
      fullName: 'Vikramaditya Deshmukh',
      email: 'admin@hoardspace.in',
      phone: '+91 98200 10001',
      passwordHash: adminPass,
      role: 'ADMIN',
      status: 'ACTIVE',
      isDemoData: true,
    },
  });

  const owner1 = await prisma.user.upsert({
    where: { email: 'rajesh@skylineoutdoor.in' },
    update: {},
    create: {
      fullName: 'Rajesh Kulkarni',
      email: 'rajesh@skylineoutdoor.in',
      phone: '+91 98201 22334',
      passwordHash: ownerPass,
      role: 'OWNER',
      status: 'ACTIVE',
      isDemoData: true,
      ownerProfile: {
        create: {
          companyName: 'Skyline Outdoor Media Pvt. Ltd.',
          gstNumber: '27AABCS1429B1Z5',
          city: 'Mumbai',
          state: 'Maharashtra',
          address: '402 Commercial Chambers, Bandra Kurla Complex, Mumbai',
          verificationStatus: 'APPROVED',
          verifiedAt: new Date(),
          averageRating: 4.8,
          totalReviews: 14,
        },
      },
    },
  });

  const owner2 = await prisma.user.upsert({
    where: { email: 'ananya@metrodisplay.in' },
    update: {},
    create: {
      fullName: 'Ananya Rao',
      email: 'ananya@metrodisplay.in',
      phone: '+91 98450 55667',
      passwordHash: ownerPass,
      role: 'OWNER',
      status: 'ACTIVE',
      isDemoData: true,
      ownerProfile: {
        create: {
          companyName: 'MetroDisplay Networks LLP',
          gstNumber: '29AABCM9921K1Z8',
          city: 'Bengaluru',
          state: 'Karnataka',
          address: '100 Feet Road, Indiranagar, Bengaluru',
          verificationStatus: 'APPROVED',
          verifiedAt: new Date(),
          averageRating: 4.7,
          totalReviews: 9,
        },
      },
    },
  });

  const advertiser = await prisma.user.upsert({
    where: { email: 'marketing@apexretail.in' },
    update: {},
    create: {
      fullName: 'Siddharth Mehta',
      email: 'marketing@apexretail.in',
      phone: '+91 98111 77889',
      passwordHash: advPass,
      role: 'ADVERTISER',
      status: 'ACTIVE',
      isDemoData: true,
      advertiserProfile: {
        create: {
          companyName: 'Apex Retail & Consumer Brands Ltd.',
          industry: 'Retail & E-Commerce',
          gstNumber: '27AAACA8821D1Z2',
          city: 'Mumbai',
          state: 'Maharashtra',
          address: 'Lower Parel, Mumbai',
        },
      },
    },
  });

  const sampleHoardings = [
    {
      hoardingCode: 'HS-MUM-001',
      ownerId: owner1.id,
      title: 'Western Express Highway Bandra Flyover Mega Billboard',
      description:
        'High-visibility north-facing 40x20 ft illuminated billboard capturing airport-bound and BKC commuter traffic along Western Express Highway.',
      city: 'Mumbai',
      state: 'Maharashtra',
      locality: 'Bandra East',
      fullAddress: 'Near Kalanagar Junction, Western Express Highway, Bandra East, Mumbai',
      pinCode: '400051',
      latitude: 19.0596,
      longitude: 72.8479,
      widthFt: 40,
      heightFt: 20,
      hoardingType: 'BILLBOARD' as const,
      monthlyPrice: 285000,
      yearlyPrice: 3100000,
      lightingStatus: 'FRONT_LIT' as const,
      trafficVisibility: '1,80,000+ daily commuters; unobstructed 450m sightline',
      nearbyLandmarks: 'BKC Junction, Kalanagar Flyover, Jio World Drive',
      advertisingPermissions: 'MCGM & MMRDA Approved Structural Permit #MH-4421',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'OCCUPIED' as const,
      averageRating: 4.9,
      reviewCount: 6,
      isFeatured: true,
      image: '/images/hoardings/hero-billboard.jpg',
    },
    {
      hoardingCode: 'HS-BLR-002',
      ownerId: owner2.id,
      title: 'MG Road – Brigade Junction Digital LED Facade Screen',
      description:
        'Full-motion 4K P6 outdoor LED billboard mounted on glass corporate tower overlooking MG Road Metro Station and Brigade Road intersection.',
      city: 'Bengaluru',
      state: 'Karnataka',
      locality: 'MG Road',
      fullAddress: 'Church Street & MG Road Corner, Ashok Nagar, Bengaluru',
      pinCode: '560001',
      latitude: 12.9756,
      longitude: 77.6066,
      widthFt: 30,
      heightFt: 20,
      hoardingType: 'DIGITAL_BILLBOARD' as const,
      monthlyPrice: 340000,
      yearlyPrice: 3800000,
      lightingStatus: 'DIGITAL_LED' as const,
      trafficVisibility: '1,45,000+ daily metro & CBD vehicle footfall',
      nearbyLandmarks: 'MG Road Metro Station, Brigade Road, Barton Centre',
      advertisingPermissions: 'BBMP Digital OOH License #KA-8910',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'AVAILABLE' as const,
      averageRating: 4.8,
      reviewCount: 5,
      isFeatured: true,
      image: '/images/hoardings/digital-led.jpg',
    },
    {
      hoardingCode: 'HS-DEL-003',
      ownerId: owner1.id,
      title: 'DND Flyway Toll Approach Steel Unipole',
      description:
        'Elevated dual-angle steel unipole targeting high-income Noida–South Delhi daily commuters on the DND Expressway corridor.',
      city: 'Delhi NCR',
      state: 'Delhi',
      locality: 'Maharani Bagh',
      fullAddress: 'DND Flyway Approach Road, Maharani Bagh, New Delhi',
      pinCode: '110065',
      latitude: 28.5707,
      longitude: 77.2673,
      widthFt: 30,
      heightFt: 15,
      hoardingType: 'UNIPOLE' as const,
      monthlyPrice: 225000,
      yearlyPrice: 2450000,
      lightingStatus: 'FRONT_LIT' as const,
      trafficVisibility: '2,10,000+ daily expressway vehicles',
      nearbyLandmarks: 'Ashram Chowk, DND Toll Plaza, Sarai Kale Khan',
      advertisingPermissions: 'MCD Outdoor Advertising Permit #DL-2026-88',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'AVAILABLE' as const,
      averageRating: 4.7,
      reviewCount: 4,
      isFeatured: true,
      image: '/images/hoardings/unipole-highway.jpg',
    },
    {
      hoardingCode: 'HS-PUN-004',
      ownerId: owner1.id,
      title: 'FC Road Commercial Complex Rooftop Hoarding',
      description:
        'Commanding skyline rooftop structure above Fergusson College Road commercial hub with dense youth, retail, and IT traffic.',
      city: 'Pune',
      state: 'Maharashtra',
      locality: 'Shivajinagar',
      fullAddress: 'Fergusson College Road, Near Goodluck Chowk, Pune',
      pinCode: '411004',
      latitude: 18.5236,
      longitude: 73.8412,
      widthFt: 35,
      heightFt: 18,
      hoardingType: 'ROOFTOP' as const,
      monthlyPrice: 145000,
      yearlyPrice: 1580000,
      lightingStatus: 'BACK_LIT' as const,
      trafficVisibility: '95,000+ daily urban commuters & shoppers',
      nearbyLandmarks: 'Goodluck Chowk, FC College Gate, Deccan Gymkhana',
      advertisingPermissions: 'PMC Sky Sign License #PN-3109',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'AVAILABLE' as const,
      averageRating: 4.6,
      reviewCount: 3,
      isFeatured: false,
      image: '/images/hoardings/rooftop-hoarding.jpg',
    },
    {
      hoardingCode: 'HS-HYD-005',
      ownerId: owner2.id,
      title: 'HITEC City Cyber Towers Metro Facade Wrap',
      description:
        'Massive building facade mesh installation directly facing HITEC City Metro Station and Mindspace IT corridor.',
      city: 'Hyderabad',
      state: 'Telangana',
      locality: 'Madhapur',
      fullAddress: 'HITEC City Main Road, Opposite Cyber Towers, Madhapur, Hyderabad',
      pinCode: '500081',
      latitude: 17.4504,
      longitude: 78.3808,
      widthFt: 50,
      heightFt: 30,
      hoardingType: 'BUILDING_FACADE' as const,
      monthlyPrice: 310000,
      yearlyPrice: 3400000,
      lightingStatus: 'FRONT_LIT' as const,
      trafficVisibility: '1,65,000+ tech workforce & metro passengers',
      nearbyLandmarks: 'Cyber Towers, HITEC City Metro, Mindspace IT Park',
      advertisingPermissions: 'GHMC Hoarding License #TS-7741',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'AVAILABLE' as const,
      averageRating: 4.9,
      reviewCount: 5,
      isFeatured: true,
      image: '/images/hoardings/building-facade.jpg',
    },
    {
      hoardingCode: 'HS-MUM-006',
      ownerId: owner1.id,
      title: 'Marine Drive – Nariman Point Backlit Roadside Frame',
      description:
        'Boutique eye-level backlit avenue frame situated along South Mumbai luxury retail & corporate boulevard.',
      city: 'Mumbai',
      state: 'Maharashtra',
      locality: 'Nariman Point',
      fullAddress: 'Barrister Rajni Patel Marg, Nariman Point, Mumbai',
      pinCode: '400021',
      latitude: 18.9256,
      longitude: 72.8242,
      widthFt: 12,
      heightFt: 18,
      hoardingType: 'ROADSIDE' as const,
      monthlyPrice: 125000,
      yearlyPrice: 1350000,
      lightingStatus: 'BACK_LIT' as const,
      trafficVisibility: '75,000+ executive & pedestrian impressions daily',
      nearbyLandmarks: 'Oberoi Trident, Air India Building, Marine Drive Promenade',
      advertisingPermissions: 'MCGM Heritage Corridor Street Furniture Permit #MH-902',
      listingStatus: 'APPROVED' as const,
      availabilityStatus: 'AVAILABLE' as const,
      averageRating: 4.7,
      reviewCount: 2,
      isFeatured: false,
      image: '/images/hoardings/roadside-billboard.jpg',
    },
  ];

  const createdHoardings: { id: string; hoardingCode: string; ownerId: string }[] = [];
  for (const h of sampleHoardings) {
    const { image, ...data } = h;
    const record = await prisma.hoarding.upsert({
      where: { hoardingCode: h.hoardingCode },
      update: {},
      create: {
        ...data,
        isDemoData: true,
        images: {
          create: [{ url: image, caption: h.title, isPrimary: true, sortOrder: 0 }],
        },
      },
    });
    createdHoardings.push({ id: record.id, hoardingCode: record.hoardingCode, ownerId: record.ownerId });
  }

  // Create active contract expiring in ~28 days so expiry dashboard & 30d/7d triggers have live demo records
  const now = new Date();
  const start = new Date(now);
  start.setMonth(start.getMonth() - 11);
  const endSoon = new Date(now);
  endSoon.setDate(endSoon.getDate() + 28);

  const contract = await prisma.contract.upsert({
    where: { contractNumber: 'CNT-2026-0001' },
    update: {},
    create: {
      contractNumber: 'CNT-2026-0001',
      hoardingId: createdHoardings[0].id,
      ownerId: owner1.id,
      advertiserId: advertiser.id,
      clientCompanyName: 'Apex Retail & Consumer Brands Ltd.',
      contactPerson: 'Siddharth Mehta',
      email: 'marketing@apexretail.in',
      phone: '+91 98111 77889',
      startDate: start,
      endDate: endSoon,
      signedDate: start,
      monthlyRentalAmount: 285000,
      totalContractValue: 3420000,
      securityDeposit: 570000,
      paymentStatus: 'PAID',
      contractStatus: 'ACTIVE',
      notes: 'Annual flagship campaign on Western Express Highway.',
      isDemoData: true,
    },
  });

  await prisma.payment.createMany({
    data: [
      {
        contractId: contract.id,
        amountDue: 3420000,
        amountReceived: 3420000,
        paymentDate: start,
        paymentMethod: 'BANK_TRANSFER',
        transactionReference: 'UTR-HDFC-99881234',
        paymentStatus: 'PAID',
        notes: 'Full annual advance received via NEFT/RTGS.',
      },
    ],
    skipDuplicates: true,
  });

  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'SEED_DATABASE',
      entityType: 'System',
      entityId: 'global',
      metadata: { message: 'Development demo dataset seeded' },
    },
  });

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
