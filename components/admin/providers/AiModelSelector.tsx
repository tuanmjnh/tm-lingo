'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Brain,
  ChevronDown,
  Cpu,
  Loader2,
  Server,
  Sparkles,
  Star,
  Wifi,
} from 'lucide-react';
import type {
  AIProviderConnectionView,
  AIProviderModelView,
} from '@/packages/contracts/types';
import { apiClient } from '@/lib/apiClient';
import { Button } from '@/components/tm-ui/Button';
import { EmptyState } from '@/components/tm-ui/EmptyState';
import { Select } from '@/components/tm-ui/Select';
import { ModelPickerModal } from '@/components/admin/providers/ModelPickerModal';

export interface AiModelSelection {
  connectionId: string;
  modelId: string;
}

export interface AiModelSelectorProps {
  interfaceLocale?: string;
  value?: AiModelSelection | null;
  onChange?: (selection: AiModelSelection | null) => void;
  title?: string;
  description?: string;
  className?: string;
  allowAuto?: boolean;
}

function providerIcon(providerKey: string) {
  const key = providerKey.toLowerCase();
  if (key.includes('google') || key.includes('gemini')) return Brain;
  if (key.includes('openai') || key.includes('gpt')) return Bot;
  if (key.includes('anthropic') || key.includes('claude')) return Sparkles;
  if (key.includes('ollama')) return Server;
  return Cpu;
}

function providerTone(providerKey: string) {
  const key = providerKey.toLowerCase();
  if (key.includes('google') || key.includes('gemini')) return 'text-accent';
  if (key.includes('openai') || key.includes('gpt')) return 'text-success';
  if (key.includes('anthropic') || key.includes('claude')) return 'text-warning';
  return 'text-muted';
}

function renderProviderIcon(providerKey: string) {
  const Icon = providerIcon(providerKey);
  return <Icon className="w-3.5 h-3.5" aria-hidden="true" />;
}

