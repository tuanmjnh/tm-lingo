'use client';

import { useCallback, useEffect, useState } from 'react';
import { Globe, Pencil, Plus, RefreshCw } from 'lucide-react';
import { z } from 'zod';
import type { DeleteMode, LocaleConfig } from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { AdminVoicesSection } from '@/components/admin/AdminVoicesSection';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';
import { Modal } from '@/components/tm-ui/Modal';
import { Button } from '@/components/tm-ui/Button';

interface AdminLanguagesPanelProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
  onLanguagesUpdated: () => void;
}

const PROTECTED_CORE_LOCALES = new Set(['en', 'vi']);

const TOGGLE_FIELDS = [
  { field: 'enabled', vi: 'Bật', en: 'Enabled' },
  { field: 'uiEnabled', vi: 'UI', en: 'UI' },
  { field: 'learningEnabled', vi: 'Học', en: 'Learn' },
  { field: 'explanationEnabled', vi: 'Giải thích', en: 'Explain' },
  { field: 'ttsEnabled', vi: 'TTS', en: 'TTS' },
] as const;

const languageFormSchema = z.object({
  locale: z
    .string()
    .trim()
    .min(2, 'Mã ngôn ngữ tối thiểu 2 ký tự')
    .max(16)
    .regex(/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/, 'Ví dụ hợp lệ: en, vi, ja, ko, zh-cn'),
  nativeName: z.string().trim().min(1, 'Vui lòng nhập tên bản địa').max(64),
  displayName: z.string().trim().min(1, 'Vui lòng nhập tên tiếng Anh').max(64),
  direction: z.enum(['ltr', 'rtl']),
  contentStatus: z.enum(['ready', 'partial', 'planned']),
  fallbackLocale: z.string().trim().max(16).nullable(),
  enabled: z.boolean(),
  uiEnabled: z.boolean(),
  learningEnabled: z.boolean(),
  explanationEnabled: z.boolean(),
  ttsEnabled: z.boolean(),
  speechRecognitionEnabled: z.boolean(),
});

