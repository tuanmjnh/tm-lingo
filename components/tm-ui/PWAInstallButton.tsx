'use client';

import { useState } from 'react';
import { Download, ExternalLink, PlusSquare, Share } from 'lucide-react';
import { usePWAInstall } from '@/hooks/usePWAInstall';
import { Button } from '@/components/tm-ui/Button';
import { Modal } from '@/components/tm-ui/Modal';

interface PWAInstallButtonProps {
  locale?: string;
  showUnavailableHint?: boolean;
}

export function PWAInstallButton({
  locale = 'vi',
  showUnavailableHint = false,
}: PWAInstallButtonProps) {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isMacSafari,
    isInIframe,
    install,
  } = usePWAInstall();
  const [showSafariGuide, setShowSafariGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isVi = locale === 'vi';

  if (isInstallable) {
    return (
      <Button
        variant="primary"
        size="lg"
        icon={<Download className="w-4 h-4" aria-hidden="true" />}
        onClick={() => void install()}
      >
        {isVi ? 'Cài ứng dụng' : 'Install App'}
      </Button>
    );
  }

  if (isIOS || isMacSafari) {
    const buttonLabel = isIOS
      ? isVi
        ? 'Cài trên Safari (iPhone / iPad)'
        : 'Install on Safari (iOS)'
      : isVi
        ? 'Thêm vào Dock (Safari)'
        : 'Add to Dock (Safari)';

    const modalTitle = isIOS
      ? isVi
        ? 'Cài TM-Lingo trên iPhone / iPad'
        : 'Install TM-Lingo on iPhone / iPad'
      : isVi
        ? 'Cài TM-Lingo trên Safari (macOS)'
        : 'Install TM-Lingo on macOS Safari';

    const modalDescription = isVi
      ? 'Safari không hiện nút tự động như Chrome, nhưng hỗ trợ cài đầy đủ thành ứng dụng độc lập (PWA) qua 2 bước sau:'
      : 'Safari uses its built-in share menu instead of an automatic browser pop-up. Follow these 2 steps to install as a standalone app:';

    return (
      <>
        <Button
          variant="secondary"
          size="lg"
          icon={<Download className="w-4 h-4" aria-hidden="true" />}
          onClick={() => setShowSafariGuide(true)}
        >
          {buttonLabel}
        </Button>

        <Modal
          open={showSafariGuide}
          onClose={() => setShowSafariGuide(false)}
          title={modalTitle}
          description={modalDescription}
          closeLabel={isVi ? 'Đóng' : 'Close'}
          sizeClassName="max-w-md"
          footer={
            <div className="flex justify-end">
              <Button
                variant="primary"
                size="md"
                onClick={() => setShowSafariGuide(false)}
              >
                {isVi ? 'Đã hiểu' : 'Got it'}
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-xs text-muted leading-relaxed">
            {isInIframe && (
              <div className="notice notice-warning flex items-start gap-2 rounded-xl p-3">
                <ExternalLink
                  className="w-4 h-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {isVi
                    ? 'Bạn đang mở trong khung xem trước (iframe). Hãy mở liên kết ứng dụng trực tiếp trong tab Safari rồi thực hiện các bước bên dưới.'
                    : 'You are viewing inside an embedded preview frame. Open the app URL directly in a Safari tab first, then follow the steps below.'}
                </span>
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-2.5 list-decimal list-inside text-strong">
                <li className="rounded-xl surface-muted p-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Share className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    {isVi
                      ? 'Chạm biểu tượng Chia sẻ (Share) ở thanh công cụ dưới cùng của Safari.'
                      : 'Tap the Share icon on the Safari toolbar.'}
                  </span>
                </li>
                <li className="rounded-xl surface-muted p-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <PlusSquare className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    {isVi
                      ? 'Cuộn xuống chọn "Thêm vào Màn hình chính" (Add to Home Screen), rồi bấm "Thêm".'
                      : 'Scroll down, tap "Add to Home Screen", then tap "Add".'}
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 list-decimal list-inside text-strong">
                <li className="rounded-xl surface-muted p-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Share className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    {isVi
                      ? 'Bấm nút Chia sẻ (Share) trên thanh địa chỉ Safari hoặc mở menu Tệp (File) ở góc trên màn hình.'
                      : 'Click the Share icon in Safari’s toolbar, or open the File menu in the menu bar.'}
                  </span>
                </li>
                <li className="rounded-xl surface-muted p-3">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <PlusSquare className="w-3.5 h-3.5 text-accent shrink-0" aria-hidden="true" />
                    {isVi
                      ? 'Chọn "Thêm vào Dock..." (Add to Dock...) và bấm "Thêm" (yêu cầu macOS 14 Sonoma trở lên).'
                      : 'Click "Add to Dock..." and confirm "Add" (requires macOS 14 Sonoma or newer).'}
                  </span>
                </li>
              </ol>
            )}

            <p className="text-[11px] text-subtle">
              {isVi
                ? 'Lưu ý: Hãy dùng trình duyệt Safari ở chế độ thường (không dùng duyệt web riêng tư) để lưu được ứng dụng và gói học ngoại tuyến.'
                : 'Tip: Use regular Safari (not Private Browsing) so the installed app and offline packs persist properly.'}
            </p>
          </div>
        </Modal>
      </>
    );
  }

  if (showUnavailableHint) {
    return (
      <p className="text-xs text-subtle leading-relaxed">
        {isVi
          ? 'Mở ứng dụng trực tiếp trên Chrome/Edge hoặc Safari (iOS, iPadOS, macOS Sonoma+) ngoài khung iframe để cài lên màn hình chính / Dock.'
          : 'Open the app directly in Chrome, Edge, or Safari (iOS, iPadOS, macOS Sonoma+) outside an iframe to install it.'}
      </p>
    );
  }

  return null;
}
