import React, { useEffect, useRef, useState } from 'react';
import { Download, FileText, Upload, X } from 'lucide-react';
import {
  LifeJournalData,
  SavedPrefs,
  exportBackupJson,
  exportJournalToMarkdown,
  parseBackupJson,
  triggerTextDownload,
} from '../data/journalStore';

interface BackupModalProps {
  isOpen: boolean;
  prefs: SavedPrefs;
  journalData: LifeJournalData;
  onClose: () => void;
  onRestoreBackup: (restored: {
    prefs?: SavedPrefs;
    journal: LifeJournalData;
  }) => void;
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

  useEffect(() => {
    if (!isOpen) {
      setFeedback(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const visionCount = Object.values(journalData.stageVisions).filter(
    (v) => v.trim().length > 0
  ).length;

  const dateSlug = new Date().toISOString().slice(0, 10);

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
      const restored = parseBackupJson(text);
      onRestoreBackup(restored);
      setFeedback({
        type: 'success',
        message: `Đã khôi phục thành công ${restored.journal.entries.length} kỷ niệm và ${restored.journal.plans.length} mục tiêu.`,
      });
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/35 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="backupModalTitle"
      onClick={onClose}
    >
      <div
        className="animate-panel-reveal w-full max-w-lg bg-white rounded-3xl border border-stone-200 p-6 sm:p-7 shadow-xl"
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
