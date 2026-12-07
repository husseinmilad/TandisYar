import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  onOpenApkStudio?: () => void;
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ onOpenApkStudio, compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 min-h-[40px]"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span>{compact ? 'نصب اندروید' : 'نصب مستقیم روی گوشی'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 min-h-[40px]"
        >
          <Smartphone className="h-4 w-4 shrink-0 text-[#0F766E]" />
          <span>نصب روی iOS</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs">
            <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">نصب تندیس‌یار روی آیفون و آیپد</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  aria-label="بستن"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm leading-6 text-slate-600 list-decimal pr-5">
                <li>در نوار پایین مرورگر Safari دکمه <strong>Share</strong> را لمس کنید.</li>
                <li>صفحه را به پایین بکشید و گزینه <strong>Add to Home Screen</strong> را بزنید.</li>
                <li>روی <strong>Add</strong> کلیک کنید تا آیکون تندیس‌یار روی صفحه اصلی نصب شود.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#0F766E] py-2.5 text-sm font-semibold text-white hover:bg-[#115E59]"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpenApkStudio}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0 min-h-[40px]"
    >
      <Smartphone className="h-4 w-4 shrink-0" />
      <span>{compact ? 'دریافت APK' : 'خروجی APK اندروید'}</span>
    </button>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 left-4 z-50 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 shadow-sm md:bottom-5">
      <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
      <span>حالت آفلاین — تمام داده‌ها روی دستگاه ذخیره می‌شوند</span>
    </div>
  );
};
