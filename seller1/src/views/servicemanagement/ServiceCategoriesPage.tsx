import React, { useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { categoriesOptions, subcategoriesOptions } from '@/views/sellerloginragistration/Sellertypes';
import { 
  Briefcase, 
  Layers, 
  Plus, 
  Tag, 
  CheckCircle2, 
  Sparkles, 
  Settings, 
  ArrowRight,
  ShieldCheck,
  FolderOpen
} from 'lucide-react';

const toReadableLabel = (value = ''): string => {
  return value
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const ServiceCategoriesPage: React.FC = () => {
  const { currentUser } = useAuth();

  const sellerCategories: string[] = useMemo(() => {
    if (!currentUser) return [];
    const raw = (currentUser.seller_space_categories || []) as string | string[];
    const list = Array.isArray(raw) ? raw : [raw];
    return list.map((item) => String(item).trim()).filter(Boolean);
  }, [currentUser]);

  const sellerSubcategories: string[] = useMemo(() => {
    if (!currentUser) return [];
    const raw = (currentUser.seller_space_subcategories || []) as string | string[];
    const list = Array.isArray(raw) ? raw : [raw];
    return list.map((item) => String(item).trim()).filter(Boolean);
  }, [currentUser]);

  const allServiceCategoryOptions = categoriesOptions.services || [];

  const categoryDisplayList = useMemo(() => {
    return sellerCategories.map((catKey) => {
      const standardOption = allServiceCategoryOptions.find((opt) => opt.value === catKey);
      const label = standardOption?.label || toReadableLabel(catKey);
      const isCustom = !standardOption;
      
      const standardSubList = subcategoriesOptions[catKey as keyof typeof subcategoriesOptions] || [];
      const matchingSubcategories = sellerSubcategories.filter((subKey) => {
        return standardSubList.some((s) => s.value === subKey);
      });

      return {
        key: catKey,
        label,
        isCustom,
        specialties: matchingSubcategories.map((subKey) => {
          const match = standardSubList.find((s) => s.value === subKey);
          return match?.label || toReadableLabel(subKey);
        })
      };
    });
  }, [sellerCategories, sellerSubcategories, allServiceCategoryOptions]);

  // Find any custom subcategories that didn't match a standard category
  const independentSpecialties = useMemo(() => {
    const assigned = new Set<string>();
    sellerCategories.forEach((catKey) => {
      const list = subcategoriesOptions[catKey as keyof typeof subcategoriesOptions] || [];
      list.forEach((item) => assigned.add(item.value));
    });

    return sellerSubcategories
      .filter((subKey) => !assigned.has(subKey))
      .map((subKey) => toReadableLabel(subKey));
  }, [sellerCategories, sellerSubcategories]);

  return (
    <>
      <Helmet>
        <title>Service Categories - Open Trade Seller</title>
        <meta name="description" content="View and manage your service categories, subcategories, and specialties." />
      </Helmet>

      <div className="space-y-6">
        <PageHeader
          title="Service Categories & Specialties"
          subtitle="Manage your business taxonomy, review offered specialties, and expand your service coverage."
          breadcrumbs={[
            { label: 'Catalog' },
            { label: 'Service Management', href: '/seller/services' },
            { label: 'Service Categories' }
          ]}
          actions={
            <>
              <Button asChild variant="outline" size="sm" className="rounded-xl">
                <Link to="/seller/settings/SpaceShopinfo" className="flex items-center gap-1.5">
                  <Settings className="w-4 h-4" aria-hidden="true" />
                  Edit Shop Taxonomy
                </Link>
              </Button>
              <Button asChild size="sm" className="rounded-xl">
                <Link to="/seller/services/add" className="flex items-center gap-1.5">
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Add New Service
                </Link>
              </Button>
            </>
          }
        />

        {/* Overview Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <Card className="border border-blue-100 bg-gradient-to-br from-blue-50/60 to-white shadow-sm">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider">Active Categories</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-1">{sellerCategories.length}</h3>
                <p className="text-xs text-gray-500 mt-1">Sectors currently offered</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Briefcase className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-emerald-100 bg-gradient-to-br from-emerald-50/60 to-white shadow-sm">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active Specialties</p>
                <h3 className="text-3xl font-bold text-gray-900 mt-1">{sellerSubcategories.length}</h3>
                <p className="text-xs text-gray-500 mt-1">Specific service capabilities</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Layers className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>

          <Card className="border border-purple-100 bg-gradient-to-br from-purple-50/60 to-white shadow-sm">
            <CardContent className="p-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-purple-600 uppercase tracking-wider">Account Mode</p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1 capitalize">
                  {String(currentUser?.space_type || 'Services').replace(/_/g, ' ')}
                </h3>
                <p className="text-xs text-gray-500 mt-1">Verified seller profile</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Active Categories List */}
        <Card className="border border-gray-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-blue-600" />
              Your Service Domains
            </CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              Categories and associated specialties configured for your store.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {categoryDisplayList.length === 0 ? (
              <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
                <Briefcase className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                <h4 className="text-base font-semibold text-gray-800">No service categories configured yet</h4>
                <p className="text-sm text-gray-500 mt-1">
                  Configure your primary business categories in Shop Information settings.
                </p>
                <Button asChild size="sm" className="mt-4 bg-blue-600 hover:bg-blue-700 text-white">
                  <Link to="/seller/settings/SpaceShopinfo">Configure Categories</Link>
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categoryDisplayList.map((cat) => (
                  <div
                    key={cat.key}
                    className="p-5 rounded-xl border border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm transition-all space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-semibold text-sm">
                          {cat.label.charAt(0)}
                        </div>
                        <div>
                          <h4 className="text-base font-semibold text-gray-900">{cat.label}</h4>
                          <span className="text-xs text-gray-400">Key: {cat.key}</span>
                        </div>
                      </div>
                      {cat.isCustom ? (
                        <Badge variant="default" className="bg-purple-100 text-purple-700 border-purple-200 text-xs">
                          Custom
                        </Badge>
                      ) : (
                        <Badge variant="info" className="text-xs">
                          Standard
                        </Badge>
                      )}
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Specialties:</p>
                      {cat.specialties.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {cat.specialties.map((spec, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-md bg-gray-100 text-gray-700 font-medium"
                            >
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              {spec}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-400 italic">No specific specialties selected under this category.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Independent or Custom Specialties */}
            {independentSpecialties.length > 0 && (
              <div className="mt-6 pt-5 border-t border-gray-100">
                <h4 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  Additional & Custom Specialties
                </h4>
                <div className="flex flex-wrap gap-2">
                  {independentSpecialties.map((spec, idx) => (
                    <span
                      key={idx}
                      className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-800 font-semibold"
                    >
                      <Tag className="w-3 h-3 text-purple-600" />
                      {spec}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
};

export default ServiceCategoriesPage;
