'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Brain,
  Check,
  Cpu,
  Loader2,
  RefreshCw,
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
  return <Icon className="w-4 h-4" aria-hidden="true" />;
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

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.listAIProviders();
      const active = res.connections.filter(
        (conn) => !conn.archivedAt && conn.enabled
      );
      setConnections(active);
      if (!selectedConnectionId && active.length > 0) {
        setSelectedConnectionId(active[0].connectionId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load AI providers');
    } finally {
      setLoading(false);
    }
  }, [selectedConnectionId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (value?.connectionId) setSelectedConnectionId(value.connectionId);
    if (value?.modelId) setSelectedModelId(value.modelId);
  }, [value?.connectionId, value?.modelId]);

  const selectedConnection = connections.find(
    (conn) => conn.connectionId === selectedConnectionId
  );

  // Auto-pick a sensible model when the connection or its models change.
  useEffect(() => {
    if (!selectedConnection) return;
    if (selectedModelId && selectedConnection.models.some((m) => m.modelId === selectedModelId)) {
      return;
    }
    const primary = selectedConnection.models.find((m) => m.isPrimary && m.enabled);
    const firstEnabled = selectedConnection.models.find((m) => m.enabled);
    const next = primary?.modelId ?? firstEnabled?.modelId ?? selectedConnection.models[0]?.modelId;
    if (next) {
      setSelectedModelId(next);
      onChange?.({ connectionId: selectedConnection.connectionId, modelId: next });
    }
  }, [selectedConnection, selectedModelId, onChange]);

  const handleConnectionChange = (nextConnectionId: string) => {
    setSelectedConnectionId(nextConnectionId);
    setSelectedModelId('');
    if (!nextConnectionId) {
      onChange?.(null);
      return;
    }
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
      setError(err instanceof Error ? err.message : 'AI connection test failed');
    } finally {
      setTestingId(null);
    }
  };

  const connectionOptions = [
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
      label: `${conn.providerName} · ${conn.connectionId}`,
    })),
  ];

  if (loading) {
    return (
      <div className={`space-y-3 ${className ?? ''}`}>
        <p className="text-sm text-muted">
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

  return (
    <div className={`space-y-4 ${className ?? ''}`}>
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-strong">
          {title ?? (isVi ? 'Chọn model AI' : 'Choose AI model')}
        </h3>
        {description && <p className="text-xs text-muted">{description}</p>}
      </div>

      {notice && <p className="notice notice-success">{notice}</p>}
      {error && <p className="notice notice-warning">{error}</p>}

      <div className="space-y-1.5">
        <span className="text-xs font-semibold text-strong">
          {isVi ? 'Kết nối provider' : 'Provider connection'}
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

      {!selectedConnection && allowAuto && (
        <div className="rounded-lg border border-dashed border-hairline surface-muted p-4 text-center">
          <p className="text-xs text-muted">
            {isVi
              ? 'Đang dùng AI mặc định của hệ thống. Chọn một provider để dùng model riêng.'
              : 'Using the system default AI. Select a provider to use a specific model.'}
          </p>
        </div>
      )}

      {selectedConnection && (
        <div className="rounded-xl border border-hairline glass-strong p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent-soft ${providerTone(
                  selectedConnection.providerKey
                )}`}
              >
                {renderProviderIcon(selectedConnection.providerKey)}
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="font-semibold text-strong flex flex-wrap items-center gap-2">
                  <span>{selectedConnection.providerName}</span>
                  <span className="font-mono text-xs font-normal text-muted">
                    {selectedConnection.connectionId}
                  </span>
                </p>
                <p className="text-xs text-muted flex flex-wrap items-center gap-2">
                  <span className="truncate max-w-[280px]">
                    {selectedConnection.baseUrl || (isVi ? 'Endpoint mặc định' : 'Default endpoint')}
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
                </p>
              </div>
            </div>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => void handleTest(selectedConnection.connectionId)}
              disabled={testingId === selectedConnection.connectionId}
              icon={
                testingId === selectedConnection.connectionId ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Wifi className="w-3.5 h-3.5" aria-hidden="true" />
                )
              }
            >
              {testingId === selectedConnection.connectionId
                ? isVi
                  ? 'Đang kiểm tra...'
                  : 'Testing...'
                : isVi
                  ? 'Kiểm tra & tải model'
                  : 'Test & load models'}
            </Button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted">
                {isVi ? 'Model khả dụng' : 'Available models'} (
                {selectedConnection.models.length})
              </span>
              {selectedModelId && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  {selectedConnection.models.find((m) => m.modelId === selectedModelId)
                    ?.displayName ?? selectedModelId}
                </span>
              )}
            </div>

            {selectedConnection.models.length === 0 ? (
              <div className="rounded-lg border border-dashed border-hairline surface-muted p-4 text-center space-y-2">
                <AlertCircle className="w-4 h-4 text-subtle mx-auto" aria-hidden="true" />
                <p className="text-xs text-muted">
                  {isVi
                    ? 'Chưa có model nào. Hãy bấm “Kiểm tra & tải model” để provider trả về danh sách.'
                    : 'No models yet. Click “Test & load models” to fetch the list from the provider.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-hairline rounded-lg border border-hairline overflow-hidden">
                {selectedConnection.models.map((model) => {
                  const isSelected = model.modelId === selectedModelId;
                  return (
                    <button
                      key={model.modelId}
                      type="button"
                      onClick={() => handleSelectModel(model)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-accent-soft text-strong'
                          : 'surface-muted hover:bg-surface text-muted'
                      }`}
                    >
                      <span className="min-w-0 space-y-0.5">
                        <span className="block text-sm font-medium text-strong truncate">
                          {model.displayName}
                        </span>
                        <span className="block font-mono text-[11px] text-subtle truncate">
                          {model.modelId}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        {model.isPrimary && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent">
                            <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                            {isVi ? 'Chính' : 'Primary'}
                          </span>
                        )}
                        {!model.enabled && (
                          <span className="text-[11px] font-semibold text-subtle">
                            {isVi ? 'Tắt' : 'Disabled'}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-4 h-4 text-accent" aria-hidden="true" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AiModelSelector;
