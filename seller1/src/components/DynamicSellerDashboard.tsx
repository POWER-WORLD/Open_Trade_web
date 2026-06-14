import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SkeletonCard } from '@/components/ui/skeleton-loader';
import { useToast } from '@/components/ui/use-toast';
import {
  Package, ShoppingCart, TrendingUp, Users, Calendar,
  MapPin, FileText, Upload, BarChart3, Clock, CheckCircle,
  AlertCircle, Plus, Eye, Settings
} from 'lucide-react';

export const DynamicSellerDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Simulate loading seller data
    setTimeout(() => setLoading(false), 1000);
  }, []);

  const handleFeatureClick = (feature: string) => {
    toast({
      title: "Feature Coming Soon",
      description: `🚧 ${feature} isn't implemented yet—but don't worry! You can request it in your next prompt! 🚀`,
    });
  };

  const userCategories = Array.isArray(currentUser?.categories) ? currentUser.categories : [];
  const hasAnyCategory = (values: string[]) => values.some((value) => userCategories.includes(value));

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  // Verification Pending Dashboard
  if (currentUser?.verification_status === 'pending') {
    return (
      <div className="space-y-6">
        <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-8 text-center">
          <Clock className="w-16 h-16 text-yellow-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Your Account is Under Review
          </h2>
          <p className="text-gray-600 mb-6">
            We're verifying your information. This usually takes 24-48 hours.
          </p>
          <Badge variant="warning" className="text-base px-4 py-2">
            Verification Pending
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Upload Additional Documents</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">
                Upload business license, ID, or other verification documents
              </p>
              <Button onClick={() => handleFeatureClick('Document Upload')}>
                <Upload className="w-4 h-4 mr-2" />
                Upload Documents
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Verification Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <span className="text-gray-700">Account Created</span>
              </div>
              
              <div className="flex items-center gap-3">
                {currentUser?.email_verified ? (
                  <>
                    <CheckCircle className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Email Verified</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                    <span className="text-slate-500">Email Verification (Pending)</span>
                  </>
                )}
              </div>

              {currentUser?.phone && (
                <div className="flex items-center gap-3">
                  {currentUser?.phone_verified ? (
                    <>
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <span className="text-gray-700">Mobile Verified</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-5 h-5 text-yellow-600" />
                      <span className="text-slate-500">Mobile Verification (Pending)</span>
                    </>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-yellow-600" />
                <span className="text-gray-700">Document Review (In Progress)</span>
              </div>
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-gray-400" />
                <span className="text-gray-400">Final Approval (Pending)</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Goods Seller Dashboard (Individual/Business)
  if (currentUser?.spaceType === 'goods' && 
      hasAnyCategory(['individual_retail', 'business_seller', 'digital_product'])) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl p-8 text-white">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {currentUser?.fullName}!</h1>
          <p className="text-blue-100">{currentUser?.spaceName}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Button 
            onClick={() => handleFeatureClick('Add Product')}
            className="h-24 text-lg"
          >
            <Plus className="w-6 h-6 mr-2" />
            Add Product
          </Button>
          <Button 
            onClick={() => handleFeatureClick('View Inventory')}
            variant="outline"
            className="h-24 text-lg"
          >
            <Eye className="w-6 h-6 mr-2" />
            View Inventory
          </Button>
          <Button 
            onClick={() => handleFeatureClick('Manage Orders')}
            variant="outline"
            className="h-24 text-lg"
          >
            <ShoppingCart className="w-6 h-6 mr-2" />
            Manage Orders
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Products</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <Package className="w-12 h-12 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending Orders</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <ShoppingCart className="w-12 h-12 text-yellow-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Sales</p>
                  <p className="text-3xl font-bold text-gray-900">$0</p>
                </div>
                <TrendingUp className="w-12 h-12 text-green-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              No orders yet. Start by adding products to your inventory!
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Manufacturer/Wholesaler Dashboard
  if (currentUser?.spaceType === 'goods' && 
      hasAnyCategory(['manufacturer', 'wholesaler'])) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl p-8 text-white">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {currentUser?.fullName}!</h1>
          <p className="text-indigo-100">{currentUser?.spaceName}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Button 
            onClick={() => handleFeatureClick('Bulk Upload')}
            className="h-24 text-lg"
          >
            <Upload className="w-6 h-6 mr-2" />
            Bulk Upload
          </Button>
          <Button 
            onClick={() => handleFeatureClick('Manage Distributors')}
            variant="outline"
            className="h-24 text-lg"
          >
            <Users className="w-6 h-6 mr-2" />
            Distributors
          </Button>
          <Button 
            onClick={() => handleFeatureClick('View Analytics')}
            variant="outline"
            className="h-24 text-lg"
          >
            <BarChart3 className="w-6 h-6 mr-2" />
            Analytics
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Package className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">SKUs</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Users className="w-10 h-10 text-green-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Distributors</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <ShoppingCart className="w-10 h-10 text-yellow-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Bulk Orders</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <TrendingUp className="w-10 h-10 text-purple-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">$0</p>
                <p className="text-sm text-gray-600">Revenue</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Distributor Management</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              No distributors yet. Start by inviting partners to your network!
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Service Provider Dashboard (Local/In-Shop)
  if (currentUser?.spaceType === 'services' && 
      hasAnyCategory(['local_service', 'in_shop_service'])) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-green-600 to-teal-600 rounded-xl p-8 text-white">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {currentUser?.fullName}!</h1>
          <p className="text-green-100">{currentUser?.spaceName}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Button 
            onClick={() => handleFeatureClick('Add Service')}
            className="h-24 text-lg"
          >
            <Plus className="w-6 h-6 mr-2" />
            Add Service
          </Button>
          <Button 
            onClick={() => handleFeatureClick('Manage Bookings')}
            variant="outline"
            className="h-24 text-lg"
          >
            <Calendar className="w-6 h-6 mr-2" />
            Bookings
          </Button>
          <Button 
            onClick={() => handleFeatureClick('Set Availability')}
            variant="outline"
            className="h-24 text-lg"
          >
            <Clock className="w-6 h-6 mr-2" />
            Availability
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Today's Bookings</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <Calendar className="w-12 h-12 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Active Services</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <Settings className="w-12 h-12 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Service Area</p>
                  <p className="text-3xl font-bold text-gray-900">0</p>
                </div>
                <MapPin className="w-12 h-12 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Weekly Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              No bookings scheduled. Set your availability to start accepting appointments!
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Service Provider Dashboard (Online/Professional/Agency)
  if (currentUser?.spaceType === 'services' && 
      hasAnyCategory(['online_service', 'professional_service', 'agency'])) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl p-8 text-white">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {currentUser?.fullName}!</h1>
          <p className="text-purple-100">{currentUser?.spaceName}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Button 
            onClick={() => handleFeatureClick('Add Service')}
            className="h-24 text-lg"
          >
            <Plus className="w-6 h-6 mr-2" />
            Add Service
          </Button>
          <Button 
            onClick={() => handleFeatureClick('Manage Projects')}
            variant="outline"
            className="h-24 text-lg"
          >
            <FileText className="w-6 h-6 mr-2" />
            Projects
          </Button>
          <Button 
            onClick={() => handleFeatureClick('View Proposals')}
            variant="outline"
            className="h-24 text-lg"
          >
            <Eye className="w-6 h-6 mr-2" />
            Proposals
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <FileText className="w-10 h-10 text-purple-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Active Projects</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Users className="w-10 h-10 text-blue-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Clients</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <Clock className="w-10 h-10 text-yellow-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">0</p>
                <p className="text-sm text-gray-600">Pending Proposals</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <TrendingUp className="w-10 h-10 text-green-600 mx-auto mb-2" />
                <p className="text-2xl font-bold text-gray-900">$0</p>
                <p className="text-sm text-gray-600">Revenue</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Recent Projects</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8 text-gray-500">
              No projects yet. Start by creating your service offerings!
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Default fallback
  return (
    <div className="text-center py-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">
        Welcome to Your Dashboard
      </h2>
      <p className="text-gray-600">
        Complete your profile setup to access all features.
      </p>
    </div>
  );
};
