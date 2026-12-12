import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AdminActionPayload {
  action: 'suspend' | 'restore' | 'soft_delete' | 'permanent_delete' | 'change_role';
  targetUserId: string;
  reason?: string;
  newRole?: 'student' | 'recruiter' | 'admin';
  confirmEmail?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing Authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    // Verify caller identity using their JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
      error: callerError,
    } = await userClient.auth.getUser();

    if (callerError || !caller) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Service-role client for privileged operations (never exposed to frontend)
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('id, email, role, is_super_admin, status')
      .eq('id', caller.id)
      .single();

    if (!callerProfile || callerProfile.role !== 'admin' || callerProfile.status !== 'active') {
      return new Response(JSON.stringify({ error: 'Forbidden: Admin privileges required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = (await req.json()) as AdminActionPayload;
    const { action, targetUserId, reason, newRole, confirmEmail } = body;

    if (!targetUserId || !action) {
      return new Response(JSON.stringify({ error: 'Missing action or targetUserId' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: targetProfile } = await adminClient
      .from('profiles')
      .select('id, email, role, status')
      .eq('id', targetUserId)
      .single();

    if (!targetProfile) {
      return new Response(JSON.stringify({ error: 'Target user not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (targetUserId === caller.id && (action === 'suspend' || action === 'soft_delete' || action === 'permanent_delete' || action === 'change_role')) {
      return new Response(JSON.stringify({ error: 'Admins cannot suspend, delete, or demote their own account' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'suspend') {
      await adminClient
        .from('profiles')
        .update({
          status: 'suspended',
          suspended_at: new Date().toISOString(),
          suspended_reason: reason || 'Suspended by administrator',
        })
        .eq('id', targetUserId);
      await adminClient.auth.admin.updateUserById(targetUserId, { ban_duration: '876000h' });
    } else if (action === 'restore') {
      await adminClient
        .from('profiles')
        .update({ status: 'active', suspended_at: null, suspended_reason: null, deleted_at: null })
        .eq('id', targetUserId);
      await adminClient.auth.admin.updateUserById(targetUserId, { ban_duration: 'none' });
    } else if (action === 'soft_delete') {
      await adminClient
        .from('profiles')
        .update({ status: 'deleted', deleted_at: new Date().toISOString() })
        .eq('id', targetUserId);
      await adminClient.auth.admin.updateUserById(targetUserId, { ban_duration: '876000h' });
    } else if (action === 'permanent_delete') {
      if (confirmEmail !== targetProfile.email) {
        return new Response(JSON.stringify({ error: 'Confirmation email does not match target user' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      const { error: delErr } = await adminClient.auth.admin.deleteUser(targetUserId);
      if (delErr) throw delErr;
    } else if (action === 'change_role') {
      if (!newRole || !['student', 'recruiter', 'admin'].includes(newRole)) {
        return new Response(JSON.stringify({ error: 'Invalid role' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      if ((newRole === 'admin' || targetProfile.role === 'admin') && !callerProfile.is_super_admin) {
        return new Response(JSON.stringify({ error: 'Only Super Admins can grant or revoke admin privileges' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      await adminClient.from('profiles').update({ role: newRole }).eq('id', targetUserId);
    }

    // Write immutable audit log server-side
    await adminClient.from('audit_logs').insert({
      admin_id: caller.id,
      admin_email: callerProfile.email,
      action: `user.${action}`,
      target_type: 'profile',
      target_id: targetUserId,
      result: 'success',
      details: { target_email: targetProfile.email, reason, newRole },
    });

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Internal error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
