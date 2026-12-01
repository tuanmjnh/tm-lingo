'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Archive,
  CheckCircle2,
  FolderPlus,
  HardDrive,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Wifi,
  XCircle,
  Zap,
} from 'lucide-react';
import type {
  ProviderDefinitionView,
  StorageConnectionView,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { formatRelativeTime } from '@/lib/formatRelativeTime';
import { ActionMenu } from '@/components/tm-ui/ActionMenu';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';
import { EmptyState } from '@/components/tm-ui/EmptyState';
import { SlideOver } from '@/components/tm-ui/SlideOver';
import { Select } from '@/components/tm-ui/Select';
import { PasswordInput } from '@/components/tm-ui/PasswordInput';
import {
  DynamicProviderFields,
  defaultsFor,
} from '@/components/admin/providers/ProviderFieldInputs';

interface StorageProvidersPanelProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
}

type StorageEditor =
  | { mode: 'create' }
  | { mode: 'edit'; conn: StorageConnectionView }
  | { mode: 'rotate'; conn: StorageConnectionView }
  | null;

export function StorageProvidersPanel({
  interfaceLocale,
  canHardDelete = false,
}: StorageProvidersPanelProps) {
  const isVi = interfaceLocale === 'vi';

  const [connections, setConnections] = useState<StorageConnectionView[]>([]);
  const [definitions, setDefinitions] = useState<ProviderDefinitionView[]>([]);
  const [envFallback, setEnvFallback] = useState(false);
  const [quickConnect, setQuickConnect] = useState<Record<string, boolean>>({});
  const [quickBusy, setQuickBusy] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [testingAll, setTestingAll] = useState(false);

  const [editor, setEditor] = useState<StorageEditor>(null);
  const [name, setName] = useState('');
  const [providerKey, setProviderKey] = useState('cloudflare_r2');
  const [values, setValues] = useState<Record<string, string>>({});
  const [rotateKeys, setRotateKeys] = useState({
    accessKeyId: '',
    secretAccessKey: '',
  });
  const [saving, setSaving] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] =
    useState<StorageConnectionView | null>(null);
  const [purgeObjects, setPurgeObjects] = useState(false);

  const [customOpen, setCustomOpen] = useState(false);
  const [customKey, setCustomKey] = useState('');
  const [customName, setCustomName] = useState('');
  const [customAdapter, setCustomAdapter] = useState<
    's3' | 'supabase' | 'cloudinary' | 'uploadthing'
  >('s3');
  const [customCloudName, setCustomCloudName] = useState('');
  const [customEndpoint, setCustomEndpoint] = useState('');
  const [customRegion, setCustomRegion] = useState('us-east-1');
  const [customDocsUrl, setCustomDocsUrl] = useState('');
  const [customSaving, setCustomSaving] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [confirmCustomDelete, setConfirmCustomDelete] =
    useState<ProviderDefinitionView | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listStorageProviders({ includeArchived: true });
      setConnections(res.connections);
      setDefinitions(res.supportedProviders);
      setEnvFallback(res.envFallbackAvailable);
      if (res.quickConnect) setQuickConnect(res.quickConnect);
      setValues((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        return defaultsFor(
          res.supportedProviders.find((def) => def.key === 'cloudflare_r2') ??
            res.supportedProviders[0]
        );
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load storage providers');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedDefinition = definitions.find((def) => def.key === providerKey);

  const handleQuickConnect = async (
    provider: string,
    existing?: StorageConnectionView
  ) => {
    setQuickBusy(provider);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.saveStorageProvider({
        connectionId: existing?.connectionId,
        name: existing?.name || undefined,
        provider,
        values: {},
        enabled: existing?.enabled,
        quick: true,
      });
      setNotice(
        existing
          ? isVi
            ? `Đã đồng bộ khóa mới từ biến môi trường vào "${res.connection.name}".`
            : `Synced new keys from environment into "${res.connection.name}".`
          : isVi
            ? `Đã kết nối nhanh "${res.connection.name}".`
            : `Quick-connected "${res.connection.name}".`
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Quick connect failed'
      );
    } finally {
      setQuickBusy(null);
    }
  };

  const openCreateFor = (key?: string) => {
    const definition =
      definitions.find((def) => def.key === key) ??
      definitions.find((def) => def.key === 'cloudflare_r2') ??
      definitions[0];
    setProviderKey(definition?.key ?? 'cloudflare_r2');
    setValues(defaultsFor(definition));
    // Pre-fill the connection name from the catalog so it is never left blank.
    setName(definition?.name ?? '');
    setEditorError(null);
    setEditor({ mode: 'create' });
  };


  const openEdit = (conn: StorageConnectionView) => {
    const definition = definitions.find((def) => def.key === conn.provider);
    setProviderKey(conn.provider);
    setName(conn.name);
    setValues({
      ...defaultsFor(definition),
      endpoint: conn.endpoint,
      region: conn.region,
      bucket: conn.bucket,
      publicBaseUrl: conn.publicBaseUrl,
      pathPrefix: conn.pathPrefix,
      ...(conn.settings ?? {}),
      accessKeyId: '',
      secretAccessKey: '',
    });
    setEditorError(null);
    setEditor({ mode: 'edit', conn });
  };

  const openRotate = (conn: StorageConnectionView) => {
    setRotateKeys({ accessKeyId: '', secretAccessKey: '' });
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
        await apiClient.rotateStorageProviderKeys(editor.conn.connectionId, {
          accessKeyId: rotateKeys.accessKeyId,
          secretAccessKey: rotateSingleSecret
            ? rotateKeys.accessKeyId
            : rotateKeys.secretAccessKey,
        });
        setNotice(
          isVi
            ? 'Đã thay cặp khóa truy cập. Hãy kiểm tra kết nối.'
            : 'Access keys rotated. Test the connection now.'
        );
      } else {
        const res = await apiClient.saveStorageProvider({
          connectionId: editor.mode === 'edit' ? editor.conn.connectionId : undefined,
          name: name.trim(),
          provider: providerKey,
          values,
          isDefault:
            editor.mode === 'create' &&
            connections.filter((c) => !c.archivedAt).length === 0,
        });
        setNotice(
          editor.mode === 'edit'
            ? isVi
              ? `Đã cập nhật kho lưu trữ "${res.connection.name}".`
              : `Updated storage connection "${res.connection.name}".`
            : isVi
              ? `Đã lưu kho lưu trữ "${res.connection.name}".`
              : `Saved storage connection "${res.connection.name}".`
        );
      }
      setEditor(null);
      await load();
    } catch (err) {
      setEditorError(
        err instanceof Error ? err.message : 'Failed to save storage provider'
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
      const res = await apiClient.testStorageProvider(connectionId);
      if (res.ok) {
        setNotice(res.message);
      } else {
        setError(res.message);
      }
    });

  const handleSetDefault = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      await apiClient.setDefaultStorageProvider(connectionId);
      setNotice(isVi ? 'Đã đặt làm kho lưu trữ mặc định.' : 'Set as default storage.');
    });

  const activeConnections = connections.filter((c) => !c.archivedAt);
  const healthyCount = activeConnections.filter((c) => c.lastTestOk === true).length;
  const failingCount = activeConnections.filter((c) => c.lastTestOk === false).length;
  const untestedCount = activeConnections.length - healthyCount - failingCount;
  const recordedObjects = activeConnections.reduce(
    (total, conn) => total + (conn.objectCount ?? 0),
    0
  );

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
        const result = await apiClient.testStorageProvider(target.connectionId);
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
          ? `Đã kiểm tra ${targets.length} kho: ${succeeded} hoạt động, ${failed} lỗi.`
          : `Checked ${targets.length} storage connection(s): ${succeeded} healthy, ${failed} failing.`
      );
    } else {
      setNotice(
        isVi
          ? `Tất cả ${succeeded} kho lưu trữ đều hoạt động bình thường.`
          : `All ${succeeded} storage connection(s) are healthy.`
      );
    }
    setTestingAll(false);
  };

  const handleArchive = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      await apiClient.deleteStorageProvider(connectionId, 'soft');
      setNotice(
        isVi
          ? 'Đã lưu trữ cấu hình kho lưu trữ (có thể khôi phục).'
          : 'Archived storage configuration (restorable).'
      );
    });

  const handleRestore = (connectionId: string) =>
    runConnectionAction(connectionId, async () => {
      await apiClient.restoreStorageProvider(connectionId);
      setNotice(
        isVi ? 'Đã khôi phục cấu hình kho lưu trữ.' : 'Restored storage configuration.'
      );
    });

  const handleHardDelete = async (conn: StorageConnectionView) => {
    setBusyId(conn.connectionId);
    setError(null);
    setNotice(null);
    try {
      const purge = purgeObjects;
      const res = await apiClient.deleteStorageProvider(conn.connectionId, 'hard', purge);
      setConfirmDelete(null);
      setNotice(
        isVi
          ? `Đã xóa vĩnh viễn cấu hình kho lưu trữ${
              purge ? ` và xóa ${res.purgedObjects ?? 0} tệp trên bucket` : ''
            }.`
          : `Permanently deleted storage configuration${
              purge ? ` and purged ${res.purgedObjects ?? 0} bucket object(s)` : ''
            }.`
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not delete storage configuration'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateCustomDefinition = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomSaving(true);
    setCustomError(null);
    setNotice(null);
    try {
      const res = await apiClient.saveProviderDefinition({
        key: customKey.trim().toLowerCase(),
        kind: 'storage',
        name: customName.trim(),
        adapter: customAdapter,
        docsUrl: customDocsUrl.trim() || undefined,
        defaultValues:
          customAdapter === 'cloudinary'
            ? { cloudName: customCloudName.trim(), pathPrefix: 'media' }
            : customAdapter === 'supabase'
              ? { region: customRegion.trim() || 'us-east-1' }
              : {
                  endpoint: customEndpoint.trim(),
                  region: customRegion.trim() || 'us-east-1',
                },
      });
      setCustomOpen(false);
      setCustomKey('');
      setCustomName('');
      setCustomCloudName('');
      setCustomEndpoint('');
      setCustomDocsUrl('');
      setNotice(
        isVi
          ? `Đã thêm provider "${res.definition.name}" vào catalog.`
          : `Added provider "${res.definition.name}" to the catalog.`
      );
      await load();
    } catch (err) {
      setCustomError(
        err instanceof Error ? err.message : 'Failed to save provider definition'
      );
    } finally {
      setCustomSaving(false);
    }
  };

  const handleDeleteCustomDefinition = async (definition: ProviderDefinitionView) => {
    setError(null);
    setNotice(null);
    try {
      await apiClient.deleteProviderDefinition('storage', definition.key, 'hard');
      setConfirmCustomDelete(null);
      setNotice(
        isVi
          ? `Đã xóa provider tùy biến "${definition.key}".`
          : `Removed custom provider "${definition.key}".`
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete provider');
    }
  };

  const handleToggleEnabled = (conn: StorageConnectionView) =>
    runConnectionAction(conn.connectionId, async () => {
      await apiClient.setStorageProviderEnabled(conn.connectionId, !conn.enabled);
      setNotice(
        conn.enabled
          ? isVi
            ? `Đã tạm dừng "${conn.name}".`
            : `Paused "${conn.name}".`
          : isVi
            ? `Đã bật lại "${conn.name}".`
            : `Re-enabled "${conn.name}".`
      );
    });

  const archivedConnections = connections.filter((c) => Boolean(c.archivedAt));
  const scoped = view === 'active' ? activeConnections : archivedConnections;
  const query = search.trim().toLowerCase();
  const visible = query
    ? scoped.filter((conn) =>
        [conn.name, conn.provider, conn.bucket, conn.region, conn.publicBaseUrl]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query))
      )
    : scoped;

  // Some providers (UploadThing) hold a single token instead of an access-key pair.
  const rotateSingleSecret =
    editor?.mode === 'rotate' &&
    definitions.find((def) => def.key === editor.conn.provider)?.adapter ===
      'uploadthing';

  const editorTitle = !editor
    ? ''
    : editor.mode === 'create'
      ? isVi
        ? 'Thêm kho lưu trữ'
        : 'Add Storage Connection'
      : editor.mode === 'edit'
        ? isVi
          ? 'Sửa kho lưu trữ'
          : 'Edit Storage Connection'
        : isVi
          ? 'Đổi cặp khóa truy cập'
          : 'Rotate Access Keys';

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
            placeholder={isVi ? 'Tìm tên, bucket, provider…' : 'Search name, bucket…'}
            aria-label={isVi ? 'Tìm kho lưu trữ' : 'Search storage'}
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
            onClick={() => {
              setCustomError(null);
              setCustomOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" aria-hidden="true" />
            <span>{isVi ? 'Provider tùy biến' : 'Custom provider'}</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-hairline surface-muted p-3.5 text-xs text-strong space-y-1">
        <p className="font-semibold text-strong inline-flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
          {isVi ? 'Kho lưu trữ mặc định' : 'Default storage'}
        </p>
        <p>
          {envFallback
            ? isVi
              ? 'Kho lưu trữ mặc định từ biến môi trường đang sẵn sàng sử dụng.'
              : 'Environment storage is ready.'
            : isVi
              ? 'Upload sẽ dùng kho mặc định; nếu chưa có, tệp lưu tại public/uploads khi chạy local.'
              : 'Uploads use the default connection; without one they land in public/uploads locally.'}
        </p>
      </div>

      {!loading && definitions.length > 0 && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="text-sm font-semibold text-strong">
              {isVi ? 'Nhà cung cấp lưu trữ hỗ trợ' : 'Supported storage providers'}
              <span className="ml-1.5 text-xs font-normal text-muted tabular-nums">
                ({definitions.length})
              </span>
            </p>
            <p className="text-[11px] text-muted">
              {isVi
                ? 'Kết nối nhanh dùng khóa cấu hình sẵn trong biến môi trường.'
                : 'Quick connect uses keys configured in environment variables.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {definitions.map((definition) => {
              const existing =
                activeConnections.find(
                  (conn) => conn.provider === definition.key && conn.enabled
                ) ??
                activeConnections.find((conn) => conn.provider === definition.key);
              const envReady = Boolean(quickConnect[definition.key]);
              const isQuickBusy = quickBusy === definition.key;
              return (
                <div
                  key={definition.key}
                  className="rounded-xl border border-hairline glass-strong p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-strong text-sm flex items-center gap-1.5 min-w-0">
                        <HardDrive
                          className="w-3.5 h-3.5 text-accent shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">{definition.name}</span>
                      </p>
                      <p className="font-mono text-[11px] text-muted truncate">
                        {definition.key} · {definition.adapter}
                      </p>
                    </div>
                    {existing ? (
                      existing.enabled ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-success shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          {isVi ? 'Đã kết nối' : 'Connected'}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-subtle shrink-0">
                          {isVi ? 'Đang tắt' : 'Paused'}
                        </span>
                      )
                    ) : !definition.builtIn ? (
                      <span className="text-[11px] font-semibold text-muted shrink-0">
                        {isVi ? 'Tùy biến' : 'Custom'}
                      </span>
                    ) : null}
                  </div>

                  {definition.description && (
                    <p className="text-[11px] text-muted leading-relaxed line-clamp-2">
                      {definition.description}
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-0.5">
                    {envReady ? (
                      <button
                        type="button"
                        onClick={() => void handleQuickConnect(definition.key, existing)}
                        disabled={isQuickBusy}
                        title={
                          existing
                            ? isVi
                              ? 'Ghi đè khóa của kết nối hiện có bằng biến môi trường'
                              : 'Overwrite the existing connection keys with the environment values'
                            : undefined
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-accent-solid text-white text-[11px] font-semibold disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                        {isQuickBusy
                          ? isVi
                            ? 'Đang lưu...'
                            : 'Saving...'
                          : existing
                            ? isVi
                              ? 'Cập nhật từ env'
                              : 'Sync from env'
                            : isVi
                              ? 'Kết nối nhanh'
                              : 'Quick connect'}
                      </button>
                    ) : (
                      <span className="text-[11px] text-subtle">
                        {isVi ? 'Chưa đủ biến môi trường' : 'Env not configured'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openCreateFor(definition.key)}
                      className="px-2.5 py-1.5 rounded-lg border border-hairline text-[11px] font-semibold text-strong hover:bg-surface cursor-pointer"
                    >
                      {isVi ? 'Cấu hình thủ công' : 'Configure manually'}
                    </button>
                    {!definition.builtIn && (
                      <ActionMenu
                        label={isVi ? 'Thao tác provider' : 'Provider actions'}
                        items={[
                          {
                            key: 'delete',
                            label: isVi ? 'Xóa provider' : 'Delete provider',
                            icon: <Trash2 className="w-3.5 h-3.5" />,
                            tone: 'danger',
                            disabled: !canHardDelete,
                            onSelect: () => setConfirmCustomDelete(definition),
                          },
                        ]}
                      />
                    )}
                    {definition.docsUrl && (
                      <a
                        href={definition.docsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="ml-auto text-[11px] font-semibold text-muted hover:text-strong"
                      >
                        {isVi ? 'Tài liệu' : 'Docs'}
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      {activeConnections.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline surface-muted px-3.5 py-2.5 text-xs">
          <p className="flex flex-wrap items-center gap-2 text-muted">
            <Activity className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
            <span className="font-semibold text-strong">
              {isVi ? 'Sức khoẻ kho lưu trữ' : 'Storage health'}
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
            <span className="text-subtle tabular-nums">
              ·{' '}
              {isVi
                ? `${recordedObjects} tệp đang ghi nhận`
                : `${recordedObjects} recorded object(s)`}
            </span>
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

      {loading ? (
        <p className="text-sm text-muted">
          {isVi ? 'Đang tải...' : 'Loading storage...'}
        </p>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<HardDrive className="w-5 h-5" aria-hidden="true" />}
          title={
            query
              ? isVi
                ? 'Không tìm thấy kho lưu trữ phù hợp'
                : 'No matching storage'
              : view === 'archived'
                ? isVi
                  ? 'Chưa có kho lưu trữ nào trong mục lưu trữ'
                  : 'No archived storage'
                : isVi
                  ? 'Chưa có kho lưu trữ đám mây nào'
                  : 'No cloud storage configured'
          }
          description={
            view === 'active' && !query
              ? isVi
                ? 'Chọn một provider ở danh sách phía trên để kết nối nhanh hoặc cấu hình thủ công.'
                : 'Pick a provider above to quick-connect or configure manually.'
              : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((conn) => {
            const isArchived = Boolean(conn.archivedAt);
            const isBusy = busyId === conn.connectionId;
            const definitionName =
              definitions.find((def) => def.key === conn.provider)?.name ??
              conn.provider;
            return (
              <div
                key={conn.connectionId}
                className={`rounded-xl border border-hairline p-4 space-y-2.5 ${
                  isArchived ? 'surface-muted' : 'glass-strong'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-strong flex flex-wrap items-center gap-2">
                      <span>{conn.name}</span>
                      {conn.isDefault && !isArchived && (
                        <span className="text-xs font-semibold text-accent">
                          · {isVi ? 'Mặc định' : 'Default'}
                        </span>
                      )}
                      {!isArchived && !conn.enabled && (
                        <span className="text-[11px] font-semibold text-subtle">
                          · {isVi ? 'Tạm dừng' : 'Paused'}
                        </span>
                      )}
                      {isArchived && (
                        <span className="text-[11px] font-semibold text-subtle">
                          · {isVi ? 'Đã lưu trữ' : 'Archived'}
                        </span>
                      )}
                      {!isArchived && (
                        <span className="text-xs font-normal text-muted">
                          · {definitionName}
                          {typeof conn.objectCount === 'number'
                            ? ` · ${conn.objectCount} ${isVi ? 'tệp' : 'objects'}`
                            : ''}
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-muted">
                      {conn.bucket} · {conn.region}
                    </p>
                    <p className="text-xs text-muted truncate max-w-md">
                      {conn.publicBaseUrl}
                    </p>
                  </div>

                  <ActionMenu
                    label={isVi ? 'Thao tác kho lưu trữ' : 'Storage actions'}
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
                        key: 'edit',
                        label: isVi ? 'Chỉnh sửa' : 'Edit',
                        icon: <Pencil className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => openEdit(conn),
                      },
                      {
                        key: 'rotate',
                        label: isVi ? 'Đổi cặp khóa' : 'Rotate keys',
                        icon: <KeyRound className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => openRotate(conn),
                      },
                      {
                        key: 'default',
                        label: isVi ? 'Đặt làm mặc định' : 'Set as default',
                        icon: <Star className="w-3.5 h-3.5" />,
                        hidden: isArchived || conn.isDefault || !conn.enabled,
                        onSelect: () => void handleSetDefault(conn.connectionId),
                      },
                      {
                        key: 'toggle',
                        label: conn.enabled
                          ? isVi
                            ? 'Tạm dừng'
                            : 'Pause'
                          : isVi
                            ? 'Bật lại'
                            : 'Re-enable',
                        icon: <Power className="w-3.5 h-3.5" />,
                        hidden: isArchived,
                        onSelect: () => handleToggleEnabled(conn),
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
                        onSelect: () => {
                          setPurgeObjects(false);
                          setConfirmDelete(conn);
                        },
                      },
                    ]}
                  />
                </div>

                {conn.lastTestAt && (
                  <div className="pt-2 border-t border-hairline flex items-center gap-2 text-xs">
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
                    <span className="text-muted truncate">
                      {conn.lastTestMessage || (conn.lastTestOk ? 'OK' : 'Failed')}
                    </span>
                    <span className="text-subtle tabular-nums shrink-0">
                      ·{' '}
                      {typeof conn.lastTestLatencyMs === 'number'
                        ? `${conn.lastTestLatencyMs} ms · `
                        : ''}
                      {conn.lastTestAt
                        ? formatRelativeTime(
                            conn.lastTestAt,
                            isVi ? 'vi' : 'en'
                          )
                        : ''}
                    </span>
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
        width="lg"
        closeLabel={isVi ? 'Đóng' : 'Close'}
        description={
          editor?.mode === 'rotate'
            ? isVi
              ? 'Cặp khóa mới được mã hóa và không hiển thị lại. Hãy kiểm tra kết nối sau khi lưu.'
              : 'New keys are encrypted and never shown again. Test the connection afterwards.'
            : isVi
              ? 'Các trường bên dưới dựng tự động từ định nghĩa provider trong catalog.'
              : 'Fields are generated from the provider definition in the catalog.'
        }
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
              form="storage-provider-editor"
              disabled={
                saving ||
                (editor?.mode === 'rotate' &&
                  (!rotateKeys.accessKeyId.trim() ||
                    (!rotateSingleSecret &&
                      !rotateKeys.secretAccessKey.trim()))) ||
                (editor?.mode !== 'rotate' && !name.trim())
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {saving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : editor?.mode === 'create'
                  ? isVi
                    ? 'Lưu kho lưu trữ'
                    : 'Save storage'
                  : editor?.mode === 'edit'
                    ? isVi
                      ? 'Cập nhật'
                      : 'Update'
                    : isVi
                      ? 'Lưu khóa mới'
                      : 'Save new keys'}
            </button>
          </>
        }
      >
        {editor && (
          <form
            id="storage-provider-editor"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            {editorError && <p className="notice notice-warning">{editorError}</p>}

            {editor.mode === 'rotate' ? (
              <div className="space-y-3.5">
                <p className="text-xs text-strong">
                  {editor.conn.name} · {editor.conn.bucket}
                </p>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-strong">
                    {rotateSingleSecret ? 'UploadThing Token' : 'Access Key ID'}
                  </span>
                  <PasswordInput
                    aria-label={rotateSingleSecret ? 'UploadThing Token' : 'Access Key ID'}
                    value={rotateKeys.accessKeyId}
                    onChange={(e) =>
                      setRotateKeys((prev) => ({
                        ...prev,
                        accessKeyId: e.target.value,
                      }))
                    }
                    autoComplete="new-password"
                    inputSize="lg"
                    showLabel={isVi ? 'Hiện khóa' : 'Show key'}
                    hideLabel={isVi ? 'Ẩn khóa' : 'Hide key'}
                  />
                </label>
                {!rotateSingleSecret && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-semibold text-strong">
                      Secret Access Key
                    </span>
                    <PasswordInput
                      aria-label="Secret Access Key"
                      value={rotateKeys.secretAccessKey}
                      onChange={(e) =>
                        setRotateKeys((prev) => ({
                          ...prev,
                          secretAccessKey: e.target.value,
                        }))
                      }
                      autoComplete="new-password"
                      inputSize="lg"
                      showLabel={isVi ? 'Hiện khóa' : 'Show key'}
                      hideLabel={isVi ? 'Ẩn khóa' : 'Hide key'}
                    />
                  </label>
                )}
              </div>
            ) : (
              <>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-strong">
                    {isVi ? 'Tên kết nối' : 'Connection name'} *
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="TM-Lingo R2 Media"
                    className="field field-lg"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold text-strong">Provider</span>
                  <Select
                    size="lg"
                    value={providerKey}
                    disabled={editor.mode === 'edit'}
                    onChange={(next) => {
                      const previousName =
                        definitions.find((def) => def.key === providerKey)?.name ?? '';
                      const nextDefinition = definitions.find(
                        (def) => def.key === next
                      );
                      setProviderKey(next);
                      setValues(defaultsFor(nextDefinition));
                      // Keep a hand-typed name; otherwise track the new provider.
                      setName((current) =>
                        !current.trim() || current === previousName
                          ? (nextDefinition?.name ?? '')
                          : current
                      );
                    }}
                  >
                    {definitions.map((definition) => (
                      <option key={definition.key} value={definition.key}>
                        {definition.name}
                        {definition.builtIn ? '' : ' *'}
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
                      ? 'Để trống cặp khóa để giữ nguyên khóa hiện tại.'
                      : 'Leave both keys blank to keep the current credentials.'}
                  </p>
                )}
              </>
            )}
          </form>
        )}
      </SlideOver>

      <SlideOver
        open={customOpen}
        onClose={() => {
          if (!customSaving) setCustomOpen(false);
        }}
        title={isVi ? 'Thêm provider tùy biến' : 'Add custom provider'}
        description={
          isVi
            ? 'Định nghĩa mới được lưu trong collection provider_definitions và xuất hiện ngay trong danh sách chọn provider.'
            : 'The definition is stored in provider_definitions and appears in the provider picker immediately.'
        }
        closeLabel={isVi ? 'Đóng' : 'Close'}
        footer={
          <>
            <button
              type="button"
              onClick={() => setCustomOpen(false)}
              disabled={customSaving}
              className="px-3 py-2 rounded-lg border border-hairline text-xs font-semibold text-strong hover:bg-surface disabled:opacity-50 cursor-pointer"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              form="custom-provider-definition"
              disabled={customSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-solid text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {customSaving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Lưu provider'
                  : 'Save provider'}
            </button>
          </>
        }
      >
        <form
          id="custom-provider-definition"
          onSubmit={handleCreateCustomDefinition}
          className="space-y-3.5"
        >
          {customError && <p className="notice notice-warning">{customError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">Provider key *</span>
              <input
                type="text"
                required
                value={customKey}
                onChange={(e) => setCustomKey(e.target.value)}
                placeholder="backblaze_b2"
                className="field field-sm font-mono"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Tên hiển thị' : 'Display name'} *
              </span>
              <input
                type="text"
                required
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Backblaze B2"
                className="field field-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">Adapter</span>
              <Select
                size="sm"
                value={customAdapter}
                onChange={(value) =>
                  setCustomAdapter(
                    value === 'supabase'
                      ? 'supabase'
                      : value === 'cloudinary'
                        ? 'cloudinary'
                        : value === 'uploadthing'
                          ? 'uploadthing'
                          : 's3'
                  )
                }
              >
                <option value="s3">S3-compatible</option>
                <option value="supabase">Supabase Storage</option>
                <option value="cloudinary">Cloudinary</option>
                <option value="uploadthing">UploadThing</option>
              </Select>
            </label>
            {customAdapter === 'cloudinary' ? (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Cloud name mặc định' : 'Default cloud name'}
                </span>
                <input
                  type="text"
                  value={customCloudName}
                  onChange={(e) => setCustomCloudName(e.target.value)}
                  placeholder="my-cloud-name"
                  className="field field-sm"
                />
              </label>
            ) : (
              <label className="block space-y-1.5">
                <span className="text-xs font-semibold text-strong">
                  {isVi ? 'Region mặc định' : 'Default region'}
                </span>
                <input
                  type="text"
                  value={customRegion}
                  onChange={(e) => setCustomRegion(e.target.value)}
                  placeholder="us-east-1"
                  className="field field-sm"
                />
              </label>
            )}
          </div>
          {customAdapter === 's3' ? (
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold text-strong">
                {isVi ? 'Endpoint mặc định' : 'Default endpoint'}
              </span>
              <input
                type="url"
                value={customEndpoint}
                onChange={(e) => setCustomEndpoint(e.target.value)}
                placeholder="https://s3.us-west-004.backblazeb2.com"
                className="field field-sm"
              />
            </label>
          ) : customAdapter === 'supabase' ? (
            <p className="text-[11px] text-muted">
              {isVi
                ? 'Adapter Supabase tự tạo endpoint từ Project URL; chỉ cần đặt region mặc định.'
                : 'The Supabase adapter derives the endpoint from the project URL; only the region default is needed.'}
            </p>
          ) : (
            <p className="text-[11px] text-muted">
              {isVi
                ? 'Adapter Cloudinary dùng Cloud name để gọi API upload/destroy; khóa API nhập khi tạo kết nối.'
                : 'The Cloudinary adapter uses the cloud name for upload/destroy; API keys are entered when creating a connection.'}
            </p>
          )}
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-strong">Docs URL</span>
            <input
              type="url"
              value={customDocsUrl}
              onChange={(e) => setCustomDocsUrl(e.target.value)}
              placeholder="https://example.com/docs"
              className="field field-sm"
            />
          </label>
        </form>
      </SlideOver>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        tone="danger"
        title={isVi ? 'Xóa vĩnh viễn kho lưu trữ?' : 'Delete storage permanently?'}
        description={
          isVi
            ? `Cấu hình "${confirmDelete?.name ?? ''}" (${confirmDelete?.bucket ?? ''}) sẽ bị xóa. Hành động này không thể hoàn tác.`
            : `Configuration "${confirmDelete?.name ?? ''}" (${confirmDelete?.bucket ?? ''}) will be removed. This cannot be undone.`
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        busy={Boolean(confirmDelete && busyId === confirmDelete.connectionId)}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) void handleHardDelete(confirmDelete);
        }}
      >
        <label className="flex items-start gap-2 rounded-lg border border-hairline surface-muted px-3 py-2 text-xs text-strong">
          <input
            type="checkbox"
            checked={purgeObjects}
            onChange={(e) => setPurgeObjects(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            {isVi
              ? `Xóa luôn toàn bộ tệp trên bucket (${confirmDelete?.objectCount ?? 0} tệp đang ghi nhận).`
              : `Also delete every object in the bucket (${confirmDelete?.objectCount ?? 0} recorded).`}
          </span>
        </label>
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(confirmCustomDelete)}
        tone="danger"
        title={isVi ? 'Xóa provider tùy biến?' : 'Delete custom provider?'}
        description={
          isVi
            ? `"${confirmCustomDelete?.name ?? ''}" sẽ bị xóa khỏi catalog. Không thể xóa khi còn connection đang dùng provider này.`
            : `"${confirmCustomDelete?.name ?? ''}" will be removed from the catalog. It cannot be deleted while connections still use it.`
        }
        confirmLabel={isVi ? 'Xóa provider' : 'Delete provider'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        onCancel={() => setConfirmCustomDelete(null)}
        onConfirm={() => {
          if (confirmCustomDelete) void handleDeleteCustomDefinition(confirmCustomDelete);
        }}
      />
    </div>
  );
}
