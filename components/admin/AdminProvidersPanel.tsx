'use client';

import { useState } from 'react';
import { Cpu, HardDrive } from 'lucide-react';
import { AiProvidersPanel } from '@/components/admin/providers/AiProvidersPanel';
import { StorageProvidersPanel } from '@/components/admin/providers/StorageProvidersPanel';

interface AdminProvidersPanelProps {
  interfaceLocale: string;
  canHardDelete?: boolean;
}

/** Provider hub: AI and storage are managed in their own modules. */
export function AdminProvidersPanel({
  interfaceLocale,
  canHardDelete = false,
}: AdminProvidersPanelProps) {
  const isVi = interfaceLocale === 'vi';
  const [subTab, setSubTab] = useState<'ai' | 'storage'>('ai');

  return (
    <div className="space-y-6">
      <div className="inline-flex items-center gap-1 p-1 rounded-xl surface-muted-strong">
        <button
          type="button"
          onClick={() => setSubTab('ai')}
          aria-pressed={subTab === 'ai'}
          className={`inline-flex items-center gap-2 px-3.5 py-2 control-h rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'ai'
              ? 'glass-strong text-strong shadow-soft'
              : 'text-muted hover:text-strong'
          }`}
        >
          <Cpu className="w-4 h-4" aria-hidden="true" />
          <span>{isVi ? 'Kết nối AI' : 'AI Connections'}</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('storage')}
          aria-pressed={subTab === 'storage'}
          className={`inline-flex items-center gap-2 px-3.5 py-2 control-h rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
            subTab === 'storage'
              ? 'glass-strong text-strong shadow-soft'
              : 'text-muted hover:text-strong'
          }`}
        >
          <HardDrive className="w-4 h-4" aria-hidden="true" />
          <span>{isVi ? 'Lưu trữ học liệu' : 'Media Storage'}</span>
        </button>
      </div>

      {subTab === 'ai' ? (
        <AiProvidersPanel
          interfaceLocale={interfaceLocale}
          canHardDelete={canHardDelete}
        />
      ) : (
        <StorageProvidersPanel
          interfaceLocale={interfaceLocale}
          canHardDelete={canHardDelete}
        />
      )}
    </div>
  );
}
