'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  History,
  KeyRound,
  Lock,
  RefreshCw,
  Save,
  Search,
  Shield,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from 'lucide-react';
import type {
  AuthUserProfile,
  ManagedUserRecord,
  StaffAuditLogEntry,
  StaffRoleRecord,
  UserRole,
} from '@/packages/contracts/types';
import { isRootRoleList, isRootStaff } from '@/packages/contracts/permissions';
import type { UiMessages } from '@/lib/i18n/messages';
import { apiClient } from '@/lib/apiClient';
import { ActionMenu } from '@/components/tm-ui/ActionMenu';
import { Button } from '@/components/tm-ui/Button';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';
import { Select } from '@/components/tm-ui/Select';
import { SlideOver } from '@/components/tm-ui/SlideOver';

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
        !actionLower.includes('staff') &&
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
  const actorIsRoot = isRootStaff(authUser);

  const [users, setUsers] = useState<ManagedUserRecord[]>([]);
  const [roles, setRoles] = useState<StaffRoleRecord[]>([]);
  const [logs, setLogs] = useState<StaffAuditLogEntry[]>([]);
  const [iamSource, setIamSource] = useState<'tm-auth' | 'local'>('tm-auth');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newRole, setNewRole] = useState<'teacher' | 'admin'>('teacher');
  const [newPassword, setNewPassword] = useState('');
  const [createBusy, setCreateBusy] = useState(false);

  const [editingUser, setEditingUser] = useState<ManagedUserRecord | null>(null);
  const [draftRole, setDraftRole] = useState<'teacher' | 'admin'>('teacher');
  const [draftDisplayName, setDraftDisplayName] = useState('');

  const [resetUser, setResetUser] = useState<ManagedUserRecord | null>(null);
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirm, setResetConfirm] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<ManagedUserRecord | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const [auditQuery, setAuditQuery] = useState('');
  const [auditView, setAuditView] = useState<'list' | 'grid'>('list');
  const [auditCategory, setAuditCategory] = useState<AuditCategory>('all');

  const refreshLogs = useCallback(async () => {
    const logsRes = await apiClient.listAuditLogs(40).catch(() => null);
    if (logsRes) setLogs(logsRes.logs);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [usersRes, rolesRes, logsRes] = await Promise.all([
        apiClient.listAdminUsers(),
        apiClient.listStaffRoles().catch(() => ({ roles: [], source: 'tm-auth' as const })),
        apiClient.listAuditLogs(40).catch(() => ({ logs: [], source: 'tm-auth' as const })),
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

  const openCreate = () => {
    setNewEmail('');
    setNewUsername('');
    setNewDisplayName('');
    setNewRole('teacher');
    setNewPassword('');
    setError(null);
    setCreateOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || newPassword.length < 8) {
      setError(
        isVi
          ? 'Vui lòng nhập email hợp lệ và mật khẩu tối thiểu 8 ký tự.'
          : 'Please enter a valid email and a password of at least 8 characters.'
      );
      return;
    }
    setCreateBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.createStaffUser({
        email: newEmail.trim(),
        username: newUsername.trim() || undefined,
        displayName: newDisplayName.trim() || undefined,
        role: newRole,
        password: newPassword,
      });
      setUsers((prev) => [...prev, res.user]);
      setNotice(
        isVi
          ? `Đã tạo tài khoản ${res.user.email} trên MongoDB.`
          : `Created account ${res.user.email} in MongoDB.`
      );
      setCreateOpen(false);
      await refreshLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create staff account'
      );
    } finally {
      setCreateBusy(false);
    }
  };

  const openEditUser = (user: ManagedUserRecord) => {
    setDraftRole(user.role === 'admin' ? 'admin' : 'teacher');
    setDraftDisplayName(user.displayName ?? '');
    setError(null);
    setEditingUser(user);
  };

  const handleSaveEditModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setUpdatingId(editingUser.userId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateStaffUser(editingUser.userId, {
        role: draftRole,
        displayName: draftDisplayName.trim() || undefined,
      });
      setUsers((prev) =>
        prev.map((u) => (u.userId === editingUser.userId ? res.user : u))
      );
      setNotice(
        isVi
          ? `Đã cập nhật tài khoản ${res.user.email}.`
          : `Updated account ${res.user.email}.`
      );
      setEditingUser(null);
      await refreshLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update staff account'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const openResetPassword = (user: ManagedUserRecord) => {
    setResetPassword('');
    setResetConfirm('');
    setError(null);
    setResetUser(user);
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetUser) return;
    if (resetPassword.length < 8) {
      setError(
        isVi
          ? 'Mật khẩu mới cần tối thiểu 8 ký tự.'
          : 'New password must be at least 8 characters.'
      );
      return;
    }
    if (resetPassword !== resetConfirm) {
      setError(
        isVi
          ? 'Mật khẩu xác nhận không khớp.'
          : 'Password confirmation does not match.'
      );
      return;
    }
    setUpdatingId(resetUser.userId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.updateStaffUser(resetUser.userId, {
        password: resetPassword,
      });
      setNotice(
        isVi
          ? `Đã đặt lại mật khẩu và thu hồi phiên đăng nhập cũ của ${resetUser.email}.`
          : `Password reset and old sessions revoked for ${resetUser.email}.`
      );
      setResetUser(null);
      await refreshLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reset staff password'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async (user: ManagedUserRecord) => {
    const nextActive = !(user.isActive ?? true);
    setUpdatingId(user.userId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateStaffUser(user.userId, {
        isActive: nextActive,
      });
      setUsers((prev) =>
        prev.map((u) => (u.userId === user.userId ? res.user : u))
      );
      setNotice(
        nextActive
          ? isVi
            ? `Đã mở khóa tài khoản ${res.user.email}.`
            : `Unlocked ${res.user.email}.`
          : isVi
            ? `Đã khóa tài khoản ${res.user.email} và thu hồi phiên đăng nhập.`
            : `Deactivated ${res.user.email} and revoked active sessions.`
      );
      await refreshLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update account status'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteStaffUser(deleteTarget.userId);
      setUsers((prev) => prev.filter((u) => u.userId !== deleteTarget.userId));
      setNotice(
        isVi
          ? `Đã xóa tài khoản ${deleteTarget.email} khỏi MongoDB.`
          : `Deleted ${deleteTarget.email} from MongoDB.`
      );
      setDeleteTarget(null);
      await refreshLogs();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete staff account'
      );
    } finally {
      setDeleteBusy(false);
    }
  };

  const filteredLogs = filterAuditLogs(logs, auditQuery, auditCategory);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-hairline glass-strong p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-accent">
              <Users className="w-4 h-4" aria-hidden="true" />
              <span>{isVi ? 'Quản lý nhân sự' : 'Staff Management'}</span>
              <span className="text-[11px] font-mono text-muted border border-hairline rounded-md px-1.5 py-0.5">
                {iamSource === 'tm-auth' ? 'TM-Auth · MongoDB' : 'Local IAM'}
              </span>
            </div>
            <h2 className="text-xl font-bold text-strong">
              {isVi
                ? 'Nhân sự quản trị & Phân quyền'
                : 'Staff Accounts & Permissions'}
            </h2>
            <p className="text-sm text-muted">
              {isVi
                ? 'Tài khoản Root và Admin cấu hình qua biến môi trường (ROOT_* / ADMIN_*) được tự động đồng bộ vào MongoDB và luôn được bảo vệ. Các tài khoản nhân sự khác được quản lý trực tiếp trên MongoDB.'
                : 'Root and Admin accounts configured via env (ROOT_* / ADMIN_*) sync automatically to MongoDB and remain protected. Additional staff accounts are managed directly in MongoDB.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={openCreate}
              icon={<UserPlus className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {isVi ? 'Thêm nhân sự' : 'Add staff'}
            </Button>
          </div>
        </div>

        {notice && <p className="notice notice-success">{notice}</p>}
        {error && <p className="notice notice-warning">{error}</p>}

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
                  <th className="py-3 pr-4">
                    {isVi ? 'Tài khoản' : 'Staff Account'}
                  </th>
                  <th className="py-3 px-4">{isVi ? 'Vai trò' : 'Role'}</th>
                  <th className="py-3 px-4">{isVi ? 'Nguồn' : 'Source'}</th>
                  <th className="py-3 pl-4 text-right">
                    {isVi ? 'Thao tác' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {users.map((user) => {
                  const isSelf = user.userId === authUser.id;
                  const isRowRoot = isRootRoleList(user.roles);
                  const isEnvManaged = user.managedBy === 'env';
                  const isActive = user.isActive ?? true;
                  const busy = updatingId === user.userId;
                  const canManageRow =
                    !isEnvManaged &&
                    !isSelf &&
                    (!isRowRoot || actorIsRoot) &&
                    (user.role !== 'admin' || actorIsRoot);

                  return (
                    <tr key={user.userId} className={!isActive ? 'opacity-65' : ''}>
                      <td className="py-3.5 pr-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-semibold text-strong">
                            {user.displayName ?? user.email}
                          </p>
                          {!isActive && (
                            <span className="text-[10px] font-medium text-danger border border-danger/30 bg-danger-soft rounded-md px-1.5 py-0.5">
                              {isVi ? 'Đã khóa' : 'Locked'}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted">
                          {user.email}
                          {user.username ? ` · @${user.username}` : ''}
                        </p>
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
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-[11px] text-muted border border-hairline rounded-md px-1.5 py-0.5">
                          {isEnvManaged ? 'ENV' : 'MongoDB'}
                        </span>
                      </td>
                      <td className="py-3.5 pl-4 text-right">
                        {isSelf ? (
                          <span className="text-xs text-subtle">
                            {isVi ? 'Phiên hiện tại' : 'Current session'}
                          </span>
                        ) : isEnvManaged ? (
                          <span className="text-xs text-subtle">
                            {isVi ? 'Quản lý qua ENV' : 'Managed by ENV'}
                          </span>
                        ) : !canManageRow ? (
                          <span className="text-xs text-subtle">
                            {isVi ? 'Chỉ Root' : 'Root only'}
                          </span>
                        ) : (
                          <ActionMenu
                            label={
                              isVi
                                ? `Thao tác với ${user.email}`
                                : `Actions for ${user.email}`
                            }
                            disabled={busy}
                            items={[
                              {
                                key: 'edit',
                                label: isVi ? 'Sửa thông tin / vai trò' : 'Edit / role',
                                icon: <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />,
                                onSelect: () => openEditUser(user),
                              },
                              {
                                key: 'reset-password',
                                label: isVi ? 'Đặt lại mật khẩu' : 'Reset password',
                                icon: <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />,
                                onSelect: () => openResetPassword(user),
                              },
                              {
                                key: 'toggle-active',
                                label: isActive
                                  ? isVi
                                    ? 'Khóa tài khoản'
                                    : 'Lock account'
                                  : isVi
                                    ? 'Mở khóa tài khoản'
                                    : 'Unlock account',
                                icon: isActive ? (
                                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                                ),
                                onSelect: () => void handleToggleActive(user),
                              },
                              {
                                key: 'delete',
                                label: isVi ? 'Xóa tài khoản' : 'Delete account',
                                icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
                                tone: 'danger',
                                hidden: isRowRoot,
                                separatorBefore: true,
                                onSelect: () => setDeleteTarget(user),
                              },
                            ]}
                          />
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

      {roles.length > 0 && (
        <section className="rounded-2xl border border-hairline glass-strong p-5 sm:p-6 space-y-4">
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

      <section className="rounded-2xl border border-hairline glass-strong p-5 sm:p-6 space-y-4">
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

            <Select
              size="sm"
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

      <SlideOver
        open={createOpen}
        onClose={() => {
          if (!createBusy) setCreateOpen(false);
        }}
        title={isVi ? 'Thêm tài khoản nhân sự' : 'Add Staff Account'}
        description={
          isVi
            ? 'Tài khoản mới được mã hóa mật khẩu bằng scrypt và lưu trực tiếp trên MongoDB.'
            : 'New accounts use scrypt-hashed passwords stored directly in MongoDB.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        width="md"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={createBusy}
              onClick={() => setCreateOpen(false)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              form="staff-create-form"
              variant="primary"
              size="md"
              disabled={createBusy}
              icon={<UserPlus className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {createBusy
                ? isVi
                  ? 'Đang tạo...'
                  : 'Creating...'
                : isVi
                  ? 'Tạo tài khoản'
                  : 'Create account'}
            </Button>
          </div>
        }
      >
        <form
          id="staff-create-form"
          onSubmit={handleCreateSubmit}
          className="space-y-4"
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">Email</span>
            <input
              type="email"
              required
              maxLength={120}
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="teacher@tm-lingo.app"
              className="field"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Tên đăng nhập (tùy chọn)' : 'Username (optional)'}
            </span>
            <input
              type="text"
              maxLength={60}
              autoCapitalize="none"
              spellCheck={false}
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder={isVi ? 'Tự lấy theo email nếu để trống' : 'Defaults from email'}
              className="field"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Tên hiển thị' : 'Display name'}
            </span>
            <input
              type="text"
              maxLength={80}
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder={isVi ? 'Cô Minh Anh' : 'Ms. Anna'}
              className="field"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Vai trò' : 'Role'}
            </span>
            <Select
              size="lg"
              value={newRole}
              onChange={(value) => setNewRole(value as 'teacher' | 'admin')}
            >
              <option value="teacher">
                {messages.parent.roleTeacher} (teacher)
              </option>
              {actorIsRoot && (
                <option value="admin">
                  {messages.parent.roleAdmin} (admin)
                </option>
              )}
            </Select>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Mật khẩu khởi tạo (≥ 8 ký tự)' : 'Initial password (≥ 8 chars)'}
            </span>
            <PasswordInput
              aria-label={isVi ? 'Mật khẩu khởi tạo' : 'Initial password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
              hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
            />
          </label>
        </form>
      </SlideOver>

      <Modal
        open={Boolean(editingUser)}
        onClose={() => {
          if (!updatingId) setEditingUser(null);
        }}
        title={isVi ? 'Cập nhật tài khoản nhân sự' : 'Update Staff Account'}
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
              disabled={Boolean(updatingId) || !editingUser}
              icon={<Save className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {updatingId
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Lưu thay đổi'
                  : 'Save changes'}
            </Button>
          </>
        }
      >
        {editingUser && (
          <form
            id="staff-role-edit-form"
            onSubmit={handleSaveEditModal}
            className="space-y-4"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên hiển thị' : 'Display name'}
              </span>
              <input
                type="text"
                maxLength={80}
                value={draftDisplayName}
                onChange={(e) => setDraftDisplayName(e.target.value)}
                className="field"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Vai trò phân quyền' : 'Assigned Role'}
              </span>
              <Select
                size="lg"
                value={draftRole}
                onChange={(value) => setDraftRole(value as UserRole as 'teacher' | 'admin')}
              >
                <option value="teacher">
                  {messages.parent.roleTeacher} (teacher)
                </option>
                {(actorIsRoot || editingUser.role === 'admin') && (
                  <option value="admin">
                    {messages.parent.roleAdmin} (admin)
                  </option>
                )}
              </Select>
            </label>
          </form>
        )}
      </Modal>

      <Modal
        open={Boolean(resetUser)}
        onClose={() => {
          if (!updatingId) setResetUser(null);
        }}
        title={isVi ? 'Đặt lại mật khẩu' : 'Reset Password'}
        description={resetUser?.email}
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
              onClick={() => setResetUser(null)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              form="staff-reset-password-form"
              variant="primary"
              size="md"
              disabled={Boolean(updatingId)}
              icon={<KeyRound className="w-3.5 h-3.5" aria-hidden="true" />}
            >
              {updatingId
                ? isVi
                  ? 'Đang cập nhật...'
                  : 'Updating...'
                : isVi
                  ? 'Đặt lại mật khẩu'
                  : 'Reset password'}
            </Button>
          </>
        }
      >
        <form
          id="staff-reset-password-form"
          onSubmit={handleResetPasswordSubmit}
          className="space-y-4"
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Mật khẩu mới (≥ 8 ký tự)' : 'New password (≥ 8 chars)'}
            </span>
            <PasswordInput
              aria-label={isVi ? 'Mật khẩu mới' : 'New password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
              hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">
              {isVi ? 'Xác nhận mật khẩu mới' : 'Confirm new password'}
            </span>
            <PasswordInput
              aria-label={isVi ? 'Xác nhận mật khẩu mới' : 'Confirm new password'}
              required
              minLength={8}
              autoComplete="new-password"
              value={resetConfirm}
              onChange={(e) => setResetConfirm(e.target.value)}
              showLabel={isVi ? 'Hiện mật khẩu' : 'Show password'}
              hideLabel={isVi ? 'Ẩn mật khẩu' : 'Hide password'}
            />
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={isVi ? 'Xóa tài khoản nhân sự?' : 'Delete staff account?'}
        description={
          deleteTarget
            ? isVi
              ? `Tài khoản ${deleteTarget.email} và toàn bộ phiên đăng nhập sẽ bị xóa khỏi MongoDB.`
              : `Account ${deleteTarget.email} and all its active sessions will be removed from MongoDB.`
            : undefined
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
        tone="danger"
        busy={deleteBusy}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => {
          if (!deleteBusy) setDeleteTarget(null);
        }}
      />
    </div>
  );
}
