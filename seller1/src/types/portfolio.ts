export interface WorkSample {
  id: string;
  title: string;
  description: string;
  categories: string[];
  subcategories: string[];
  clientName?: string;
  completionDate?: string;
  projectUrl?: string;
  coverImage?: string;
  galleryImages?: string[];
  tags: string[];
  isFeatured: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Certification {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate?: string;
  expirationDate?: string | null;
  hasNoExpiration: boolean;
  credentialId?: string;
  credentialUrl?: string;
  certificateImage?: string;
  verificationStatus: 'verified' | 'pending' | 'unverified';
  createdAt?: string;
  updatedAt?: string;
}

export type EmploymentType =
  | 'Full-time'
  | 'Part-time'
  | 'Contract'
  | 'Freelance'
  | 'Self-employed'
  | 'Internship';

export interface Experience {
  id: string;
  title: string;
  company: string;
  employmentType: EmploymentType;
  location?: string;
  startDate?: string;
  endDate?: string | null;
  isCurrent: boolean;
  description: string;
  skills: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PortfolioData {
  workSamples: WorkSample[];
  certifications: Certification[];
  experiences: Experience[];
}

export interface PortfolioSummary {
  totalWorkSamples: number;
  featuredWorkSamples: number;
  totalCertifications: number;
  verifiedCertifications: number;
  totalExperiences: number;
  yearsOfExperience: number;
}

export type WorkSampleInput = Omit<WorkSample, 'id' | 'createdAt' | 'updatedAt'>;
export type CertificationInput = Omit<Certification, 'id' | 'createdAt' | 'updatedAt'>;
export type ExperienceInput = Omit<Experience, 'id' | 'createdAt' | 'updatedAt'>;
