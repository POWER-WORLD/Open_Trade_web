import React from 'react';
import { CategoriesFormConfig } from '@/config/modules/productsmanagement/subcategoriesFields';
import {
  getProductTypeConfig,
  productEntryFields,
} from '@/config/modules/productsmanagement/productentryfields';
import { DynamicEntityCategoriesForm } from './DynamicEntityCategoriesForm';

export interface DynamicCategoriesFormProps {
  categories: string[];
  subcategories: string[];
  editPayload?: Record<string, any>;
  config: CategoriesFormConfig;
}

export const DynamicCategoriesForm: React.FC<DynamicCategoriesFormProps> = ({
  categories,
  subcategories,
  editPayload,
  config,
}) => {
  return (
    <DynamicEntityCategoriesForm
      entityKind="product"
      categories={categories}
      subcategories={subcategories}
      editPayload={editPayload}
      config={config}
      entryFieldsMap={productEntryFields}
      getEntryTypeConfig={getProductTypeConfig}
    />
  );
};

export default DynamicCategoriesForm;

