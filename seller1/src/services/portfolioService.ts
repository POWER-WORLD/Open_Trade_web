import { apiRequest } from './apiClient';
import {
  PortfolioData,
  PortfolioSummary,
  WorkSample,
  WorkSampleInput,
  Certification,
  CertificationInput,
  Experience,
  ExperienceInput
} from '@/types/portfolio';

const LOCAL_STORAGE_KEY = 'seller1_portfolio_data';

const INITIAL_MOCK_PORTFOLIO: PortfolioData = {
  workSamples: [
    {
      id: 'sample_1',
      title: 'Enterprise ERP Modernization & Migration',
      description: 'Led full-stack architecture overhaul migrating legacy monolith to microservices on AWS.',
      category: 'Software Engineering',
      clientName: 'Global Logistics Corp',
      completionDate: '2025-11-15',
      projectUrl: 'https://example.com/case-study/erp',
      coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      galleryImages: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80'],
      tags: ['React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
      isFeatured: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'sample_2',
      title: 'E-Commerce Marketplace Design & Mobile App',
      description: 'UI/UX Design system and React Native mobile application for multi-vendor retail store.',
      category: 'UI/UX & Mobile App',
      clientName: 'Nova Retail Inc',
      completionDate: '2025-08-20',
      projectUrl: 'https://example.com/case-study/ecommerce',
      coverImage: 'https://images.unsplash.com/photo-1522542550221-31fd19575a2d?auto=format&fit=crop&w=800&q=80',
      galleryImages: [],
      tags: ['Figma', 'React Native', 'TailwindCSS', 'Redux'],
      isFeatured: true,
      createdAt: new Date().toISOString()
    },
    {
      id: 'sample_3',
      title: 'Financial Planning & Wealth Audit System',
      description: 'Custom financial modeling platform for high-net-worth portfolio management.',
      category: 'Financial Advisory',
      clientName: 'Apex Capital',
      completionDate: '2024-12-10',
      projectUrl: 'https://example.com/case-study/wealth',
      coverImage: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      galleryImages: [],
      tags: ['Financial Analysis', 'Python', 'Risk Management'],
      isFeatured: false,
      createdAt: new Date().toISOString()
    }
  ],
  certifications: [
    {
      id: 'cert_1',
      name: 'AWS Certified Solutions Architect – Professional',
      issuingOrganization: 'Amazon Web Services',
      issueDate: '2024-03',
      expirationDate: '2027-03',
      hasNoExpiration: false,
      credentialId: 'AWS-PSA-882910',
      credentialUrl: 'https://aws.amazon.com/verification',
      certificateImage: 'https://images.unsplash.com/photo-1589330694653-ded6df03f754?auto=format&fit=crop&w=800&q=80',
      verificationStatus: 'verified',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cert_2',
      name: 'Certified Information Systems Security Professional (CISSP)',
      issuingOrganization: '(ISC)²',
      issueDate: '2023-06',
      expirationDate: '2026-06',
      hasNoExpiration: false,
      credentialId: 'ISC2-99381',
      credentialUrl: 'https://www.isc2.org/verification',
      certificateImage: '',
      verificationStatus: 'verified',
      createdAt: new Date().toISOString()
    },
    {
      id: 'cert_3',
      name: 'Certified ScrumMaster (CSM)',
      issuingOrganization: 'Scrum Alliance',
      issueDate: '2022-01',
      expirationDate: null,
      hasNoExpiration: true,
      credentialId: 'CSM-77124',
      credentialUrl: '',
      certificateImage: '',
      verificationStatus: 'verified',
      createdAt: new Date().toISOString()
    }
  ],
  experiences: [
    {
      id: 'exp_1',
      title: 'Principal Solutions Architect & Consultant',
      company: 'Apex Tech Solutions',
      employmentType: 'Full-time',
      location: 'New York, NY (Hybrid)',
      startDate: '2022-04',
      endDate: null,
      isCurrent: true,
      description: 'Lead technical design and digital transformation initiatives for enterprise clients.',
      skills: ['System Architecture', 'Cloud Infrastructure', 'Team Leadership', 'Microservices'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'exp_2',
      title: 'Senior Software Engineer & Tech Lead',
      company: 'NexGen Digital',
      employmentType: 'Full-time',
      location: 'San Francisco, CA',
      startDate: '2019-02',
      endDate: '2022-03',
      isCurrent: false,
      description: 'Architected and built real-time analytics engine processing 50M daily events.',
      skills: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis'],
      createdAt: new Date().toISOString()
    },
    {
      id: 'exp_3',
      title: 'Full Stack Developer',
      company: 'Creative Labs',
      employmentType: 'Contract',
      location: 'Remote',
      startDate: '2016-08',
      endDate: '2019-01',
      isCurrent: false,
      description: 'Developed scalable web and mobile applications for fintech and healthcare clients.',
      skills: ['JavaScript', 'Python', 'MongoDB', 'REST APIs'],
      createdAt: new Date().toISOString()
    }
  ]
};

const getLocalPortfolio = (): PortfolioData => {
  if (typeof window === 'undefined') return INITIAL_MOCK_PORTFOLIO;
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        workSamples: Array.isArray(parsed.workSamples) ? parsed.workSamples : [],
        certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
        experiences: Array.isArray(parsed.experiences) ? parsed.experiences : []
      };
    }
  } catch (e) {
    console.error('Failed to parse portfolio from localStorage:', e);
  }
  saveLocalPortfolio(INITIAL_MOCK_PORTFOLIO);
  return INITIAL_MOCK_PORTFOLIO;
};

