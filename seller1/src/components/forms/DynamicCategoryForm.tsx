import React from 'react';
import { CategoryFormConfig } from '@/config/modules/productsmanagement/subcategoryFields';
import {
  getProductTypeConfig,
  productEntryFields,
} from '@/config/modules/productsmanagement/productentryfields';
import { DynamicEntityCategoryForm } from './DynamicEntityCategoryForm';

export interface DynamicCategoryFormProps {
  sellerType: string;
  sellerSubType: string;
  editPayload?: Record<string, any>;
  config: CategoryFormConfig;
}

export const DynamicCategoryForm: React.FC<DynamicCategoryFormProps> = ({
  sellerType,
  sellerSubType,
  editPayload,
  config,
}) => {
  return (
    <DynamicEntityCategoryForm
      entityKind="product"
      sellerType={sellerType}
      sellerSubType={sellerSubType}
      editPayload={editPayload}
      config={config}
      entryFieldsMap={productEntryFields}
      getEntryTypeConfig={getProductTypeConfig}
    />
  );
};

export default DynamicCategoryForm;
