import { supabase } from '../lib/supabase';

export async function recordAuditLog(params: {
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId?: string;
  result?: 'success' | 'failure';
  details?: Record<string, unknown>;
}) {
  if (!supabase) return;
  await supabase.from('audit_logs').insert({
    admin_id: params.adminId,
    admin_email: params.adminEmail,
    action: params.action,
    target_type: params.targetType,
    target_id: params.targetId ?? null,
    result: params.result ?? 'success',
    details: params.details ?? {},
  });
}