export function AiModelSelector({
  interfaceLocale = 'vi',
  value = null,
  onChange,
  title,
  description,
  className,
  allowAuto = false,
}: AiModelSelectorProps) {
  const isVi = interfaceLocale === 'vi';
  const [connections, setConnections] = useState<AIProviderConnectionView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selectedConnectionId, setSelectedConnectionId] = useState(
    value?.connectionId ?? ''
  );
  const [selectedModelId, setSelectedModelId] = useState(value?.modelId ?? '');
  const [testingId, setTestingId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);

  const initializedRef = useRef(false);
  const initialConnectionIdRef = useRef(value?.connectionId ?? '');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAIProviders();
      const active = res.connections.filter(
        (conn) => !conn.archivedAt && conn.enabled
      );
      setConnections(active);
      if (!initializedRef.current) {
        initializedRef.current = true;
        if (!initialConnectionIdRef.current && active.length > 0) {
          setSelectedConnectionId(active[0].connectionId);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load AI providers'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (value?.connectionId) setSelectedConnectionId(value.connectionId);
    if (value?.modelId) setSelectedModelId(value.modelId);
  }, [value?.connectionId, value?.modelId]);

  const selectedConnection = useMemo(
    () =>
      connections.find((conn) => conn.connectionId === selectedConnectionId) ??
      null,
    [connections, selectedConnectionId]
  );

  // Auto-pick a sensible model when the connection or its models change.
  useEffect(() => {
    if (!selectedConnection) return;
    if (
      selectedModelId &&
      selectedConnection.models.some((m) => m.modelId === selectedModelId)
    ) {
      return;
    }
    const primary = selectedConnection.models.find(
      (m) => m.isPrimary && m.enabled
    );
    const firstEnabled = selectedConnection.models.find((m) => m.enabled);
    const next =
      primary?.modelId ??
      firstEnabled?.modelId ??
      selectedConnection.models[0]?.modelId;
    if (next) {
      setSelectedModelId(next);
      onChange?.({
        connectionId: selectedConnection.connectionId,
        modelId: next,
      });
    }
  }, [selectedConnection, selectedModelId, onChange]);

  const handleConnectionChange = (nextConnectionId: string) => {
    setSelectedConnectionId(nextConnectionId);
    setSelectedModelId('');
    setNotice(null);
    setError(null);
    onChange?.(null);
  };

  const handleSelectModel = (model: AIProviderModelView) => {
    if (!selectedConnection) return;
    setSelectedModelId(model.modelId);
    onChange?.({
      connectionId: selectedConnection.connectionId,
      modelId: model.modelId,
    });
  };

  const handleTest = async (connectionId: string) => {
    setTestingId(connectionId);
    setError(null);
    setNotice(null);
    try {
      const res = await apiClient.testAIProvider(connectionId);
      if (res.ok) {
        setNotice(res.message);
        setConnections((prev) =>
          prev.map((conn) =>
            conn.connectionId === connectionId
              ? { ...conn, models: res.discoveredModels }
              : conn
          )
        );
      } else {
        setError(res.message);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'AI connection test failed'
      );
    } finally {
      setTestingId(null);
    }
  };

  const activeModel = useMemo(
    () =>
      selectedConnection?.models.find((m) => m.modelId === selectedModelId) ??
      null,
    [selectedConnection, selectedModelId]
  );

  const connectionOptions = useMemo(
    () => [
      ...(allowAuto
        ? [
            {
              value: '',
              label: isVi ? 'AI mặc định (Auto)' : 'Default AI (Auto)',
            },
          ]
        : []),
      ...connections.map((conn) => ({
        value: conn.connectionId,
        label:
          conn.models.length > 0
            ? `${conn.providerName} · ${conn.connectionId} (${conn.models.length})`
            : `${conn.providerName} · ${conn.connectionId}`,
      })),
    ],
    [allowAuto, connections, isVi]
  );

  if (loading) {
    return (
      <div
        className={`rounded-xl border border-hairline surface-muted px-4 py-3 ${className ?? ''}`}
      >
        <p className="text-xs text-muted inline-flex items-center gap-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          {isVi ? 'Đang tải kết nối AI...' : 'Loading AI connections...'}
        </p>
      </div>
    );
  }

  if (connections.length === 0) {
    return (
      <div className={className}>
        <EmptyState
          icon={<Cpu className="w-5 h-5" aria-hidden="true" />}
          title={isVi ? 'Chưa có kết nối AI' : 'No AI connections yet'}
          description={
            isVi
              ? 'Hãy thêm và kiểm tra một kết nối AI trong Admin → Nhà cung cấp AI.'
              : 'Add and test an AI connection in Admin → AI Providers first.'
          }
        />
      </div>
    );
  }

  const isTestingCurrent =
    Boolean(selectedConnection) && testingId === selectedConnection?.connectionId;

  return (
    <div
      className={`rounded-xl border border-hairline glass p-3.5 sm:p-4 space-y-3 ${className ?? ''}`}
    >
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <h3 className="text-xs font-medium text-strong">
            {title ?? (isVi ? 'Provider & Model AI' : 'AI Provider & Model')}
          </h3>
          {description && (
            <p className="text-[11px] text-muted leading-snug">{description}</p>
          )}
        </div>

        {selectedConnection && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => void handleTest(selectedConnection.connectionId)}
            disabled={isTestingCurrent}
            icon={
              isTestingCurrent ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
              )
            }
          >
            {isTestingCurrent
              ? isVi
                ? 'Đang tải...'
                : 'Loading...'
              : isVi
                ? 'Kiểm tra & tải model'
                : 'Test & load models'}
          </Button>
        )}
      </div>

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      {/* Compact 2-Column Select Controls: Provider (Select) + Model (Select Trigger -> Scroll-Paginated Modal) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="space-y-1 min-w-0">
          <span className="block text-[11px] font-semibold text-strong">
            {isVi ? 'Nhà cung cấp (Provider)' : 'Provider'}
          </span>
          <Select
            size="md"
            value={selectedConnectionId}
            onChange={handleConnectionChange}
            options={connectionOptions}
            searchable={connections.length > 6}
            labels={{
              search: isVi ? 'Tìm kết nối...' : 'Search connections...',
              empty: isVi ? 'Không có kết nối' : 'No connections',
            }}
          />
        </div>

        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-strong">
              {isVi ? 'Model AI' : 'AI Model'}
            </span>
            {selectedConnection && (
              <span className="text-[11px] text-subtle tabular-nums">
                {selectedConnection.models.length}{' '}
                {isVi ? 'model khả dụng' : 'available'}
              </span>
            )}
          </div>

          {!selectedConnection ? (
            <div className="field flex items-center justify-between gap-2 opacity-70 select-none">
              <span className="truncate text-muted">
                {isVi
                  ? 'Tự động dùng model mặc định của hệ thống'
                  : 'Automatically using system default model'}
              </span>
              <ChevronDown
                className="w-4 h-4 text-subtle shrink-0"
                aria-hidden="true"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={pickerOpen}
              className="field flex items-center justify-between gap-2 text-left cursor-pointer hover:border-hairline-strong transition-colors"
            >
              <span className="min-w-0 flex items-center gap-2">
                <span
                  className={`shrink-0 ${providerTone(selectedConnection.providerKey)}`}
                >
                  {renderProviderIcon(selectedConnection.providerKey)}
                </span>
                <span className="truncate font-medium text-strong">
                  {activeModel
                    ? activeModel.displayName || activeModel.modelId
                    : selectedConnection.models.length === 0
                      ? isVi
                        ? 'Chưa có model — bấm để tải'
                        : 'No models — click to load'
                      : isVi
                        ? 'Chọn model AI...'
                        : 'Choose an AI model...'}
                </span>
                {activeModel?.isPrimary && (
                  <Star
                    className="w-3 h-3 text-accent fill-current shrink-0"
                    aria-hidden="true"
                  />
                )}
              </span>

              <span className="flex items-center gap-1.5 shrink-0">
                {selectedConnection.models.length > 0 && (
                  <span className="text-[11px] text-subtle tabular-nums hidden sm:inline">
                    {isVi ? 'Đổi' : 'Change'}
                  </span>
                )}
                <ChevronDown
                  className="w-4 h-4 text-subtle"
                  aria-hidden="true"
                />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Provider Metadata Strip */}
      {selectedConnection && (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted pt-0.5">
          <span className="font-medium text-strong">
            {selectedConnection.providerName}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono truncate max-w-[260px]">
            {activeModel?.modelId ||
              (isVi ? 'Chưa chọn model' : 'No model selected')}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate max-w-[240px]">
            {selectedConnection.baseUrl ||
              (isVi ? 'Endpoint mặc định' : 'Default endpoint')}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {selectedConnection.hasKey
              ? isVi
                ? 'Đã lưu khóa'
                : 'Key saved'
              : isVi
                ? 'Không cần khóa'
                : 'Keyless'}
          </span>
        </div>
      )}

      {/* Scroll-Paginated Model Picker Modal */}
      {selectedConnection && (
        <ModelPickerModal
          open={pickerOpen}
          onClose={() => setPickerOpen(false)}
          interfaceLocale={interfaceLocale}
          title={isVi ? 'Chọn model AI' : 'Choose AI model'}
          description={`${selectedConnection.providerName} · ${selectedConnection.connectionId}`}
          models={selectedConnection.models}
          selectedModelId={selectedModelId}
          refreshing={isTestingCurrent}
          onRefreshModels={() => handleTest(selectedConnection.connectionId)}
          onSelectModel={handleSelectModel}
        />
      )}
    </div>
  );
}

export default AiModelSelector;
