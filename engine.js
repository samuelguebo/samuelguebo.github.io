export const STORAGE_KEY = 'en-route-alberta:v1';
export const emptyState = () => ({ version: 1, outcomes: {}, bookmarks: [], history: [], session: null });

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makeSession(questions, { mode = 'practice', topic = null, ids = null, outcomes = {}, random = Math.random } = {}) {
  let pool = questions.filter(q => (!topic || q.topic === topic) && (!ids || ids.includes(q.id)));
  if (mode === 'exam') {
    const concepts = new Set();
    pool = shuffle(pool, random).filter(q => {
      const key = q.concept || q.id;
      if (concepts.has(key)) return false;
      concepts.add(key);
      return true;
    }).slice(0, 30);
    if (pool.length !== 30) throw new Error('Un examen nécessite 30 questions distinctes.');
  } else {
    pool = shuffle(pool, random).sort((a, b) => Number(Boolean(outcomes[a.id])) - Number(Boolean(outcomes[b.id])));
    if (mode === 'practice' && !topic && !ids) pool = pool.slice(0, 10);
  }
  if (!pool.length) return null;
  return { mode, topic, ids: pool.map(q => q.id), orders: Object.fromEntries(pool.map(q => [q.id, shuffle(q.answers.map((_, i) => i), random)])), answers: {}, index: 0, startedAt: Date.now() };
}

export function scoreSession(session, questions) {
  const byId = new Map(questions.map(q => [q.id, q]));
  let correct = 0, answered = 0;
  for (const id of session.ids) {
    const answer = session.answers[id];
    if (Number.isInteger(answer)) {
      answered++;
      if (byId.get(id)?.answers[answer]?.correct) correct++;
    }
  }
  return { correct, answered, skipped: session.ids.length - answered, total: session.ids.length, passed: session.mode === 'exam' && session.ids.length === 30 && correct >= 25 };
}

export function recordPractice(state, question, answer) {
  return { ...state, outcomes: { ...state.outcomes, [question.id]: { correct: question.answers[answer]?.correct === true, answer, at: Date.now() } } };
}

export function finishSession(state, questions) {
  const session = state.session;
  if (!session) return state;
  let next = state;
  for (const id of session.ids) {
    const q = questions.find(q => q.id === id);
    const answer = session.answers[id];
    // A skipped question is still a useful item to review.
    next = recordPractice(next, q, Number.isInteger(answer) ? answer : null);
  }
  const result = { ...scoreSession(session, questions), mode: session.mode, at: Date.now() };
  return { ...next, session: null, history: [result, ...state.history].slice(0, 30) };
}

export function readState(raw, questions) {
  try {
    const state = JSON.parse(raw);
    if (!state || state.version !== 1 || !state.outcomes || Array.isArray(state.outcomes) || typeof state.outcomes !== 'object') return emptyState();
    const ids = new Set(questions.map(q => q.id));
    const result = emptyState();
    for (const [id, value] of Object.entries(state.outcomes)) {
      if (ids.has(Number(id)) && value && typeof value.correct === 'boolean') result.outcomes[id] = value;
    }
    result.bookmarks = [...new Set((Array.isArray(state.bookmarks) ? state.bookmarks : []).filter(id => ids.has(id)))];
    result.history = (Array.isArray(state.history) ? state.history : []).filter(h => h && Number.isInteger(h.total) && h.total > 0 && Number.isInteger(h.correct) && h.correct >= 0 && h.correct <= h.total && Number.isFinite(h.at)).slice(0, 30);
    const s = state.session;
    if (s && ['practice', 'exam', 'mistakes', 'bookmarks'].includes(s.mode) && Array.isArray(s.ids) && s.ids.length && new Set(s.ids).size === s.ids.length && s.ids.every(id => ids.has(id)) && (s.mode !== 'exam' || s.ids.length === 30) && Number.isInteger(s.index) && s.index >= 0 && s.index < s.ids.length && s.answers && typeof s.answers === 'object' && s.orders) {
      const valid = s.ids.every(id => {
        const order = s.orders[id];
        return Array.isArray(order) && order.length === 4 && new Set(order).size === 4 && order.every(i => Number.isInteger(i) && i >= 0 && i < 4) && (s.answers[id] === undefined || (Number.isInteger(s.answers[id]) && s.answers[id] >= 0 && s.answers[id] < 4));
      });
      if (valid) result.session = s;
    }
    return result;
  } catch { return emptyState(); }
}
