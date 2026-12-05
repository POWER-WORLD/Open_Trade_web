import React from 'react';
import { CategoriesFormConfig } from '@/config/modules/servicesmanagement/subcategoriesFields';
import {
  getServiceTypeConfig,
  serviceEntryFields,
} from '@/config/modules/servicesmanagement/servicesentryfields';
import { DynamicEntityCategoriesForm } from './DynamicEntityCategoriesForm';

export interface DynamicServiceCategoriesFormProps {
  categories: string[];
  subcategories: string[];
  editPayload?: Record<string, any>;
  config: CategoriesFormConfig;
}

export const DynamicServiceCategoriesForm: React.FC<DynamicServiceCategoriesFormProps> = ({
  categories,
  subcategories,
  editPayload,
  config,
}) => {
  return (
    <DynamicEntityCategoriesForm
      entityKind="service"
      categories={categories}
      subcategories={subcategories}
      editPayload={editPayload}
      config={config}
      entryFieldsMap={serviceEntryFields}
      getEntryTypeConfig={getServiceTypeConfig}
    />
  );
};

export default DynamicServiceCategoriesForm;