export function AdminLanguagesPanel({
  interfaceLocale,
  canHardDelete = false,
  onLanguagesUpdated,
}: AdminLanguagesPanelProps) {
  const isVi = interfaceLocale === 'vi';
  const [languages, setLanguages] = useState<LocaleConfig[]>([]);
  const [viewFilter, setViewFilter] = useState<'active' | 'archived'>('active');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [loading, setLoading] = useState(true);
  const [busyLocale, setBusyLocale] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Unified Create / Edit Modal
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [formLocale, setFormLocale] = useState('');
  const [formNativeName, setFormNativeName] = useState('');
  const [formDisplayName, setFormDisplayName] = useState('');
  const [formDirection, setFormDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [formStatus, setFormStatus] = useState<'ready' | 'partial' | 'planned'>(
    'planned'
  );
  const [formFallback, setFormFallback] = useState('en');
  const [formEnabled, setFormEnabled] = useState(true);
  const [formUiEnabled, setFormUiEnabled] = useState(false);
  const [formLearningEnabled, setFormLearningEnabled] = useState(true);
  const [formExplanationEnabled, setFormExplanationEnabled] = useState(false);
  const [formTtsEnabled, setFormTtsEnabled] = useState(true);
  const [formSpeechRecEnabled, setFormSpeechRecEnabled] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadLanguages = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAdminLanguages({ includeArchived: true });
      setLanguages(res.languages);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load languages'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLanguages();
  }, [loadLanguages]);

  const activeItems = languages.filter((l) => !l.archivedAt);
  const archivedItems = languages.filter((l) => Boolean(l.archivedAt));
  const visibleItems = viewFilter === 'active' ? activeItems : archivedItems;

  const openCreateModal = () => {
    setFormLocale('');
    setFormNativeName('');
    setFormDisplayName('');
    setFormDirection('ltr');
    setFormStatus('planned');
    setFormFallback('en');
    setFormEnabled(true);
    setFormUiEnabled(false);
    setFormLearningEnabled(true);
    setFormExplanationEnabled(false);
    setFormTtsEnabled(true);
    setFormSpeechRecEnabled(false);
    setFormError(null);
    setModalMode('create');
  };

  const openEditModal = (lang: LocaleConfig) => {
    setFormLocale(lang.locale);
    setFormNativeName(lang.nativeName);
    setFormDisplayName(lang.displayName);
    setFormDirection(lang.direction);
    setFormStatus(lang.contentStatus);
    setFormFallback(lang.fallbackLocale ?? '');
    setFormEnabled(lang.enabled);
    setFormUiEnabled(lang.uiEnabled);
    setFormLearningEnabled(lang.learningEnabled);
    setFormExplanationEnabled(lang.explanationEnabled);
    setFormTtsEnabled(lang.ttsEnabled);
    setFormSpeechRecEnabled(lang.speechRecognitionEnabled);
    setFormError(null);
    setModalMode('edit');
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const code = formLocale.trim().toLowerCase();
    const parsed = languageFormSchema.safeParse({
      locale: code,
      nativeName: formNativeName.trim(),
      displayName: formDisplayName.trim(),
      direction: formDirection,
      contentStatus: formStatus,
      fallbackLocale: formFallback.trim() ? formFallback.trim().toLowerCase() : null,
      enabled: formEnabled,
      uiEnabled: formUiEnabled,
      learningEnabled: formLearningEnabled,
      explanationEnabled: formExplanationEnabled,
      ttsEnabled: formTtsEnabled,
      speechRecognitionEnabled: formSpeechRecEnabled,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Dữ liệu không hợp lệ.');
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      if (modalMode === 'create') {
        await apiClient.createAdminLanguage({
          ...parsed.data,
          languageCode: parsed.data.locale.split('-')[0] || parsed.data.locale,
        });
        setNotice(
          isVi
            ? `Đã thêm ngôn ngữ "${parsed.data.locale}".`
            : `Added language "${parsed.data.locale}".`
        );
      } else {
        await apiClient.updateAdminLanguage(parsed.data.locale, {
          nativeName: parsed.data.nativeName,
          displayName: parsed.data.displayName,
          direction: parsed.data.direction,
          contentStatus: parsed.data.contentStatus,
          fallbackLocale: parsed.data.fallbackLocale,
          enabled: parsed.data.enabled,
          uiEnabled: parsed.data.uiEnabled,
          learningEnabled: parsed.data.learningEnabled,
          explanationEnabled: parsed.data.explanationEnabled,
          ttsEnabled: parsed.data.ttsEnabled,
          speechRecognitionEnabled: parsed.data.speechRecognitionEnabled,
        });
        setNotice(
          isVi
            ? `Đã cập nhật ngôn ngữ "${parsed.data.locale}".`
            : `Updated language "${parsed.data.locale}".`
        );
      }
      setModalMode(null);
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save language'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleField = async (
    lang: LocaleConfig,
    field:
      | 'enabled'
      | 'uiEnabled'
      | 'learningEnabled'
      | 'explanationEnabled'
      | 'ttsEnabled'
  ) => {
    setBusyLocale(lang.locale);
    setError(null);
    try {
      await apiClient.updateAdminLanguage(lang.locale, {
        [field]: !lang[field],
      });
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update language'
      );
    } finally {
      setBusyLocale(null);
    }
  };

  const handleDelete = async (lang: LocaleConfig, mode: DeleteMode) => {
    setBusyLocale(lang.locale);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAdminLanguage(lang.locale, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? `Đã xóa vĩnh viễn ngôn ngữ "${lang.locale}".`
            : `Permanently deleted "${lang.locale}".`
          : isVi
            ? `Đã lưu trữ ngôn ngữ "${lang.locale}".`
            : `Archived "${lang.locale}".`
      );
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to delete language'
      );
    } finally {
      setBusyLocale(null);
    }
  };

  const handleRestore = async (lang: LocaleConfig) => {
    setBusyLocale(lang.locale);
    setError(null);
    try {
      await apiClient.restoreAdminLanguage(lang.locale);
      setNotice(
        isVi
          ? `Đã khôi phục ngôn ngữ "${lang.locale}".`
          : `Restored "${lang.locale}".`
      );
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to restore language'
      );
    } finally {
      setBusyLocale(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-hairline glass-strong p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-accent" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-semibold text-strong">
                {isVi ? 'Danh mục ngôn ngữ (Locale Registry)' : 'Locale Registry'}
              </h2>
            </div>
            <p className="text-xs text-muted">
              {isVi
                ? 'Bật/tắt quyền học, giao diện, giải thích song ngữ và phát âm TTS cho từng ngôn ngữ.'
                : 'Control learning, UI, bilingual explanation, and TTS support per locale.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void loadLanguages()}
              icon={
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
                />
              }
            >
              {isVi ? 'Làm mới' : 'Refresh'}
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={openCreateModal}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              {isVi ? 'Thêm ngôn ngữ' : 'Add Language'}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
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

          <ViewModeToggle
            value={viewMode}
            onChange={setViewMode}
            labels={{
              list: isVi ? 'Danh sách' : 'List',
              grid: isVi ? 'Lưới' : 'Grid',
            }}
          />
        </div>

        {notice && <p className="notice notice-success">{notice}</p>}
        {error && <p className="notice notice-warning">{error}</p>}

        <GridList
          items={visibleItems}
          keyFor={(lang) => lang.locale}
          viewMode={viewMode}
          loading={loading && languages.length === 0}
          loadingLabel={isVi ? 'Đang tải ngôn ngữ...' : 'Loading languages...'}
          totalLabel={(count) =>
            isVi ? `${count} ngôn ngữ` : `${count} locales`
          }
          emptyIcon={<Globe className="w-5 h-5" />}
          emptyTitle={
            viewFilter === 'archived'
              ? isVi
                ? 'Chưa có ngôn ngữ nào bị lưu trữ'
                : 'No archived locales'
              : isVi
                ? 'Chưa có ngôn ngữ nào'
                : 'No locales configured'
          }
          emptyDescription={
            viewFilter === 'archived'
              ? isVi
                ? 'Ngôn ngữ đã lưu trữ có thể khôi phục tại đây.'
                : 'Archived locales can be restored here.'
              : isVi
                ? 'Nhấn "Thêm ngôn ngữ" để cấu hình ngôn ngữ học tập mới.'
                : 'Click "Add Language" to configure a new learning locale.'
          }
          renderItem={(lang) => {
            const isBusy = busyLocale === lang.locale;
            const isArchived = Boolean(lang.archivedAt);
            const isCore = PROTECTED_CORE_LOCALES.has(lang.locale);

            return (
              <div className="rounded-xl border border-hairline surface-muted p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-strong">
                      {lang.nativeName}
                    </span>
                    <span className="text-xs text-muted">
                      ({lang.displayName})
                    </span>
                    <span className="text-[11px] font-mono text-subtle">
                      {lang.locale.toUpperCase()} · {lang.direction.toUpperCase()}
                    </span>
                    <span className="text-[11px] text-subtle">
                      · {lang.contentStatus}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {TOGGLE_FIELDS.map((item) => {
                      const active = lang[item.field];
                      return (
                        <button
                          key={item.field}
                          type="button"
                          disabled={isBusy || isArchived}
                          onClick={() => void handleToggleField(lang, item.field)}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors disabled:opacity-50 ${
                            active
                              ? 'border-accent bg-accent-soft text-accent'
                              : 'border-hairline surface-base text-muted hover:text-strong'
                          }`}
                        >
                          {isVi ? item.vi : item.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isArchived && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => openEditModal(lang)}
                      icon={<Pencil className="w-3.5 h-3.5" />}
                    >
                      {isVi ? 'Sửa' : 'Edit'}
                    </Button>
                  )}
                  <DeleteActionsControl
                    isArchived={isArchived}
                    isVi={isVi}
                    canHardDelete={canHardDelete && !isCore}
                    busy={isBusy}
                    onDelete={(mode) => handleDelete(lang, mode)}
                    onRestore={() => handleRestore(lang)}
                  />
                </div>
              </div>
            );
          }}
        />
      </section>

      {/* Voice Registry & Sources Section */}
      <AdminVoicesSection
        interfaceLocale={interfaceLocale}
        canHardDelete={canHardDelete}
      />

      {/* Create / Edit Language Modal */}
      <Modal
        open={modalMode !== null}
        onClose={() => {
          if (!saving) setModalMode(null);
        }}
        title={
          modalMode === 'edit'
            ? isVi
              ? `Chỉnh sửa ngôn ngữ (${formLocale.toUpperCase()})`
              : `Edit Language (${formLocale.toUpperCase()})`
            : isVi
              ? 'Thêm ngôn ngữ mới'
              : 'Add New Language'
        }
        description={
          isVi
            ? 'Thiết lập mã locale, tên hiển thị, hướng đọc và các tính năng hỗ trợ.'
            : 'Configure locale code, display names, text direction, and enabled capabilities.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        sizeClassName="max-w-lg"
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
              form="language-config-form"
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
                    ? 'Tạo ngôn ngữ'
                    : 'Create Language'}
            </Button>
          </>
        }
      >
        <form
          id="language-config-form"
          onSubmit={(e) => void handleSaveModal(e)}
          className="space-y-4"
        >
          {formError && <p className="notice notice-warning">{formError}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Mã Locale' : 'Locale code'} *
              </span>
              <input
                type="text"
                required
                maxLength={16}
                disabled={modalMode === 'edit'}
                value={formLocale}
                onChange={(e) => setFormLocale(e.target.value)}
                placeholder="ja, ko, fr..."
                className="field field-sm font-mono disabled:opacity-60"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Tên bản địa' : 'Native name'} *
              </span>
              <input
                type="text"
                required
                maxLength={64}
                value={formNativeName}
                onChange={(e) => setFormNativeName(e.target.value)}
                placeholder="日本語"
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Tên tiếng Anh' : 'English name'} *
              </span>
              <input
                type="text"
                required
                maxLength={64}
                value={formDisplayName}
                onChange={(e) => setFormDisplayName(e.target.value)}
                placeholder="Japanese"
                className="field field-sm"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Hướng chữ' : 'Direction'}
              </span>
              <Select
                size="sm"
                value={formDirection}
                onChange={(val) =>
                  setFormDirection(val === 'rtl' ? 'rtl' : 'ltr')
                }
              >
                <option value="ltr">LTR (Trái → Phải)</option>
                <option value="rtl">RTL (Phải → Trái)</option>
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Trạng thái học liệu' : 'Content status'}
              </span>
              <Select
                size="sm"
                value={formStatus}
                onChange={(val) =>
                  setFormStatus(
                    val === 'ready' || val === 'partial' ? val : 'planned'
                  )
                }
              >
                <option value="ready">
                  {isVi ? 'Sẵn sàng (ready)' : 'Ready'}
                </option>
                <option value="partial">
                  {isVi ? 'Một phần (partial)' : 'Partial'}
                </option>
                <option value="planned">
                  {isVi ? 'Dự kiến (planned)' : 'Planned'}
                </option>
              </Select>
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-strong">
                {isVi ? 'Ngôn ngữ dự phòng' : 'Fallback locale'}
              </span>
              <input
                type="text"
                maxLength={16}
                value={formFallback}
                onChange={(e) => setFormFallback(e.target.value)}
                placeholder="en"
                className="field field-sm font-mono"
              />
            </label>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-strong">
              {isVi ? 'Quyền tính năng' : 'Enabled capabilities'}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                {
                  checked: formEnabled,
                  set: setFormEnabled,
                  label: isVi ? 'Kích hoạt' : 'Enabled',
                },
                {
                  checked: formLearningEnabled,
                  set: setFormLearningEnabled,
                  label: isVi ? 'Ngôn ngữ học' : 'Learning',
                },
                {
                  checked: formUiEnabled,
                  set: setFormUiEnabled,
                  label: isVi ? 'Giao diện (UI)' : 'Interface UI',
                },
                {
                  checked: formExplanationEnabled,
                  set: setFormExplanationEnabled,
                  label: isVi ? 'Giải thích song ngữ' : 'Explanation',
                },
                {
                  checked: formTtsEnabled,
                  set: setFormTtsEnabled,
                  label: isVi ? 'Giọng đọc TTS' : 'TTS Speech',
                },
                {
                  checked: formSpeechRecEnabled,
                  set: setFormSpeechRecEnabled,
                  label: isVi ? 'Nhận diện giọng' : 'Speech Rec',
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2 rounded-lg border border-hairline surface-muted px-2.5 py-2 text-xs text-strong cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="h-3.5 w-3.5 accent-current"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
