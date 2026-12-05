export interface CmsPage {
  key: string;
  title: string;
  content: string;
  updatedAt?: string;
  lastUpdated?: string;
  categories?: string[];
  summary?: string;
}
