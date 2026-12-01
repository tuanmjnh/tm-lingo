'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Wifi,
  XCircle,
  Archive,
} from 'lucide-react';
import type {
  AIProviderConnectionView,
  AIProviderModelView,
  ProviderDefinitionView,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { formatRelativeTime } from '@/lib/formatRelativeTime';
import { ActionMenu } from '@/components/tm-ui/ActionMenu';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import { EmptyState } from '@/components/tm-ui/EmptyState';
import { SlideOver } from '@/components/tm-ui/SlideOver';
import { Modal } from '@/components/tm-ui/Modal';
import { Select } from '@/components/tm-ui/Select';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';
import {
  DynamicProviderFields,
  defaultsFor,
} from '@/components/admin/providers/ProviderFieldInputs';

interface AiProvidersPanelProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
}

/** Providers like FreeLLMAPI expose hundreds of models — render in pages. */
const MODEL_PAGE_SIZE = 60;

type AiEditor =
  | { mode: 'create' }
  | { mode: 'edit'; conn: AIProviderConnectionView }
  | { mode: 'rotate'; conn: AIProviderConnectionView }
  | null;

export function AiProvidersPanel({
  interfaceLocale,
  canHardDelete = false,
}: AiProvidersPanelProps) {
  const isVi = interfaceLocale === 'vi';

  const [connections, setConnections] = useState<AIProviderConnectionView[]>([]);
  const [definitions, setDefinitions] = useState<ProviderDefinitionView[]>([]);
  const [envFallbackAvailable, setEnvFallbackAvailable] = useState(false);
  const [envFallbackModel, setEnvFallbackModel] = useState('gemini-4-hydrogen');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [testingAll, setTestingAll] = useState(false);

  const [editor, setEditor] = useState<AiEditor>(null);
  const [providerKey, setProviderKey] = useState('google_ai');
  const [values, setValues] = useState<Record<string, string>>({});
  const [rotateKey, setRotateKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] =
    useState<AIProviderConnectionView | null>(null);
  const [modelPicker, setModelPicker] = useState<AIProviderConnectionView | null>(null);
  const [modelDraft, setModelDraft] = useState('');
  const [modelQuery, setModelQuery] = useState('');
  const [modelLimit, setModelLimit] = useState(MODEL_PAGE_SIZE);
  const [savingModel, setSavingModel] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAIProviders({ includeArchived: true });
      setConnections(res.connections);
      setDefinitions(res.supportedProviders);
      setEnvFallbackAvailable(res.envFallbackAvailable);
      setEnvFallbackModel(res.envFallbackModel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI providers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedDefinition = definitions.find((def) => def.key === providerKey);

  const openCreate = () => {
    const first = definitions[0];
    setProviderKey(first?.key ?? 'google_ai');
    setValues(defaultsFor(first));
    setEditorError(null);
    setEditor({ mode: 'create' });
  };

  const openEdit = (conn: AIProviderConnectionView) => {
    setProviderKey(conn.providerKey);
    setValues({ baseUrl: conn.baseUrl, apiKey: '' });
    setEditorError(null);
    setEditor({ mode: 'edit', conn });
  };

  const openRotate = (conn: AIProviderConnectionView) => {
    setRotateKey('');
    setEditorError(null);
    setEditor({ mode: 'rotate', conn });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editor) return;
    setSaving(true);
    setEditorError(null);
    setNotice(null);
    try {
      if (editor.mode === 'rotate') {
        await apiClient.rotateAIProviderKey(editor.conn.connectionId, rotateKey);
        setNotice(
          isVi
            ? 'Đã thay khóa API và mã hóa lại. Hãy kiểm tra kết nối.'
            : 'API key rotated and re-encrypted. Test the connection now.'
        );
      } else {
        const res = await apiClient.saveAIProvider({
          connectionId: editor.mode === 'edit' ? editor.conn.connectionId : undefined,
          providerKey,
          baseUrl: values.baseUrl?.trim() || undefined,
          apiKey: values.apiKey?.trim() || undefined,
          enabled: true,
        });
        setNotice(
          editor.mode === 'edit'
            ? isVi
              ? `Đã cập nhật kết nối ${res.connection.providerName}.`
              : `Updated ${res.connection.providerName} connection.`
            : isVi
              ? `Đã lưu kết nối ${res.connection.providerName}.`
              : `Saved ${res.connection.providerName} connection.`
        );
      }
      setEditor(null);
      await load();
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'Failed to save AI connection'
      );
    } finally {
      setSaving(false);
    }
  };

  const runConnectionAction = async (
    connectionId: string,
    run: () => Promise<void>
  ) => {
    setBusyId(connectionId);
    setError(null);
    setNotice(null);
    try {
      await run();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleTest = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      const res = await apiClient.testAIProvider(connectionId);
      if (res.ok) {
        setNotice(res.message);
        if (res.discoveredModels && res.discoveredModels.length > 0) {
          setConnections((prev) =>
            prev.map((c) =>
              c.connectionId === connectionId
                ? { ...c, models: res.discoveredModels }
                : c
            )
          );
        }
      } else {
        setError(res.message);
      }
    });

  const handleLoadModels = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      const res = await apiClient.testAIProvider(connectionId);
      if (res.ok) {
        setNotice(
          isVi
            ? `Đã tải ${res.discoveredModels.length} model.`
            : `Loaded ${res.discoveredModels.length} model(s).`
        );
        if (res.discoveredModels && res.discoveredModels.length > 0) {
          setConnections((prev) =>
            prev.map((c) =>
              c.connectionId === connectionId
                ? { ...c, models: res.discoveredModels }
                : c
            )
          );
        }
      } else {
        setError(res.message);
      }
    });

  const activeConnections = connections.filter((c) => !c.archivedAt);
  const healthyCount = activeConnections.filter((c) => c.lastTestOk === true).length;
  const failingCount = activeConnections.filter((c) => c.lastTestOk === false).length;
  const untestedCount = activeConnections.length - healthyCount - failingCount;

  const handleTestAll = async () => {
    const targets = activeConnections.filter((conn) => conn.enabled);
    if (targets.length === 0 || testingAll) return;
    setTestingAll(true);
    setError(null);
    setNotice(null);
    let succeeded = 0;
    let failed = 0;
    for (const target of targets) {
      try {
        const result = await apiClient.testAIProvider(target.connectionId);
        if (result.ok) succeeded += 1;
        else failed += 1;
      } catch {
        failed += 1;
      }
    }
    await load();
    if (failed > 0) {
      setError(
        isVi
          ? `Đã kiểm tra ${targets.length} kết nối: ${succeeded} hoạt động, ${failed} lỗi.`
          : `Checked ${targets.length} connection(s): ${succeeded} healthy, ${failed} failing.`
      );
    } else {
      setNotice(
        isVi
          ? `Tất cả ${succeeded} kết nối AI đều hoạt động bình thường.`
          : `All ${succeeded} AI connection(s) are healthy.`
      );
    }
    setTestingAll(false);
  };

  const handleArchive = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      await apiClient.deleteAIProvider(connectionId, 'soft');
      setNotice(
        isVi
          ? 'Đã lưu trữ kết nối AI Provider (có thể khôi phục).'
          : 'Archived AI connection (restorable).'
      );
    });

  const handleRestore = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      await apiClient.restoreAIProvider(connectionId);
      setNotice(isVi ? 'Đã khôi phục AI Provider.' : 'Restored AI connection.');
    });

  const handleHardDelete = async (conn: AIProviderConnectionView) => {
    setBusyId(conn.connectionId);
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteAIProvider(conn.connectionId, 'hard');
      setConfirmDelete(null);
      setNotice(
        isVi
          ? 'Đã xóa vĩnh viễn kết nối AI Provider.'
          : 'Permanently deleted AI connection.'
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove AI connection');
    } finally {
      setBusyId(null);
    }
  };

  const modelPickerConnection = modelPicker
    ? connections.find((c) => c.connectionId === modelPicker.connectionId) ?? modelPicker
    : null;

  const openModelPicker = (conn: AIProviderConnectionView) => {
    const current =
      conn.models.find((m) => m.isPrimary) ?? conn.models.find((m) => m.enabled);
    setModelDraft(current?.modelId ?? '');
    setModelQuery('');
    setModelLimit(MODEL_PAGE_SIZE);
    setError(null);
    setModelPicker(conn);
  };

  const handleSaveDefaultModel = async () => {
    if (!modelPickerConnection || !modelDraft) return;
    setSavingModel(true);
    setError(null);
    try {
      const nextModels: AIProviderModelView[] = modelPickerConnection.models.map((m) => ({
        ...m,
        isPrimary: m.modelId === modelDraft,
        enabled: m.modelId === modelDraft ? true : m.enabled,
      }));
      const res = await apiClient.updateAIProviderModels(
        modelPickerConnection.connectionId,
        nextModels
      );
      setConnections((prev) =>
        prev.map((c) =>
          c.connectionId === modelPickerConnection.connectionId
            ? res.connection
            : c
        )
      );
      setNotice(
        isVi ? 'Đã chọn model AI mặc định.' : 'Default AI model updated.'
      );
      setModelPicker(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update models');
    } finally {
      setSavingModel(false);
    }
  };

  const archivedConnections = connections.filter((c) => Boolean(c.archivedAt));
  const scoped = view === 'active' ? activeConnections : archivedConnections;
  const query = search.trim().toLowerCase();
  const visible = query
    ? scoped.filter((conn) =>
        [conn.providerName, conn.providerKey, conn.connectionId, conn.baseUrl]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      )
    : scoped;

  const editorTitle = !editor
    ? ''
    : editor.mode === 'create'
      ? isVi
        ? 'Thêm kết nối AI'
        : 'Add AI Connection'
      : editor.mode === 'edit'
        ? isVi
          ? 'Sửa kết nối AI'
          : 'Edit AI Connection'
        : isVi
          ? 'Đổi khóa API'
          : 'Rotate API Key';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search
            className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isVi ? 'Tìm provider, connectionId…' : 'Search providers…'}
            aria-label={isVi ? 'Tìm kết nối AI' : 'Search AI connections'}
            className="field field-sm field-icon w-full"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
            <button
              type="button"
              onClick={() => setView('active')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                view === 'active'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Đang dùng' : 'Active'} ({activeConnections.length})
            </button>
            <button
              type="button"
              onClick={() => setView('archived')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold tabular-nums cursor-pointer ${
                view === 'archived'
                  ? 'glass-strong text-strong shadow-soft'
                  : 'text-muted hover:text-strong'
              }`}
            >
              {isVi ? 'Lưu trữ' : 'Archived'} ({archivedConnections.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            aria-label={isVi ? 'Làm mới' : 'Refresh'}
            className="p-2 rounded-xl border border-hairline text-strong hover:bg-surface cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-solid text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{isVi ? 'Thêm kết nối' : 'Add connection'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-hairline surface-muted p-3.5 text-xs text-strong space-y-1">
        <p className="font-semibold text-strong inline-flex items-center gap-2">
          <Cpu className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
          {isVi ? 'Cấu hình AI mặc định' : 'Default AI Configuration'}
        </p>
        <p>
          {envFallbackAvailable
            ? isVi
              ? `Dịch vụ AI mặc định đang sẵn sàng (${envFallbackModel}) — tự động dùng khi chưa bật kết nối tùy chỉnh.`
              : `Default AI service is ready (${envFallbackModel}) — used when no custom connection is enabled.`
            : isVi
              ? 'Chưa có cấu hình mặc định. Hãy thêm một kết nối AI.'
              : 'No default AI service configured. Add a connection.'}
        </p>
      </div>

      {activeConnections.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline surface-muted px-3.5 py-2.5 text-xs">
          <p className="flex flex-wrap items-center gap-2 text-muted">
            <Activity className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span className="font-semibold text-strong">
              {isVi ? 'Sức khoẻ kết nối' : 'Connection health'}
            </span>
            <span className="tabular-nums">
              {isVi
                ? `${healthyCount}/${activeConnections.length} hoạt động`
                : `${healthyCount}/${activeConnections.length} healthy`}
            </span>
            {failingCount > 0 && (
              <span className="text-warning tabular-nums">
                · {failingCount} {isVi ? 'lỗi' : 'failing'}
              </span>
            )}
            {untestedCount > 0 && (
              <span className="text-subtle tabular-nums">
                · {untestedCount} {isVi ? 'chưa kiểm tra' : 'untested'}
              </span>
            )}
          </p>
          <button
            type="button"
            onClick={() => void handleTestAll()}
            disabled={testingAll || !activeConnections.some((conn) => conn.enabled)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface disabled:opacity-50 cursor-pointer"
          >
            {testingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {testingAll
              ? isVi
                ? 'Đang kiểm tra…'
                : 'Testing…'
              : isVi
                ? 'Kiểm tra tất cả'
                : 'Test all'}
          </button>
        </div>
      )}

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted">
          {isVi ? 'Đang tải danh sách...' : 'Loading connections...'}
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<Cpu className="w-5 h-5" aria-hidden="true" />}
          title={
            query
              ? isVi
                ? 'Không tìm thấy kết nối phù hợp'
                : 'No matching connections'
              : view === 'archived'
                ? isVi
                  ? 'Chưa có AI Provider nào trong kho lưu trữ'
                  : 'No archived AI providers'
                : isVi
                  ? 'Chưa có kết nối AI tùy chỉnh'
                  : 'No custom AI connections yet'
          }
          description={
            view === 'active' && !query
              ? isVi
                ? 'Thêm kết nối để AI Content Studio dùng model của riêng bạn.'
                : 'Add a connection so AI Content Studio can use your own models.'
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((conn) => {
            const isArchived = Boolean(conn.archivedAt);
            const isBusy = busyId === conn.connectionId;
            const primaryModel =
              conn.models.find((m) => m.isPrimary) ?? conn.models.find((m) => m.enabled);
            return (
              <div
                key={conn.connectionId}
                className={`rounded-xl border border-hairline p-4 space-y-3 ${
                  isArchived ? 'surface-muted' : 'glass-strong'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-strong flex flex-wrap items-center gap-2">
                      <span>{conn.providerName}</span>
                      <span className="font-mono text-xs font-normal text-muted">
                        {conn.connectionId}
                      </span>
                      {isArchived && (
                        <span className="text-[11px] font-semibold text-subtle">
                          · {isVi ? 'Đã lưu trữ' : 'Archived'}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted flex flex-wrap items-center gap-2">
                      <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {conn.hasKey
                          ? isVi
                            ? 'Đã lưu khóa bảo mật'
                            : 'Key saved securely'
                          : isVi
                            ? 'Không cần khóa / chưa đặt khóa'
                            : 'Keyless / no key set'}
                      </span>
                      {conn.baseUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="truncate max-w-[260px]">{conn.baseUrl}</span>
                        </>
                      )}
                    </p>
                  </div>

                  <ActionMenu
                    label={isVi ? 'Thao tác kết nối' : 'Connection actions'}
                    disabled={isBusy}
                    items={[
                      {
                        key: 'test',
                        label: isVi ? 'Kiểm tra kết nối' : 'Test connection',
                        icon: <Wifi className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => void handleTest(conn.connectionId),
                      },
                      {
                        key: 'load-models',
                        label: isVi ? 'Tải danh sách model' : 'Load models',
                        icon: <RefreshCw className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => void handleLoadModels(conn.connectionId),
                      },
                      {
                        key: 'edit',
                        label: isVi ? 'Chỉnh sửa' : 'Edit',
                        icon: <Pencil className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => openEdit(conn),
                      },
                      {
                        key: 'rotate',
                        label: isVi ? 'Đổi khóa' : 'Rotate key',
                        icon: <KeyRound className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => openRotate(conn),
                      },
                      {
                        key: 'restore',
                        label: isVi ? 'Khôi phục' : 'Restore',
                        icon: <RotateCcw className="w-3.5 h-3.5" />,
                        hidden: !isArchived,
                        separatorBefore: true,
                        onSelect: () => void handleRestore(conn.connectionId),
                      },
                      {
                        key: 'archive',
                        label: isVi ? 'Lưu trữ' : 'Archive',
                        icon: <Archive className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        separatorBefore: true,
                        onSelect: () => void handleArchive(conn.connectionId),
                      },
                      {
                        key: 'hard-delete',
                        label: isVi ? 'Xóa vĩnh viễn' : 'Delete permanently',
                        icon: <Trash2 className="w-3.5 h-3.5" />,
                        tone: 'danger',
                        hidden: !canHardDelete,
                        separatorBefore: true,
                        onSelect: () => setConfirmDelete(conn),
                      },
                    ]}
                  />
                </div>

                {!isArchived && conn.models.length > 0 && (
                  <div className="pt-2 border-t border-hairline flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted flex flex-wrap items-center gap-1.5 min-w-0">
                      <Star
                        className={`w-3.5 h-3.5 shrink-0 ${
                          primaryModel ? 'text-accent fill-current' : 'text-subtle'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="font-mono font-semibold text-strong truncate max-w-[240px]">
                        {primaryModel?.modelId ??
                          (isVi ? 'Chưa chọn model mặc định' : 'No default model')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {conn.models.length} {isVi ? 'model' : 'models'}
                      </span>
                    </p>
                    <button
                      type="button"
                      onClick={() => openModelPicker(conn)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
                    >
                      <Star className="w-3.5 h-3.5" aria-hidden="true" />
                      {isVi ? 'Chọn model mặc định' : 'Choose default model'}
                    </button>
                  </div>
                )}

                {!isArchived && (
                  <div className="pt-2 border-t border-hairline flex flex-wrap items-center gap-2 text-xs">
                    {conn.lastTestAt ? (
                      <>
                        {conn.lastTestOk ? (
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-success shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="w-3.5 h-3.5 text-warning shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <span className="text-muted truncate max-w-[320px]">
                          {conn.lastTestMessage ||
                            (conn.lastTestOk ? 'OK' : 'Failed')}
                        </span>
                        <span className="text-subtle tabular-nums shrink-0">
                          ·{' '}
                          {typeof conn.lastTestLatencyMs === 'number'
                            ? `${conn.lastTestLatencyMs} ms · `
                            : ''}
                          {formatRelativeTime(conn.lastTestAt, isVi ? 'vi' : 'en')}
                        </span>
                      </>
                    ) : (
                      <span className="text-subtle">
                        {isVi
                          ? 'Chưa kiểm tra kết nối này lần nào.'
                          : 'This connection has not been tested yet.'}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <SlideOver
        open={Boolean(editor)}
        onClose={() => {
          if (!saving) setEditor(null);
        }}
        title={editorTitle}
        description={
          editor?.mode === 'rotate'
            ? isVi
              ? 'Khóa mới được mã hóa và không hiển thị lại. Kết nối sẽ cần kiểm tra lại.'
              : 'The new key is encrypted and never shown again. Re-test the connection afterwards.'
            : isVi
              ? 'Form dựng từ catalog provider. Khóa API được mã hóa một chiều.'
              : 'Rendered from the provider catalog. API keys are encrypted write-only.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditor(null)}
              disabled={saving}
              className="px-3 py-2 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface disabled:opacity-50 cursor-pointer"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="ai-provider-editor"
              disabled={saving || (editor?.mode === 'rotate' && !rotateKey.trim())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {saving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : editor?.mode === 'create'
                  ? isVi
                    ? 'Lưu kết nối'
                    : 'Save connection'
                  : editor?.mode === 'edit'
                    ? isVi
                      ? 'Cập nhật'
                      : 'Update'
                    : isVi
                      ? 'Lưu khóa mới'
                      : 'Save new key'}
            </button>
          </>
        }
      >
        {editor && (
          <form id="ai-provider-editor" onSubmit={handleSubmit} className="space-y-4">
            {editorError && <p className="notice notice-warning">{editorError}</p>}

            {editor.mode === 'rotate' ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Khóa API mới' : 'New API key'}
                </span>
                <PasswordInput
                  aria-label={isVi ? 'Khóa API mới' : 'New API key'}
                  value={rotateKey}
                  onChange={(e) => setRotateKey(e.target.value)}
                  autoComplete="new-password"
                  inputSize="lg"
                  showLabel={isVi ? 'Hiện khóa' : 'Show key'}
                  hideLabel={isVi ? 'Ẩn khóa' : 'Hide key'}
                />
                <span className="block text-[11px] text-muted">
                  {editor.conn.providerName} · {editor.conn.connectionId}
                </span>
              </label>
            ) : (
              <>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-strong">
                    {isVi ? 'Nhà cung cấp AI' : 'AI Provider'}
                  </span>
                  <Select
                    size="lg"
                    value={providerKey}
                    disabled={editor.mode === 'edit'}
                    onChange={(next) => {
                      setProviderKey(next);
                      setValues(
                        defaultsFor(definitions.find((def) => def.key === next))
                      );
                    }}
                  >
                    {definitions.map((definition) => (
                      <option key={definition.key} value={definition.key}>
                        {definition.name} ({definition.key})
                      </option>
                    ))}
                  </Select>
                </label>

                {selectedDefinition && (
                  <DynamicProviderFields
                    definition={selectedDefinition}
                    values={values}
                    onChange={(key, value) =>
                      setValues((prev) => ({ ...prev, [key]: value }))
                    }
                    inputSize="lg"
                  />
                )}

                {editor.mode === 'edit' && (
                  <p className="text-[11px] text-muted">
                    {isVi
                      ? 'Để trống ô khóa để giữ nguyên khóa hiện tại.'
                      : 'Leave the key blank to keep the current key.'}
                  </p>
                )}
              </>
            )}
          </form>
        )}
      </SlideOver>

      <Modal
        open={Boolean(modelPicker)}
        onClose={() => {
          if (!savingModel) setModelPicker(null);
        }}
        title={isVi ? 'Chọn model AI mặc định' : 'Choose default AI model'}
        description={
          modelPickerConnection
            ? isVi
              ? `${modelPickerConnection.providerName} · ${modelPickerConnection.connectionId}. Model này được chọn sẵn cho AI Content Studio.`
              : `${modelPickerConnection.providerName} · ${modelPickerConnection.connectionId}. This model is preselected in AI Content Studio.`
            : undefined
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        busy={savingModel}
        footer={
          <>
            <button
              type="button"
              onClick={() => setModelPicker(null)}
              disabled={savingModel}
              className="px-3 py-2 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface disabled:opacity-50 cursor-pointer"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={() => void handleSaveDefaultModel()}
              disabled={savingModel || !modelDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Star className="w-3.5 h-3.5" aria-hidden="true" />
              {savingModel
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Lưu model mặc định'
                  : 'Save default model'}
            </button>
          </>
        }
      >
        {modelPickerConnection && (
          <div className="space-y-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={modelQuery}
                onChange={(e) => {
                  setModelQuery(e.target.value);
                  setModelLimit(MODEL_PAGE_SIZE);
                }}
                placeholder={isVi ? 'Tìm model…' : 'Search models…'}
                aria-label={isVi ? 'Tìm model' : 'Search models'}
                className="field field-sm field-icon w-full"
              />
            </div>

            {(() => {
              const needle = modelQuery.trim().toLowerCase();
              const list = needle
                ? modelPickerConnection.models.filter((m) =>
                    [m.modelId, m.displayName]
                      .filter(Boolean)
                      .some((value) => value.toLowerCase().includes(needle))
                  )
                : modelPickerConnection.models;
              if (list.length === 0) {
                return (
                  <p className="text-xs text-muted py-6 text-center">
                    {isVi ? 'Không tìm thấy model phù hợp.' : 'No matching models.'}
                  </p>
                );
              }
              const page = list.slice(0, modelLimit);
              const remaining = list.length - page.length;
              return (
                <div className="space-y-2">
                <div
                  className="divide-y divide-hairline rounded-xl border border-hairline max-h-[55vh] overflow-y-auto"
                  onScroll={(event) => {
                    if (list.length <= modelLimit) return;
                    const el = event.currentTarget;
                    if (el.scrollHeight - el.scrollTop - el.clientHeight <= 48) {
                      setModelLimit((prev) => prev + MODEL_PAGE_SIZE);
                    }
                  }}
                >
                  {page.map((model) => {
                    const isDraft = model.modelId === modelDraft;
                    return (
                      <button
                        key={model.modelId}
                        type="button"
                        onClick={() => setModelDraft(model.modelId)}
                        aria-pressed={isDraft}
                        className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isDraft
                            ? 'bg-accent-soft text-strong'
                            : 'surface-muted hover:bg-surface-strong hover:text-strong text-muted'
                        }`}
                      >
                        <span className="min-w-0 space-y-0.5">
                          <span className="block font-mono text-sm font-medium text-strong truncate">
                            {model.modelId}
                          </span>
                          {model.displayName && model.displayName !== model.modelId && (
                            <span className="block text-[11px] text-subtle truncate">
                              {model.displayName}
                            </span>
                          )}
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          {model.isPrimary && (
                            <span className="text-[11px] font-semibold text-accent">
                              {isVi ? 'Đang dùng' : 'Current'}
                            </span>
                          )}
                          {isDraft && (
                            <span className="w-5 h-5 rounded-full bg-accent-solid text-white flex items-center justify-center">
                              <Check className="w-3 h-3" aria-hidden="true" />
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {remaining > 0 && (
                  <p className="text-center text-[11px] text-subtle">
                    {isVi
                      ? `Cuộn để tải thêm · còn ${remaining} model`
                      : `Scroll to load more · ${remaining} left`}
                  </p>
                )}
                </div>
              );
            })()}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        tone="danger"
        title={isVi ? 'Xóa vĩnh viễn kết nối AI?' : 'Delete AI connection permanently?'}
        description={
          isVi
            ? `Kết nối ${confirmDelete?.providerName ?? ''} (${confirmDelete?.connectionId ?? ''}) sẽ bị xóa khỏi cơ sở dữ liệu và không thể khôi phục.`
            : `Connection ${confirmDelete?.providerName ?? ''} (${confirmDelete?.connectionId ?? ''}) will be removed from the database and cannot be restored.`
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        busy={Boolean(confirmDelete && busyId === confirmDelete.connectionId)}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) void handleHardDelete(confirmDelete);
        }}
      />
    </div>
  );
}
