import 'dotenv/config';
import mongoose from 'mongoose';

const SELLER_MONGO_URL = process.env.SELLER_MONGO_DATABASE_URL;
const SELLER_DB_NAME = process.env.SELLER_MONGO_DATABASE_NAME || 'opentrade_seller_db';

const shopsData = [
  {
    sellerId: 'seller_service_zenith',
    shopId: 'shop_service_zenith_01',
    spaceName: 'Zenith Cloud & Digital Engineering Agency',
    spaceType: 'services',
    categories: ['agency'],
    subcategories: ['web_development', 'cloud_services'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'Premier technology agency delivering enterprise microservices, automated CI/CD pipelines, AWS/GCP cloud migrations, and full-stack SaaS application development with guaranteed SLAs and SOC2 compliance.',
    establishedYear: 2018,
    businessEmail: 'enterprise@zenithdigital.agency',
    businessPhone: '+919876543212',
    customerSupportNumber: '+918049871234',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'Level 8, Zenith Innovation Tower',
      addressLine2: 'Prestige Tech Park, Marathahalli-Sarjapur Ring Road',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560103',
      country: 'India',
      fullAddress: 'Level 8, Zenith Innovation Tower, Prestige Tech Park, Marathahalli-Sarjapur Ring Road, Bengaluru, Karnataka 560103, India'
    },
    operatingHours: {
      monday: { open: '09:00', close: '19:00', closed: false },
      tuesday: { open: '09:00', close: '19:00', closed: false },
      wednesday: { open: '09:00', close: '19:00', closed: false },
      thursday: { open: '09:00', close: '19:00', closed: false },
      friday: { open: '09:00', close: '19:00', closed: false },
      saturday: { open: '10:00', close: '15:00', closed: false },
      sunday: { open: '10:00', close: '14:00', closed: true }
    },
    holidayMode: false,
    status: 'active'
  },
  {
    sellerId: 'seller_service_pulseheal',
    shopId: 'shop_service_pulseheal_01',
    spaceName: 'PulseHeal Advanced Sports Physio & Wellness',
    spaceType: 'services',
    categories: ['professional_service'],
    subcategories: ['healthcare', 'personal_services'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=80',
    ownerPhotoUrl: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80',
    shopImages: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80'
    ],
    shopDescription: 'State-of-the-art sports physiotherapy, biomechanical gait analysis, advanced dry needling, and clinical pilates clinic specializing in pain-free movement and post-injury athletic recovery.',
    establishedYear: 2016,
    businessEmail: 'care@pulsehealwellness.com',
    businessPhone: '+919876543213',
    customerSupportNumber: '+918025531122',
    locationType: 'both',
    storeAddress: {
      addressLine1: 'Suite 102, MediPark Healthcare Center',
      addressLine2: '80 Feet Road, Koramangala 4th Block',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560034',
      country: 'India',
      fullAddress: 'Suite 102, MediPark Healthcare Center, 80 Feet Road, Koramangala 4th Block, Bengaluru, Karnataka 560034, India'
    },
    operatingHours: {
      monday: { open: '08:30', close: '20:00', closed: false },
      tuesday: { open: '08:30', close: '20:00', closed: false },
      wednesday: { open: '08:30', close: '20:00', closed: false },
      thursday: { open: '08:30', close: '20:00', closed: false },
      friday: { open: '08:30', close: '20:00', closed: false },
      saturday: { open: '09:00', close: '18:00', closed: false },
      sunday: { open: '09:00', close: '14:00', closed: false }
    },
    holidayMode: false,
    status: 'active'
  }
];