const saveLocalPortfolio = (data: PortfolioData): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Failed to save portfolio to localStorage:', e);
  }
};

export const computePortfolioSummary = (portfolio: PortfolioData): PortfolioSummary => {
  const years = portfolio.experiences.reduce((total, exp) => {
    if (!exp.startDate) return total;
    const startYear = parseInt(exp.startDate.split('-')[0]) || 2020;
    const endYear = exp.isCurrent || !exp.endDate ? new Date().getFullYear() : parseInt(exp.endDate.split('-')[0]) || new Date().getFullYear();
    const diff = Math.max(1, endYear - startYear);
    return total + diff;
  }, 0);

  return {
    totalWorkSamples: portfolio.workSamples.length,
    featuredWorkSamples: portfolio.workSamples.filter((s) => s.isFeatured).length,
    totalCertifications: portfolio.certifications.length,
    verifiedCertifications: portfolio.certifications.filter((c) => c.verificationStatus === 'verified').length,
    totalExperiences: portfolio.experiences.length,
    yearsOfExperience: Math.max(years, 1)
  };
};

export const getPortfolioData = async (token?: string): Promise<PortfolioData> => {
  if (token) {
    try {
      const response = await apiRequest('/api/portfolio', { token });
      if (response?.data) {
        const remoteData: PortfolioData = {
          workSamples: response.data.workSamples || [],
          certifications: response.data.certifications || [],
          experiences: response.data.experiences || []
        };
        saveLocalPortfolio(remoteData);
        return remoteData;
      }
    } catch (e) {
      console.warn('API fetch portfolio failed, falling back to local storage:', e);
    }
  }
  return getLocalPortfolio();
};

