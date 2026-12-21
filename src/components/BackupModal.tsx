import React, { useEffect, useRef, useState } from 'react';
import { Download, FileText, Upload, X } from 'lucide-react';
import {
  LifeJournalData,
  ParsedBackup,
  SavedPrefs,
  exportBackupJson,
  exportJournalToMarkdown,
  parseBackupJson,
  triggerTextDownload,
} from '../data/journalStore';
import { getTodayIsoDate } from '../data/lifeStages';

interface BackupModalProps {
  isOpen: boolean;
  prefs: SavedPrefs;
  journalData: LifeJournalData;
  onClose: () => void;
  onRestoreBackup: (restored: ParsedBackup) => Promise<boolean>;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  isOpen,
  prefs,
  journalData,
  onClose,
  onRestoreBackup,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [pendingRestore, setPendingRestore] = useState<ParsedBackup | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null);
      setPendingRestore(null);
      return;
    }
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !dialogRef.current) return;
      // Simple focus trap
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => !el.classList.contains('hidden'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === dialogRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const visionCount = Object.values(journalData.stageVisions).filter(
    (v) => v.trim().length > 0
  ).length;

  const dateSlug = getTodayIsoDate(); // local date, not UTC

  const handleDownloadMarkdown = () => {
    const md = exportJournalToMarkdown(prefs, journalData);
    triggerTextDownload(
      md,
      `nhat-ky-cuoc-doi-${dateSlug}.md`,
      'text/markdown;charset=utf-8'
    );
    setFeedback({
      type: 'success',
      message: 'Đã tải xuống bản đọc Nhật ký (.md).',
    });
  };

  const handleDownloadJson = () => {
    const json = exportBackupJson(prefs, journalData);
    triggerTextDownload(
      json,
      `dong-ho-cuoc-doi-backup-${dateSlug}.json`,
      'application/json;charset=utf-8'
    );
    setFeedback({
      type: 'success',
      message: 'Đã tải xuống tệp sao lưu đầy đủ (.json).',
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      // Never overwrite silently: stage the parsed backup and ask for confirmation first.
      setPendingRestore(parseBackupJson(text));
      setFeedback(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Không thể đọc tệp sao lưu này.',
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore || isRestoring) return;
    setIsRestoring(true);
    const saved = await onRestoreBackup(pendingRestore);
    setIsRestoring(false);
    if (!saved) {
      setFeedback({ type: 'error', message: 'Không thể lưu bản khôi phục vào trình duyệt. Hãy tải bản sao lưu JSON.' });
      setPendingRestore(null);
      return;
    }
    setFeedback({
      type: 'success',
      message: `Đã khôi phục thành công ${pendingRestore.journal.entries.length} kỷ niệm và ${pendingRestore.journal.plans.length} mục tiêu.`,
    });
    setPendingRestore(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backupModalTitle"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="outline-none animate-panel-reveal w-full max-w-lg bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-stone-100">
          <div>
            <h2
              id="backupModalTitle"
              className="font-display text-2xl font-medium text-zinc-900"
            >
              Sao lưu & Xuất nhật ký
            </h2>
            <p className="text-xs text-zinc-500 mt-1 tabular-nums">
              Hiện có {journalData.entries.length} kỷ niệm ·{' '}
              {journalData.plans.length} mục tiêu · {visionCount} ghi chú tầm nhìn
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ sao lưu"
            className="w-9 h-9 inline-flex items-center justify-center rounded-xl text-zinc-400 hover:text-zinc-900 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-zinc-600 leading-relaxed mt-5">
          Toàn bộ dữ liệu được lưu riêng tư ngay trên trình duyệt này. Bạn có thể tải xuống bản đọc đẹp hoặc sao lưu JSON để lưu giữ an toàn lâu dài.
        </p>

        <div className="mt-5 space-y-3">
          {/* Export Readable Markdown */}
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="w-full text-left p-4 rounded-2xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50/70 transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <FileText
                className="w-4 h-4 text-zinc-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Xuất bản đọc Nhật ký (.md)
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Định dạng văn bản mạch lạc theo 8 giai đoạn, dễ đọc lại hoặc lưu trữ.
                </p>
              </div>
            </div>
            <Download className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
          </button>

          {/* Export Full JSON Backup */}
          <button
            type="button"
            onClick={handleDownloadJson}
            className="w-full text-left p-4 rounded-2xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50/70 transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Download
                className="w-4 h-4 text-zinc-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Tải tệp sao lưu toàn phần (.json)
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Bao gồm tuổi, tuổi thọ, toàn bộ nhật ký, checklist và ghi chú tầm nhìn.
                </p>
              </div>
            </div>
            <Download className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
          </button>

          {/* Import JSON Restore */}
          <button
            type="button"
            disabled={isRestoring}
            onClick={() => fileInputRef.current?.click()}
            className="w-full text-left p-4 rounded-2xl border border-stone-200 hover:border-stone-300 hover:bg-stone-50/70 transition-colors cursor-pointer flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-3">
              <Upload
                className="w-4 h-4 text-zinc-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-zinc-900">
                  Khôi phục từ tệp sao lưu (.json)
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Nhập lại dữ liệu đã lưu từ máy tính hoặc trình duyệt khác.
                </p>
              </div>
            </div>
            <Upload className="w-4 h-4 text-zinc-400 shrink-0" aria-hidden="true" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {pendingRestore && (
          <div
            role="alertdialog"
            aria-labelledby="restoreConfirmTitle"
            className="mt-4 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-3"
          >
            <p id="restoreConfirmTitle" className="text-sm font-semibold text-zinc-900">
              Ghi đè dữ liệu hiện tại?
            </p>
            <p className="text-xs text-zinc-700 leading-relaxed tabular-nums">
              Tệp sao lưu có {pendingRestore.journal.entries.length} kỷ niệm và{' '}
              {pendingRestore.journal.plans.length} mục tiêu. Dữ liệu hiện có (
              {journalData.entries.length} kỷ niệm, {journalData.plans.length} mục tiêu) sẽ bị thay thế
              và không thể hoàn tác. Hãy tải sao lưu JSON hiện tại trước nếu cần.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={isRestoring}
                onClick={handleConfirmRestore}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-zinc-900 text-white hover:bg-zinc-800 cursor-pointer"
              >
                Ghi đè & khôi phục
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setPendingRestore(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-white border border-stone-200 text-zinc-700 hover:border-stone-300 cursor-pointer"
              >
                Hủy
              </button>
            </div>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`mt-4 rounded-xl px-4 py-3 text-xs font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200/70'
                : 'bg-red-50 text-red-700 border border-red-200/70'
            }`}
          >
            {feedback.message}
          </div>
        )}
      </div>
    </div>
  );
};
