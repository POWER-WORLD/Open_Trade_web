import type { LucideIcon } from 'lucide-react';
import {
  CalendarCheck,
  Package,
  Truck,
  Wrench,
} from 'lucide-react';
import type {
  ApplicationStatus,
  WorkforceRole,
} from '@/services/workforceService';
import type { DocumentSlotConfig } from '@/components/workforce/WorkforceOnboardingUtils';

export interface LifecycleStageDef {
  id: string;
  label: string;
  aliases: string[];
}

export interface WorkforceRoleConfig {
  role: WorkforceRole;
  domainTitle: string;
  singularTitle: string;
  pluralTitle: string;
  workerIdLabel: string;
  assignmentNoun: string;
  assignmentSourceLabel: string;
  assignmentSourceRoute: string;
  icon: LucideIcon;
  assignmentIcon: LucideIcon;
  routes: {
    applications: string;
    directory: string;
    assignments: string;
    analytics: string;
  };
  theme: {
    accentBadge: string;
    accentPill: string;
    iconGradient: string;
    iconBox: string;
    primaryButton: string;
    activeTab: string;
    focusRing: string;
    hoverBorder: string;
    hoverText: string;
    progressGradient: string;
    chartColor: string;
  };
  applicationsCopy: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyDescription: string;
    manualOnboardTitle: string;
    manualOnboardDescription: string;
  };
  directoryCopy: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyDescription: string;
    verifiedFooterLabel: string;
  };
  assignmentsCopy: {
    title: string;
    description: string;
    assignCtaLabel: string;
    emptyTitle: string;
    emptyDescription: string;
  };
  analyticsCopy: {
    title: string;
    description: string;
    emptyTitle: string;
    emptyDescription: string;
  };
  documentSlots: DocumentSlotConfig[];
  lifecycleStages: LifecycleStageDef[];
  assignmentFilterOptions: { value: string; label: string }[];
}

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; shortLabel: string; badgeClass: string; hoverBorder: string }
> = {
  pending: {
    label: 'Pending Review',
    shortLabel: 'Pending',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    hoverBorder: 'hover:border-amber-400',
  },
  under_review: {
    label: 'Under Review',
    shortLabel: 'Under Review',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    hoverBorder: 'hover:border-sky-400',
  },
  resubmission_required: {
    label: 'Resubmission Requested',
    shortLabel: 'Resubmit',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
    hoverBorder: 'hover:border-purple-400',
  },
  approved: {
    label: 'Approved & Active',
    shortLabel: 'Approved',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    hoverBorder: 'hover:border-emerald-400',
  },
  rejected: {
    label: 'Rejected',
    shortLabel: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    hoverBorder: 'hover:border-rose-400',
  },
};

