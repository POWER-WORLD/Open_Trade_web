import React from 'react';
import { CategoryFormConfig } from '@/config/modules/servicesmanagement/subcategoryFields';
import {
  getServiceTypeConfig,
  serviceEntryFields,
} from '@/config/modules/servicesmanagement/servicesentryfields';
import { DynamicEntityCategoryForm } from './DynamicEntityCategoryForm';

export interface DynamicServiceCategoryFormProps {
  sellerType?: string;
  sellerSubType?: string;
  service_category_id?: string;
  service_subcategory_id?: string;
  editPayload?: Record<string, any>;
  config: CategoryFormConfig;
}

export const DynamicServiceCategoryForm: React.FC<DynamicServiceCategoryFormProps> = ({
  sellerType,
  sellerSubType,
  service_category_id,
  service_subcategory_id,
  editPayload,
  config,
}) => {
  return (
    <DynamicEntityCategoryForm
      entityKind="service"
      sellerType={sellerType}
      sellerSubType={sellerSubType}
      serviceCategoryId={service_category_id}
      serviceSubcategoryId={service_subcategory_id}
      editPayload={editPayload}
      config={config}
      entryFieldsMap={serviceEntryFields}
      getEntryTypeConfig={getServiceTypeConfig}
    />
  );
};

export default DynamicServiceCategoryForm;
