import {STORAGE_KEY, emptyState, readState, makeSession, scoreSession, recordPractice, finishSession} from './engine.js';
import {loadContent} from './content.js';
import {translate} from './ui-copy.js';
import {playSound} from './audio.js';

const main = document.querySelector('main');
const paths = {
  home:'<path d="m3 10 9-7 9 7v11h-7v-7h-4v7H3Z"/>',
  book:'<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
  chart:'<path d="M4 3v18h18M8 16v-4m5 4V9m5 7V5"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/>',
  sign:'<path d="m12 2 10 10-10 10L2 12Z"/><path d="M8 16V9h8m-4-4 4 4-4 4"/>',
  crossroads:'<path d="M9 2v7H2m20 0h-7V2M9 22v-7H2m20 0h-7v7M12 3v3m0 12v3M3 12h3m12 0h3"/>',
  car:'<path d="m5 8 2-5h10l2 5m-16 9V9l2-1h14l2 1v8H3Zm2 0v3m14-3v3M3 12h18M6 15h2m8 0h2"/>',
  shield:'<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
  people:'<circle cx="9" cy="6" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m3-17a3 3 0 0 1 0 6m0 4a5 5 0 0 1 4 5v2"/>',
  licence:'<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8" cy="10" r="2"/><path d="M5 16c0-4 6-4 6 0m4-7h4m-4 4h4m-4 4h2"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  circleCheck:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  flag:'<path d="M5 22V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  bookmark:'<path d="M6 3h12v19l-6-5-6 5Z"/>',
  refresh:'<path d="M20 7v5h-5M4 17v-5h5M6 6a8 8 0 0 1 14 6M4 12a8 8 0 0 0 14 6"/>',
  x:'<path d="m6 6 12 12M6 18 18 6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  back:'<path d="m15 5-7 7 7 7"/>',
  play:'<path d="m7 3 14 9-14 9Z"/>',
  heart:'<path d="M20 5c-3-3-6-1-8 1-2-2-5-4-8-1-4 4 1 9 8 15 7-6 12-11 8-15Z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
  language:'<path d="M2 4h12M8 2v2m4 0c-1 6-4 10-10 12M4 8c1 3 4 6 8 8m1 5 4-12 4 12m-7-3h6"/>',
  palette:'<path d="M12 3a9 9 0 0 0 0 18h2a2 2 0 0 0 1-4c-1-1 0-3 2-3h2c4 0 2-11-7-11Z"/><circle cx="7" cy="9" r=".7"/><circle cx="11" cy="6" r=".7"/><circle cx="16" cy="8" r=".7"/>',
  sound:'<path d="m3 9 4 0 5-5v16l-5-5H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  flower:'<path d="M12 8c-8-10-11 1-5 4-12 1-5 11 1 7-3 10 8 10 8 2 7 8 13-2 6-6 11-3 4-12-2-7 4-11-8-13-8 0Z"/>',
  wheat:'<path d="M12 23V3m0 8C3 12 3 4 3 4s9-1 9 7Zm0 6c-9 1-9-7-9-7s9-1 9 7Zm0-9c9 1 9-7 9-7s-9-1-9 7Zm0 6c9 1 9-7 9-7s-9-1-9 7Z"/>',
  mountain:'<path d="m1 21 8-16 6 9 3-5 5 12Zm5-10 3 2 3-2"/>'
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || paths.book}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let bank = [], topics = [], questions = [], state = emptyState(), selected = null, completedSession = null, ready = false, classHighlight = false;
const defaults = {firstName:'', language:'fr', licenceClass:'7', theme:'solar', sounds:true};
const prefs = () => state.prefs || defaults;
const t = (key, values) => translate(key, prefs().language, values);
const label = value => typeof value === 'object' ? (value?.[prefs().language] || value?.fr || '') : value;
const sound = name => playSound(name, prefs().sounds);
const activeBank = () => questions.filter(q => q.classes?.includes(prefs().licenceClass));
const topic = id => topics.find(item => item.id === id);
const topicName = id => label(topic(id)?.name) || id;
const classLabel = n => t('class', {n:n || prefs().licenceClass});
const mistakes = () => activeBank().filter(q => state.outcomes[q.id] && !state.outcomes[q.id].correct);
const bookmarks = () => activeBank().filter(q => state.bookmarks.includes(q.id));
const modeLabel = (mode, licenceClass = prefs().licenceClass) => t(({exam:'examMode', mistakes:'mistakeMode', bookmarks:'bookmarkMode'})[mode] || (licenceClass === '5' ? 'scenarioMode' : 'practiceMode'));
function localize() {
  questions = bank.map(q => {
    const translated = q.translations?.[prefs().language];
    const ref = q.references?.[0];
    return {...q, question:translated?.question || q.question, explanation:translated?.explanation || q.explanation,
      answers:q.answers.map((answer, index) => ({...answer, text:translated?.options?.[answer.id || q.optionIds?.[index] || 'abcd'[index]] || answer.text})),
      imageAlt:label(q.imageAlts || q.imageAlt) || t('signAlt'), source:ref?.url || q.source,
      sourceLabel:ref ? label(ref.label) : q.sourceLabel};
  });
}
function save() {
  try {localStorage.setItem(STORAGE_KEY, JSON.stringify(state));}
  catch {document.querySelector('#storage-notice').hidden = false;}
}
function notice(message) {const el = document.querySelector('#action-notice'); el.textContent = message; el.hidden = false;}
function go(route) {if (location.hash === `#${route}`) render(); else location.hash = route;}
function pageTop(kicker, title, description = '', back = '') {
  return `<div class="page-top">${back ? `<a class="back-link" href="#${back}">${icon('back')}${t(back)}</a>` : ''}<span class="eyebrow">${kicker}</span><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>`;
}
function button(action, text, className = 'primary', extra = '') {return `<button class="button ${className}" data-action="${action}" ${extra}>${text}</button>`;}
function resumeCard() {
  const session = state.session;
  return session ? `<aside class="resume-card"><div><strong>${t('resumeTitle')}</strong><p>${classLabel(session.licenceClass || '7')} · ${t('sessionQuestion', {mode:modeLabel(session.mode,session.licenceClass), index:session.index+1,total:session.ids.length})}</p></div><a class="button secondary compact" href="#quiz">${t('resume')}</a></aside>` : '';
}
function home() {
  const name = prefs().firstName.trim();
  return `<div class="greeting-row"><p class="greeting">${escape(name ? t('hello',{name}) : t('welcome'))}</p><button class="class-chip" data-action="class-shortcut" aria-label="${t('classShortcut')}">${classLabel()}${icon('chevron')}</button></div>
    <h1 class="home-title">${t('homeTitle')}</h1><p class="home-intro">${t('homeIntro')}</p>
    ${resumeCard()}
    <section class="practice-card"><div class="practice-copy"><span class="eyebrow">${t('atYourPace')}</span><h2>${t(prefs().licenceClass === '7' ? 'tenQuestions' : 'rightMoves')}</h2><p>${t('explained')}</p></div><img class="scenery" src="assets/hero-road.svg" alt="" width="152" height="126">${button('daily',`${icon('play')}${t(prefs().licenceClass === '7' ? 'startPractice' : 'startScenario')}`)}</section>
    <a class="exam-link" href="#exam"><span class="exam-icon">${icon('licence')}</span><span><strong>${t(prefs().licenceClass === '7' ? 'mockTest' : 'roadPrep')}</strong><small>${t(prefs().licenceClass === '7' ? 'mockNote' : 'roadNote')}</small></span>${icon('chevron')}</a>
    <p class="reassurance">${icon('heart')}${t('together')}</p>`;
}
function topicCard(item) {
  const items = activeBank().filter(q => q.topic === item.id), correct = items.filter(q => state.outcomes[q.id]?.correct).length;
  return `<a href="#topic/${item.id}" class="topic-card"><span class="icon-wrap">${icon(item.icon)}</span><div><h2>${escape(label(item.name))}</h2><p>${t('questions',{n:items.length})}${correct ? ` · ${t('worked',{n:correct,total:items.length})}` : ''}</p><div class="meter"><span style="width:${items.length ? correct/items.length*100 : 0}%"></span></div></div>${icon('chevron')}</a>`;
}
function learn() {
  return `${pageTop(t('learnKicker'),t('learnTitle'),t('learnIntro'))}<div class="topic-grid">${topics.filter(item => activeBank().some(q => q.topic === item.id)).map(topicCard).join('')}</div><div class="collection-links"><a href="#mistakes">${icon('refresh')}<span>${t('mistakes')}<small>${t('questions',{n:mistakes().length})}</small></span>${icon('chevron')}</a><a href="#bookmarks">${icon('bookmark')}<span>${t('bookmarks')}<small>${t('questions',{n:bookmarks().length})}</small></span>${icon('chevron')}</a>${activeBank().some(q => q.image) ? `<a href="#signs">${icon('sign')}<span>${t('exploreSigns')}</span>${icon('chevron')}</a>` : ''}</div>`;
}
function topicPage(id) {
  const item = topic(id);
  if (!item) return notFound();
  const items = activeBank().filter(q => q.topic === id), correct = items.filter(q => state.outcomes[q.id]?.correct).length;
  return `${pageTop(t('learn'),escape(label(item.name)),escape(label(item.description)),'learn')}<section class="panel"><span class="icon-wrap large">${icon(item.icon)}</span><h2>${t('questions',{n:items.length})}</h2><p>${t('topicIntro')}</p><p class="muted">${t('worked',{n:correct,total:items.length})}</p>${button('topic',t('practiseTopic'),'primary',`data-topic="${item.id}" ${items.length ? '' : 'disabled'}`)}</section>${id === 'signs' && items.some(q=>q.image) ? `<a class="button secondary full" href="#signs">${t('exploreSigns')}</a>` : ''}`;
}
function collection(kind) {
  const isMistakes = kind === 'mistakes', items = isMistakes ? mistakes() : bookmarks();
  return `${pageTop(t(isMistakes ? 'mistakes' : 'bookmarks'),t(isMistakes ? 'mistakeTitle' : 'bookmarkTitle'),t(isMistakes ? 'mistakeIntro' : 'bookmarkIntro'),'learn')}${items.length ? `<section class="panel"><h2>${t('questions',{n:items.length})}</h2>${button(kind,t('startReview'))}</section><div class="mini-topics">${topics.filter(item=>items.some(q=>q.topic===item.id)).map(item=>`<p>${escape(label(item.name))}<strong>${items.filter(q=>q.topic===item.id).length}</strong></p>`).join('')}</div>` : empty(t(isMistakes ? 'emptyMistakes' : 'emptyBookmarks'),t('emptyHint'))}`;
}
function empty(title, description) {return `<section class="empty-state"><span class="icon-wrap large">${icon('book')}</span><h2>${title}</h2><p>${description}</p>${button('daily',t('startPractice'))}</section>`;}
function examPage() {
  if (prefs().licenceClass === '5') return `${pageTop(t('roadPrep'),t('roadTitle'),t('roadIntro'),'home')}<section class="panel"><img class="prep-illustration" src="assets/hero-road.svg" alt="" width="300" height="200"><p>${t('roadDisclaimer')}</p>${button('daily',t('startScenario'))}<a class="source-link" href="https://www.alberta.ca/class-5-drivers-licence" target="_blank" rel="noopener">${t('roadOfficial')}</a></section>`;
  return `${pageTop(t('examKicker'),t('examTitle'),t('examIntro'),'home')}<section class="panel"><div class="exam-target">25<span>/30</span></div><ul class="feature-list">${['examRule1','examRule2','examRule3','examRule4'].map((key,i)=>`<li>${icon(['book','flag','refresh','clock'][i])}<span>${t(key)}</span></li>`).join('')}</ul>${button('exam',t('startExam'))}<p class="fine-print">${t('examDisclaimer')}</p></section>`;
}
function progressPage() {
  const items = activeBank(), attempted=items.filter(q=>state.outcomes[q.id]).length, correct=items.filter(q=>state.outcomes[q.id]?.correct).length;
  const history=state.history.filter(h=>(h.licenceClass || '7') === prefs().licenceClass);
  return `${pageTop(t('progressKicker'),t('progressTitle'),t('progressIntro'))}<div class="stats-grid"><div><strong>${attempted}<small> / ${items.length}</small></strong><span>${t('attempted')}</span></div><div><strong>${correct}</strong><span>${t('lastCorrect')}</span></div><div><strong>${history.length}</strong><span>${t('sessions')}</span></div></div>
    <section class="panel"><h2>${t('byTopic')}</h2><div class="progress-topics">${topics.filter(item=>items.some(q=>q.topic===item.id)).map(item=>{const list=items.filter(q=>q.topic===item.id), count=list.filter(q=>state.outcomes[q.id]?.correct).length;return `<div class="progress-row"><div><a href="#topic/${item.id}">${escape(label(item.name))}</a><span>${count}/${list.length}</span></div><div class="meter"><span style="width:${count/list.length*100}%"></span></div></div>`;}).join('')}</div><a class="button secondary full" href="#mistakes">${t('mistakes')} (${mistakes().length})</a></section>
    <section class="panel"><h2>${t('recent')}</h2>${history.length ? `<ul class="history-list">${history.slice(0,8).map(h=>`<li><div><strong>${modeLabel(h.mode,h.licenceClass)}</strong><small>${new Intl.DateTimeFormat(prefs().language === 'fr' ? 'fr-CA':'en-CA',{month:'short',day:'numeric'}).format(h.at)}</small></div><span>${h.correct}/${h.total}</span></li>`).join('')}</ul>` : `<p>${t('noSessions')}</p>${button('daily',t('startPractice'))}`}</section><p class="fine-print centered">${t('localProgress')}</p>`;
}
function profilePage() {
  const p=prefs();
  return `<div class="profile-heading"><span class="avatar">${icon('user')}</span><div><h1>${t('myProfile')}</h1><p>${t('profileIntro')}</p></div></div><section class="name-section"><label for="first-name" class="name-label">${icon('user')}<strong>${t('firstName')}</strong><small>${t('optional')}</small></label><input id="first-name" class="name-input" name="given-name" autocomplete="given-name" maxlength="32" value="${escape(p.firstName)}" placeholder="${t('firstName')}"><p class="fine-print">${t('nameNote')}</p></section>
    <h2 class="group-label">${t('learning')}</h2><div class="settings-group"><section class="setting class-setting ${classHighlight ? 'highlight' : ''}" id="class-setting"><h3>${icon('licence')}${t('licenceClass')}</h3><div class="class-options" role="group" aria-label="${t('licenceClass')}">${['7','5'].map(n=>`<button type="button" data-class="${n}" aria-pressed="${p.licenceClass===n}">${classLabel(n)}</button>`).join('')}</div><p class="fine-print">${t(p.licenceClass==='7'?'class7Description':'class5Description')}</p></section><div class="setting inline-setting"><label for="language">${icon('language')}<strong>${t('language')}</strong></label><select id="language" name="language"><option value="fr" ${p.language==='fr'?'selected':''}>Français</option><option value="en" ${p.language==='en'?'selected':''}>English</option></select></div></div>
    <h2 class="group-label">${t('experience')}</h2><div class="settings-group"><section class="setting"><h3>${icon('palette')}${t('appearance')}</h3><div class="theme-options" role="group" aria-label="${t('appearance')}">${['solar','green','dark'].map(theme=>`<button type="button" data-theme-choice="${theme}" aria-pressed="${p.theme===theme}"><span class="theme-circle theme-${theme}">${icon('check')}</span><span>${t(theme)}</span></button>`).join('')}</div></section><div class="setting inline-setting"><label for="sounds">${icon('sound')}<strong>${t('sounds')}</strong></label><input class="sound-switch" type="checkbox" role="switch" id="sounds" ${p.sounds?'checked':''}></div></div><a href="#resources" class="about-link">${icon('info')}<span>${t('about')}</span>${icon('chevron')}</a>`;
}
function signsPage() {
  const signs=activeBank().filter(q=>q.image);
  return `${pageTop(t('learn'),t('signsTitle'),t('signsIntro'),'learn')}<div class="sign-grid">${signs.map(q=>`<article class="sign-card"><div class="sign-image"><img src="${escape(q.image)}" alt="${escape(q.imageAlt)}" loading="lazy"></div><details><summary>${t('revealSign')}</summary><p><strong>${escape(q.answers.find(a=>a.correct)?.text)}</strong></p><p>${escape(q.explanation)}</p>${sourceLink(q)}</details></article>`).join('')}</div>${signs.length ? button('topic',t('practiseTopic'),'primary full','data-topic="signs"') : `<p>${t('noSigns')}</p>`}`;
}
function resourcesPage() {
  return `${pageTop(t('about'),t('sourcesTitle'),t('sourcesIntro'),'profile')}<section class="panel"><h2>${t('references')}</h2><p>${t('sourceCopy')}</p><ul class="resource-list"><li><a href="https://www.alberta.ca/driver-guides-overview-and-pdf-versions" target="_blank" rel="noopener">${t('guides')}</a></li><li><a href="https://www.alberta.ca/drivers-knowledge-test" target="_blank" rel="noopener">${t('knowledge')}</a></li><li><a href="https://www.alberta.ca/class-5-drivers-licence" target="_blank" rel="noopener">${t('roadOfficial')}</a></li><li><a href="https://github.com/samuelguebo/samuelguebo.github.io/blob/master/docs/content-review.md" target="_blank" rel="noopener">${t('editorial')}</a></li></ul><p class="fine-print">${t('independent')}</p></section><section class="panel"><h2>${t('credits')}</h2><p>${t('creditsCopy')}</p><div class="resource-actions"><a href="https://miracledaniel81.github.io/drivers-test/" target="_blank" rel="noopener">${t('original')}</a><a href="https://github.com/samuelguebo/samuelguebo.github.io/issues/new" target="_blank" rel="noopener">${t('report')}</a></div></section><section class="panel"><h2>${t('privacy')}</h2><p>${t('privacyCopy')}</p><a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener">${t('privacyLink')}</a></section>`;
}
function sourceLink(q) {return `<a class="source-link" href="${escape(q.source)}" target="_blank" rel="noopener">${escape(q.sourceLabel)}</a>`;}
function diagram(q) {
  const descriptions={'blind-spot':'blindSpotAlt','following-distance':'followingAlt','hill-parking':'hillAlt'};
  return q.diagram && descriptions[q.diagram] ? `<img class="teaching-diagram" src="assets/${q.diagram}${prefs().language==='en'?'.en':''}.svg" alt="${t(descriptions[q.diagram])}" width="620" height="${q.diagram==='hill-parking'?310:290}">` : '';
}
function quiz() {
  const s=state.session;
  if (!s) return `${pageTop(t('learn'),t('noSession'))}${empty(t('noSessions'),t('emptyHint'))}`;
  const q=questions.find(q=>q.id===s.ids[s.index]);
  if (!q) return notFound();
  const answered=Number.isInteger(s.answers[q.id]), exam=s.mode==='exam', locked=answered&&!exam;
  selected=answered?s.answers[q.id]:null;
  const right=answered&&q.answers[selected]?.correct, saved=state.bookmarks.includes(q.id), count=scoreSession(s,questions).answered;
  return `<div class="quiz-topline"><a href="#home">${icon('back')}${t('pause')}</a><span>${classLabel(s.licenceClass || '7')} · ${s.index+1}/${s.ids.length}</span></div><div class="quiz-progress" role="progressbar" aria-label="${t('answersProgress')}" aria-valuemin="0" aria-valuemax="${s.ids.length}" aria-valuenow="${count}"><span style="width:${count/s.ids.length*100}%"></span></div><section class="quiz-card"><div class="quiz-meta"><span class="eyebrow">${escape(topicName(q.topic))}</span><button class="bookmark-button" data-action="bookmark" aria-pressed="${saved}" aria-label="${t(saved?'unsaveQuestion':'saveQuestion')}">${icon('bookmark')}<span>${t(saved?'saved':'save')}</span></button></div><h1 class="question-title" id="question-title">${escape(q.question)}</h1>${q.image?`<div class="question-image"><img src="${escape(q.image)}" alt="${escape(q.imageAlt)}" width="160" height="160"></div>`:''}<fieldset class="answers" aria-labelledby="question-title"><legend class="visually-hidden">${t('choose')}</legend>${s.orders[q.id].map((answerIndex,displayIndex)=>{const answer=q.answers[answerIndex],showCorrect=locked&&answer.correct,showWrong=locked&&selected===answerIndex&&!answer.correct;return `<label class="answer ${showCorrect?'correct':''} ${showWrong?'wrong':''}"><input type="radio" name="answer" value="${answerIndex}" ${selected===answerIndex?'checked':''} ${locked?'disabled':''}><span class="answer-letter">${'ABCD'[displayIndex]}</span><span class="answer-text">${escape(answer.text)}${showCorrect?`<small>${icon('check')}${t('correct')}</small>`:showWrong?`<small>${icon('x')}${t('yourAnswer')}</small>`:''}</span></label>`;}).join('')}</fieldset>${locked?`<section class="feedback ${right?'':'incorrect'}" role="status" tabindex="-1"><h2>${icon(right?'circleCheck':'book')}${t(right?'wellDone':'learnMoment')}</h2>${!right?`<p class="correct-answer">${t('correct')} : ${escape(q.answers.find(a=>a.correct)?.text)}</p>`:''}<p>${escape(q.explanation)}</p>${diagram(q)}${sourceLink(q)}</section>`:''}<div class="quiz-actions"><div>${button('previous',t('previous'),'quiet',s.index===0?'disabled':'')}${!locked?button('skip',t(exam?'later':'skip'),'quiet'):''}</div>${button(locked?'next':'answer',t(locked?(s.index===s.ids.length-1?'seeResults':'continue'):exam?(s.index===s.ids.length-1?'validateFinish':'validateNext'):'verify'),'primary',!locked&&selected===null?'disabled':'')}</div></section><p class="quiz-caption">${exam?t('examCaption',{n:count}):t('quizCaption')}</p>${exam?`<details class="question-index"><summary>${t('revisit')} · ${t('unanswered',{n:s.ids.length-count})}</summary><div class="question-buttons">${s.ids.map((id,index)=>`<button class="${Number.isInteger(s.answers[id])?'answered':''} ${s.index===index?'current':''}" data-action="jump" data-index="${index}" aria-label="${t('questionNumber',{n:index+1})}, ${t(Number.isInteger(s.answers[id])?'answered':'notAnswered')}" ${s.index===index?'aria-current="step"':''}>${index+1}</button>`).join('')}</div></details>`:''}`;
}
function reviewItem(q,answer) {
  const right=q.answers[answer]?.correct;
  return `<article class="review-item"><span class="eyebrow">${escape(topicName(q.topic))}</span><h3>${escape(q.question)}</h3>${q.image?`<img class="sign-thumb" src="${escape(q.image)}" alt="${escape(q.imageAlt)}">`:''}<p class="${right?'correct-answer':'your-answer'}">${t('yourAnswer')} : ${escape(q.answers[answer]?.text||t('skippedAnswer'))}</p>${right?'':`<p class="correct-answer">${t('correct')} : ${escape(q.answers.find(a=>a.correct)?.text)}</p>`}<p>${escape(q.explanation)}</p>${diagram(q)}${sourceLink(q)}</article>`;
}
function results() {
  const h=state.history[0];
  if (!h) return empty(t('noSessions'),t('emptyHint'));
  const session=completedSession||h.session, exam=h.mode==='exam'&&(h.licenceClass||'7')==='7';
  const qs=session?.ids.map(id=>questions.find(q=>q.id===id)).filter(Boolean)||[];
  const errors=qs.filter(q=>!q.answers[session.answers[q.id]]?.correct);
  return `<section class="result-panel"><span class="eyebrow">${t('resultsKicker')} · ${classLabel(h.licenceClass||'7')}</span><h1>${t(exam?(h.passed?'passed':'retryTitle'):h.correct===h.total?'perfect':'anotherStep')}</h1><div class="result-score">${h.correct}<span> / ${h.total}</span></div><p>${t(exam?(h.passed?'passedNote':'retryNote'):'resultNote')}</p>${(h.licenceClass||'7')==='5'?`<p class="fine-print">${t('roadDisclaimer')}</p>`:''}${h.skipped?`<p class="fine-print">${t('skippedNote',{n:h.skipped})}</p>`:''}<div class="result-actions"><a class="button primary" href="#mistakes">${t('mistakes')}</a>${button('retry-session',t('retry'),'secondary')}<a class="text-link" href="#home">${t('backHome')}</a></div></section>${errors.length?`<section class="result-list"><h2>${t('takeaways')}</h2>${errors.map(q=>reviewItem(q,session.answers[q.id])).join('')}</section>`:qs.length?`<p class="centered muted">${t('noErrors')}</p>`:''}${qs.length?`<details class="all-answers"><summary>${t('allAnswers')}</summary>${qs.map(q=>reviewItem(q,session.answers[q.id])).join('')}</details>`:''}`;
}
function notFound() {return `${pageTop('EN ROUTE',t('notFound'))}<a class="button primary full" href="#home">${t('backHome')}</a>`;}
function render({focus=true}={}) {
  if (!ready) return;
  localize();
  const [route='home',param]=(location.hash.slice(1)||'home').split('/');
  document.documentElement.dataset.theme=prefs().theme;
  document.documentElement.lang=prefs().language==='en'?'en-CA':'fr-CA';
  document.querySelector('meta[name="theme-color"]').content=({solar:'#FFFCF7',green:'#F7FAF5',dark:'#111C29'})[prefs().theme];
  document.querySelector('#brand-subtitle').textContent=t('withAicsa');
  document.querySelector('.brand').setAttribute('aria-label',t('homeLabel'));
  document.querySelector('.skip-link').textContent=t('skipContent');
  document.querySelector('#storage-notice').textContent=t('storageWarning');
  document.querySelector('#action-notice').hidden=true;
  document.querySelector('.bottom-tabs').setAttribute('aria-label',t('nav'));
  const pages={home, learn, topics:learn, topic:()=>topicPage(param), progress:progressPage, profile:profilePage, exam:examPage, mistakes:()=>collection('mistakes'), bookmarks:()=>collection('bookmarks'), signs:signsPage, resources:resourcesPage, quiz,results};
  main.innerHTML=(pages[route]||notFound)();
  const active=['profile','resources'].includes(route)?'profile':['progress','results','mistakes','bookmarks'].includes(route)?'progress':['learn','topics','topic','signs'].includes(route)?'learn':'home';
  document.querySelector('.bottom-tabs').innerHTML=[['home','home'],['learn','book'],['progress','chart'],['profile','user']].map(([id,img])=>`<a href="#${id}" class="bottom-tab ${active===id?'active':''}" ${active===id?'aria-current="page"':''}>${icon(img)}<span>${t(id)}</span></a>`).join('');
  document.title=`${route==='quiz'&&state.session?`${t('questionNumber',{n:state.session.index+1})} · `:''}En route avec AICSA · Alberta`;
  if(focus){main.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});}
  if(route==='profile'&&classHighlight){document.querySelector('#class-setting').scrollIntoView({block:'nearest'}); document.querySelector(`[data-class="${prefs().licenceClass}"]`).focus({preventScroll:true});}
}
let dialogAction=null;
function confirmAction(title,description,confirmLabel,callback,cancelLabel=t('back')) {
  const dialog=document.querySelector('dialog');
  document.querySelector('#dialog-eyebrow').textContent=t('yourSession');
  document.querySelector('#dialog-title').textContent=title;
  document.querySelector('#dialog-description').textContent=description;
  document.querySelector('#confirm-finish').textContent=confirmLabel;
  document.querySelector('#cancel-finish').textContent=cancelLabel;
  dialogAction=callback; dialog.showModal(); document.querySelector('#cancel-finish').focus();
}
function start(options) {
  const run=()=>{
    try{state.session=makeSession(activeBank(),{...options,outcomes:state.outcomes,licenceClass:prefs().licenceClass,language:prefs().language});
      if(!state.session){notice(t('unavailable'));return;}
      save();go('quiz');
    }catch{notice(t('unavailable'));}
  };
  if(state.session)confirmAction(t('newSessionTitle'),t('newSessionNote'),t('newSession'),run,t('keepSession'));else run();
}
function finish() {
  const complete=()=>{completedSession=structuredClone(state.session);state=finishSession(state,questions);save();sound('complete');go('results');};
  const result=scoreSession(state.session,questions);
  if(state.session.mode==='exam'&&result.skipped)confirmAction(t('unfinishedTitle'),t('unfinishedNote',{n:result.skipped}),t('finishExam'),complete,t('continueExam'));else complete();
}
function moveNext() {const s=state.session;if(s.index<s.ids.length-1){s.index++;save();render();}else finish();}
function preference(key,value) {state.prefs={...defaults,...prefs(),[key]:value};save();}
main.addEventListener('input',event=>{if(event.target.id==='first-name')preference('firstName',event.target.value.slice(0,32));});
main.addEventListener('change',event=>{
  if(event.target.matches('input[name="answer"]')){selected=Number(event.target.value);main.querySelector('[data-action="answer"]').disabled=false;sound('tap');}
  else if(event.target.id==='language'){preference('language',event.target.value);sound('toggle');render({focus:false});document.querySelector('#language').focus();}
  else if(event.target.id==='sounds'){preference('sounds',event.target.checked);sound('toggle');}
});
main.addEventListener('click',event=>{
  const theme=event.target.closest('button[data-theme-choice]');
  const licence=event.target.closest('button[data-class]');
  if(theme){preference('theme',theme.dataset.themeChoice);sound('toggle');render({focus:false});document.querySelector(`[data-theme-choice="${prefs().theme}"]`).focus();return;}
  if(licence){preference('licenceClass',licence.dataset.class);sound('toggle');render({focus:false});document.querySelector(`[data-class="${prefs().licenceClass}"]`).focus();return;}
  const el=event.target.closest('[data-action]');
  if(!el||el.disabled)return;
  const action=el.dataset.action;
  if(action!=='answer'&&action!=='next')sound(['daily','topic','exam','mistakes','bookmarks','retry-session'].includes(action)?'action':'tap');
  if(action==='class-shortcut'){classHighlight=true;go('profile');}
  else if(action==='daily'){if(state.session&&(state.session.licenceClass||'7')===prefs().licenceClass)go('quiz');else start({mode:'practice'});}
  else if(action==='topic')start({mode:'practice',topic:el.dataset.topic});
  else if(action==='exam')start({mode:'exam'});
  else if(action==='mistakes')start({mode:'mistakes',ids:mistakes().map(q=>q.id)});
  else if(action==='bookmarks')start({mode:'bookmarks',ids:bookmarks().map(q=>q.id)});
  else if(action==='retry-session'){const h=state.history[0];if(h){preference('licenceClass',h.licenceClass||'7');localize();const previous=completedSession||h.session;start({mode:h.mode,topic:previous?.topic||null,ids:previous?.ids||null});}}
  else if(state.session){
    const s=state.session,q=questions.find(q=>q.id===s.ids[s.index]);
    if(action==='bookmark'){
      state.bookmarks=state.bookmarks.includes(q.id)?state.bookmarks.filter(id=>id!==q.id):[...state.bookmarks,q.id];save();
      const saved=state.bookmarks.includes(q.id);el.setAttribute('aria-pressed',String(saved));el.setAttribute('aria-label',t(saved?'unsaveQuestion':'saveQuestion'));el.innerHTML=`${icon('bookmark')}<span>${t(saved?'saved':'save')}</span>`;
    }else if(action==='answer'&&Number.isInteger(selected)){
      if(s.mode!=='exam'&&Number.isInteger(s.answers[q.id]))return;
      s.answers[q.id]=selected;
      if(s.mode!=='exam')state=recordPractice(state,q,selected);
      save();
      if(s.mode==='exam'){sound('action');moveNext();}
      else{sound(q.answers[selected].correct?'correct':'wrong');render({focus:false});const feedback=main.querySelector('.feedback');feedback.focus({preventScroll:true});feedback.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'nearest'});}
    }else if(action==='next'||action==='skip'){sound('action');moveNext();}
    else if(action==='previous'&&s.index>0){s.index--;save();render();}
    else if(action==='jump'){s.index=Number(el.dataset.index);save();render();}
  }
});
document.querySelector('.skip-link').addEventListener('click',event=>{event.preventDefault();main.focus();main.scrollIntoView();});
function cancelConfirmation(){dialogAction=null;render({focus:false});main.querySelector('[data-action="answer"], [data-action="daily"]')?.focus({preventScroll:true});}
document.querySelector('#cancel-finish').addEventListener('click',()=>{document.querySelector('dialog').close();cancelConfirmation();});
document.querySelector('dialog').addEventListener('cancel',cancelConfirmation);
document.querySelector('#confirm-finish').addEventListener('click',()=>{const action=dialogAction;dialogAction=null;document.querySelector('dialog').close();action?.();});
document.addEventListener('click',event=>{if(event.target.closest('a,summary,#cancel-finish,#confirm-finish'))sound('tap');});
window.addEventListener('hashchange',()=>{if(location.hash!=='#profile')classHighlight=false;render();});
async function init() {
  try{
    const content=await loadContent({language:'fr'});bank=content.questions;topics=content.topics;
    try{state=readState(localStorage.getItem(STORAGE_KEY),bank);}catch{document.querySelector('#storage-notice').hidden=false;}
    state.prefs={...defaults,...state.prefs};
    ready=true;
    document.querySelector('.background-motifs').innerHTML=`<span class="motif-flower">${icon('flower')}</span><span class="motif-wheat">${icon('wheat')}</span><span class="motif-peaks">${icon('mountain')}</span>`;
    render({focus:false});
  }catch{
    main.innerHTML=`${pageTop('EN ROUTE',t('loadTitle'),t('loadNote'))}<button class="button primary full" id="retry">${t('retry')}</button>`;
    document.querySelector('#retry').addEventListener('click',init);
  }
}
init();
