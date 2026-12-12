import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  RotateCcw,
  Search,
  Trash2,
  UserX,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';
import { exportToCsv } from '../../utils/csvExport';
import type { ProfileRow, UserRole } from '../../types/database';

interface AdminUsersPageProps {
  defaultRoleFilter?: 'all' | UserRole;
  title?: string;
}

const PAGE_SIZE = 10;

export function AdminUsersPage({
  defaultRoleFilter = 'all',
  title = 'User Management',
}: AdminUsersPageProps) {
  const { user: currentUser, profile: currentProfile } = useAuth();
  const { showToast } = useToast();

  const [users, setUsers] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>(defaultRoleFilter);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'deleted'>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [page, setPage] = useState(1);

  const [selectedUser, setSelectedUser] = useState<ProfileRow | null>(null);
  const [editingUser, setEditingUser] = useState<ProfileRow | null>(null);
  const [editForm, setEditForm] = useState({ full_name: '', branch: '', semester: '', target_role: '' });

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    action: 'suspend' | 'restore' | 'soft_delete' | 'permanent_delete';
    target: ProfileRow | null;
  }>({ open: false, action: 'suspend', target: null });
  const [actionLoading, setActionLoading] = useState(false);

  const loadUsers = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      showToast(error.message, 'error');
    } else {
      setUsers((data as ProfileRow[]) ?? []);
    }
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    setRoleFilter(defaultRoleFilter);
    setPage(1);
    loadUsers();
  }, [defaultRoleFilter, loadUsers]);

  const invokeEdgeAction = async (payload: Record<string, unknown>) => {
    if (!supabase) return { error: 'Supabase not configured' };
    const { data, error } = await supabase.functions.invoke('admin-user-actions', {
      body: payload,
    });
    if (error) return { error: error.message };
    if (data?.error) return { error: String(data.error) };
    return { error: null };
  };

  const handleConfirmAction = async () => {
    const target = confirmState.target;
    if (!target || !supabase || !currentUser || !currentProfile) return;
    setActionLoading(true);

    if (confirmState.action === 'permanent_delete') {
      const { error } = await invokeEdgeAction({
        action: 'permanent_delete',
        targetUserId: target.id,
        confirmEmail: target.email,
      });
      setActionLoading(false);
      if (error) {
        showToast(
          `Permanent deletion requires the admin-user-actions Edge Function: ${error}`,
          'error'
        );
        return;
      }
      showToast(`Permanently deleted ${target.email}.`);
    } else {
      // Try Edge Function first; fall back to direct admin RLS update for suspend/restore/soft_delete
      const { error: edgeErr } = await invokeEdgeAction({
        action: confirmState.action,
        targetUserId: target.id,
      });

      if (edgeErr) {
        const updates: Partial<ProfileRow> =
          confirmState.action === 'suspend'
            ? { status: 'suspended', suspended_at: new Date().toISOString(), suspended_reason: 'Suspended by administrator' }
            : confirmState.action === 'restore'
              ? { status: 'active', suspended_at: null, suspended_reason: null, deleted_at: null }
              : { status: 'deleted', deleted_at: new Date().toISOString() };

        const { error: dbErr } = await supabase
          .from('profiles')
          .update(updates)
          .eq('id', target.id);

        if (dbErr) {
          setActionLoading(false);
          showToast(dbErr.message, 'error');
          return;
        }
        await recordAuditLog({
          adminId: currentUser.id,
          adminEmail: currentProfile.email,
          action: `user.${confirmState.action}`,
          targetType: 'profile',
          targetId: target.id,
          details: { target_email: target.email },
        });
      }
      setActionLoading(false);
      showToast(`Action "${confirmState.action}" completed for ${target.full_name}.`);
    }

    setConfirmState({ open: false, action: 'suspend', target: null });
    await loadUsers();
  };

  const handleRoleChange = async (target: ProfileRow, newRole: UserRole) => {
    if (!supabase || !currentUser || !currentProfile) return;
    if (target.id === currentUser.id) {
      showToast('You cannot change your own role.', 'error');
      return;
    }
    if ((newRole === 'admin' || target.role === 'admin') && !currentProfile.is_super_admin) {
      showToast('Only Super Admins can grant or revoke administrator privileges.', 'error');
      return;
    }

    const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', target.id);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await recordAuditLog({
      adminId: currentUser.id,
      adminEmail: currentProfile.email,
      action: 'user.role_change',
      targetType: 'profile',
      targetId: target.id,
      details: { target_email: target.email, from: target.role, to: newRole },
    });
    showToast(`Role updated to ${newRole} for ${target.full_name}.`);
    await loadUsers();
  };

  const handleSaveEdit = async () => {
    if (!editingUser || !supabase || !currentUser || !currentProfile) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: editForm.full_name.trim(),
        branch: editForm.branch.trim() || null,
        semester: editForm.semester.trim() || null,
        target_role: editForm.target_role.trim() || null,
      })
      .eq('id', editingUser.id);

    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await recordAuditLog({
      adminId: currentUser.id,
      adminEmail: currentProfile.email,
      action: 'user.profile_edit',
      targetType: 'profile',
      targetId: editingUser.id,
      details: { target_email: editingUser.email },
    });
    showToast('Profile updated.');
    setEditingUser(null);
    await loadUsers();
  };

  const filtered = users.filter((u) => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const uStatus = u.status ?? 'active';
    const matchesStatus = statusFilter === 'all' || uStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q || u.full_name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesDate = !dateFrom || new Date(u.created_at) >= new Date(dateFrom);
    return matchesRole && matchesStatus && matchesSearch && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Search, filter, inspect, suspend, restore, and manage registered accounts.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            exportToCsv(
              'careerly-users',
              filtered.map((u) => ({
                id: u.id,
                full_name: u.full_name,
                email: u.email,
                role: u.role,
                status: u.status ?? 'active',
                target_role: u.target_role ?? '',
                created_at: u.created_at,
              }))
            )
          }
        >
          <Download className="h-4 w-4" />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name or email..."
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value as typeof roleFilter);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2 text-xs"
          >
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="recruiter">Recruiters</option>
            <option value="admin">Administrators</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as typeof statusFilter);
              setPage(1);
            }}
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2 text-xs"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deleted">Soft-Deleted</option>
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setDateFrom(e.target.value);
              setPage(1);
            }}
            title="Registered after date"
            className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2 text-xs"
          />
        </div>
      </Card>

      {/* Table */}
      <Card>
        {loading ? (
          <div className="py-12 text-center text-xs text-slate-500">Loading users...</div>
        ) : paged.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500">No matching users found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500">
                  <th className="py-3 pr-4">User</th>
                  <th className="py-3 pr-4">Role</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 pr-4">Joined</th>
                  <th className="py-3 pr-4">Last Activity</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.05]">
                {paged.map((u) => {
                  const st = u.status ?? 'active';
                  return (
                    <tr key={u.id}>
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900 dark:text-white">{u.full_name}</p>
                        <p className="text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3 pr-4">
                        <select
                          value={u.role}
                          disabled={u.id === currentUser?.id}
                          onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                          className="rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-2 py-1 text-xs disabled:opacity-50"
                        >
                          <option value="student">student</option>
                          <option value="recruiter">recruiter</option>
                          {currentProfile?.is_super_admin && <option value="admin">admin</option>}
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge
                          variant={
                            st === 'active' ? 'emerald' : st === 'suspended' ? 'amber' : 'rose'
                          }
                        >
                          {st}
                        </Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-500">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 font-mono text-slate-500">
                        {u.last_active_at ? new Date(u.last_active_at).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUser(u)}
                            title="View profile"
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUser(u);
                              setEditForm({
                                full_name: u.full_name,
                                branch: u.branch ?? '',
                                semester: u.semester ?? '',
                                target_role: u.target_role ?? '',
                              });
                            }}
                            title="Edit profile"
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5 text-blue-400" />
                          </button>
                          {st === 'active' ? (
                            <button
                              type="button"
                              disabled={u.id === currentUser?.id}
                              onClick={() => setConfirmState({ open: true, action: 'suspend', target: u })}
                              title="Suspend user"
                              className="p-1.5 rounded-lg hover:bg-amber-500/10 disabled:opacity-40 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5 text-amber-400" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmState({ open: true, action: 'restore', target: u })}
                              title="Restore user"
                              className="p-1.5 rounded-lg hover:bg-emerald-500/10 cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5 text-emerald-400" />
                            </button>
                          )}
                          {st !== 'deleted' && (
                            <button
                              type="button"
                              disabled={u.id === currentUser?.id}
                              onClick={() => setConfirmState({ open: true, action: 'soft_delete', target: u })}
                              title="Soft delete user"
                              className="p-1.5 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
                            >
                              <UserX className="h-3.5 w-3.5 text-rose-400" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={u.id === currentUser?.id}
                            onClick={() =>
                              setConfirmState({ open: true, action: 'permanent_delete', target: u })
                            }
                            title="Permanent delete (Edge Function)"
                            className="p-1.5 rounded-lg hover:bg-rose-500/10 disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            Showing {paged.length} of {filtered.length} users
          </span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              Previous
            </Button>
            <span className="px-2 py-1.5 font-mono">
              {page} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      </Card>

      {/* Profile Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <Card className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                User Profile Details
              </h3>
              <Badge variant="emerald">{selectedUser.role}</Badge>
            </div>
            <div className="space-y-2 text-xs">
              <p><strong>Name:</strong> {selectedUser.full_name}</p>
              <p><strong>Email:</strong> {selectedUser.email}</p>
              <p><strong>Branch:</strong> {selectedUser.branch || '—'}</p>
              <p><strong>Semester:</strong> {selectedUser.semester || '—'}</p>
              <p><strong>Target Company:</strong> {selectedUser.target_company || '—'}</p>
              <p><strong>Target Role:</strong> {selectedUser.target_role || '—'}</p>
              <p><strong>Recruiter Visible:</strong> {selectedUser.recruiter_visible ? 'Yes' : 'No'}</p>
              <p><strong>Created:</strong> {new Date(selectedUser.created_at).toLocaleString()}</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelectedUser(null)}>
              Close
            </Button>
          </Card>
        </div>
      )}

      {/* Edit Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
          <Card className="w-full max-w-md space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Edit Profile: {editingUser.email}
            </h3>
            <div className="space-y-3 text-xs">
              <input
                value={editForm.full_name}
                onChange={(e) => setEditForm((f) => ({ ...f, full_name: e.target.value }))}
                placeholder="Full Name"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2"
              />
              <input
                value={editForm.branch}
                onChange={(e) => setEditForm((f) => ({ ...f, branch: e.target.value }))}
                placeholder="Branch"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2"
              />
              <input
                value={editForm.semester}
                onChange={(e) => setEditForm((f) => ({ ...f, semester: e.target.value }))}
                placeholder="Semester"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2"
              />
              <input
                value={editForm.target_role}
                onChange={(e) => setEditForm((f) => ({ ...f, target_role: e.target.value }))}
                placeholder="Target Role"
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#080B16] px-3 py-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setEditingUser(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={handleSaveEdit}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save Changes
              </Button>
            </div>
          </Card>
        </div>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={`Confirm ${confirmState.action.replace('_', ' ')}`}
        description={
          confirmState.action === 'permanent_delete'
            ? `This permanently deletes ${confirmState.target?.email} from Supabase Auth and PostgreSQL via the server-side Edge Function.`
            : `Apply "${confirmState.action.replace('_', ' ')}" to ${confirmState.target?.email}?`
        }
        destructive={confirmState.action !== 'restore'}
        requireEmailMatch={
          confirmState.action === 'permanent_delete' ? confirmState.target?.email : undefined
        }
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ open: false, action: 'suspend', target: null })}
      />
    </div>
  );
}