export const WORKFORCE_ROLE_CONFIG: Record<WorkforceRole, WorkforceRoleConfig> = {
  'delivery-agent': {
    role: 'delivery-agent',
    domainTitle: 'Delivery Fleet',
    singularTitle: 'Delivery Agent',
    pluralTitle: 'Delivery Agents',
    workerIdLabel: 'Agent ID',
    assignmentNoun: 'Delivery Dispatch',
    assignmentSourceLabel: 'View Shop Orders',
    assignmentSourceRoute: '/seller/orders',
    icon: Truck,
    assignmentIcon: Package,
    routes: {
      applications: '/seller/fleet/applications',
      directory: '/seller/fleet/agents',
      assignments: '/seller/fleet/assignments',
      analytics: '/seller/fleet/analytics',
    },
    theme: {
      accentBadge: 'bg-amber-50 text-amber-800 border-amber-200',
      accentPill: 'bg-amber-100 text-amber-900',
      iconGradient: 'from-amber-500 to-orange-600',
      iconBox: 'bg-amber-50 text-amber-700',
      primaryButton: 'bg-slate-900 hover:bg-slate-800 text-white',
      activeTab: 'bg-slate-900 text-white shadow-sm',
      focusRing: 'focus:ring-amber-500',
      hoverBorder: 'hover:border-amber-300',
      hoverText: 'group-hover:text-amber-700',
      progressGradient: 'from-amber-500 to-orange-600',
      chartColor: '#d97706',
    },
    applicationsCopy: {
      title: 'Delivery Fleet Applications',
      description:
        'Audit dossiers, verify vehicle & identity documents, and issue single-use onboarding credentials for delivery partners.',
      emptyTitle: 'No delivery applications in this queue',
      emptyDescription:
        'No delivery agent applications match your active tab or search criteria.',
      manualOnboardTitle: 'Manual Delivery Agent Onboarding',
      manualOnboardDescription:
        'Register a delivery partner candidate directly into the verification queue.',
    },
    directoryCopy: {
      title: 'Active Delivery Fleet',
      description:
        'Monitor verified delivery agents, live availability, assigned zones, and portal credential security.',
      emptyTitle: 'No delivery agents found',
      emptyDescription:
        'Approve a delivery applicant or adjust your directory filters to view active fleet members.',
      verifiedFooterLabel: 'Verified Platform Delivery Partner',
    },
    assignmentsCopy: {
      title: 'Delivery Order Assignments',
      description:
        'Assign verified orders to active delivery agents and monitor real-time dispatch stages through Buyer OTP completion.',
      assignCtaLabel: 'Assign Delivery Agent',
      emptyTitle: 'No delivery assignments found',
      emptyDescription:
        'Dispatch an order to an active delivery agent or adjust your stage filters.',
    },
    analyticsCopy: {
      title: 'Delivery Fleet Analytics',
      description:
        'Fleet utilization, fulfillment SLA, Buyer OTP verification metrics, and dispatch performance telemetry.',
      emptyTitle: 'No delivery fleet telemetry yet',
      emptyDescription:
        'Metrics will populate once delivery agents are active and fulfilling order assignments.',
    },
    documentSlots: [
      { type: 'profile_photo', label: 'Profile Photo' },
      { type: 'government_id', label: 'Government ID' },
      { type: 'driving_license', label: 'Driving License' },
    ],
    lifecycleStages: [
      { id: 'assigned', label: 'Assigned', aliases: ['assigned', 'pending'] },
      { id: 'accepted', label: 'Accepted', aliases: ['accepted'] },
      { id: 'picked_up', label: 'Picked Up', aliases: ['picked_up'] },
      { id: 'out_for_delivery', label: 'Out for Delivery', aliases: ['out_for_delivery', 'in_transit', 'shipped'] },
      { id: 'reached_location', label: 'Arrived', aliases: ['reached_location', 'arrived'] },
      { id: 'delivered', label: 'OTP Verified', aliases: ['delivered', 'completed'] },
    ],
    assignmentFilterOptions: [
      { value: '', label: 'All Stages' },
      { value: 'assigned', label: 'Assigned' },
      { value: 'accepted', label: 'Accepted' },
      { value: 'picked_up', label: 'Picked Up' },
      { value: 'out_for_delivery', label: 'Out for Delivery' },
      { value: 'reached_location', label: 'Arrived (Awaiting OTP)' },
      { value: 'delivered', label: 'Delivered (OTP Verified)' },
      { value: 'failed', label: 'Failed' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
  },
  'service-executor': {
    role: 'service-executor',
    domainTitle: 'Service Workforce',
    singularTitle: 'Service Executor',
    pluralTitle: 'Service Executors',
    workerIdLabel: 'Executor ID',
    assignmentNoun: 'Service Allocation',
    assignmentSourceLabel: 'View Service Bookings',
    assignmentSourceRoute: '/seller/bookings',
    icon: Wrench,
    assignmentIcon: CalendarCheck,
    routes: {
      applications: '/seller/workforce/applications',
      directory: '/seller/workforce/executors',
      assignments: '/seller/workforce/assignments',
      analytics: '/seller/workforce/analytics',
    },
    theme: {
      accentBadge: 'bg-teal-50 text-teal-800 border-teal-200',
      accentPill: 'bg-teal-100 text-teal-900',
      iconGradient: 'from-teal-600 to-emerald-600',
      iconBox: 'bg-teal-50 text-teal-700',
      primaryButton: 'bg-teal-700 hover:bg-teal-800 text-white',
      activeTab: 'bg-slate-900 text-white shadow-sm',
      focusRing: 'focus:ring-teal-500',
      hoverBorder: 'hover:border-teal-300',
      hoverText: 'group-hover:text-teal-700',
      progressGradient: 'from-teal-500 to-emerald-600',
      chartColor: '#0d9488',
    },
    applicationsCopy: {
      title: 'Service Workforce Applications',
      description:
        'Inspect trade certifications, run compliance checks, and issue single-use onboarding credentials for technicians.',
      emptyTitle: 'No service applications in this queue',
      emptyDescription:
        'No service executor applications match your active tab or search criteria.',
      manualOnboardTitle: 'Manual Service Executor Onboarding',
      manualOnboardDescription:
        'Register a technician or service specialist directly into the verification queue.',
    },
    directoryCopy: {
      title: 'Active Service Workforce',
      description:
        'Coordinate verified service executors, trade specialties, live availability, and portal credential security.',
      emptyTitle: 'No service executors found',
      emptyDescription:
        'Approve a technician applicant or adjust your directory filters to view active executors.',
      verifiedFooterLabel: 'Verified Platform Service Provider',
    },
    assignmentsCopy: {
      title: 'Service Booking Assignments',
      description:
        'Allocate service bookings to verified executors and track execution stages through Buyer OTP completion.',
      assignCtaLabel: 'Assign Service Executor',
      emptyTitle: 'No service assignments found',
      emptyDescription:
        'Allocate a service booking to an active executor or adjust your stage filters.',
    },
    analyticsCopy: {
      title: 'Service Workforce Analytics',
      description:
        'Technician utilization, job completion SLA, Buyer OTP verification metrics, and CSAT telemetry.',
      emptyTitle: 'No service workforce telemetry yet',
      emptyDescription:
        'Metrics will populate once service executors are active and fulfilling booking assignments.',
    },
    documentSlots: [
      { type: 'profile_photo', label: 'Profile Photo' },
      { type: 'government_id', label: 'Government ID' },
      { type: 'certification', label: 'Trade Certification / License' },
    ],
    lifecycleStages: [
      { id: 'assigned', label: 'Assigned', aliases: ['assigned', 'pending'] },
      { id: 'accepted', label: 'Accepted', aliases: ['accepted'] },
      { id: 'on_the_way', label: 'En Route', aliases: ['on_the_way', 'en_route', 'reached_location'] },
      { id: 'in_progress', label: 'In Progress', aliases: ['in_progress', 'service_started'] },
      { id: 'ready_for_completion', label: 'Ready for OTP', aliases: ['ready_for_completion'] },
      { id: 'completed', label: 'OTP Verified', aliases: ['completed'] },
    ],
    assignmentFilterOptions: [
      { value: '', label: 'All Stages' },
      { value: 'assigned', label: 'Assigned' },
      { value: 'accepted', label: 'Accepted' },
      { value: 'on_the_way', label: 'En Route' },
      { value: 'in_progress', label: 'In Progress' },
      { value: 'ready_for_completion', label: 'Ready for OTP' },
      { value: 'completed', label: 'Completed (OTP Verified)' },
      { value: 'failed', label: 'Failed' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
  },
};

export function resolveLifecycleStageIndex(
  role: WorkforceRole,
  status: string
): number {
  const stages = WORKFORCE_ROLE_CONFIG[role].lifecycleStages;
  const normalized = status.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const idx = stages.findIndex(
    (stage) => stage.id === normalized || stage.aliases.includes(normalized)
  );
  return idx >= 0 ? idx : 0;
}