const serviceProvidersData = [
  {
    provider_id: 'prov_zenith_01',
    seller_id: 'seller_service_zenith',
    spaceName: 'Zenith Cloud & Digital Engineering Agency',
    spaceType: 'services',
    categories: ['agency'],
    subcategories: ['web_development', 'cloud_services'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    shopDescription: 'Enterprise cloud transformation and specialized software engineering agency.',
    establishedYear: 2018,
    businessEmail: 'enterprise@zenithdigital.agency',
    businessPhone: '+919876543212',
    locationType: 'both',
    serviceCapacity: 10,
    operatingHours: {
      monday: { open: '09:00', close: '19:00', closed: false },
      tuesday: { open: '09:00', close: '19:00', closed: false },
      wednesday: { open: '09:00', close: '19:00', closed: false },
      thursday: { open: '09:00', close: '19:00', closed: false },
      friday: { open: '09:00', close: '19:00', closed: false },
      saturday: { open: '10:00', close: '15:00', closed: false },
      sunday: { open: '10:00', close: '14:00', closed: true }
    },
    holidayMode: false,
    status: 'active',
    is_deleted: false
  },
  {
    provider_id: 'prov_pulseheal_01',
    seller_id: 'seller_service_pulseheal',
    spaceName: 'PulseHeal Advanced Sports Physio & Wellness',
    spaceType: 'services',
    categories: ['professional_service'],
    subcategories: ['healthcare', 'personal_services'],
    shopLogoUrl: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80',
    coverBannerImageUrl: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1600&q=80',
    shopDescription: 'Specialized clinical physiotherapy and sports injury rehabilitation center.',
    establishedYear: 2016,
    businessEmail: 'care@pulsehealwellness.com',
    businessPhone: '+919876543213',
    locationType: 'both',
    serviceCapacity: 12,
    operatingHours: {
      monday: { open: '08:30', close: '20:00', closed: false },
      tuesday: { open: '08:30', close: '20:00', closed: false },
      wednesday: { open: '08:30', close: '20:00', closed: false },
      thursday: { open: '08:30', close: '20:00', closed: false },
      friday: { open: '08:30', close: '20:00', closed: false },
      saturday: { open: '09:00', close: '18:00', closed: false },
      sunday: { open: '09:00', close: '14:00', closed: false }
    },
    holidayMode: false,
    status: 'active',
    is_deleted: false
  }
];

const servicesData = [
  // Zenith Cloud Services
  {
    service_id: 'srv_zen_cloud_01',
    shopId: 'shop_service_zenith_01',
    serviceName: 'Enterprise Cloud Architecture & DevOps Automation',
    description: 'End-to-end cloud infrastructure modernization, multi-region Kubernetes cluster deployment, Terraform infrastructure-as-code, and automated GitOps continuous deployment pipelines.',
    category: 'agency',
    subcategory: 'cloud_services',
    price: 75000,
    location: 'Remote / On-site Hybrid (Bengaluru)',
    images: [
      'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      deliveryTimeline: '2 to 4 Weeks',
      supportedPlatforms: ['AWS', 'Google Cloud', 'Azure', 'Kubernetes'],
      slaGuarantee: '99.99% Uptime Architecture',
      complianceReady: 'SOC2, ISO27001, HIPAA'
    }
  },
  {
    service_id: 'srv_zen_web_02',
    shopId: 'shop_service_zenith_01',
    serviceName: 'Custom Full-Stack Web & SaaS Application Engineering',
    description: 'High-performance React/Next.js and Node.js microservices architecture with reactive event streaming, responsive UI/UX, database optimization, and high concurrency load testing.',
    category: 'agency',
    subcategory: 'web_development',
    price: 50000,
    location: 'Remote / Global',
    images: [
      'https://images.unsplash.com/photo-1581291518633-83b4ebd1d83e?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      techStack: ['Next.js', 'React', 'Node.js', 'PostgreSQL', 'MongoDB', 'Redis'],
      methodology: 'Agile 2-week Sprints with Daily Standups',
      sourceCodeOwnership: '100% Client IP transfer'
    }
  },
  {
    service_id: 'srv_zen_audit_03',
    shopId: 'shop_service_zenith_01',
    serviceName: 'Cloud Security, Cost & Performance Audit',
    description: 'Deep architectural inspection covering IAM access policies, network security groups, container vulnerabilities, FinOps cloud cost leakage, and database query latency bottlenecks.',
    category: 'agency',
    subcategory: 'cloud_services',
    price: 30000,
    location: 'Remote',
    images: [
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      deliverables: ['Executive Risk Assessment Report', 'FinOps Cost Reduction Blueprint', 'Remediation PRs']
    }
  },

  // PulseHeal Services
  {
    service_id: 'srv_ph_eval_01',
    shopId: 'shop_service_pulseheal_01',
    serviceName: 'Sports Injury Assessment & Biomechanical Motion Evaluation',
    description: 'Comprehensive 60-minute clinical examination including computerized 3D video gait analysis, joint range of motion goniometry, muscle strength deficit profiling, and a customized recovery plan.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 2500,
    location: 'Koramangala Clinic / In-Person',
    images: [
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      sessionDuration: '60 Minutes',
      practitioner: 'Dr. Ananya Sen (MPT Ortho)',
      modality: 'Biomechanical Analysis + Clinical Testing'
    }
  },
  {
    service_id: 'srv_ph_spine_02',
    shopId: 'shop_service_pulseheal_01',
    serviceName: 'Spine Alignment, Trigger Point Dry Needling & Manual Therapy',
    description: 'Targeted myofascial trigger point dry needling combined with manual spinal decompression mobilization to relieve chronic cervical spine stiffness, sciatica pain, and posture-induced migraines.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 1800,
    location: 'Koramangala Clinic',
    images: [
      'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      sessionDuration: '45 Minutes',
      practitioner: 'Certified Dry Needling Specialist (CDNP)',
      conditionsTreated: ['Cervical Spondylosis', 'Lumbar Sciatica', 'Upper Crossed Syndrome']
    }
  },
  {
    service_id: 'srv_ph_postop_03',
    shopId: 'shop_service_pulseheal_01',
    serviceName: 'Post-Operative ACL & Joint Mobility Rehabilitation Program',
    description: 'Structured evidence-based progressive rehabilitation program for post-surgical recovery (ACL reconstruction, meniscus repair, rotator cuff surgery) focusing on strength rebuilding and return-to-sport testing.',
    category: 'professional_service',
    subcategory: 'healthcare',
    price: 12000,
    location: 'Koramangala Clinic & Supervised Home Exercises',
    images: [
      'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80'
    ],
    status: 'active',
    attributes: {
      programDuration: '1 Month (8 In-clinic Sessions + Home App Tracking)',
      monitoring: 'Fortnightly Orthopedic Progress Reports'
    }
  }
];

const pricePoliciesData = [
  // Zenith Cloud
  {
    shopId: 'shop_service_zenith_01',
    serviceId: 'srv_zen_cloud_01',
    pricing: {
      currency: 'INR',
      listPrice: 90000,
      salePrice: 75000,
      taxRate: 18,
      advancePaymentPercent: 30,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 48,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 5000,
      rescheduleAllowed: true,
      rescheduleWindowHours: 24,
      refundPolicyText: 'Full refund if cancelled before kickoff discovery session. Prorated refund thereafter minus architectural deliverable costs.',
      termsAndConditions: 'All cloud credentials must be provisioned with least-privilege IAM roles. Non-disclosure agreements executed prior to code inspection.'
    },
    packages: [
      { packageName: 'Cloud Readiness Audit', description: 'Comprehensive inspection of existing servers and architecture roadmap', price: 35000, durationDays: 7, maxBookings: 5, isActive: true },
      { packageName: 'Standard Production Cloud Setup', description: 'Full VPC, Kubernetes cluster, CI/CD pipeline and monitoring setup', price: 75000, durationDays: 21, maxBookings: 3, isActive: true },
      { packageName: 'Enterprise Multi-Region Migration', description: 'Zero-downtime database migration and global multi-region active-active cluster', price: 150000, durationDays: 45, maxBookings: 2, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_service_zenith_01',
    serviceId: 'srv_zen_web_02',
    pricing: {
      currency: 'INR',
      listPrice: 65000,
      salePrice: 50000,
      taxRate: 18,
      advancePaymentPercent: 25,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 72,
      cancellationFeeType: 'percentage',
      cancellationFeeValue: 15,
      rescheduleAllowed: true,
      rescheduleWindowHours: 48,
      refundPolicyText: 'Refund available up to completion of Wireframing & Design phase.',
      termsAndConditions: 'Milestone sign-off requires approval within 3 business days of staging build delivery.'
    },
    packages: [
      { packageName: 'MVP Sprint Edition', description: 'Complete web application MVP designed and built in 3 weeks', price: 50000, durationDays: 21, maxBookings: 4, isActive: true },
      { packageName: 'Full-Scale Enterprise SaaS', description: 'Enterprise-grade SaaS with team billing, role-based ACL and analytics', price: 120000, durationDays: 60, maxBookings: 2, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_service_zenith_01',
    serviceId: 'srv_zen_audit_03',
    pricing: {
      currency: 'INR',
      listPrice: 38000,
      salePrice: 30000,
      taxRate: 18,
      advancePaymentPercent: 50,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 24,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 2000,
      rescheduleAllowed: true,
      rescheduleWindowHours: 12,
      refundPolicyText: 'Non-refundable once automated vulnerability scanning begins.',
      termsAndConditions: 'Client authorizes automated security scans during agreed maintenance windows.'
    },
    packages: [],
    status: 'active',
    updatedBy: 'system_seed'
  },

  // PulseHeal
  {
    shopId: 'shop_service_pulseheal_01',
    serviceId: 'srv_ph_eval_01',
    pricing: {
      currency: 'INR',
      listPrice: 3000,
      salePrice: 2500,
      taxRate: 0, // Healthcare exempt
      advancePaymentPercent: 20,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 12,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 300,
      rescheduleAllowed: true,
      rescheduleWindowHours: 4,
      refundPolicyText: 'Free cancellation up to 12 hours prior to clinical appointment time.',
      termsAndConditions: 'Please bring previous MRI/X-Ray scans and wear comfortable athletic clothing for biomechanical gait testing.'
    },
    packages: [
      { packageName: 'Single Comprehensive Evaluation', description: 'Full 60-minute assessment and home rehabilitation roadmap', price: 2500, durationDays: 1, maxBookings: 20, isActive: true },
      { packageName: '5-Session Accelerated Recovery Plan', description: 'Initial evaluation + 4 follow-up targeted therapy sessions', price: 11000, durationDays: 30, maxBookings: 10, isActive: true },
      { packageName: '10-Session Athletic Performance Rehab', description: 'Complete biomechanical transformation and sports return protocol', price: 20000, durationDays: 60, maxBookings: 5, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_service_pulseheal_01',
    serviceId: 'srv_ph_spine_02',
    pricing: {
      currency: 'INR',
      listPrice: 2200,
      salePrice: 1800,
      taxRate: 0,
      advancePaymentPercent: 0,
      billingCycle: 'one_time'
    },
    policies: {
      cancellationWindowHours: 6,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 200,
      rescheduleAllowed: true,
      rescheduleWindowHours: 2,
      refundPolicyText: 'Full refund for cancellations made 6+ hours before session.',
      termsAndConditions: 'Patient must inform therapist of any anticoagulant medications or pacemakers prior to needling.'
    },
    packages: [
      { packageName: '3-Session Acute Pain Package', description: '3 sessions within 10 days for rapid muscular spasm relief', price: 4800, durationDays: 14, maxBookings: 15, isActive: true },
      { packageName: '6-Session Postural Reset', description: '6 sessions of targeted spinal decompression and corrective manual therapy', price: 9000, durationDays: 30, maxBookings: 10, isActive: true }
    ],
    status: 'active',
    updatedBy: 'system_seed'
  },
  {
    shopId: 'shop_service_pulseheal_01',
    serviceId: 'srv_ph_postop_03',
    pricing: {
      currency: 'INR',
      listPrice: 15000,
      salePrice: 12000,
      taxRate: 0,
      advancePaymentPercent: 25,
      billingCycle: 'monthly'
    },
    policies: {
      cancellationWindowHours: 24,
      cancellationFeeType: 'flat',
      cancellationFeeValue: 1000,
      rescheduleAllowed: true,
      rescheduleWindowHours: 6,
      refundPolicyText: 'Prorated refund for unattended sessions if surgeon advises discontinuation.',
      termsAndConditions: 'Requires surgical discharge summary and surgeon clearance note prior to initiation.'
    },
    packages: [],
    status: 'active',
    updatedBy: 'system_seed'
  }
];

const servicePackagesData = [
  { package_id: 'pkg_zen_01', service_id: 'srv_zen_cloud_01', packageName: 'Cloud Readiness Audit', description: 'Comprehensive inspection of existing servers and architecture roadmap', discountPercentage: 15, status: 'active', is_deleted: false },
  { package_id: 'pkg_zen_02', service_id: 'srv_zen_cloud_01', packageName: 'Standard Production Cloud Setup', description: 'Full VPC, Kubernetes cluster, CI/CD pipeline and monitoring setup', discountPercentage: 20, status: 'active', is_deleted: false },
  { package_id: 'pkg_ph_01', service_id: 'srv_ph_eval_01', packageName: '5-Session Accelerated Recovery Plan', description: 'Initial evaluation + 4 follow-up targeted therapy sessions', discountPercentage: 12, status: 'active', is_deleted: false },
  { package_id: 'pkg_ph_02', service_id: 'srv_ph_eval_01', packageName: '10-Session Athletic Performance Rehab', description: 'Complete biomechanical transformation and sports return protocol', discountPercentage: 20, status: 'active', is_deleted: false }
];

const serviceAddonsData = [
  { addon_id: 'add_zen_01', service_id: 'srv_zen_cloud_01', addonName: '24/7 Priority SLA & Incident Support', description: 'Dedicated on-call P1 escalation with 15-minute response SLA', price: 15000, durationMinutes: 60, status: 'active', is_deleted: false },
  { addon_id: 'add_ph_01', service_id: 'srv_ph_eval_01', addonName: 'Therapeutic Ultrasound & Cryo-compression', description: '20 minutes deep thermal ultrasound for acute inflammation reduction', price: 500, durationMinutes: 20, status: 'active', is_deleted: false },
  { addon_id: 'add_ph_02', service_id: 'srv_ph_eval_01', addonName: 'Targeted Kinesiology Taping', description: 'Medical grade functional support taping for competition or travel', price: 400, durationMinutes: 15, status: 'active', is_deleted: false }
];

const portfoliosData = [
  {
    sellerId: 'seller_service_zenith',
    workSamples: [
      {
        id: 'ws_zen_01',
        title: 'FinTech Banking Gateway Migration to AWS EKS',
        description: 'Architected high-throughput microservices handling 25,000 requests/second with 99.999% availability during festive peak volumes.',
        category: 'Cloud Engineering',
        clientName: 'NeoPay Payments Corp',
        completionDate: '2025-11-15',
        projectUrl: 'https://neopay.example.com',
        coverImage: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
        tags: ['AWS EKS', 'Kubernetes', 'Terraform', 'Kafka', 'PostgreSQL'],
        isFeatured: true
      },
      {
        id: 'ws_zen_02',
        title: 'Global Healthcare Telemedicine Platform',
        description: 'Built HIPAA-compliant real-time video consultation engine, automated patient EHR vault, and doctor scheduling system.',
        category: 'Web & SaaS Development',
        clientName: 'MedGlobal Connect',
        completionDate: '2025-08-20',
        projectUrl: 'https://medglobal.example.com',
        coverImage: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80',
        tags: ['Next.js', 'WebRTC', 'Node.js', 'MongoDB', 'Docker'],
        isFeatured: true
      }
    ],
    certifications: [
      {
        id: 'cert_zen_01',
        name: 'AWS Certified Solutions Architect - Professional',
        issuingOrganization: 'Amazon Web Services (AWS)',
        issueDate: '2023-05-10',
        expirationDate: '2026-05-10',
        hasNoExpiration: false,
        credentialId: 'AWS-PSA-7798124',
        credentialUrl: 'https://aws.amazon.com/verification',
        verificationStatus: 'verified'
      },
      {
        id: 'cert_zen_02',
        name: 'Certified Kubernetes Administrator (CKA)',
        issuingOrganization: 'Cloud Native Computing Foundation (CNCF)',
        issueDate: '2022-09-14',
        hasNoExpiration: true,
        credentialId: 'CKA-8849102',
        verificationStatus: 'verified'
      }
    ],
    experiences: [
      {
        id: 'exp_zen_01',
        title: 'Managing Director & Principal Cloud Architect',
        company: 'Zenith Digital Engineering Solutions Pvt Ltd',
        employmentType: 'Full-time',
        location: 'Bengaluru, India',
        startDate: '2018-04-01',
        isCurrent: true,
        description: 'Leading a 45+ engineer organization delivering cloud consulting, enterprise microservices, and AI-assisted DevOps workflows.',
        skills: ['Cloud Architecture', 'DevOps', 'Distributed Systems', 'Enterprise Strategy']
      }
    ]
  },
  {
    sellerId: 'seller_service_pulseheal',
    workSamples: [
      {
        id: 'ws_ph_01',
        title: 'Marathon Runner Bilateral Achilles Tendinopathy Rehabilitation',
        description: '12-week eccentric loading and gait remodeling program enabling a national marathoner to return to competition podium finish.',
        category: 'Sports Rehabilitation',
        clientName: 'Bengaluru Running Club Athlete',
        completionDate: '2025-10-30',
        projectUrl: '',
        coverImage: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
        tags: ['Achilles Tendon', 'Gait Analysis', 'Dry Needling', 'Eccentric Loading'],
        isFeatured: true
      },
      {
        id: 'ws_ph_02',
        title: 'Corporate Lumbar Ergonomic Correction & Pain Relief Program',
        description: 'Designed posture-restoration intervention and clinical manual decompression for 250+ tech professionals with desk-bound lumbar strain.',
        category: 'Ergonomic Wellness',
        clientName: 'TechPark Health Initiative',
        completionDate: '2025-06-18',
        projectUrl: '',
        coverImage: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=800&q=80',
        tags: ['Spinal Ergonomics', 'Postural Restoration', 'Lumbar Decompression'],
        isFeatured: true
      }
    ],
    certifications: [
      {
        id: 'cert_ph_01',
        name: 'Master of Physiotherapy (MPT - Orthopedics)',
        issuingOrganization: 'Manipal Academy of Higher Education (MAHE)',
        issueDate: '2014-06-25',
        hasNoExpiration: true,
        credentialId: 'MAHE-MPT-44120',
        verificationStatus: 'verified'
      },
      {
        id: 'cert_ph_02',
        name: 'Certified Dry Needling Practitioner (CDNP)',
        issuingOrganization: 'Club Physio International (UK / South Africa)',
        issueDate: '2016-03-12',
        hasNoExpiration: true,
        credentialId: 'CDNP-GLOBAL-9981',
        verificationStatus: 'verified'
      }
    ],
    experiences: [
      {
        id: 'exp_ph_01',
        title: 'Founder & Consultant Sports Physiotherapist',
        company: 'PulseHeal Advanced Sports Physio & Wellness',
        employmentType: 'Full-time',
        location: 'Koramangala, Bengaluru, India',
        startDate: '2016-08-01',
        isCurrent: true,
        description: 'Directing outpatient sports physio clinical care, post-surgical orthopedic protocols, and athletic biomechanics evaluation.',
        skills: ['Orthopedic Manual Therapy', 'Dry Needling', 'Gait Analysis', 'Post-Op Rehab']
      }
    ]
  }
];

async function seedServicesMongo() {
  console.log(`Connecting to MongoDB at: ${SELLER_DB_NAME}...`);
  await mongoose.connect(SELLER_MONGO_URL, {
    dbName: SELLER_DB_NAME,
    serverSelectionTimeoutMS: 15000
  });

  const db = mongoose.connection.db;
  console.log('MongoDB connected successfully. Seeding service provider collections...\n');

  // 1. Seed Shops
  console.log('--- 1. Seeding Shops (`shops`) ---');
  for (const shop of shopsData) {
    await db.collection('shops').updateOne(
      { sellerId: shop.sellerId },
      { $set: { ...shop, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Shop "${shop.spaceName}" (${shop.shopId}) - Upserted`);
  }

  // 2. Seed Service Providers
  console.log('\n--- 2. Seeding Service Providers (`service_providers`) ---');
  for (const sp of serviceProvidersData) {
    await db.collection('service_providers').updateOne(
      { provider_id: sp.provider_id },
      { $set: { ...sp, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Provider "${sp.spaceName}" (${sp.provider_id}) - Upserted`);
  }

  // 3. Seed Services
  console.log('\n--- 3. Seeding Services (`services`) ---');
  for (const srv of servicesData) {
    await db.collection('services').updateOne(
      { service_id: srv.service_id },
      { $set: { ...srv, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Service "${srv.serviceName}" (${srv.service_id}) - Upserted`);
  }

  // 4. Seed Price Policies Management
  console.log('\n--- 4. Seeding Price Policies (`price_policies_management`) ---');
  for (const pp of pricePoliciesData) {
    await db.collection('price_policies_management').updateOne(
      { shopId: pp.shopId, serviceId: pp.serviceId },
      { $set: { ...pp, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Price Policies for ${pp.serviceId} (Sale: ₹${pp.pricing.salePrice}, Advance: ${pp.pricing.advancePaymentPercent}%) - Upserted`);
  }

  // 5. Seed Service Packages
  console.log('\n--- 5. Seeding Service Packages (`service_packages`) ---');
  for (const pkg of servicePackagesData) {
    await db.collection('service_packages').updateOne(
      { package_id: pkg.package_id },
      { $set: { ...pkg, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Package "${pkg.packageName}" for service ${pkg.service_id} - Upserted`);
  }

  // 6. Seed Service Add-ons
  console.log('\n--- 6. Seeding Service Add-ons (`service_addons`) ---');
  for (const add of serviceAddonsData) {
    await db.collection('service_addons').updateOne(
      { addon_id: add.addon_id },
      { $set: { ...add, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Add-on "${add.addonName}" for service ${add.service_id} - Upserted`);
  }

  // 7. Seed Portfolios
  console.log('\n--- 7. Seeding Portfolios (`seller_portfolios`) ---');
  for (const port of portfoliosData) {
    await db.collection('seller_portfolios').updateOne(
      { sellerId: port.sellerId },
      { $set: { ...port, updatedAt: new Date() }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true }
    );
    console.log(`  ✓ Portfolio for seller "${port.sellerId}" (${port.workSamples.length} works, ${port.certifications.length} certs) - Upserted`);
  }

  console.log('\n=============================================');
  console.log('MongoDB Services Seeding Completed Successfully!');
  console.log('=============================================');
  await mongoose.disconnect();
}

seedServicesMongo().catch(err => {
  console.error('MongoDB Services Seeding Failed:', err);
  process.exit(1);
});
