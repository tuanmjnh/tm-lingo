'use client';

import { useState } from 'react';
import { Archive, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import type { DeleteMode } from '@/packages/contracts/types';
import { ActionMenu, type ActionMenuItem } from '@/components/tm-ui/ActionMenu';
import { ConfirmDialog } from '@/components/tm-ui/ConfirmDialog';

interface DeleteActionsControlProps {
  isArchived: boolean;
  isVi: boolean;
  busy?: boolean;
  canHardDelete?: boolean;
  hardDeleteProtectedHint?: string;
  onDelete: (mode: DeleteMode) => Promise<void> | void;
  onRestore: () => Promise<void> | void;
}

/**
 * Row actions for archive / restore / permanent delete (AGENTS.md §4.2):
 * collapsed into an `ActionMenu`, hard delete confirmed with `ConfirmDialog`.
 */
export function DeleteActionsControl({
  isArchived,
  isVi,
  busy = false,
  canHardDelete = false,
  hardDeleteProtectedHint,
  onDelete,
  onRestore,
}: DeleteActionsControlProps) {
  const [confirmingHard, setConfirmingHard] = useState(false);

  const items: ActionMenuItem[] = [];

  if (isArchived) {
    items.push({
      key: 'restore',
      label: isVi ? 'Khôi phục' : 'Restore',
      icon: <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />,
      disabled: busy,
      onSelect: () => void onRestore(),
    });
  } else {
    items.push({
      key: 'archive',
      label: isVi ? 'Lưu trữ (có thể khôi phục)' : 'Archive (restorable)',
      icon: <Archive className="w-3.5 h-3.5" aria-hidden="true" />,
      disabled: busy,
      onSelect: () => void onDelete('soft'),
    });
  }

  if (canHardDelete) {
    items.push({
      key: 'hard-delete',
      label: isVi ? 'Xóa vĩnh viễn' : 'Permanently delete',
      icon: <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />,
      tone: 'danger',
      separatorBefore: true,
      disabled: busy,
      onSelect: () => setConfirmingHard(true),
    });
  } else if (hardDeleteProtectedHint) {
    items.push({
      key: 'protected',
      label: hardDeleteProtectedHint,
      icon: <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />,
      separatorBefore: true,
      disabled: true,
      onSelect: () => undefined,
    });
  }

  return (
    <>
      <ActionMenu
        items={items}
        label={isVi ? 'Thao tác' : 'Actions'}
        disabled={busy}
      />
      <ConfirmDialog
        open={confirmingHard}
        tone="danger"
        busy={busy}
        title={isVi ? 'Xóa vĩnh viễn?' : 'Delete permanently?'}
        description={
          isVi
            ? 'Tệp và bản ghi sẽ bị gỡ bỏ hoàn toàn khỏi kho lưu trữ. Không thể hoàn tác.'
            : 'The file and its record are removed from storage for good. This cannot be undone.'
        }
        confirmLabel={isVi ? 'Xóa vĩnh viễn' : 'Delete permanently'}
        cancelLabel={isVi ? 'Hủy' : 'Cancel'}
        closeLabel={isVi ? 'Đóng' : 'Close'}
        onConfirm={() => {
          setConfirmingHard(false);
          void onDelete('hard');
        }}
        onCancel={() => setConfirmingHard(false)}
      />
    </>
  );
}
