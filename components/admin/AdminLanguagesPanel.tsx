'use client';

import { useCallback, useEffect, useState } from 'react';
import { Globe, Plus, RefreshCw } from 'lucide-react';
import type { DeleteMode, LocaleConfig } from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { AdminVoicesSection } from '@/components/admin/AdminVoicesSection';
import { DeleteActionsControl } from '@/components/admin/DeleteActionsControl';
import { Select } from '@/components/tm-ui/Select';
import { GridList, ViewModeToggle } from '@/components/tm-ui/GridList';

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

  // Add language form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newLocale, setNewLocale] = useState('');
  const [newNativeName, setNewNativeName] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newDirection, setNewDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [newStatus, setNewStatus] = useState<'ready' | 'planned'>('planned');
  const [newUiEnabled, setNewUiEnabled] = useState(false);
  const [newLearningEnabled, setNewLearningEnabled] = useState(true);
  const [newExplanationEnabled, setNewExplanationEnabled] = useState(false);
  const [newTtsEnabled, setNewTtsEnabled] = useState(true);
  const [creating, setCreating] = useState(false);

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

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = newLocale.trim().toLowerCase();
    if (!code || !newNativeName.trim() || !newDisplayName.trim()) return;
    setCreating(true);
    setError(null);
    setNotice(null);
    try {
      await apiClient.createAdminLanguage({
        locale: code,
        languageCode: code.split('-')[0] || code,
        displayName: newDisplayName.trim(),
        nativeName: newNativeName.trim(),
        direction: newDirection,
        enabled: true,
        uiEnabled: newUiEnabled,
        learningEnabled: newLearningEnabled,
        explanationEnabled: newExplanationEnabled,
        ttsEnabled: newTtsEnabled,
        speechRecognitionEnabled: false,
        fallbackLocale: 'en',
        contentStatus: newStatus,
      });
      setNewLocale('');
      setNewNativeName('');
      setNewDisplayName('');
      setShowAddForm(false);
      setNotice(
        isVi
          ? `Đã thêm ngôn ngữ "${code}".`
          : `Added language "${code}".`
      );
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create language');
    } finally {
      setCreating(false);
    }
  };

  const handleToggleField = async (
    lang: LocaleConfig,
    patch: Partial<Omit<LocaleConfig, 'locale' | 'languageCode' | 'archivedAt'>>
  ) => {
    setBusyLocale(lang.locale);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.updateAdminLanguage(lang.locale, patch);
      setLanguages((prev) =>
        prev.map((item) =>
          item.locale === lang.locale ? res.language : item
        )
      );
      onLanguagesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyLocale(null);
    }
  };

  const handleDelete = async (locale: string, mode: DeleteMode) => {
    setBusyLocale(locale);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAdminLanguage(locale, mode);
      setNotice(
        mode === 'hard'
          ? isVi
            ? `Đã xóa vĩnh viễn ngôn ngữ "${locale}".`
            : `Permanently deleted locale "${locale}".`
          : isVi
            ? `Đã lưu trữ ngôn ngữ "${locale}" (có thể khôi phục).`
            : `Archived locale "${locale}" (restorable).`
      );
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyLocale(null);
    }
  };

  const handleRestore = async (locale: string) => {
    setBusyLocale(locale);
    setError(null);
    setNotice(null);
    try {
      await apiClient.restoreAdminLanguage(locale);
      setNotice(
        isVi
          ? `Đã khôi phục ngôn ngữ "${locale}".`
          : `Restored locale "${locale}".`
      );
      await loadLanguages();
      onLanguagesUpdated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusyLocale(null);
    }
  };

  return (
    <div className="space-y-6">
    <section className="rounded-2xl border border-hairline glass-strong p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent">
            <Globe className="w-4 h-4" aria-hidden="true" />
            <span>{isVi ? 'Ngôn ngữ hệ thống' : 'Language Settings'}</span>
          </div>
          <h2 className="text-xl font-bold text-strong">
            {isVi
              ? 'Quản trị danh mục ngôn ngữ'
              : 'Multilingual Settings'}
          </h2>
          <p className="text-sm text-muted max-w-2xl">
            {isVi
              ? 'Bật/tắt độc lập ngôn ngữ giao diện, học tập, giải thích và đọc truyện; thêm ngôn ngữ mới hoặc lưu trữ/khôi phục.'
              : 'Independently enable interface, learning, explanation, and narration per language. Add new languages or archive/restore entries.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
            <button
              type="button"
              onClick={() => setViewFilter('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                viewFilter === 'active'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Đang hoạt động' : 'Active'} ({activeItems.length})
            </button>
            <button
              type="button"
              onClick={() => setViewFilter('archived')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                viewFilter === 'archived'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Đã lưu trữ' : 'Archived'} ({archivedItems.length})
            </button>
          </div>

          <ViewModeToggle
            value={viewMode}
            onChange={setViewMode}
            labels={{
              grid: isVi ? 'Xem dạng thẻ' : 'Grid view',
              list: isVi ? 'Xem dạng danh sách' : 'List view',
            }}
          />

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 control-h rounded-xl bg-accent-solid text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isVi ? 'Thêm ngôn ngữ' : 'Add Language'}</span>
          </button>

          <button
            type="button"
            onClick={() => void loadLanguages()}
            className="inline-flex items-center gap-1.5 px-3 py-2 control-h rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isVi ? 'Làm mới' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-hairline surface-muted p-4 space-y-4"
        >
          <p className="text-sm font-bold text-strong">
            {isVi ? 'Thêm cấu hình ngôn ngữ mới' : 'Register New Locale'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                Locale code
              </span>
              <input
                type="text"
                required
                maxLength={12}
                value={newLocale}
                onChange={(e) => setNewLocale(e.target.value)}
                placeholder="fr / ko / es"
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên bản địa' : 'Native name'}
              </span>
              <input
                type="text"
                required
                maxLength={60}
                value={newNativeName}
                onChange={(e) => setNewNativeName(e.target.value)}
                placeholder="Français"
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên hiển thị (EN)' : 'Display name'}
              </span>
              <input
                type="text"
                required
                maxLength={60}
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                placeholder="French"
                className="field field-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                Direction
              </span>
              <Select size="sm"
                value={newDirection}
                onChange={(value) =>
                  setNewDirection(value as 'ltr' | 'rtl')
                }
              >
                <option value="ltr">LTR</option>
                <option value="rtl">RTL</option>
              </Select>
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Trạng thái học liệu' : 'Content status'}
              </span>
              <Select
                value={newStatus}
                onChange={(value) =>
                  setNewStatus(value as 'ready' | 'planned')
                }
              >
                <option value="ready">{isVi ? 'Sẵn sàng' : 'Ready'}</option>
                <option value="planned">{isVi ? 'Dự kiến' : 'Planned'}</option>
              </Select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-strong">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newUiEnabled}
                  onChange={(e) => setNewUiEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-600)]"
                />
                <span>UI</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newLearningEnabled}
                  onChange={(e) => setNewLearningEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-600)]"
                />
                <span>{isVi ? 'Học tập' : 'Learning'}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newExplanationEnabled}
                  onChange={(e) => setNewExplanationEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-600)]"
                />
                <span>{isVi ? 'Giải thích' : 'Explanation'}</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newTtsEnabled}
                  onChange={(e) => setNewTtsEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[var(--accent-600)]"
                />
                <span>TTS</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-2 rounded-xl border border-hairline glass-strong text-xs font-semibold text-strong cursor-pointer"
              >
                {isVi ? 'Hủy' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-xl bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                {creating
                  ? isVi
                    ? 'Đang lưu...'
                    : 'Saving...'
                  : isVi
                    ? 'Lưu ngôn ngữ'
                    : 'Save Locale'}
              </button>
            </div>
          </div>
        </form>
      )}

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

      <GridList
        items={visibleItems}
        keyFor={(lang) => lang.locale}
        viewMode={viewMode}
        loading={loading}
        loadingLabel={
          isVi ? 'Đang tải danh mục ngôn ngữ...' : 'Loading languages...'
        }
        emptyIcon={<Globe className="w-5 h-5" aria-hidden="true" />}
        emptyTitle={
          viewFilter === 'archived'
            ? isVi
              ? 'Chưa có ngôn ngữ nào trong kho lưu trữ'
              : 'No archived languages'
            : isVi
              ? 'Chưa có ngôn ngữ nào'
              : 'No languages configured'
        }
        totalLabel={(count) =>
          isVi ? `${count} ngôn ngữ` : `${count} locales`
        }
        renderItem={(lang) => {
          const isBusy = busyLocale === lang.locale;
          const isArchived = Boolean(lang.archivedAt);
          const isCore = PROTECTED_CORE_LOCALES.has(lang.locale);
          return (
            <div
              className={`h-full rounded-xl border border-hairline p-4 space-y-3 ${
                isArchived ? 'surface-muted' : 'glass-strong'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="font-semibold text-strong truncate">
                    {lang.nativeName}{' '}
                    <span className="font-normal text-muted">
                      ({lang.displayName})
                    </span>
                  </p>
                  <p className="font-mono text-xs text-muted">
                    {lang.locale}
                    {isArchived && (
                      <span className="text-subtle">
                        {' '}
                        · {isVi ? 'Đã lưu trữ' : 'Archived'}
                      </span>
                    )}
                  </p>
                </div>
                <DeleteActionsControl
                  isArchived={isArchived}
                  isVi={isVi}
                  busy={isBusy}
                  canHardDelete={canHardDelete && !isCore}
                  hardDeleteProtectedHint={
                    canHardDelete && isCore
                      ? isVi
                        ? 'Ngôn ngữ lõi (en/vi) không thể xóa vĩnh viễn'
                        : 'Core locales (en/vi) cannot be permanently deleted'
                      : undefined
                  }
                  onDelete={(mode) => handleDelete(lang.locale, mode)}
                  onRestore={() => handleRestore(lang.locale)}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold text-strong">
                {TOGGLE_FIELDS.map(({ field, vi, en }) => (
                  <label
                    key={field}
                    className="inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      disabled={isBusy || isArchived}
                      checked={lang[field]}
                      onChange={(e) =>
                        void handleToggleField(lang, {
                          [field]: e.target.checked,
                        })
                      }
                      className="w-4 h-4 accent-[var(--accent-600)] cursor-pointer disabled:opacity-40"
                      aria-label={`${lang.locale} ${field}`}
                    />
                    <span>{isVi ? vi : en}</span>
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted">
                  {isVi ? 'Học liệu' : 'Content'}
                </span>
                <Select size="sm"
                  disabled={isBusy || isArchived}
                  value={lang.contentStatus}
                  onChange={(value) =>
                    void handleToggleField(lang, {
                      contentStatus: value as
                        | 'ready'
                        | 'planned',
                    })
                  }
                  aria-label={isVi ? 'Trạng thái học liệu' : 'Content status'}
                >
                  <option value="ready">
                    {isVi ? 'Sẵn sàng' : 'Ready'}
                  </option>
                  <option value="planned">
                    {isVi ? 'Dự kiến' : 'Planned'}
                  </option>
                </Select>
              </div>
            </div>
          );
        }}
      />
    </section>
    <AdminVoicesSection
      interfaceLocale={interfaceLocale}
      canHardDelete={canHardDelete}
    />
    </div>
  );
}
