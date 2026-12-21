import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackupModal } from './components/BackupModal';
import { HeroLifeClock } from './components/HeroLifeClock';
import { LifeJournalView } from './components/LifeJournalView';
import { SettingsView } from './components/SettingsView';
import { StageWorkspace } from './components/StageWorkspace';
import { StagesOverview } from './components/StagesOverview';
import { AppView, TopNav } from './components/TopNav';
import {
  LifeJournalData,
  SavedPrefs,
  JOURNAL_STORAGE_KEY,
  createId,
  loadJournalData,
  readJournalData,
  loadPrefs,
  withJournalLock,
  saveJournalData,
  journalForLifespan,
  savePrefs,
} from './data/journalStore';
import {
  LIFE_STAGES,
  LifespanMode,
  MoodId,
  PlanTagId,
  REAL_SECONDS_PER_YEAR,
  computeClockMetrics,
} from './data/lifeStages';

export default function App() {
  const initialPrefs = useMemo(() => loadPrefs(), []);
  const initialJournal = useMemo(() => loadJournalData(), []);

  const [activeView, setActiveView] = useState<AppView>('clock');
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);
  const [isBackupOpen, setIsBackupOpen] = useState<boolean>(false);

  const [age, setAge] = useState<number>(initialPrefs.age);
  const [lifespan, setLifespan] = useState<number>(initialPrefs.lifespan);
  const [lifespanMode, setLifespanMode] = useState<LifespanMode>(
    initialPrefs.lifespanMode
  );
  const [customLifespan, setCustomLifespan] = useState<number>(
    initialPrefs.customLifespan
  );

  const [rawJournal, setJournalData] = useState<LifeJournalData>(initialJournal);
  const journalRef = useRef(initialJournal);
  const pendingJournalChanges = useRef<Array<(latest: LifeJournalData) => LifeJournalData>>([]);
  const pendingReplacement = useRef(false);
  const journalData = useMemo(() => journalForLifespan(rawJournal, lifespan), [rawJournal, lifespan]);

  const [isLive, setIsLive] = useState<boolean>(false);
  const [liveEffectiveAge, setLiveEffectiveAge] = useState<number>(initialPrefs.age);
  const [isScrubbing, setIsScrubbing] = useState<boolean>(false);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const liveBaseAgeRef = useRef<number>(initialPrefs.age);
  const liveStartPerfRef = useRef<number>(0);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Persist user preferences locally
  useEffect(() => {
    savePrefs({ age, lifespan, lifespanMode, customLifespan });
  }, [age, lifespan, lifespanMode, customLifespan]);

  // Persist individual mutations against the latest snapshot. Storage events only refresh the view.
  const updateJournal = useCallback(async (change: (latest: LifeJournalData) => LifeJournalData, message?: string, replace = false) => {
    if (replace) {
      pendingJournalChanges.current = [];
      pendingReplacement.current = true;
    }
    pendingJournalChanges.current.push(change);
    journalRef.current = change(journalRef.current);
    setJournalData(journalRef.current);

    try {
      const saved = await withJournalLock(() => {
        const pending = pendingJournalChanges.current;
        if (!pending.length) return true;
        const latest = pendingReplacement.current ? journalRef.current : readJournalData();
        const next = pending.reduce((data, mutate) => mutate(data), latest);
        if (!saveJournalData(next)) return false;
        pendingJournalChanges.current = [];
        pendingReplacement.current = false;
        journalRef.current = next;
        setJournalData(next);
        return true;
      });
      if (saved) {
        if (message) showToast(message);
        return true;
      }
    } catch {
      // Keep pending edits in memory so they can be backed up or retried.
    }
    showToast('Không thể lưu vào trình duyệt (bộ nhớ đầy hoặc bị chặn). Hãy tải bản sao lưu JSON.');
    return false;
  }, [showToast]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== JOURNAL_STORAGE_KEY && e.key !== null) return;
      if (pendingReplacement.current) return;
      try {
        const next = pendingJournalChanges.current.reduce((data, change) => change(data), readJournalData());
        journalRef.current = next;
        setJournalData(next);
      } catch {
        // Preserve the in-memory journal if the incoming snapshot is unreadable.
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Live mode: (re)anchor the base age whenever live starts or the age/lifespan is edited.
  useEffect(() => {
    if (!isLive) {
      setLiveEffectiveAge(age);
      return;
    }
    liveBaseAgeRef.current = age;
    liveStartPerfRef.current = performance.now();
  }, [isLive, age, lifespan]);

  // Live ticking. Life age advances in real time, so the visible change is tiny:
  // a few updates per second is plenty (vs. re-rendering the whole app every frame),
  // and it slows down further when the clock isn't on screen. Elapsed time is always
  // derived from the anchor, so nothing is lost when the interval changes.
  useEffect(() => {
    if (!isLive) return;
    const tick = () => {
      const elapsedRealSec = (performance.now() - liveStartPerfRef.current) / 1000;
      setLiveEffectiveAge(
        Math.min(lifespan, liveBaseAgeRef.current + elapsedRealSec / REAL_SECONDS_PER_YEAR)
      );
    };
    tick();
    const id = window.setInterval(tick, activeView === 'clock' ? 250 : 2000);
    return () => window.clearInterval(id);
  }, [isLive, lifespan, activeView]);

  const displayedAge = isLive ? liveEffectiveAge : age;
  const metrics = useMemo(
    () => computeClockMetrics(displayedAge, lifespan),
    [displayedAge, lifespan]
  );

  // Determine active ambient lighting stage (selected arc on clock or current life stage)
  const ambientStage = useMemo(() => {
    if (activeView === 'clock' && selectedStageId !== null) {
      return LIFE_STAGES[selectedStageId] ?? metrics.stage;
    }
    return metrics.stage;
  }, [activeView, selectedStageId, metrics.stage]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', ambientStage.accent);
    root.style.setProperty('--accent-soft', ambientStage.accentSoft);
    root.style.setProperty('--accent-ring', ambientStage.accentRing);
  }, [ambientStage]);

  // Map of saved item counts per stage (for subtle indicators on the clock rim)
  const stageActivityMap = useMemo(() => {
    const counts: Record<number, number> = {};
    journalData.entries.forEach((e) => {
      counts[e.stageId] = (counts[e.stageId] ?? 0) + 1;
    });
    journalData.plans.forEach((p) => {
      counts[p.stageId] = (counts[p.stageId] ?? 0) + 1;
    });
    Object.entries(journalData.stageVisions).forEach(([stageIdStr, note]) => {
      if (note && note.trim().length > 0) {
        const id = Number(stageIdStr);
        counts[id] = (counts[id] ?? 0) + 1;
      }
    });
    return counts;
  }, [journalData]);

  // Age & Lifespan handlers
  const updateAge = useCallback(
    (nextRaw: number) => {
      const clamped = Math.max(
        0,
        Math.min(lifespan, Number.isFinite(nextRaw) ? nextRaw : 0)
      );
      setAge(clamped);
      liveBaseAgeRef.current = clamped;
      liveStartPerfRef.current = performance.now();
      setLiveEffectiveAge(clamped);
    },
    [lifespan]
  );

  const applyLifespan = useCallback((nextLifespan: number) => {
    const clampedLifespan = Math.max(40, Math.min(120, Math.round(nextLifespan)));
    setLifespan(clampedLifespan);
    // Pure updater; the [isLive, age, lifespan] effect re-anchors live mode.
    setAge((prevAge) => Math.min(prevAge, clampedLifespan));
  }, []);

  const handleLifespanModeChange = useCallback(
    (mode: LifespanMode) => {
      setLifespanMode(mode);
      if (mode === '60') {
        applyLifespan(60);
      } else if (mode === '80') {
        applyLifespan(80);
      } else {
        applyLifespan(customLifespan);
      }
    },
    [applyLifespan, customLifespan]
  );

  const handleCustomLifespanChange = useCallback(
    (val: number) => {
      const clamped = Math.max(40, Math.min(120, Math.round(val)));
      setCustomLifespan(clamped);
      applyLifespan(clamped);
    },
    [applyLifespan]
  );

  // Pausing keeps the age live mode reached (instead of snapping back); starting re-anchors via effect.
  const handleToggleLive = useCallback(() => {
    if (isLive) {
      setAge(Math.min(lifespan, liveEffectiveAge));
      setIsLive(false);
    } else {
      setIsLive(true);
    }
  }, [isLive, lifespan, liveEffectiveAge]);

  // Arc selection on clock (toggles off if clicking the same arc)
  const handleSelectArcOnClock = useCallback((stageId: number) => {
    setSelectedStageId((prev) => (prev === stageId ? null : stageId));
  }, []);

  // Jump from other views directly to a specific stage on the clock
  const handleInspectStageOnClock = useCallback((stageId: number) => {
    setSelectedStageId(stageId);
    setActiveView('clock');
  }, []);

  // Journal & Plan CRUD handlers
  const handleAddEntry = useCallback(
    (payload: {
      stageId: number;
      ageMilestone: number;
      eventDate: string;
      clockMinutes: number;
      mood: MoodId;
      promptUsed?: string;
      content: string;
    }) => {
      const now = new Date().toISOString();
      const id = createId();
      updateJournal((prev) => ({
        ...prev,
        entries: [
          ...prev.entries,
          {
            id,
            stageId: payload.stageId,
            ageMilestone: payload.ageMilestone,
            eventDate: payload.eventDate,
            clockMinutes: payload.clockMinutes,
            mood: payload.mood,
            promptUsed: payload.promptUsed,
            content: payload.content,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }), 'Đã lưu kỷ niệm vào cuốn sổ của bạn.');
    },
    [updateJournal]
  );

  const handleUpdateEntry = useCallback(
    (
      id: string,
      payload: {
        ageMilestone: number;
        eventDate: string;
        clockMinutes: number;
        mood: MoodId;
        promptUsed?: string;
        content: string;
      }
    ) => {
      const now = new Date().toISOString();
      updateJournal((prev) => ({
        ...prev,
        entries: prev.entries.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                ageMilestone: payload.ageMilestone,
                eventDate: payload.eventDate,
                clockMinutes: payload.clockMinutes,
                mood: payload.mood,
                promptUsed: payload.promptUsed,
                content: payload.content,
                updatedAt: now,
              }
            : entry
        ),
      }), 'Đã cập nhật kỷ niệm.');
    },
    [updateJournal]
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      updateJournal((prev) => ({
        ...prev,
        entries: prev.entries.filter((entry) => entry.id !== id),
      }), 'Đã xóa kỷ niệm.');
    },
    [updateJournal]
  );

  const handleAddPlan = useCallback(
    (payload: {
      stageId: number;
      text: string;
      tag: PlanTagId;
      promptUsed?: string;
      targetAge: number;
      targetDate: string;
      clockMinutes: number;
    }) => {
      const now = new Date().toISOString();
      const id = createId();
      updateJournal((prev) => ({
        ...prev,
        plans: [
          ...prev.plans,
          {
            id,
            stageId: payload.stageId,
            text: payload.text,
            tag: payload.tag,
            promptUsed: payload.promptUsed,
            targetAge: payload.targetAge,
            targetDate: payload.targetDate,
            clockMinutes: payload.clockMinutes,
            completed: false,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }), 'Đã thêm mục tiêu mới.');
    },
    [updateJournal]
  );

  const handleUpdatePlan = useCallback(
    (
      id: string,
      payload: {
        text: string;
        tag: PlanTagId;
        promptUsed?: string;
        targetAge: number;
        targetDate: string;
        clockMinutes: number;
      }
    ) => {
      const now = new Date().toISOString();
      updateJournal((prev) => ({
        ...prev,
        plans: prev.plans.map((plan) =>
          plan.id === id
            ? {
                ...plan,
                text: payload.text,
                tag: payload.tag,
                promptUsed: payload.promptUsed,
                targetAge: payload.targetAge,
                targetDate: payload.targetDate,
                clockMinutes: payload.clockMinutes,
                updatedAt: now,
              }
            : plan
        ),
      }), 'Đã cập nhật mục tiêu.');
    },
    [updateJournal]
  );

  const handleTogglePlan = useCallback((id: string) => {
    updateJournal((prev) => ({
      ...prev,
      plans: prev.plans.map((plan) =>
        plan.id === id ? { ...plan, completed: !plan.completed } : plan
      ),
    }));
  }, [updateJournal]);

  const handleDeletePlan = useCallback(
    (id: string) => {
      updateJournal((prev) => ({
        ...prev,
        plans: prev.plans.filter((plan) => plan.id !== id),
      }), 'Đã xóa mục tiêu.');
    },
    [updateJournal]
  );

  const handleChangeVision = useCallback((stageId: number, value: string) => {
    updateJournal((prev) => ({
      ...prev,
      stageVisions: {
        ...prev.stageVisions,
        [stageId]: value,
      },
    }));
  }, [updateJournal]);

  const handleRestoreBackup = useCallback(
    async (restored: { prefs?: SavedPrefs; journal: LifeJournalData }) => {
      const saved = await updateJournal(() => restored.journal, 'Đã khôi phục dữ liệu từ bản sao lưu.', true);
      if (restored.prefs) {
        setLifespanMode(restored.prefs.lifespanMode);
        setCustomLifespan(restored.prefs.customLifespan);
        setLifespan(restored.prefs.lifespan);
        setAge(restored.prefs.age);
        liveBaseAgeRef.current = restored.prefs.age;
        liveStartPerfRef.current = performance.now();
        setLiveEffectiveAge(restored.prefs.age);
      }
      return saved;
    },
    [updateJournal]
  );

  const selectedStage =
    selectedStageId !== null ? LIFE_STAGES[selectedStageId] ?? null : null;

  const selectedStageEntries = useMemo(
    () =>
      selectedStage
        ? journalData.entries.filter((e) => e.stageId === selectedStage.id)
        : [],
    [journalData.entries, selectedStage]
  );

  const selectedStagePlans = useMemo(
    () =>
      selectedStage
        ? journalData.plans.filter((p) => p.stageId === selectedStage.id)
        : [],
    [journalData.plans, selectedStage]
  );

  return (
    <div className="min-h-screen relative flex flex-col selection:bg-stone-200 selection:text-zinc-900">
      {/* Subtle Ambient Daylight Glow */}
      <div className="ambient-glow" aria-hidden="true" />

      {/* Clean 3-Zone Top Bar */}
      <TopNav
        activeView={activeView}
        onChangeView={setActiveView}
        onOpenBackup={() => setIsBackupOpen(true)}
      />

      {/* Main Content Sanctuary */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {activeView === 'clock' && (
          <div className="flex flex-col items-center">
            {/* Serene Minimal Header */}
            <header className="text-center max-w-xl mx-auto mb-6 sm:mb-8">
              <h1 className="font-display text-3xl sm:text-[2.45rem] font-medium tracking-tight text-zinc-900 leading-[1.16] text-balance">
                Lúc này của bạn là mấy giờ?
              </h1>
              <p className="text-sm text-zinc-500 mt-2 leading-relaxed text-balance">
                Nếu cả cuộc đời gói gọn trong 24 tiếng, mỗi cung màu là một chương để nhìn lại và viết tiếp.
              </p>
            </header>

            {/* Focal Centerpiece: Multi-Colored 24-Hour Clock */}
            <HeroLifeClock
              metrics={metrics}
              lifespan={lifespan}
              selectedStageId={selectedStageId}
              stageActivityMap={stageActivityMap}
              isLive={isLive}
              disableTransitions={isScrubbing}
              onSelectStage={handleSelectArcOnClock}
              onToggleLive={handleToggleLive}
              onOpenSettings={() => setActiveView('settings')}
              onScrubStart={() => setIsScrubbing(true)}
              onScrubAge={updateAge}
              onScrubEnd={() => setIsScrubbing(false)}
            />

            {/* Expandable Inline Stage Journal & Plans Workspace */}
            {selectedStage && (
              <StageWorkspace
                stage={selectedStage}
                currentAge={metrics.clampedAge}
                lifespan={lifespan}
                entries={selectedStageEntries}
                plans={selectedStagePlans}
                visionNote={journalData.stageVisions[selectedStage.id] ?? ''}
                onSelectStage={(id) => setSelectedStageId(id)}
                onClose={() => setSelectedStageId(null)}
                onAddEntry={handleAddEntry}
                onUpdateEntry={handleUpdateEntry}
                onDeleteEntry={handleDeleteEntry}
                onAddPlan={handleAddPlan}
                onUpdatePlan={handleUpdatePlan}
                onTogglePlan={handleTogglePlan}
                onDeletePlan={handleDeletePlan}
                onChangeVision={handleChangeVision}
              />
            )}
          </div>
        )}

        {activeView === 'stages' && (
          <StagesOverview
            currentAge={metrics.clampedAge}
            lifespan={lifespan}
            journalData={journalData}
            onInspectStageOnClock={handleInspectStageOnClock}
          />
        )}

        {activeView === 'journal' && (
          <LifeJournalView
            currentAge={metrics.clampedAge}
            lifespan={lifespan}
            journalData={journalData}
            onInspectStageOnClock={handleInspectStageOnClock}
            onTogglePlan={handleTogglePlan}
            onDeleteEntry={handleDeleteEntry}
            onDeletePlan={handleDeletePlan}
            onGoToClock={() => setActiveView('clock')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            age={age}
            lifespan={lifespan}
            lifespanMode={lifespanMode}
            customLifespan={customLifespan}
            metrics={metrics}
            onAgeChange={updateAge}
            onLifespanModeChange={handleLifespanModeChange}
            onCustomLifespanChange={handleCustomLifespanChange}
            onBackToClock={() => setActiveView('clock')}
          />
        )}
      </main>

      {/* Quiet Contemplative Footer */}
      <footer className="relative z-10 text-center text-xs text-zinc-400 px-4 py-8 max-w-lg mx-auto leading-relaxed">
        Mỗi năm trôi qua chỉ ngắn bằng vài chục phút trên chiếc đồng hồ này — hãy sống trọn vẹn từng khung giờ.
      </footer>

      {/* Backup & Restore Modal */}
      <BackupModal
        isOpen={isBackupOpen}
        prefs={{ age, lifespan, lifespanMode, customLifespan }}
        journalData={journalData}
        onClose={() => setIsBackupOpen(false)}
        onRestoreBackup={handleRestoreBackup}
      />

      {/* Quiet Completion Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 animate-panel-reveal bg-zinc-900 text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
