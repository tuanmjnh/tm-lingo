'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  FolderPlus,
  HardDrive,
  KeyRound,
  Pencil,
  Plus,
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
  const [quickConnect, setQuickConnect] = useState<{
    supabase_storage: boolean;
    cloudinary: boolean;
    backblaze_b2: boolean;
    uploadthing: boolean;
  }>({
    supabase_storage: false,
    cloudinary: false,
    backblaze_b2: false,
    uploadthing: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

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
  const customDefinitions = definitions.filter((def) => !def.builtIn && !def.archivedAt);

  const handleQuickConnect = async (provider: string) => {
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.saveStorageProvider({
        name: '',
        provider,
        values: {},
        quick: true,
      });
      setNotice(
        isVi
          ? `Đã kết nối nhanh "${res.connection.name}".`
          : `Quick-connected "${res.connection.name}".`
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Quick connect failed'
      );
    } finally {
      setSaving(false);
    }
  };

  const openCreate = () => {
    const first = definitions.find((def) => def.key === 'cloudflare_r2') ?? definitions[0];
    setProviderKey(first?.key ?? 'cloudflare_r2');
    setValues(defaultsFor(first));
    setName('');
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
        await apiClient.rotateStorageProviderKeys(editor.conn.connectionId, rotateKeys);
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

  const activeConnections = connections.filter((c) => !c.archivedAt);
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
            className="w-4 h-4 text-subtle absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isVi ? 'Tìm tên, bucket, provider…' : 'Search name, bucket…'}
            aria-label={isVi ? 'Tìm kho lưu trữ' : 'Search storage'}
            className="field field-sm pl-9 w-full"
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
          {quickConnect.supabase_storage && (
            <button
              type="button"
              onClick={() => void handleQuickConnect('supabase_storage')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Kết nối nhanh Supabase' : 'Quick connect Supabase'}</span>
            </button>
          )}
          {quickConnect.cloudinary && (
            <button
              type="button"
              onClick={() => void handleQuickConnect('cloudinary')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Kết nối nhanh Cloudinary' : 'Quick connect Cloudinary'}</span>
            </button>
          )}
          {quickConnect.backblaze_b2 && (
            <button
              type="button"
              onClick={() => void handleQuickConnect('backblaze_b2')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Kết nối nhanh Backblaze B2' : 'Quick connect Backblaze B2'}</span>
            </button>
          )}
          {quickConnect.uploadthing && (
            <button
              type="button"
              onClick={() => void handleQuickConnect('uploadthing')}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-hairline text-xs font-semibold text-strong hover:bg-surface cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVi ? 'Kết nối nhanh UploadThing' : 'Quick connect UploadThing'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-solid text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{isVi ? 'Thêm kho lưu trữ' : 'Add storage'}</span>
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

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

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
                ? 'Thêm R2, S3, Supabase Storage hoặc một provider tùy biến trong catalog.'
                : 'Add R2, S3, Supabase Storage or a custom catalog provider.'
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
                        hidden: isArchived || conn.isDefault,
                        onSelect: () => void handleSetDefault(conn.connectionId),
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
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {customDefinitions.length > 0 && (
        <div className="rounded-2xl border border-hairline glass-strong p-4 space-y-2">
          <p className="text-xs font-semibold text-strong">
            {isVi ? 'Provider tùy biến trong catalog' : 'Custom catalog providers'}
          </p>
          {customDefinitions.map((definition) => (
            <div
              key={definition.key}
              className="flex items-center justify-between gap-2 rounded-lg border border-hairline px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <p className="text-strong truncate">
                  {definition.name}{' '}
                  <span className="font-mono text-muted">
                    ({definition.key} · {definition.adapter})
                  </span>
                </p>
                {definition.docsUrl && (
                  <p className="text-[11px] text-muted truncate">{definition.docsUrl}</p>
                )}
              </div>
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
            </div>
          ))}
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
                    !rotateKeys.secretAccessKey.trim())) ||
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
                    Access Key ID
                  </span>
                  <PasswordInput
                    aria-label="Access Key ID"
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
                      setProviderKey(next);
                      setValues(
                        defaultsFor(definitions.find((def) => def.key === next))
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
