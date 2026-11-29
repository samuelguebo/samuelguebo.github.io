import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { emptyState, makeSession, scoreSession, recordPractice, finishSession, readState } from '../engine.js';
const qs = JSON.parse(readFileSync(new URL('../questions.json', import.meta.url)));
const correct = q => q.answers.findIndex(a => a.correct);
const seeded = () => { let value = 42; return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; }; };

test('all 111 source IDs survive with usable answers, explanations, and local sign assets', () => {
  assert.equal(qs.length, 111);
  assert.equal(new Set(qs.map(q => q.id)).size, 111);
  assert.equal(qs.filter(q => q.image).length, 24);
  for (const q of qs) {
    assert.equal(q.answers.length, 4);
    assert.equal(q.answers.filter(a => a.correct).length, 1);
    assert.ok(q.explanation.length > 50);
    assert.ok(q.source.startsWith('https://'));
    if (q.image) assert.ok(existsSync(new URL(`../${q.image}`, import.meta.url)));
  }
});
test('daily practice prioritizes unseen questions and keeps answer permutations stable', () => {
  const outcomes = Object.fromEntries(qs.slice(0, 100).map(q => [q.id, { correct: true }]));
  const session = makeSession(qs, { outcomes, random: seeded() });
  assert.equal(session.ids.length, 10);
  assert.ok(session.ids.every(id => id > 100));
  for (const order of Object.values(session.orders)) assert.deepEqual([...order].sort(), [0, 1, 2, 3]);
});
test('mock exams have 30 unique questions and never repeat duplicated concepts', () => {
  for (let i = 0; i < 50; i++) {
    const s = makeSession(qs, { mode: 'exam' });
    assert.equal(s.ids.length, 30);
    assert.equal(new Set(s.ids.map(id => qs.find(q => q.id === id).concept)).size, 30);
  }
});
test('25/30 passes; 24/30 fails; missing answers count toward the full denominator', () => {
  const s = makeSession(qs, { mode: 'exam', random: seeded() });
  for (const id of s.ids.slice(0, 24)) s.answers[id] = correct(qs.find(q => q.id === id));
  assert.deepEqual(scoreSession(s, qs), { correct: 24, answered: 24, skipped: 6, total: 30, passed: false });
  const id = s.ids[24]; s.answers[id] = correct(qs.find(q => q.id === id));
  assert.equal(scoreSession(s, qs).passed, true);
});
test('answer index zero is preserved through save, resume and score', () => {
  const q = qs.find(q => correct(q) === 0);
  const state = emptyState(); state.session = makeSession(qs, { ids: [q.id] });
  state.session.answers[q.id] = 0;
  const loaded = readState(JSON.stringify(state), qs);
  assert.equal(loaded.session.answers[q.id], 0);
  assert.equal(scoreSession(loaded.session, qs).correct, 1);
});
test('answer changes in exam do not double count or publish premature outcomes', () => {
  const state = emptyState(); state.session = makeSession(qs, { mode: 'exam', random: seeded() });
  const q = qs.find(q => q.id === state.session.ids[0]);
  state.session.answers[q.id] = correct(q);
  state.session.answers[q.id] = (correct(q) + 1) % 4;
  assert.equal(scoreSession(state.session, qs).correct, 0);
  assert.equal(scoreSession(state.session, qs).answered, 1);
  assert.deepEqual(state.outcomes, {});
});
test('finishing records skipped questions for review and never inflates repeated outcomes', () => {
  let state = emptyState(); state.session = makeSession(qs, { ids: [1, 2] });
  state.session.answers[1] = correct(qs[0]);
  state = finishSession(state, qs);
  assert.equal(state.session, null);
  assert.equal(state.outcomes[2].correct, false);
  assert.equal(state.outcomes[2].answer, null);
  assert.equal(state.history[0].skipped, 1);
  state = recordPractice(state, qs[1], correct(qs[1]));
  state = recordPractice(state, qs[1], correct(qs[1]));
  assert.equal(state.outcomes[2].correct, true);
  assert.equal(Object.keys(state.outcomes).length, 2);
});
test('a practice session cannot claim the official mock-test threshold', () => {
  const s = makeSession(qs, { ids: [1] }); s.answers[1] = correct(qs[0]);
  assert.equal(scoreSession(s, qs).passed, false);
});
test('topic and saved-question sessions stay within their requested scope', () => {
  const s = makeSession(qs, { topic: 'signs' });
  assert.equal(s.ids.length, 24);
  assert.ok(s.ids.every(id => qs.find(q => q.id === id).image));
  assert.deepEqual(makeSession(qs, { mode: 'mistakes', ids: [1] }).ids, [1]);
  assert.equal(makeSession(qs, { ids: [] }), null);
});
test('corrupt or stale browser data recovers without a broken quiz', () => {
  assert.deepEqual(readState('{bad json', qs), emptyState());
  assert.deepEqual(readState(JSON.stringify({ version: 0 }), qs), emptyState());
  const s = emptyState(); s.bookmarks = [1, 1, 900]; s.outcomes = { 1: { correct: true }, 999: { correct: true } };
  s.session = makeSession(qs); s.session.ids[0] = 999;
  const loaded = readState(JSON.stringify(s), qs);
  assert.equal(loaded.session, null);
  assert.deepEqual(loaded.bookmarks, [1]);
  assert.deepEqual(Object.keys(loaded.outcomes), ['1']);
});
test('invalid answer order and out-of-bounds question indexes are rejected on recovery', () => {
  const s = emptyState(); s.session = makeSession(qs);
  s.session.orders[s.session.ids[0]] = [0, 0, 1, 2];
  assert.equal(readState(JSON.stringify(s), qs).session, null);
  s.session = makeSession(qs); s.session.index = 999;
  assert.equal(readState(JSON.stringify(s), qs).session, null);
});
test('critical corrected source keys stay aligned with safe official behavior', () => {
  assert.equal(correct(qs[42]), 1, 'off-road recovery must be gradual');
  assert.equal(correct(qs[80]), 3, 'emergency vehicle requires pulling over and stopping');
  assert.equal(correct(qs[99]), 0, 'amber school-bus lights mean prepare to stop');
  assert.equal(qs[73].answers[correct(qs[73])].text, '5 000 $');
  assert.match(qs[72].question, /Sans réduction/);
});
