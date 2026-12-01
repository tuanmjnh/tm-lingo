'use client';

import { useCallback, useEffect, useState } from 'react';
import { Edit3, History, RefreshCw, Save, Search, Shield, Users } from 'lucide-react';
import type {
  AuthUserProfile,
  ManagedUserRecord,
  StaffAuditLogEntry,
  StaffRoleRecord,
  UserRole,
} from '@/packages/contracts/types';
import { isRootRoleList } from '@/packages/contracts/permissions';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/tm-ui/Button';
import { Modal } from '@/components/tm-ui/Modal';
import { Select } from '@/components/tm-ui/Select';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';

type AuditCategory = 'all' | 'cms' | 'ai' | 'delete' | 'iam';

function filterAuditLogs(
  logs: StaffAuditLogEntry[],
  query: string,
  category: AuditCategory
): StaffAuditLogEntry[] {
  const q = query.trim().toLowerCase();
  return logs.filter((entry) => {
    const actionLower = entry.action.toLowerCase();
    if (category === 'cms') {
      if (
        !actionLower.includes('cms') &&
        !actionLower.includes('publish') &&
        !actionLower.includes('rollback') &&
        !actionLower.includes('story') &&
        !actionLower.includes('package')
      ) {
        return false;
      }
    } else if (category === 'ai') {
      if (
        !actionLower.includes('ai') &&
        !actionLower.includes('generate') &&
        !actionLower.includes('adapt') &&
        !actionLower.includes('safety') &&
        !actionLower.includes('tts')
      ) {
        return false;
      }
    } else if (category === 'delete') {
      if (
        !actionLower.includes('delete') &&
        !actionLower.includes('archive') &&
        !actionLower.includes('restore')
      ) {
        return false;
      }
    } else if (category === 'iam') {
      if (
        !actionLower.includes('role') &&
        !actionLower.includes('user') &&
        !actionLower.includes('provider') &&
        !actionLower.includes('voice') &&
        !actionLower.includes('language')
      ) {
        return false;
      }
    }
    if (!q) return true;
    return (
      actionLower.includes(q) ||
      entry.actorName.toLowerCase().includes(q) ||
      entry.summary.toLowerCase().includes(q)
    );
  });
}

interface AdminAuditPanelProps {
  authUser: AuthUserProfile;
  interfaceLocale: string;
  messages: UiMessages;
}

