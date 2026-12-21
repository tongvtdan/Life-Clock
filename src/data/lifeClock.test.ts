import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LIFE_STAGES,
  ageToClockMinutes,
  clockMinutesToAge,
  getDefaultStageMinutes,
  getStageMinuteRange,
  isStageTimeValid,
} from './lifeStages';
import {
  JournalEntry,
  exportJournalToMarkdown,
  journalForLifespan,
  JOURNAL_STORAGE_KEY,
  withJournalLock,
  parseBackupJson,
  resolveEntryDisplayTime,
} from './journalStore';

test('clock minutes <-> age round-trips exactly', () => {
  for (const lifespan of [40, 60, 73, 80, 120]) {
    for (let m = 0; m <= 1440; m++) {
      assert.equal(ageToClockMinutes(clockMinutesToAge(m, lifespan), lifespan), m);
    }
  }
});

test('journal range excludes future stages; defaults stay inside the stage', () => {
  const now = ageToClockMinutes(35, 60);
  for (const stage of LIFE_STAGES) {
    for (const mode of ['journal', 'plan'] as const) {
      const range = getStageMinuteRange(stage, mode, now);
      if (mode === 'journal' && stage.startHour * 60 > now) {
        assert.equal(range, null);
        continue;
      }
      const def = getDefaultStageMinutes(stage, mode, now);
      assert.ok(range && def >= range.min && def <= range.max);
    }
  }
});

test('displayed clock time follows the lifespan, not a stale stored value', () => {
  const entry: JournalEntry = {
    id: 'a', stageId: 3, ageMilestone: 30, clockMinutes: 720, mood: 'grateful',
    content: 'x', createdAt: '', updatedAt: '',
  };
  assert.equal(resolveEntryDisplayTime(entry, 35, 60).clockHHMM, '12:00');
  assert.equal(resolveEntryDisplayTime(entry, 35, 80).clockHHMM, '09:00');
});

test('backup import sanitises data and de-duplicates ids', () => {
  const parsed = parseBackupJson(JSON.stringify({
    journal: {
      entries: [
        { id: 'dup', stageId: 99, content: ' hi ', mood: 'nope' },
        { id: 'dup', stageId: 1, content: 'two' },
        null,
        { id: 'empty', content: '   ' },
      ],
      plans: [],
    },
  }));
  assert.equal(parsed.journal.entries.length, 2);
  assert.notEqual(parsed.journal.entries[0].id, parsed.journal.entries[1].id);
  assert.equal(parsed.journal.entries[0].stageId, 0);
  assert.equal(parsed.journal.entries[0].mood, 'grateful');
});

test('markdown export escapes headings in user text', () => {
  const md = exportJournalToMarkdown(
    { age: 35, lifespan: 60, lifespanMode: '60', customLifespan: 75 },
    {
      entries: [{
        id: 'a', stageId: 2, ageMilestone: 20, mood: 'proud',
        content: '# Not a heading\n\nline two', createdAt: '', updatedAt: '',
      }],
      plans: [], stageVisions: {},
    }
  );
  assert.match(md, /\\# Not a heading/);
  assert.doesNotMatch(md, /\n#{1,6} Not a heading/);
});

test('journal and plan times are checked again after changing clock age or lifespan', () => {
  const time = { clockMinutes: 840, ageMilestone: 35, isoDate: '2020-01-01' };
  assert.equal(isStageTimeValid(LIFE_STAGES[4], 'journal', time, 35, 60), true);
  assert.equal(isStageTimeValid(LIFE_STAGES[4], 'journal', time, 25, 60), false);
  assert.equal(isStageTimeValid(LIFE_STAGES[4], 'plan', time, 25, 60), true);
  assert.equal(isStageTimeValid(LIFE_STAGES[4], 'plan', time, 35, 80), false);
  assert.equal(getStageMinuteRange(LIFE_STAGES[3], 'plan', 840)?.max, 779);
  assert.equal(getStageMinuteRange(LIFE_STAGES[7], 'plan', 840)?.max, 1440);
});

test('timed records follow the displayed lifespan while vision notes and untimed plans keep their stages', () => {
  const journal = parseBackupJson(JSON.stringify({
    entries: [{ id: 'memory', stageId: 3, ageMilestone: 30, content: 'memory' }],
    plans: [{ id: 'goal', stageId: 3, targetAge: 30, text: 'goal' },
      { id: 'legacy', stageId: 4, text: 'legacy plan' }],
    stageVisions: { 3: 'vision' },
  })).journal;
  const projected = journalForLifespan(journal, 80);
  assert.equal(projected.entries[0].stageId, 2);
  assert.equal(projected.plans[0].stageId, 2);
  assert.equal(projected.plans[1].stageId, 4);
  assert.equal(projected.stageVisions[3], 'vision');
  assert.equal(journal.entries[0].stageId, 3);
  const markdown = exportJournalToMarkdown({ age: 35, lifespan: 80, lifespanMode: '80', customLifespan: 75 }, journal);
  assert.match(markdown, /08:00 – 12:00[\s\S]*?09:00/);
});


test('journal lock queues competing writers until the existing lock releases', {
  skip: !globalThis.navigator?.locks,
}, async () => {
  let release!: () => void;
  let acquired!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  const ready = new Promise<void>((resolve) => { acquired = resolve; });
  const first = navigator.locks.request(JOURNAL_STORAGE_KEY, async () => {
    acquired();
    await held;
  });
  await ready;
  const records: string[] = [];
  const second = withJournalLock(() => { records.push('memory'); });
  const third = withJournalLock(() => { records.push('plan'); });
  assert.deepEqual(records, []);
  release();
  await Promise.all([first, second, third]);
  assert.deepEqual(records, ['memory', 'plan']);
});
