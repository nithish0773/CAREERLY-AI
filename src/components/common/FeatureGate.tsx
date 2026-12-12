import React from 'react';
import { Wrench, Lock } from 'lucide-react';
import { Card } from '../ui/Card';
import { useFeatureFlags } from '../../context/FeatureFlagContext';
import { useAuth } from '../../hooks/useAuth';

interface FeatureGateProps {
  featureKey: string;
  featureName: string;
  children: React.ReactNode;
}

export function FeatureGate({ featureKey, featureName, children }: FeatureGateProps) {
  const { isFeatureEnabled, isFeatureInMaintenance, loading } = useFeatureFlags();
  const { isAdmin } = useAuth();

  if (loading) return <>{children}</>;

  // Admins can always inspect modules, while students/recruiters are gated by active flags
  if (!isAdmin) {
    if (isFeatureInMaintenance(featureKey)) {
      return (
        <Card className="p-8 text-center max-w-lg mx-auto my-8 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
            <Wrench className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {featureName} is Under Maintenance
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            An administrator has temporarily placed this module in maintenance mode. Please check
            back shortly.
          </p>
        </Card>
      );
    }

    if (!isFeatureEnabled(featureKey)) {
      return (
        <Card className="p-8 text-center max-w-lg mx-auto my-8 space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {featureName} is Currently Disabled
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This feature has been disabled by the platform administrator.
          </p>
        </Card>
      );
    }
  }

  return <>{children}</>;
}
