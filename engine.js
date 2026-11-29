export const STORAGE_KEY = 'en-route-alberta:v1';
export const defaultPreferences = () => ({ firstName: '', language: 'fr', licenceClass: '7', theme: 'solar', sounds: true });
export const emptyState = () => ({ version: 1, outcomes: {}, bookmarks: [], history: [], session: null, prefs: defaultPreferences() });

export function shuffle(items, random = Math.random) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makeSession(questions, { mode = 'practice', topic = null, ids = null, outcomes = {}, random = Math.random, licenceClass = '7', language = 'fr' } = {}) {
  if (mode === 'exam' && licenceClass !== '7') throw new Error('Class 5 preparation is practice, not a knowledge-test simulation.');
  let pool = questions.filter(q => (!q.classes || q.classes.includes(licenceClass)) && (!topic || q.topic === topic) && (!ids || ids.includes(q.id)));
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
    const concepts = new Set();
    pool = shuffle(pool, random).sort((a, b) => Number(Boolean(outcomes[a.id])) - Number(Boolean(outcomes[b.id]))).filter(q => {
      const key = q.concept || q.id;
      if (concepts.has(key)) return false;
      concepts.add(key); return true;
    });
    if (mode === 'practice' && !topic && !ids) pool = pool.slice(0, 10);
  }
  if (!pool.length) return null;
  return { mode, topic, licenceClass, language, ids: pool.map(q => q.id), orders: Object.fromEntries(pool.map(q => [q.id, shuffle(q.answers.map((_, i) => i), random)])), choiceIds: Object.fromEntries(pool.map(q => [q.id, q.answers.map((a, i) => a.id || String(i))])), answers: {}, index: 0, startedAt: Date.now() };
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
  return { correct, answered, skipped: session.ids.length - answered, total: session.ids.length, passed: session.mode === 'exam' && (!session.licenceClass || session.licenceClass === '7') && session.ids.length === 30 && correct >= 25 };
}

export function recordPractice(state, question, answer) {
  if (!question) return state;
  return { ...state, outcomes: { ...state.outcomes, [question.id]: { correct: question.answers[answer]?.correct === true, answer, answerId: question.answers[answer]?.id || null, at: Date.now() } } };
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
  const result = { ...scoreSession(session, questions), mode: session.mode, licenceClass: session.licenceClass || '7', language: session.language || 'fr', session: structuredClone(session), at: Date.now() };
  return { ...next, session: null, history: [result, ...state.history.map(({session: _snapshot, ...summary}) => summary)].slice(0, 30) };
}

export function readState(raw, questions) {
  try {
    const state = JSON.parse(raw);
    if (!state || state.version !== 1 || !state.outcomes || Array.isArray(state.outcomes) || typeof state.outcomes !== 'object') return emptyState();
    const ids = new Set(questions.map(q => q.id));
    const byId = new Map(questions.map(q => [q.id, q]));
    const aliases = new Map(questions.flatMap(q => [[String(q.id), q.id], ...(q.legacyId !== undefined ? [[String(q.legacyId), q.id]] : [])]));
    const resolve = id => aliases.get(String(id));
    const result = emptyState();
    const p = state.prefs;
    if (p && typeof p === 'object') {
      if (typeof p.firstName === 'string') result.prefs.firstName = p.firstName.trim().slice(0, 32);
      if (['fr', 'en'].includes(p.language)) result.prefs.language = p.language;
      if (['7', '5'].includes(p.licenceClass)) result.prefs.licenceClass = p.licenceClass;
      if (['solar', 'green', 'dark'].includes(p.theme)) result.prefs.theme = p.theme;
      if (typeof p.sounds === 'boolean') result.prefs.sounds = p.sounds;
    }
    for (const [id, value] of Object.entries(state.outcomes)) {
      const currentId = resolve(id);
      if (ids.has(currentId) && value && typeof value.correct === 'boolean') {
        const q = byId.get(currentId);
        const answer = value.answerId ? q.answers.findIndex(a => a.id === value.answerId) : value.answer;
        const validAnswer = Number.isInteger(answer) && answer >= 0 && answer < q.answers.length;
        result.outcomes[currentId] = { ...value, answer: validAnswer ? answer : null, correct: validAnswer ? q.answers[answer].correct === true : value.correct };
      }
    }
    result.bookmarks = [...new Set((Array.isArray(state.bookmarks) ? state.bookmarks : []).map(resolve).filter(id => ids.has(id)))];
    result.history = (Array.isArray(state.history) ? state.history : []).filter(h => h && Number.isInteger(h.total) && h.total > 0 && Number.isInteger(h.correct) && h.correct >= 0 && h.correct <= h.total && Number.isFinite(h.at)).slice(0, 30).map((h, index) => {
      const {session: snapshot, ...summary} = h;
      const restored = index === 0 && snapshot ? readState(JSON.stringify({version: 1, outcomes: {}, session: snapshot}), questions).session : null;
      return {...summary, licenceClass: h.licenceClass === '5' ? '5' : '7', language: h.language === 'en' ? 'en' : 'fr', ...(restored ? {session: restored} : {})};
    });
    let s = state.session;
    if (s && (!s.answers || typeof s.answers !== 'object' || Array.isArray(s.answers) || !s.orders || typeof s.orders !== 'object' || Array.isArray(s.orders))) s = null;
    if (s && Array.isArray(s.ids)) {
      const old = s;
      s = { ...old, ids: old.ids.map(resolve), orders: {}, answers: {}, choiceIds: {}, licenceClass: old.licenceClass === '5' ? '5' : '7', language: old.language === 'en' ? 'en' : 'fr' };
      for (const oldId of old.ids) {
        const id = resolve(oldId), q = byId.get(id);
        if (!q) continue;
        const currentChoices = q.answers.map((a, i) => a.id || String(i));
        const oldChoices = old.choiceIds?.[oldId];
        const remap = i => oldChoices ? currentChoices.indexOf(oldChoices[i]) : i;
        s.orders[id] = Array.isArray(old.orders?.[oldId]) ? old.orders[oldId].map(remap) : null;
        if (old.answers?.[oldId] !== undefined) s.answers[id] = remap(old.answers[oldId]);
        s.choiceIds[id] = currentChoices;
      }
    }
    if (s && ['practice', 'exam', 'mistakes', 'bookmarks'].includes(s.mode) && Array.isArray(s.ids) && s.ids.length && new Set(s.ids).size === s.ids.length && s.ids.every(id => ids.has(id)) && (s.mode !== 'exam' || s.ids.length === 30) && Number.isInteger(s.index) && s.index >= 0 && s.index < s.ids.length && s.answers && typeof s.answers === 'object' && s.orders) {
      const valid = s.ids.every(id => {
        const order = s.orders[id];
        return Array.isArray(order) && order.length === 4 && new Set(order).size === 4 && order.every(i => Number.isInteger(i) && i >= 0 && i < 4) && (s.answers[id] === undefined || (Number.isInteger(s.answers[id]) && s.answers[id] >= 0 && s.answers[id] < 4));
      });
      if (valid && !(s.mode === 'exam' && s.licenceClass === '5') && s.ids.every(id => !byId.get(id).classes || byId.get(id).classes.includes(s.licenceClass))) result.session = s;
    }
    return result;
  } catch { return emptyState(); }
}
