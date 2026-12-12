import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bell, Megaphone, Send, Trash2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../context/ToastContext';
import { supabase } from '../../lib/supabase';
import { recordAuditLog } from '../../utils/adminAudit';
import type { AnnouncementRow, NotificationRow } from '../../types/database';

export function AdminAnnouncementsPage() {
  const { user, profile } = useAuth();
  const { showToast } = useToast();

  const [announcements, setAnnouncements] = useState<AnnouncementRow[]>([]);
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<'all' | 'students' | 'recruiters'>('all');
  const [status, setStatus] = useState<'published' | 'draft' | 'scheduled'>('published');
  const [scheduledFor, setScheduledFor] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    if (!supabase) return;
    const [annRes, notifRes] = await Promise.all([
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(25),
    ]);
    setAnnouncements((annRes.data as AnnouncementRow[]) ?? []);
    setNotifications((notifRes.data as NotificationRow[]) ?? []);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase || !user || !profile || !title.trim() || !body.trim()) return;
    setSubmitting(true);

    const { data: ann, error } = await supabase
      .from('announcements')
      .insert({
        title: title.trim(),
        body: body.trim(),
        target_audience: audience,
        status,
        scheduled_for: status === 'scheduled' && scheduledFor ? new Date(scheduledFor).toISOString() : null,
        published_at: status === 'published' ? new Date().toISOString() : null,
        created_by: user.id,
      })
      .select('*')
      .single();

    if (error) {
      setSubmitting(false);
      showToast(error.message, 'error');
      return;
    }

    if (status === 'published') {
      await supabase.from('notifications').insert({
        user_id: targetUserId.trim() || null,
        announcement_id: ann.id,
        title: title.trim(),
        message: body.trim(),
        created_by: user.id,
      });
    }

    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: 'announcement.create',
      targetType: 'announcements',
      targetId: ann.id,
      details: { title, status, audience },
    });

    setTitle('');
    setBody('');
    setTargetUserId('');
    setSubmitting(false);
    showToast('Announcement saved.');
    await loadAll();
  };

  const handleDelete = async (id: string) => {
    if (!supabase || !user || !profile) return;
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    await recordAuditLog({
      adminId: user.id,
      adminEmail: profile.email,
      action: 'announcement.delete',
      targetType: 'announcements',
      targetId: id,
    });
    showToast('Announcement deleted.');
    await loadAll();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#3B3028] dark:text-[#EDE5D8]">
          Announcements & Notifications
        </h1>
        <p className="text-sm text-[#6E6256] dark:text-[#D3C8B8]">
          Publish or schedule platform announcements and dispatch notifications to students.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] mb-4 flex items-center gap-2">
            <Megaphone className="h-4.5 w-4.5 text-[#A49B78]" />
            New Announcement
          </h2>
          <form onSubmit={handleCreate} className="space-y-3 text-xs">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement title"
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3.5 py-2.5 focus:border-[#A49B78] focus:outline-none"
            />
            <textarea
              required
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write announcement message..."
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] p-3.5 focus:border-[#A49B78] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={audience}
                onChange={(e) => setAudience(e.target.value as typeof audience)}
                className="rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              >
                <option value="all">All Users</option>
                <option value="students">Students Only</option>
                <option value="recruiters">Recruiters Only</option>
              </select>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as typeof status)}
                className="rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              >
                <option value="published">Publish Now</option>
                <option value="scheduled">Schedule</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>
            {status === 'scheduled' && (
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
              />
            )}
            <input
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              placeholder="Optional target User UUID (leave blank to broadcast)"
              className="w-full rounded-xl border border-[#DFD5C5] dark:border-white/15 bg-[#F7F3EC] dark:bg-[#231D18] text-[#3B3028] dark:text-[#EDE5D8] px-3 py-2 focus:border-[#A49B78] focus:outline-none"
            />
            <Button type="submit" className="w-full" isLoading={submitting}>
              <Send className="h-3.5 w-3.5" />
              Save & Dispatch
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-7 space-y-6">
          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8]">
              Announcements ({announcements.length})
            </h2>
            {announcements.length === 0 ? (
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">No announcements created yet.</p>
            ) : (
              announcements.map((a) => (
                <div
                  key={a.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-[#DFD5C5] dark:border-white/10 bg-[#F7F3EC]/50 dark:bg-white/[0.02] p-3.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-[#3B3028] dark:text-[#EDE5D8]">{a.title}</span>
                      <Badge variant={a.status === 'published' ? 'emerald' : 'amber'}>
                        {a.status}
                      </Badge>
                    </div>
                    <p className="text-[#6E6256] dark:text-[#D3C8B8]">{a.body}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className="text-[#8F3232] hover:opacity-80 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#3B3028] dark:text-[#EDE5D8] flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#A49B78]" />
              Notification History ({notifications.length})
            </h2>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#6E6256] dark:text-[#D3C8B8]">No notifications dispatched yet.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="flex items-center justify-between rounded-xl bg-[#F7F3EC] dark:bg-white/[0.04] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[#3B3028] dark:text-[#EDE5D8] truncate">{n.title}</span>
                    <span className="font-mono text-[11px] text-[#6E6256] dark:text-[#D3C8B8]">
                      {n.user_id ? `User ${n.user_id.slice(0, 6)}` : 'Broadcast'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
