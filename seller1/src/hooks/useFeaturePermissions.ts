import { useMemo } from 'react';
import { ACCOUNT_STATUS_PERMISSIONS } from '@/config/modules/permissions/accountStatusPermissions';
import { SUBSCRIPTION_TIER_PERMISSIONS } from '@/config/modules/permissions/subscriptionTierPermissions';
import { FEATURE_TOGGLES } from '@/config/modules/permissions/featureToggles';

export const useFeaturePermissions = (sellerProfile) => {
  const { account_status, subscription_tier, feature_toggles = [] } = sellerProfile || {};

  const checkPermission = (featureKey) => {
    if (!sellerProfile) return false;

    // 1. Check Account Status
    const statusPerms = ACCOUNT_STATUS_PERMISSIONS[account_status];
    if (statusPerms && statusPerms.restrictedActions.includes('*')) return false;
    if (statusPerms && statusPerms.restrictedActions.includes(featureKey)) return false;

    // 2. Check Subscription Tier
    const tierPerms = SUBSCRIPTION_TIER_PERMISSIONS[subscription_tier];
    // If feature is explicitly listed in tier features
    if (tierPerms && tierPerms.features.includes(featureKey)) return true;

    // 3. Check Feature Toggles (Custom overrides)
    if (feature_toggles.includes(featureKey)) return true;

    // 4. Check Global Feature Config
    const featureConfig = FEATURE_TOGGLES[featureKey];
    if (featureConfig) {
      // If feature requires a specific tier, check if user has it
      const tiers = ['free', 'basic', 'premium', 'enterprise'];
      const userTierIndex = tiers.indexOf(subscription_tier);
      const requiredTierIndex = tiers.indexOf(featureConfig.minTier);
      
      if (userTierIndex >= requiredTierIndex) return true;
    }

    return false;
  };

  return {
    canAccess: checkPermission,
    isAllowed: (feature) => checkPermission(feature)
  };
};