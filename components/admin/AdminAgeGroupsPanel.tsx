'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Pencil,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { z } from 'zod';
import type {
  AgeGroupConfig,
  AgeGroupStage,
  AgeGroupUiProfile,
  ContentStatus,
  DeleteMode,
  LearningLevel,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';

interface AdminAgeGroupsPanelProps {
  interfaceLocale: string;
  canPublish: boolean;
  canHardDelete?: boolean;
  onAgeGroupsUpdated: () => void;
}

const ACCENT_PREVIEW: Record<AgeGroupUiProfile['accentTone'], string> = {
  sky: 'bg-accent-soft border border-accent',
  emerald: 'bg-success-soft border border-success',
  amber: 'bg-warning-soft border border-warning',
  indigo: 'bg-accent-soft border border-accent',
  violet: 'bg-accent-soft border border-accent',
};

const ageGroupFormSchema = z
  .object({
    id: z
      .string()
      .trim()
      .min(2, 'Mã nhóm tuổi tối thiểu 2 ký tự')
      .max(32)
      .regex(/^[a-z0-9][a-z0-9-_]*$/, 'Chỉ dùng chữ thường, số, gạch ngang (-)'),
    stage: z.enum([
      'preschool',
      'primary_lower',
      'primary_upper',
      'middle_school',
      'high_school',
      'custom',
    ]),
    minAge: z.number().int().min(2).max(25),
    maxAge: z.number().int().min(3).max(30),
    nameVi: z.string().trim().min(2, 'Vui lòng nhập tên tiếng Việt').max(80),
    nameEn: z.string().trim().min(2, 'Vui lòng nhập tên tiếng Anh').max(80),
    gradeRangeVi: z.string().trim().max(64),
    gradeRangeEn: z.string().trim().max(64),
    cefrRange: z.string().trim().min(2).max(32),
    defaultLearningLevel: z.enum([
      'starter',
      'foundation',
      'elementary',
      'intermediate',
      'upper_intermediate',
      'advanced',
    ]),
    contentStatus: z.enum(['ready', 'partial', 'planned']),
  })
  .refine((data) => data.maxAge >= data.minAge, {
    message: 'Tuổi tối đa phải lớn hơn hoặc bằng tuổi tối thiểu',
  });

export function AdminAgeGroupsPanel({
  interfaceLocale,
  canPublish,
  canHardDelete = false,
  onAgeGroupsUpdated,
}: AdminAgeGroupsPanelProps) {
  const isVi = interfaceLocale === 'vi';
  const [ageGroups, setAgeGroups] = useState<AgeGroupConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [viewFilter, setViewFilter] = useState<'active' | 'archived'>('active');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  // Unified Create / Edit Modal state
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingGroup, setEditingGroup] = useState<AgeGroupConfig | null>(null);
  const [formId, setFormId] = useState('');
  const [formStage, setFormStage] = useState<AgeGroupStage>('custom');
  const [formMinAge, setFormMinAge] = useState(6);
  const [formMaxAge, setFormMaxAge] = useState(8);
  const [formGradesText, setFormGradesText] = useState('1, 2, 3');
  const [formGradeRangeVi, setFormGradeRangeVi] = useState('');
  const [formGradeRangeEn, setFormGradeRangeEn] = useState('');
  const [formNameVi, setFormNameVi] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formDescVi, setFormDescVi] = useState('');
  const [formDescEn, setFormDescEn] = useState('');
  const [formCefr, setFormCefr] = useState('Pre-A1 – A1');
  const [formLevel, setFormLevel] = useState<LearningLevel>('foundation');
  const [formStatus, setFormStatus] = useState<ContentStatus>('planned');

  // Adaptive UI profile fields inside modal
  const [uiDensity, setUiDensity] =
    useState<AgeGroupUiProfile['visualDensity']>('low');
  const [uiIllustration, setUiIllustration] =
    useState<AgeGroupUiProfile['illustrationEmphasis']>('balanced');
  const [uiAccentTone, setUiAccentTone] =
    useState<AgeGroupUiProfile['accentTone']>('sky');
  const [uiPacing, setUiPacing] =
    useState<AgeGroupUiProfile['interactionPacing']>('guided-step');
  const [uiDailyMinutes, setUiDailyMinutes] = useState(15);
  const [uiAudioSpeed, setUiAudioSpeed] = useState(0.92);
  const [uiShowPhonetics, setUiShowPhonetics] = useState(true);
  const [uiShowBilingual, setUiShowBilingual] = useState(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadAgeGroups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAdminAgeGroups({ includeArchived: true });
      setAgeGroups(res.ageGroups);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load age groups'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgeGroups();
  }, [loadAgeGroups]);

  const activeItems = ageGroups.filter((g) => !g.archivedAt);
  const archivedItems = ageGroups.filter((g) => Boolean(g.archivedAt));
  const visibleItems = viewFilter === 'active' ? activeItems : archivedItems;

  const openCreateModal = () => {
    setEditingGroup(null);
    setFormId('');
    setFormStage('custom');
    setFormMinAge(19);
    setFormMaxAge(22);
    setFormGradesText('');
    setFormGradeRangeVi('');
    setFormGradeRangeEn('');
    setFormNameVi('');
    setFormNameEn('');
    setFormDescVi('');
    setFormDescEn('');
    setFormCefr('B2 – C1');
    setFormLevel('advanced');
    setFormStatus('planned');
    setUiDensity('medium');
    setUiIllustration('text-focused');
    setUiAccentTone('indigo');
    setUiPacing('self-paced');
    setUiDailyMinutes(30);
    setUiAudioSpeed(1.0);
    setUiShowPhonetics(true);
    setUiShowBilingual(true);
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (group: AgeGroupConfig) => {
    setEditingGroup(group);
    setFormId(group.id);
    setFormStage(group.stage);
    setFormMinAge(group.minAge);
    setFormMaxAge(group.maxAge);
    setFormGradesText(group.grades.join(', '));
    setFormGradeRangeVi(group.gradeRange.vi);
    setFormGradeRangeEn(group.gradeRange.en);
    setFormNameVi(group.displayNames.vi);
    setFormNameEn(group.displayNames.en);
    setFormDescVi(group.descriptions.vi);
    setFormDescEn(group.descriptions.en);
    setFormCefr(group.cefrRange);
    setFormLevel(group.defaultLearningLevel);
    setFormStatus(group.contentStatus);
    setUiDensity(group.uiProfile.visualDensity);
    setUiIllustration(group.uiProfile.illustrationEmphasis);
    setUiAccentTone(group.uiProfile.accentTone);
    setUiPacing(group.uiProfile.interactionPacing);
    setUiDailyMinutes(group.uiProfile.defaultDailyMinutes);
    setUiAudioSpeed(group.uiProfile.defaultAudioSpeed);
    setUiShowPhonetics(group.uiProfile.showPhoneticsByDefault);
    setUiShowBilingual(group.uiProfile.showBilingualExplanation);
    setFormError(null);
    setModalMode('edit');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPublish) return;
    setFormError(null);

    const parsed = ageGroupFormSchema.safeParse({
      id: formId.trim().toLowerCase(),
      stage: formStage,
      minAge: Number(formMinAge),
      maxAge: Number(formMaxAge),
      nameVi: formNameVi.trim(),
      nameEn: formNameEn.trim(),
      gradeRangeVi: formGradeRangeVi.trim(),
      gradeRangeEn: formGradeRangeEn.trim(),
      cefrRange: formCefr.trim() || 'A2 – B1',
      defaultLearningLevel: formLevel,
      contentStatus: formStatus,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.');
      return;
    }

    const parsedGrades = formGradesText
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isInteger(n) && n >= 1 && n <= 12);

    const gradeVi =
      parsed.data.gradeRangeVi ||
      `${parsed.data.minAge}–${parsed.data.maxAge} tuổi`;
    const gradeEn =
      parsed.data.gradeRangeEn ||
      `Ages ${parsed.data.minAge}–${parsed.data.maxAge}`;

    const uiProfile: AgeGroupUiProfile = {
      ...(editingGroup?.uiProfile ?? {
        typographyScale: parsed.data.minAge >= 12 ? 'standard' : 'comfortable',
        touchTarget: parsed.data.minAge >= 12 ? 'md' : 'lg',
        recommendedModes: [
          'guided',
          'flashcards',
          'listening',
          'game',
          'explore',
          'story',
        ],
        gamificationStyle:
          parsed.data.minAge >= 15 ? 'progress-metrics' : 'badges-streaks',
      }),
      visualDensity: uiDensity,
      illustrationEmphasis: uiIllustration,
      accentTone: uiAccentTone,
      interactionPacing: uiPacing,
      defaultDailyMinutes: Math.max(5, Math.min(90, Number(uiDailyMinutes) || 15)),
      defaultAudioSpeed: Math.max(0.7, Math.min(1.25, Number(uiAudioSpeed) || 0.92)),
      showPhoneticsByDefault: uiShowPhonetics,
      showBilingualExplanation: uiShowBilingual,
    };

    setSaving(true);
    setNotice(null);
    try {
      if (modalMode === 'create') {
        await apiClient.createAdminAgeGroup({
          id: parsed.data.id,
          stage: parsed.data.stage,
          minAge: parsed.data.minAge,
          maxAge: parsed.data.maxAge,
          grades: parsedGrades,
          gradeRange: { vi: gradeVi, en: gradeEn },
          displayNames: { vi: parsed.data.nameVi, en: parsed.data.nameEn },
          shortLabels: {
            vi: `${parsed.data.minAge}–${parsed.data.maxAge} tuổi · ${gradeVi}`,
            en: `Ages ${parsed.data.minAge}–${parsed.data.maxAge} · ${gradeEn}`,
          },
          descriptions: {
            vi:
              formDescVi.trim() ||
              `Lộ trình học tập dành riêng cho nhóm ${parsed.data.nameVi}.`,
            en:
              formDescEn.trim() ||
              `Tailored learning pathway for ${parsed.data.nameEn}.`,
          },
          cefrRange: parsed.data.cefrRange,
          defaultLearningLevel: parsed.data.defaultLearningLevel,
          contentStatus: parsed.data.contentStatus,
          enabled: true,
          sortOrder: ageGroups.length + 1,
          uiProfile,
        });
        setNotice(
          isVi
            ? `Đã thêm nhóm tuổi "${parsed.data.nameVi}".`
            : `Added age group "${parsed.data.nameEn}".`
        );
      } else if (editingGroup) {
        const res = await apiClient.updateAdminAgeGroup(editingGroup.id, {
          stage: parsed.data.stage,
          minAge: parsed.data.minAge,
          maxAge: parsed.data.maxAge,
          grades: parsedGrades,
          gradeRange: { vi: gradeVi, en: gradeEn },
          displayNames: { vi: parsed.data.nameVi, en: parsed.data.nameEn },
          shortLabels: {
            vi: `${parsed.data.minAge}–${parsed.data.maxAge} tuổi · ${gradeVi}`,
            en: `Ages ${parsed.data.minAge}–${parsed.data.maxAge} · ${gradeEn}`,
          },
          descriptions: {
            vi: formDescVi.trim() || editingGroup.descriptions.vi,
            en: formDescEn.trim() || editingGroup.descriptions.en,
          },
          cefrRange: parsed.data.cefrRange,
          defaultLearningLevel: parsed.data.defaultLearningLevel,
          contentStatus: parsed.data.contentStatus,
          uiProfile,
        });
        setAgeGroups((prev) =>
          prev.map((item) =>
            item.id === editingGroup.id ? res.ageGroup : item
          )
        );
        setNotice(
          isVi
            ? `Đã cập nhật nhóm tuổi "${res.ageGroup.displayNames.vi}".`
            : `Updated age group "${res.ageGroup.displayNames.en}".`
        );
      }

      setModalMode(null);
      await loadAgeGroups();
      onAgeGroupsUpdated();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save age group'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (group: AgeGroupConfig) => {
    if (!canPublish) return;
    setBusyId(group.id);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateAdminAgeGroup(group.id, {
        enabled: !group.enabled,
      });
      setAgeGroups((prev) =>
        prev.map((item) => (item.id === group.id ? res.ageGroup : item))
      );
      onAgeGroupsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string, mode: DeleteMode) => {
    if (!canPublish) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAdminAgeGroup(id, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? `Đã xóa vĩnh viễn nhóm tuổi ${id}.`
            : `Permanently deleted age group ${id}.`
          : isVi
            ? `Đã lưu trữ nhóm tuổi ${id}.`
            : `Archived age group ${id}.`
      );
      await loadAgeGroups();
      onAgeGroupsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (id: string) => {
    if (!canPublish) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      await apiClient.restoreAdminAgeGroup(id);
      setNotice(
        isVi ? `Đã khôi phục nhóm tuổi ${id}.` : `Restored age group ${id}.`
      );
      await loadAgeGroups();
      onAgeGroupsUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewFilter('active')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              viewFilter === 'active'
                ? 'surface-selected text-strong'
                : 'border-hairline surface-muted text-muted hover:text-strong'
            }`}
          >
            {isVi
              ? `Đang hoạt động (${activeItems.length})`
              : `Active (${activeItems.length})`}
          </button>
          <button
            type="button"
            onClick={() => setViewFilter('archived')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
              viewFilter === 'archived'
                ? 'surface-selected text-strong'
                : 'border-hairline surface-muted text-muted hover:text-strong'
            }`}
          >
            {isVi
              ? `Đã lưu trữ (${archivedItems.length})`
              : `Archived (${archivedItems.length})`}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ViewModeToggle
            value={viewMode}
            onChange={setViewMode}
            labels={{
              list: isVi ? 'Danh sách' : 'List',
              grid: isVi ? 'Lưới' : 'Grid',
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadAgeGroups()}
            icon={
              <RefreshCw
                className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
              />
            }
          >
            {isVi ? 'Làm mới' : 'Refresh'}
          </Button>
          {canPublish && (
            <Button
              variant="primary"
              size="sm"
              onClick={openCreateModal}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              {isVi ? 'Thêm nhóm tuổi' : 'Add Age Group'}
            </Button>
          )}
        </div>
      </div>

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      <GridList
        items={visibleItems}
        keyFor={(group) => group.id}
        viewMode={viewMode}
        loading={loading && ageGroups.length === 0}
        loadingLabel={isVi ? 'Đang tải nhóm tuổi...' : 'Loading age groups...'}
        totalLabel={(count) =>
          isVi ? `${count} nhóm tuổi` : `${count} age groups`
        }
        emptyIcon={<GraduationCap className="w-5 h-5" />}
        emptyTitle={
          viewFilter === 'archived'
            ? isVi
              ? 'Chưa có nhóm tuổi nào bị lưu trữ'
              : 'No archived age groups'
            : isVi
              ? 'Chưa có nhóm tuổi nào'
              : 'No age groups configured'
        }
        emptyDescription={
          viewFilter === 'archived'
            ? isVi
              ? 'Nhóm tuổi đã lưu trữ có thể khôi phục tại đây.'
              : 'Archived age groups can be restored here.'
            : isVi
              ? 'Nhấn "Thêm nhóm tuổi" để tạo dải tuổi và giao diện thích ứng mới.'
              : 'Click "Add Age Group" to create a new curriculum band.'
        }
        renderItem={(group) => {
          const isBusy = busyId === group.id;
          const isArchived = Boolean(group.archivedAt);
          return (
            <div className="rounded-xl border border-hairline surface-muted p-4 flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      ACCENT_PREVIEW[group.uiProfile.accentTone]
                    }`}
                  />
                  <h3 className="text-xs sm:text-sm font-semibold text-strong">
                    {isVi ? group.displayNames.vi : group.displayNames.en}
                  </h3>
                  <span className="text-[11px] font-mono text-subtle">
                    {group.id}
                  </span>
                  <span className="rounded-md border border-hairline surface-base px-1.5 py-0.5 text-[10px] font-medium text-muted tabular-nums">
                    {group.minAge}–{group.maxAge} {isVi ? 'tuổi' : 'yrs'} · CEFR{' '}
                    {group.cefrRange}
                  </span>
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  {isVi ? group.descriptions.vi : group.descriptions.en}
                </p>
                <p className="text-[11px] text-subtle tabular-nums">
                  {isVi ? group.gradeRange.vi : group.gradeRange.en} ·{' '}
                  {group.uiProfile.defaultDailyMinutes}{' '}
                  {isVi ? 'phút/ngày' : 'min/day'} ·{' '}
                  {group.uiProfile.defaultAudioSpeed}× ·{' '}
                  {group.uiProfile.visualDensity} density · {group.contentStatus}
                </p>
              </div>

              {canPublish && (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {!isArchived && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleEnabled(group)}
                        className={`px-2 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                          group.enabled
                            ? 'border-accent bg-accent-soft text-accent'
                            : 'border-hairline surface-base text-muted'
                        }`}
                      >
                        {group.enabled
                          ? isVi
                            ? 'Đang bật'
                            : 'Enabled'
                          : isVi
                            ? 'Đang tắt'
                            : 'Disabled'}
                      </button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openEditModal(group)}
                        icon={<Pencil className="w-3.5 h-3.5" />}
                      >
                        {isVi ? 'Chỉnh sửa' : 'Edit'}
                      </Button>
                    </>
                  )}
                  <DeleteActionsControl
                    isArchived={isArchived}
                    isVi={isVi}
                    busy={isBusy}
                    canHardDelete={canHardDelete && !group.isSystem}
                    onDelete={(mode) => handleDelete(group.id, mode)}
                    onRestore={() => handleRestore(group.id)}
                  />
                </div>
              )}
            </div>
          );
        }}
      />

      {/* Unified Create & Edit Age Group Modal */}
      <Modal
        open={modalMode !== null}
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        title={
          modalMode === 'edit'
            ? isVi
              ? `Chỉnh sửa nhóm tuổi (${formId})`
              : `Edit Age Group (${formId})`
            : isVi
              ? 'Thêm nhóm tuổi mới'
              : 'Add New Age Group'
        }
        description={
          isVi
            ? 'Thiết lập thông tin chương trình học, khung CEFR và giao diện thích ứng theo độ tuổi.'
            : 'Configure curriculum stage, CEFR band, and adaptive learner UI settings.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-2xl"
        busy={saving}
        footer={
          <>
            <Button
              variant="secondary"
              size="md"
              disabled={saving}
              onClick={() => setModalMode(null)}
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </Button>
            <Button
              variant="primary"
              size="md"
              type="submit"
              form="age-group-modal-form"
              disabled={saving}
            >
              {saving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : modalMode === 'edit'
                  ? isVi
                    ? 'Lưu thay đổi'
                    : 'Save Changes'
                  : isVi
                    ? 'Tạo nhóm tuổi'
                    : 'Create Age Group'}
            </Button>
          </>
        }
      >
        <form
          id="age-group-modal-form"
          onSubmit={(e) => void handleSaveModal(e)}
          className="space-y-5"
        >
          {formError && <p className="notice notice-warning">{formError}</p>}

          {/* Section 1: Basic Info */}
          <div className="space-y-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
              {isVi ? 'Thông tin cơ bản & CEFR' : 'Curriculum Band & CEFR'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Mã nhóm (ID)' : 'Band ID'} *
                </span>
                <input
                  type="text"
                  required
                  maxLength={32}
                  disabled={modalMode === 'edit'}
                  value={formId}
                  onChange={(e) => setFormId(e.target.value)}
                  placeholder="19-22"
                  className="field field-sm font-mono disabled:opacity-60"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tên (Tiếng Việt)' : 'Name (VI)'} *
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formNameVi}
                  onChange={(e) => setFormNameVi(e.target.value)}
                  placeholder="Tiểu học cơ bản"
                  className="field field-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tên (English)' : 'Name (EN)'} *
                </span>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={formNameEn}
                  onChange={(e) => setFormNameEn(e.target.value)}
                  placeholder="Lower Primary"
                  className="field field-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tuổi tối thiểu' : 'Min age'}
                </span>
                <input
                  type="number"
                  min={2}
                  max={25}
                  value={formMinAge}
                  onChange={(e) => setFormMinAge(Number(e.target.value) || 3)}
                  className="field field-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tuổi tối đa' : 'Max age'}
                </span>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={formMaxAge}
                  onChange={(e) => setFormMaxAge(Number(e.target.value) || 5)}
                  className="field field-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Khung CEFR' : 'CEFR Range'}
                </span>
                <input
                  type="text"
                  maxLength={32}
                  value={formCefr}
                  onChange={(e) => setFormCefr(e.target.value)}
                  placeholder="A1 – A2"
                  className="field field-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Khối lớp (1-12)' : 'Grades (1-12)'}
                </span>
                <input
                  type="text"
                  maxLength={40}
                  value={formGradesText}
                  onChange={(e) => setFormGradesText(e.target.value)}
                  placeholder="1, 2, 3"
                  className="field field-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Cấp học' : 'Stage'}
                </span>
                <Select
                  size="sm"
                  value={formStage}
                  onChange={(v) => setFormStage(v as AgeGroupStage)}
                >
                  <option value="preschool">Preschool (Mầm non)</option>
                  <option value="primary_lower">Primary Lower (Lớp 1–3)</option>
                  <option value="primary_upper">Primary Upper (Lớp 4–5)</option>
                  <option value="middle_school">Middle School (Lớp 6–9)</option>
                  <option value="high_school">High School (Lớp 10–12)</option>
                  <option value="custom">Custom</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Trình độ mặc định' : 'Default Level'}
                </span>
                <Select
                  size="sm"
                  value={formLevel}
                  onChange={(v) => setFormLevel(v as LearningLevel)}
                >
                  <option value="starter">Starter</option>
                  <option value="foundation">Foundation</option>
                  <option value="elementary">Elementary</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="upper_intermediate">Upper Intermediate</option>
                  <option value="advanced">Advanced</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Trạng thái học liệu' : 'Content Status'}
                </span>
                <Select
                  size="sm"
                  value={formStatus}
                  onChange={(v) => setFormStatus(v as ContentStatus)}
                >
                  <option value="ready">Ready</option>
                  <option value="partial">Partial</option>
                  <option value="planned">Planned</option>
                </Select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Nhãn lớp (VI)' : 'Grade label (VI)'}
                </span>
                <input
                  type="text"
                  maxLength={64}
                  value={formGradeRangeVi}
                  onChange={(e) => setFormGradeRangeVi(e.target.value)}
                  placeholder="Lớp 1 – Lớp 3"
                  className="field field-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Nhãn lớp (EN)' : 'Grade label (EN)'}
                </span>
                <input
                  type="text"
                  maxLength={64}
                  value={formGradeRangeEn}
                  onChange={(e) => setFormGradeRangeEn(e.target.value)}
                  placeholder="Grades 1 – 3"
                  className="field field-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Mô tả lộ trình (VI)' : 'Description (VI)'}
                </span>
                <input
                  type="text"
                  maxLength={180}
                  value={formDescVi}
                  onChange={(e) => setFormDescVi(e.target.value)}
                  className="field field-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Mô tả lộ trình (EN)' : 'Description (EN)'}
                </span>
                <input
                  type="text"
                  maxLength={180}
                  value={formDescEn}
                  onChange={(e) => setFormDescEn(e.target.value)}
                  className="field field-sm"
                />
              </label>
            </div>
          </div>

          {/* Section 2: Adaptive UI Profile */}
          <div className="space-y-3 pt-4 border-t border-hairline">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-subtle">
              {isVi ? 'Giao diện thích ứng (Adaptive UI)' : 'Adaptive UI Profile'}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Mật độ hiển thị' : 'Visual density'}
                </span>
                <Select
                  size="sm"
                  value={uiDensity}
                  onChange={(v) =>
                    setUiDensity(v as AgeGroupUiProfile['visualDensity'])
                  }
                >
                  <option value="low">Low (Thoáng)</option>
                  <option value="medium">Medium (Cân bằng)</option>
                  <option value="high">High (Chuyên sâu)</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Trọng tâm minh họa' : 'Illustration emphasis'}
                </span>
                <Select
                  size="sm"
                  value={uiIllustration}
                  onChange={(v) =>
                    setUiIllustration(
                      v as AgeGroupUiProfile['illustrationEmphasis']
                    )
                  }
                >
                  <option value="picture-first">Picture-first</option>
                  <option value="balanced">Balanced</option>
                  <option value="text-focused">Text-focused</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Nhịp tương tác' : 'Interaction pacing'}
                </span>
                <Select
                  size="sm"
                  value={uiPacing}
                  onChange={(v) =>
                    setUiPacing(v as AgeGroupUiProfile['interactionPacing'])
                  }
                >
                  <option value="child-led">Child-led</option>
                  <option value="guided-step">Guided-step</option>
                  <option value="self-paced">Self-paced</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tông màu nhấn' : 'Accent tone'}
                </span>
                <Select
                  size="sm"
                  value={uiAccentTone}
                  onChange={(v) =>
                    setUiAccentTone(v as AgeGroupUiProfile['accentTone'])
                  }
                >
                  <option value="sky">Sky</option>
                  <option value="emerald">Emerald</option>
                  <option value="amber">Amber</option>
                  <option value="indigo">Indigo</option>
                  <option value="violet">Violet</option>
                </Select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Mục tiêu phút/ngày' : 'Daily minutes'}
                </span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={uiDailyMinutes}
                  onChange={(e) =>
                    setUiDailyMinutes(Number(e.target.value) || 15)
                  }
                  className="field field-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-medium text-strong">
                  {isVi ? 'Tốc độ đọc mặc định' : 'Audio speed'}
                </span>
                <input
                  type="number"
                  step="0.02"
                  min={0.7}
                  max={1.25}
                  value={uiAudioSpeed}
                  onChange={(e) =>
                    setUiAudioSpeed(Number(e.target.value) || 0.92)
                  }
                  className="field field-sm tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs text-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={uiShowPhonetics}
                  onChange={(e) => setUiShowPhonetics(e.target.checked)}
                  className="h-3.5 w-3.5 accent-current"
                />
                <span>
                  {isVi
                    ? 'Hiển thị phiên âm IPA mặc định'
                    : 'Show IPA phonetics by default'}
                </span>
              </label>
              <label className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs text-strong cursor-pointer">
                <input
                  type="checkbox"
                  checked={uiShowBilingual}
                  onChange={(e) => setUiShowBilingual(e.target.checked)}
                  className="h-3.5 w-3.5 accent-current"
                />
                <span>
                  {isVi
                    ? 'Hiển thị giải thích song ngữ'
                    : 'Show bilingual explanations'}
                </span>
              </label>
            </div>
          </div>
        </form>
      </Modal>
    </section>
  );
}