// Work Samples Actions
export const saveWorkSample = async (
  input: WorkSampleInput & { id?: string },
  token?: string
): Promise<WorkSample> => {
  const isEdit = Boolean(input.id);
  const sampleId = input.id || `sample_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const sample: WorkSample = {
    ...input,
    id: sampleId,
    tags: Array.isArray(input.tags) ? input.tags : [],
    galleryImages: Array.isArray(input.galleryImages) ? input.galleryImages : [],
    createdAt: (input as any).createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (token) {
    try {
      const endpoint = isEdit ? `/api/portfolio/samples/${input.id}` : '/api/portfolio/samples';
      const method = isEdit ? 'PUT' : 'POST';
      const response = await apiRequest(endpoint, { method, token, body: input });
      if (response?.data) {
        // refresh local state copy
        const current = getLocalPortfolio();
        const updatedSamples = isEdit
          ? current.workSamples.map((s) => (s.id === sampleId ? response.data : s))
          : [response.data, ...current.workSamples];
        saveLocalPortfolio({ ...current, workSamples: updatedSamples });
        return response.data;
      }
    } catch (e) {
      console.warn('API save work sample failed, persisting locally:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedSamples = isEdit
    ? current.workSamples.map((s) => (s.id === sampleId ? sample : s))
    : [sample, ...current.workSamples];
  saveLocalPortfolio({ ...current, workSamples: updatedSamples });
  return sample;
};

export const deleteWorkSample = async (id: string, token?: string): Promise<boolean> => {
  if (token) {
    try {
      await apiRequest(`/api/portfolio/samples/${id}`, { method: 'DELETE', token });
    } catch (e) {
      console.warn('API delete work sample failed, updating local state:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedSamples = current.workSamples.filter((s) => s.id !== id);
  saveLocalPortfolio({ ...current, workSamples: updatedSamples });
  return true;
};

// Certifications Actions
export const saveCertification = async (
  input: CertificationInput & { id?: string },
  token?: string
): Promise<Certification> => {
  const isEdit = Boolean(input.id);
  const certId = input.id || `cert_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const cert: Certification = {
    ...input,
    id: certId,
    verificationStatus: input.verificationStatus || 'verified',
    createdAt: (input as any).createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (token) {
    try {
      const endpoint = isEdit ? `/api/portfolio/certifications/${input.id}` : '/api/portfolio/certifications';
      const method = isEdit ? 'PUT' : 'POST';
      const response = await apiRequest(endpoint, { method, token, body: input });
      if (response?.data) {
        const current = getLocalPortfolio();
        const updatedCertifications = isEdit
          ? current.certifications.map((c) => (c.id === certId ? response.data : c))
          : [response.data, ...current.certifications];
        saveLocalPortfolio({ ...current, certifications: updatedCertifications });
        return response.data;
      }
    } catch (e) {
      console.warn('API save certification failed, persisting locally:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedCertifications = isEdit
    ? current.certifications.map((c) => (c.id === certId ? cert : c))
    : [cert, ...current.certifications];
  saveLocalPortfolio({ ...current, certifications: updatedCertifications });
  return cert;
};

export const deleteCertification = async (id: string, token?: string): Promise<boolean> => {
  if (token) {
    try {
      await apiRequest(`/api/portfolio/certifications/${id}`, { method: 'DELETE', token });
    } catch (e) {
      console.warn('API delete certification failed, updating local state:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedCertifications = current.certifications.filter((c) => c.id !== id);
  saveLocalPortfolio({ ...current, certifications: updatedCertifications });
  return true;
};

// Experience Actions
export const saveExperience = async (
  input: ExperienceInput & { id?: string },
  token?: string
): Promise<Experience> => {
  const isEdit = Boolean(input.id);
  const expId = input.id || `exp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const exp: Experience = {
    ...input,
    id: expId,
    skills: Array.isArray(input.skills) ? input.skills : [],
    createdAt: (input as any).createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (token) {
    try {
      const endpoint = isEdit ? `/api/portfolio/experience/${input.id}` : '/api/portfolio/experience';
      const method = isEdit ? 'PUT' : 'POST';
      const response = await apiRequest(endpoint, { method, token, body: input });
      if (response?.data) {
        const current = getLocalPortfolio();
        const updatedExperiences = isEdit
          ? current.experiences.map((e) => (e.id === expId ? response.data : e))
          : [response.data, ...current.experiences];
        saveLocalPortfolio({ ...current, experiences: updatedExperiences });
        return response.data;
      }
    } catch (e) {
      console.warn('API save experience failed, persisting locally:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedExperiences = isEdit
    ? current.experiences.map((e) => (e.id === expId ? exp : e))
    : [exp, ...current.experiences];
  saveLocalPortfolio({ ...current, experiences: updatedExperiences });
  return exp;
};

export const deleteExperience = async (id: string, token?: string): Promise<boolean> => {
  if (token) {
    try {
      await apiRequest(`/api/portfolio/experience/${id}`, { method: 'DELETE', token });
    } catch (e) {
      console.warn('API delete experience failed, updating local state:', e);
    }
  }

  const current = getLocalPortfolio();
  const updatedExperiences = current.experiences.filter((e) => e.id !== id);
  saveLocalPortfolio({ ...current, experiences: updatedExperiences });
  return true;
};
