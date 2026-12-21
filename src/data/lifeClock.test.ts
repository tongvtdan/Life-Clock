import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LIFE_STAGES,
  ageToClockMinutes,
  clockMinutesToAge,
  getDefaultStageMinutes,
  getStageMinuteRange,
} from './lifeStages';
import {
  JournalEntry,
  exportJournalToMarkdown,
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
