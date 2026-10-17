export interface CmsPage {
  key: string;
  title: string;
  lastUpdated: string;
  category: "Legal" | "Information" | "Help & Support";
  summary: string;
  content: string[];
}
