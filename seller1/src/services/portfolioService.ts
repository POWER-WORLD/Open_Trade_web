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

const EMPTY_PORTFOLIO: PortfolioData = {
  workSamples: [],
  certifications: [],
  experiences: []
};

const getLocalPortfolio = (): PortfolioData => {
  if (typeof window === 'undefined') return EMPTY_PORTFOLIO;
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
  return EMPTY_PORTFOLIO;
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
    yearsOfExperience: years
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