export function AdminAuditPanel({
  authUser,
  interfaceLocale,
  messages,
}: AdminAuditPanelProps) {
  const isVi = interfaceLocale === 'vi';
  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [roles, setRoles] = useState<StaffRoleRecord[]>([]);
  const [logs, setLogs] = useState<StaffAuditLogEntry[]>([]);
  const [iamSource, setIamSource] = useState<'tm-hub' | 'local'>('local');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [editingUser, setEditingUser] = useState<ManagedUserRecord | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>('teacher');
  const [auditQuery, setAuditQuery] = useState('');
  const [auditView, setAuditView] = useState<'list' | 'grid'>('list');
  const [auditCategory, setAuditCategory] = useState<AuditCategory>('all');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes, logsRes] = await Promise.all([
        apiClient.listAdminUsers(),
        apiClient.listStaffRoles().catch(() => ({ roles: [], source: 'local' as const })),
        apiClient.listAuditLogs(40).catch(() => ({ logs: [], source: 'local' as const })),
      ]);
      setUsers(usersRes.users);
      setIamSource(usersRes.source);
      setRoles(rolesRes.roles);
      setLogs(logsRes.logs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load staff IAM data'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openEditRole = (user: ManagedUserRecord) => {
    setDraftRole(user.role === 'admin' ? 'admin' : 'teacher');
    setError(null);
    setEditingUser(user);
  };

  const handleSaveRoleModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setUpdatingId(editingUser.userId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateUserRole(editingUser.userId, draftRole);
      setUsers((prev) =>
        prev.map((u) => (u.userId === editingUser.userId ? res.user : u))
      );
      setNotice(
        isVi
          ? `Đã cập nhật vai trò cho ${res.user.email}.`
          : `Updated role for ${res.user.email}.`
      );
      setEditingUser(null);
      const logsRes = await apiClient.listAuditLogs(40).catch(() => null);
      if (logsRes) setLogs(logsRes.logs);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update staff role'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredLogs = filterAuditLogs(logs, auditQuery, auditCategory);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-accent">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>
                {isVi ? 'Quản lý nhân sự' : 'Staff Management'}
              </span>
              <span className="text-[11px] font-mono text-muted border border-hairline rounded-md px-1.5 py-0.5">
                {iamSource === 'tm-hub' ? 'TM-Hub IAM' : 'Local IAM'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-strong">
              {isVi
                ? 'Nhân sự quản trị & Phân quyền'
                : 'Staff Accounts & Permissions'}
            </h2>
            <p className="text-sm text-muted">
              {isVi
                ? 'Tài khoản quản trị tách biệt hoàn toàn với tài khoản phụ huynh. Thao tác xóa vĩnh viễn chỉ dành riêng cho tài khoản Root; Quản trị viên và Giáo viên sử dụng Lưu trữ và Khôi phục.'
                : 'Staff accounts are kept separate from parent accounts. Permanent deletion is reserved exclusively for Root; Administrators and Teachers use Archive and Restore.'}
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={loading}
            onClick={() => void loadData()}
            icon={<RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />}
          >
            {isVi ? 'Làm mới' : 'Refresh'}
          </Button>
        </div>

        {notice && (
          <p className="notice notice-success">
            {notice}
          </p>
        )}
        {error && (
          <p className="notice notice-warning">
            {error}
          </p>
        )}

        {loading && users.length === 0 ? (
          <div className="space-y-3 animate-pulse">
            <div className="h-10 rounded-lg surface-muted-strong" />
            <div className="h-10 rounded-lg surface-muted-strong" />
            <div className="h-10 rounded-lg surface-muted-strong" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-hairline text-xs font-semibold text-muted">
                  <th className="py-3 pr-4">{isVi ? 'Tài khoản' : 'Staff Account'}</th>
                  <th className="py-3 px-4">{isVi ? 'Vai trò' : 'Role'}</th>
                  <th className="py-3 pl-4 text-right">{isVi ? 'Phân quyền' : 'Assign'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {users.map((user) => {
                  const isSelf = user.userId === authUser.id;
                  const isRowRoot = isRootRoleList(user.roles);
                  const busy = updatingId === user.userId;
                  return (
                    <tr key={user.userId}>
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-strong">
                          {user.displayName ?? user.email}
                        </p>
                        <p className="text-xs text-muted">{user.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`text-xs font-semibold ${
                            isRowRoot
                              ? 'text-danger'
                              : user.role === 'admin'
                                ? 'text-accent'
                                : 'text-success'
                          }`}
                        >
                          {isRowRoot
                            ? isVi
                              ? 'Root (Toàn quyền)'
                              : 'Root (Full Access)'
                            : user.role === 'admin'
                              ? messages.parent.roleAdmin
                              : messages.parent.roleTeacher}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        {isSelf ? (
                          <span className="text-xs text-subtle">
                            {isVi ? 'Phiên hiện tại' : 'Current session'}
                          </span>
                        ) : isRowRoot ? (
                          <span className="text-xs text-subtle">
                            {isVi ? 'Bảo vệ (Root)' : 'Protected (Root)'}
                          </span>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            onClick={() => openEditRole(user)}
                            icon={<Edit3 className="w-3.5 h-3.5" aria-hidden="true" />}
                          >
                            {isVi ? 'Đổi vai trò' : 'Edit role'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Capability Roles Matrix */}
      {roles.length > 0 && (
        <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent" aria-hidden="true" />
            <h3 className="text-base font-bold text-strong">
              {isVi ? 'Danh mục Vai trò & Capabilities' : 'Roles & Capabilities'}
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {roles.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-hairline p-4 space-y-2"
              >
                <p className="font-semibold text-strong">{r.name}</p>
                {r.description && (
                  <p className="text-xs text-muted">{r.description}</p>
                )}
                <p className="font-mono text-[11px] text-muted leading-relaxed">
                  {r.permissions.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Audit Logs */}
      <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-accent" aria-hidden="true" />
            <h3 className="text-base font-bold text-strong">
              {isVi ? 'Nhật ký hoạt động quản trị' : 'Admin Activity Log'}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-subtle absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={auditQuery}
                onChange={(e) => setAuditQuery(e.target.value)}
                placeholder={isVi ? 'Tìm theo hành động, người dùng...' : 'Search logs...'}
                aria-label={isVi ? 'Tìm nhật ký hoạt động' : 'Search audit logs'}
                className="field field-sm field-icon"
              />
            </div>

            <Select size="sm"
              value={auditCategory}
              onChange={(value) => setAuditCategory(value as AuditCategory)}
              aria-label={isVi ? 'Lọc theo nhóm hành động' : 'Filter audit category'}
            >
              <option value="all">{isVi ? 'Tất cả nhóm' : 'All categories'}</option>
              <option value="cms">{isVi ? 'Nội dung & Xuất bản' : 'Content & Publish'}</option>
              <option value="ai">{isVi ? 'Công cụ AI' : 'AI Tools'}</option>
              <option value="delete">{isVi ? 'Lưu trữ / Xóa' : 'Archive / Delete'}</option>
              <option value="iam">{isVi ? 'Nhân sự & Cấu hình' : 'Staff & Settings'}</option>
            </Select>

            <ViewModeToggle
              value={auditView}
              onChange={setAuditView}
              labels={{
                grid: isVi ? 'Xem dạng thẻ' : 'Grid view',
                list: isVi ? 'Xem dạng danh sách' : 'List view',
              }}
            />
          </div>
        </div>

        <GridList
          items={filteredLogs}
          keyFor={(entry) => entry.id}
          viewMode={auditView}
          emptyIcon={<History className="w-5 h-5" aria-hidden="true" />}
          emptyTitle={
            logs.length === 0
              ? isVi
                ? 'Chưa có nhật ký thao tác nào'
                : 'No audit logs recorded yet'
              : isVi
                ? 'Không tìm thấy bản ghi nhật ký phù hợp'
                : 'No audit log entries match your filter'
          }
          emptyDescription={
            logs.length === 0
              ? isVi
                ? 'Mọi thao tác quản trị sẽ được ghi lại tại đây.'
                : 'Administrative actions will be recorded here.'
              : undefined
          }
          totalLabel={(count) =>
            isVi ? `${count} bản ghi nhật ký` : `${count} audit entries`
          }
          renderItem={(entry) => (
            <div className="h-full rounded-xl border border-hairline glass-strong p-3 flex flex-col gap-1.5 sm:flex-row sm:items-start sm:gap-4">
              <span className="sm:w-40 shrink-0 text-xs text-muted tabular-nums">
                {new Date(entry.at).toLocaleString(isVi ? 'vi-VN' : 'en-US')}
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-strong">
                    {entry.actorName}
                  </span>
                  <span className="font-mono text-[11px] text-muted border border-hairline rounded-md px-1.5 py-0.5 break-all">
                    {entry.action}
                  </span>
                </p>
                <p className="text-xs text-strong break-words">{entry.summary}</p>
              </div>
            </div>
          )}
        />
      </section>

      <Modal
        open={Boolean(editingUser)}
        onClose={() => {
          if (!updatingId) setEditingUser(null);
        }}
        title={isVi ? 'Cập nhật vai trò nhân sự' : 'Update Staff Role'}
        description={
          editingUser
            ? `${editingUser.displayName ?? editingUser.email} (${editingUser.email})`
            : undefined
        }
        sizeClassName="max-w-md"
        busy={Boolean(updatingId)}
        closeLabel={isVi ? 'Đóng' : 'Close'}
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={Boolean(updatingId)}
              onClick={() => setEditingUser(null)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              form="staff-role-edit-form"
              variant="primary"
              size="md"
              disabled={
                Boolean(updatingId) ||
                !editingUser ||
                draftRole === editingUser.role
              }
              icon={<Save className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {updatingId
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Lưu vai trò'
                  : 'Save role'}
            </Button>
          </>
        }
      >
        {editingUser && (
          <form
            id="staff-role-edit-form"
            onSubmit={handleSaveRoleModal}
            className="space-y-4"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Vai trò phân quyền' : 'Assigned Role'}
              </span>
              <Select
                size="lg"
                value={draftRole}
                onChange={(value) => setDraftRole(value as UserRole)}
              >
                <option value="teacher">
                  {messages.parent.roleTeacher} (teacher)
                </option>
                <option value="admin">
                  {messages.parent.roleAdmin} (admin)
                </option>
              </Select>
            </label>
            <p className="text-xs text-muted leading-relaxed rounded-xl border border-hairline surface-muted p-3">
              {draftRole === 'admin'
                ? isVi
                  ? 'Quản trị viên có quyền xuất bản học liệu, quản lý cấu hình hệ thống, thông báo và lưu trữ/khôi phục dữ liệu.'
                  : 'Administrators can publish curriculum, manage system settings, notifications, and archive/restore records.'
                : isVi
                  ? 'Giáo viên có thể soạn thảo bản nháp bài học, truyện kể, tải lên học liệu và gửi duyệt nội dung.'
                  : 'Teachers can draft lessons and stories, upload learning media, and submit content for review.'}
            </p>
          </form>
        )}
      </Modal>
    </div>
  );
}
