import { STORAGE_KEY, emptyState, readState, makeSession, scoreSession, recordPractice, finishSession } from './engine.js';

const main = document.querySelector('main');
document.querySelector('.skip-link').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
  main.scrollIntoView();
});
const icons = {
  book: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
  sign: '<path d="m12 2 10 10-10 10L2 12Z"/><path d="M8 16V9h8m-4-4 4 4-4 4"/>',
  crossroads: '<path d="M9 2v7H2m20 0h-7V2M9 22v-7H2m20 0h-7v7"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/>',
  car: '<path d="m5 8 2-5h10l2 5m-16 9V9l2-1h14l2 1v8H3Zm2 0v3m14-3v3M3 12h18"/><path d="M6 15h2m8 0h2"/>',
  shield: '<path d="m12 2 9 4v6c0 5-9 10-9 10S3 17 3 12V6Z"/><path d="m8 12 3 3 5-6"/>',
  people: '<circle cx="9" cy="6" r="3"/><path d="M3 21v-4a6 6 0 0 1 12 0v4m3-17a3 3 0 0 1 0 6m0 4a5 5 0 0 1 4 5v2"/>',
  licence: '<rect x="2" y="4" width="20" height="16" rx="3"/><circle cx="8" cy="10" r="2"/><path d="M5 16c0-4 6-4 6 0m4-7h4m-4 4h4m-4 4h2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  circleCheck: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  flag: '<path d="M5 22V3m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  bookmark: '<path d="M6 3h12v19l-6-5-6 5Z"/>',
  chart: '<path d="M4 3v18h18M8 16v-4m5 4V9m5 7V5"/>',
  refresh: '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 6a8 8 0 0 1 14 6M4 12a8 8 0 0 0 14 6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  chevron: '<path d="m14 6-6 6 6 6"/>',
  spark: '<path d="m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/>'
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.book}</svg>`;
const escape = (value) => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const topics = [
  { id: 'signs', name: 'Panneaux et signalisation', icon: 'sign', color: 'gold', description: 'Reconnaître les bons repères.' },
  { id: 'priorities', name: 'Intersections et priorités', icon: 'crossroads', color: '', description: 'Savoir quand laisser passer.' },
  { id: 'manoeuvres', name: 'Manœuvres et stationnement', icon: 'car', color: 'blue', description: 'Les bons gestes, au bon moment.' },
  { id: 'safety', name: 'Conduite et sécurité', icon: 'shield', color: '', description: 'Anticiper et garder le contrôle.' },
  { id: 'sharing', name: 'Partager la route', icon: 'people', color: 'blue', description: 'Une place pour chaque usager.' },
  { id: 'licence', name: 'Permis et responsabilités', icon: 'licence', color: 'gold', description: 'Comprendre les règles du permis.' }
];
const topic = id => topics.find(t => t.id === id);
let questions = [], state = emptyState(), selected = null, completedSession = null;
const modeLabel = mode => ({ exam: 'Examen blanc', practice: 'Entraînement', mistakes: 'Révision des erreurs', bookmarks: 'Questions enregistrées' }[mode] || 'Entraînement');
const mistakes = () => questions.filter(q => state.outcomes[q.id] && !state.outcomes[q.id].correct);
function save() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { document.querySelector('#storage-notice').hidden = false; }
}
function go(route) {
  if (location.hash === `#${route}`) render();
  else location.hash = route;
}
function pageTop(label, title, description = '', back = true) {
  return `<div class="page-top">${back ? `<a class="back-link" href="#home">${icon('chevron')}Accueil</a><br>` : ''}<span class="eyebrow">${label}</span><h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</div>`;
}
function topicCard(t) {
  const items = questions.filter(q => q.topic === t.id), count = items.filter(q => state.outcomes[q.id]?.correct).length;
  return `<a href="#topic/${t.id}" class="topic-card"><span class="icon-wrap ${t.color}">${icon(t.icon)}</span><div style="flex:1"><h3>${t.name}</h3><p>${items.length} questions${count ? ` · ${count} réussies` : ''}</p><div class="topic-meter"><span style="width:${100 * count / items.length}%"></span></div></div></a>`;
}
function home() {
  const resume = state.session;
  return `${resume ? `<div class="resume-banner"><div><strong>On reprend là où vous en étiez ?</strong><p>${modeLabel(resume.mode)} · Question ${resume.index + 1} sur ${resume.ids.length}</p></div><a class="button lime" href="#quiz">Reprendre ma session</a></div>` : ''}
  <section class="hero" aria-labelledby="hero-title"><div class="hero-copy"><span class="pill"><span class="dot"></span>LE PERMIS ALBERTA, EN FRANÇAIS</span><h1 id="hero-title">Prenez la route.<br>Avec <em>confiance.</em></h1><p>Un panneau, une règle, un déclic à la fois. Préparez votre permis de classe 7 à votre rythme.</p><div class="hero-actions"><button class="button primary" data-action="daily">${icon('book')}${resume ? 'Reprendre ma session' : 'Commencer à pratiquer'}</button><a class="button ghost" href="#topics">Explorer les thèmes</a></div><div class="hero-fine">${icon('circleCheck')}Gratuit · Sans compte · À votre rythme</div></div><div class="hero-visual"><img src="assets/hero-road.svg" alt="Une petite voiture parcourt une route sinueuse au pied des montagnes de l’Alberta." width="620" height="500"><div class="floating-note"><span class="icon-wrap">${icon('check')}</span><div><strong>Votre prochaine étape commence ici.</strong><span>Quelques minutes pour progresser.</span></div></div></div></section>
  <div class="facts-strip"><div class="fact">${icon('book')}<div><strong>111 questions</strong><span>Des réponses expliquées</span></div></div><div class="fact">${icon('sign')}<div><strong>24 panneaux</strong><span>Pour trouver vos repères</span></div></div><div class="fact">${icon('flag')}<div><strong>Un vrai entraînement</strong><span>Examen blanc de 30 questions</span></div></div></div>
  <section aria-labelledby="topics-title"><div class="section-heading"><div><span class="eyebrow">CHAQUE ÉTAPE COMPTE</span><h2 id="topics-title">À chacun son point de départ.</h2></div><a href="#progress" class="text-link">Voir mes progrès</a></div><div class="topic-grid">${topics.map(topicCard).join('')}</div></section>
  <div class="lower-grid"><section class="exam-callout"><span class="eyebrow">PRÊT À VOUS LANCER ?</span><h2>Le jour J,<br>sans surprise.</h2><p>30 questions, un objectif : au moins 25 bonnes réponses. Entraînez-vous au format de l’examen.</p><a class="button primary" href="#exam">Essayer un examen blanc</a><div class="decorative-sign" aria-hidden="true"><span>OBJECTIF</span>25/30</div></section><section class="small-card"><div class="card-kicker">${icon('refresh')}<span class="eyebrow">L’ERREUR FAIT APPRENDRE</span></div><h3>${mistakes().length ? `${mistakes().length} question${mistakes().length > 1 ? 's' : ''} à revoir` : 'Un doute ? Revenez-y.'}</h3><p>Retrouvez vos erreurs et les questions que vous avez enregistrées. Les progrès se construisent aussi comme ça.</p><a href="#mistakes" class="text-link">Revoir mes erreurs</a><br><a href="#bookmarks" class="text-link">Mes questions enregistrées</a></section></div>`;
}
function topicPage(id) {
  const t = topic(id);
  if (!t) return notFound();
  const items = questions.filter(q => q.topic === id), done = items.filter(q => state.outcomes[q.id]?.correct).length;
  return `${pageTop('APPRENDRE PAR THÈME', t.name, t.description)}<div class="page-layout"><section class="panel"><span class="icon-wrap ${t.color}">${icon(t.icon)}</span><h2 style="margin-top:24px">Les règles deviennent des réflexes.</h2><p>${items.length} questions pour travailler ce thème. Après chaque réponse, prenez le temps de comprendre la règle et de consulter sa source.</p><ul class="feature-list"><li>${icon('check')}Des réponses expliquées, sans pression.</li><li>${icon('bookmark')}Enregistrez les questions auxquelles revenir.</li><li>${icon('chart')}${done} question${done > 1 ? 's' : ''} réussie${done > 1 ? 's' : ''} sur ${items.length}.</li></ul><button class="button primary" data-action="topic" data-topic="${t.id}">Pratiquer ce thème</button>${t.id === 'signs' ? '<a class="button secondary" style="margin-left:8px" href="#signs">Explorer les panneaux</a>' : ''}</section><aside class="small-card"><div class="card-kicker">${icon('spark')}</div><h3>Comprendre avant de mémoriser.</h3><p>Une bonne réponse, c’est bien. Savoir pourquoi elle est juste, c’est encore mieux. Lisez les explications, même quand vous avez trouvé.</p><div class="tip">Votre progression est conservée sur ce navigateur.</div></aside></div>`;
}
function examPage() {
  return `${pageTop('LE JOUR J SE PRÉPARE', 'Un essai. Zéro pression.', 'Faites le point avec un examen blanc au format du test théorique de l’Alberta.')}<div class="page-layout"><section class="panel"><h2>Comment ça se passe ?</h2><ul class="feature-list"><li>${icon('book')}30 questions tirées au hasard, avec une seule bonne réponse par question.</li><li>${icon('flag')}Au moins 25 bonnes réponses pour réussir cet entraînement.</li><li>${icon('clock')}Avancez à votre rythme. Aucun chronomètre ajouté.</li><li>${icon('refresh')}Modifiez vos réponses et revenez sur les questions laissées de côté.</li><li>${icon('circleCheck')}Les corrections et les explications apparaissent à la fin.</li></ul><button class="button primary" data-action="exam">Commencer l’examen blanc</button><p class="tip">Ce sont des questions d’entraînement indépendantes. Elles ne constituent pas la banque officielle de l’examen.</p></section><aside class="panel exam-side"><span class="eyebrow">VOTRE OBJECTIF</span><div class="exam-number">25<span style="font-size:2rem">/30</span></div><p class="muted">Un résultat utile pour orienter vos révisions, sans garantie de réussite à l’examen officiel.</p><a class="text-link" href="https://www.alberta.ca/fr/drivers-knowledge-test" target="_blank" rel="noopener">Le format officiel de l’examen</a></aside></div>`;
}
function empty(title, description, name = 'book') {
  return `<div class="empty-state"><span class="icon-wrap">${icon(name)}</span><h2>${title}</h2><p>${description}</p><button class="button primary" data-action="daily">Commencer à pratiquer</button></div>`;
}
function collection(kind) {
  const isMistakes = kind === 'mistakes', items = isMistakes ? mistakes() : questions.filter(q => state.bookmarks.includes(q.id));
  const title = isMistakes ? 'Chaque erreur est une piste.' : 'Gardez vos repères.';
  return `${pageTop(isMistakes ? 'REVOIR MES ERREURS' : 'QUESTIONS ENREGISTRÉES', title, isMistakes ? 'Retrouvez les questions à retravailler. Une réponse juste en entraînement les retire de cette liste.' : 'Les questions marquées pendant vos sessions se retrouvent ici.')}${items.length ? `<section class="panel"><h2>${items.length} question${items.length > 1 ? 's' : ''} à reprendre</h2><p>Une session ciblée, avec une explication après chaque réponse.</p><button class="button primary" data-action="${kind}">Commencer la révision</button></section><div class="topic-grid" style="margin-top:24px">${topics.filter(t => items.some(q => q.topic === t.id)).map(t => `<div class="small-card"><h3>${t.name}</h3><p>${items.filter(q => q.topic === t.id).length} question(s)</p></div>`).join('')}</div>` : empty(isMistakes ? 'Une page blanche pour commencer.' : 'Vos questions vous attendront ici.', isMistakes ? 'Après votre première session, les réponses à retravailler apparaîtront ici. Prenez le temps d’apprendre.' : 'Pendant un entraînement, utilisez « Enregistrer » pour garder une question à portée de main.', isMistakes ? 'refresh' : 'bookmark')}`;
}
function progressPage() {
  const attempted = Object.keys(state.outcomes).length, successful = questions.filter(q => state.outcomes[q.id]?.correct).length;
  return `${pageTop('MES PROGRÈS', 'Petit à petit, ça devient clair.', 'Vos résultats restent sur ce navigateur. Une question réussie indique votre dernière réponse, pas une maîtrise définitive.')}<div class="stats-grid"><div class="stat-card"><div class="stat-value">${attempted}<span style="font-size:1rem;color:var(--muted)"> / 111</span></div><p>Questions travaillées</p></div><div class="stat-card"><div class="stat-value">${successful}</div><p>Dernières réponses justes</p></div><div class="stat-card"><div class="stat-value">${state.history.filter(h => h.mode === 'exam').length}</div><p>Examens blancs terminés</p></div></div><div class="page-layout"><section class="panel"><h2>Vos repères, thème par thème.</h2><div class="progress-topics">${topics.map(t => { const qs = questions.filter(q => q.topic === t.id), count = qs.filter(q => state.outcomes[q.id]?.correct).length; return `<div class="progress-row"><div><a href="#topic/${t.id}">${t.name}</a><span>${count}/${qs.length}</span></div><div class="topic-meter"><span style="width:${100 * count / qs.length}%"></span></div></div>`; }).join('')}</div><a class="button secondary" href="#mistakes">Revoir mes erreurs (${mistakes().length})</a></section><section class="panel"><h2>Vos dernières sessions</h2>${state.history.length ? `<ul class="history-list">${state.history.slice(0, 6).map(h => `<li><div><strong>${modeLabel(h.mode)}</strong><span>${new Intl.DateTimeFormat('fr-CA', { month: 'short', day: 'numeric' }).format(h.at)}</span></div><div class="history-score">${h.correct}/${h.total}</div></li>`).join('')}</ul>` : `<p>Votre première session est le point de départ. Retrouvez ensuite vos résultats ici.</p><button class="button primary" data-action="daily">Pratiquer 10 questions</button>`}</section></div>`;
}
function signsPage() {
  return `${pageTop('LES BONS REPÈRES', 'Les panneaux, un à un.', 'Observez le panneau, essayez de le reconnaître, puis découvrez sa signification.')}<div class="sign-grid">${questions.filter(q => q.image).map(q => `<article class="sign-card"><div class="sign-image"><img src="${q.image}" alt="Panneau à identifier" loading="lazy"></div><details><summary>Voir la signification</summary><p><strong>${escape(q.answers.find(a => a.correct).text)}</strong></p><p>${escape(q.explanation)}</p><a href="${q.source}" target="_blank" rel="noopener">${q.sourceLabel}</a></details></article>`).join('')}</div><button class="button primary" style="margin-top:25px" data-action="topic" data-topic="signs">Tester mes connaissances</button>`;
}
function resourcesPage() {
  return `${pageTop('SOURCES ET CRÉDITS', 'De bons repères, des sources claires.', 'Un projet indépendant pour apprendre les règles de conduite de l’Alberta en français.')}<div class="resource-stack"><section class="panel"><h2>Les références</h2><p>Les explications s’appuient sur le Guide du conducteur de l’Alberta, édition 2026. Chaque question propose sa référence après la correction. Les pages gouvernementales actuelles complètent le guide pour les règles susceptibles d’évoluer.</p><ul><li><a href="https://www.alberta.ca/driver-guides-overview-and-pdf-versions" target="_blank" rel="noopener">Guides officiels en anglais et en français</a></li><li><a href="https://www.alberta.ca/fr/drivers-knowledge-test" target="_blank" rel="noopener">Examen théorique : format et langues disponibles</a></li><li><a href="https://www.alberta.ca/automobile-collisions-insurance" target="_blank" rel="noopener">Signalement des collisions : seuil 2026</a></li><li><a href="https://github.com/samuelguebo/samuelguebo.github.io/blob/master/docs/content-review.md" target="_blank" rel="noopener">Notes de révision du contenu</a></li></ul><p>Vérification éditoriale : 28 novembre 2026. Respectez toujours les panneaux locaux et consultez les règles officielles à jour. Ce site n’est ni affilié au gouvernement ni une reproduction de sa banque d’examen.</p></section><section class="panel"><h2>Un projet qui se construit à plusieurs.</h2><p>La banque de départ et ses 24 images de panneaux proviennent du <a href="https://miracledaniel81.github.io/drivers-test/" target="_blank" rel="noopener">projet de Miracle Daniel</a>. En route en conserve les 111 entrées, avec une organisation par thèmes, des explications originales et des corrections documentées.</p><p>Refonte et publication sur le GitHub de <a href="https://github.com/samuelguebo/samuelguebo.github.io" target="_blank" rel="noopener">Samuel Guebo</a>. Illustrations de la route et schémas pédagogiques créés pour ce projet. Typographie Manrope, sous licence SIL Open Font License.</p><a href="https://github.com/samuelguebo/samuelguebo.github.io/issues/new" class="text-link" target="_blank" rel="noopener">Signaler une erreur sur GitHub</a></section><section class="panel"><h2>Votre progression vous appartient.</h2><p>Aucun compte, aucune publicité et aucun outil d’analyse ajouté. Vos réponses, questions enregistrées et sessions sont sauvegardées localement dans ce navigateur. Elles ne sont pas synchronisées entre appareils et peuvent disparaître si vous effacez les données du site. L’hébergement GitHub Pages reste soumis à la politique de confidentialité de GitHub.</p></section></div>`;
}
function quiz() {
  const s = state.session;
  if (!s) return `${pageTop('À VOUS DE JOUER', 'Choisissez votre prochaine étape.')}${empty('Prêt pour quelques questions ?', 'Commencez une session ou choisissez un thème depuis l’accueil.')}`;
  const q = questions.find(q => q.id === s.ids[s.index]);
  const answered = Number.isInteger(s.answers[q.id]), exam = s.mode === 'exam', locked = answered && !exam;
  selected = answered ? s.answers[q.id] : null;
  const correct = q.answers.findIndex(a => a.correct), isRight = answered && q.answers[selected].correct;
  const bookmarked = state.bookmarks.includes(q.id), answeredCount = scoreSession(s, questions).answered;
  return `<div class="session-shell"><div class="quiz-topline"><a href="#home">${icon('chevron').replace('<svg ', '<svg style="display:inline-block;vertical-align:middle" ')}Pause et accueil</a><span>${modeLabel(s.mode)} · ${s.index + 1} / ${s.ids.length}</span></div><div class="quiz-progress" role="progressbar" aria-label="Questions répondues" aria-valuemin="0" aria-valuemax="${s.ids.length}" aria-valuenow="${answeredCount}"><span style="width:${answeredCount / s.ids.length * 100}%"></span></div><section class="quiz-card"><div class="quiz-meta"><span class="eyebrow">${topic(q.topic).name}</span><button class="icon-button" data-action="bookmark" aria-pressed="${bookmarked}" aria-label="${bookmarked ? 'Retirer des questions enregistrées' : 'Enregistrer cette question'}">${icon('bookmark')}${bookmarked ? 'Enregistrée' : 'Enregistrer'}</button></div><h1 class="question-title" id="question-title">${escape(q.question)}</h1>${q.image ? `<div class="question-image"><img src="${q.image}" alt="Panneau à identifier pour cette question" width="150" height="150"></div>` : ''}<fieldset class="answers" aria-labelledby="question-title"><legend class="visually-hidden">Choisissez une réponse</legend>${s.orders[q.id].map((answerIndex, displayIndex) => { const a = q.answers[answerIndex], showCorrect = locked && a.correct, showWrong = locked && selected === answerIndex && !a.correct; return `<label class="answer ${locked ? 'locked' : ''} ${showCorrect ? 'correct' : ''} ${showWrong ? 'wrong' : ''}"><input type="radio" name="answer" value="${answerIndex}" ${selected === answerIndex ? 'checked' : ''} ${locked ? 'disabled' : ''}><span class="answer-letter">${'ABCD'[displayIndex]}</span><span>${escape(a.text)}</span>${showCorrect ? `<span class="answer-state">${icon('check')}Bonne réponse</span>` : showWrong ? `<span class="answer-state wrong-state">${icon('x')}Votre réponse</span>` : ''}</label>`; }).join('')}</fieldset>${locked ? `<section class="feedback ${isRight ? '' : 'incorrect'}" role="status"><h2>${icon(isRight ? 'circleCheck' : 'book')}${isRight ? 'Bien vu !' : 'Une occasion de comprendre.'}</h2>${!isRight ? `<p class="correct-answer">La bonne réponse : ${escape(q.answers[correct].text)}</p>` : ''}<p>${escape(q.explanation)}</p>${diagram(q)}<a href="${q.source}" target="_blank" rel="noopener">${q.sourceLabel}</a></section>` : ''}<div class="quiz-actions"><div><button class="quiet-button" data-action="previous" ${s.index === 0 ? 'disabled' : ''}>Précédent</button>${!locked ? `<button class="quiet-button" data-action="skip">${exam ? 'Plus tard' : 'Passer'}</button>` : ''}</div><button class="button primary" data-action="${locked ? 'next' : 'answer'}" ${!locked && selected === null ? 'disabled' : ''}>${locked ? (s.index === s.ids.length - 1 ? 'Voir mes résultats' : 'Continuer') : exam ? (s.index === s.ids.length - 1 ? 'Valider et terminer' : 'Valider et continuer') : 'Vérifier ma réponse'}</button></div></section><p class="quiz-caption">${exam ? `${answeredCount} réponse${answeredCount > 1 ? 's' : ''} enregistrée${answeredCount > 1 ? 's' : ''} · Les explications vous attendent à la fin.` : 'Comprendre la règle, c’est déjà avancer.'}</p>${exam ? `<details class="question-index"><summary>Revenir sur une question · ${s.ids.length - answeredCount} sans réponse</summary><div class="question-buttons">${s.ids.map((id, index) => `<button class="${Number.isInteger(s.answers[id]) ? 'answered' : ''} ${s.index === index ? 'current' : ''}" data-action="jump" data-index="${index}" aria-label="Question ${index + 1}, ${Number.isInteger(s.answers[id]) ? 'répondue' : 'sans réponse'}" ${s.index === index ? 'aria-current="step"' : ''}>${index + 1}</button>`).join('')}</div></details>` : ''}</div>`;
}
function diagram(q) {
  const descriptions = { 'blind-spot': 'Vue de dessus : les angles morts se trouvent de chaque côté, derrière le conducteur. Vérifiez-les par-dessus l’épaule.', 'following-distance': 'Gardez un intervalle d’au moins deux secondes avec le véhicule qui précède et augmentez-le si les conditions sont mauvaises.', 'hill-parking': 'Stationnement du côté droit avec une bordure : en montée, roues vers la gauche ; en descente, roues vers la droite.' };
  return q.diagram ? `<img class="teaching-diagram" src="assets/${q.diagram}.svg" alt="${descriptions[q.diagram]}" width="620" height="${q.diagram === 'hill-parking' ? 310 : 290}">` : '';
}
function results() {
  const h = state.history[0];
  if (!h) return `${pageTop('VOS RÉSULTATS', 'Chaque trajet a un début.')}${empty('Votre première session vous attend.', 'Vos résultats apparaîtront ici à la fin d’un entraînement.')}`;
  const exam = h.mode === 'exam';
  const errors = completedSession ? completedSession.ids.map(id => questions.find(q => q.id === id)).filter(q => !q.answers[completedSession.answers[q.id]]?.correct) : [];
  const title = exam ? (h.passed ? 'Objectif atteint. Bien joué !' : 'Vous savez quoi retravailler.') : h.correct === h.total ? 'Un beau parcours !' : 'Vous avez fait un pas de plus.';
  return `<div style="padding-top:35px"><section class="result-panel"><span class="eyebrow">${modeLabel(h.mode)} TERMINÉ</span><h1>${title}</h1><div class="result-score">${h.correct}<span> / ${h.total}</span></div><p>${exam ? (h.passed ? 'Vous avez atteint le seuil de 25 bonnes réponses pour cet examen blanc. Continuez à varier vos révisions.' : 'L’objectif est de 25 bonnes réponses sur 30. Les explications ci-dessous vous aideront à préparer la prochaine tentative.') : 'Prenez le temps de revenir sur les points qui vous ont fait hésiter. Chaque explication est un repère de plus.'}</p>${h.skipped ? `<p>${h.skipped} question${h.skipped > 1 ? 's' : ''} sans réponse, comptée${h.skipped > 1 ? 's' : ''} parmi les questions à revoir.</p>` : ''}<div class="hero-actions"><a class="button primary" href="#mistakes">Revoir mes erreurs (${mistakes().length})</a><a class="button secondary" href="#home">Retour à l’accueil</a></div></section>${errors.length ? `<section class="result-list"><h2>Les déclics à emporter.</h2>${errors.map(q => reviewItem(q, completedSession.answers[q.id])).join('')}</section>` : `<div class="result-list"><p style="text-align:center">${completedSession ? 'Toutes vos réponses sont justes. Explorez un autre thème pour continuer.' : 'Retrouvez les points à retravailler dans « Revoir mes erreurs ».'}</p></div>`}${completedSession ? `<details class="result-list" style="margin-top:25px"><summary style="cursor:pointer;font-weight:700">Toutes les réponses de cette session</summary><div style="margin-top:20px">${completedSession.ids.map(id => { const q = questions.find(q => q.id === id); return reviewItem(q, completedSession.answers[id]); }).join('')}</div></details>` : ''}</div>`;
}
function reviewItem(q, answer) {
  return `<article class="review-item"><span class="eyebrow">${topic(q.topic).name}</span><h3 style="margin-top:10px">${escape(q.question)}</h3>${q.image ? `<img class="sign-thumb" src="${q.image}" alt="Panneau de la question">` : ''}<p class="${q.answers[answer]?.correct ? 'correct-answer' : 'your-answer'}">Votre réponse : ${escape(q.answers[answer]?.text || 'Question laissée de côté')}</p>${q.answers[answer]?.correct ? '' : `<p class="correct-answer">Bonne réponse : ${escape(q.answers.find(a => a.correct).text)}</p>`}<p>${escape(q.explanation)}</p>${diagram(q)}<a href="${q.source}" target="_blank" rel="noopener">${q.sourceLabel}</a></article>`;
}
function notFound() { return `${pageTop('EN ROUTE', 'Retrouvons le bon chemin.')}<a class="button primary" href="#home">Retour à l’accueil</a>`; }
function render({ focus = true } = {}) {
  const [route = 'home', param] = (location.hash.slice(1) || 'home').split('/');
  const pages = { home, topics: () => `${pageTop('APPRENDRE', 'Choisissez votre prochain déclic.', 'Six thèmes pour avancer à votre rythme.')}<div class="topic-grid">${topics.map(topicCard).join('')}</div><div class="hero-actions"><a class="button secondary" href="#signs">Explorer les 24 panneaux</a></div>`, topic: () => topicPage(param), exam: examPage, progress: progressPage, mistakes: () => collection('mistakes'), bookmarks: () => collection('bookmarks'), signs: signsPage, resources: resourcesPage, quiz, results };
  main.innerHTML = (pages[route] || notFound)();
  document.querySelectorAll('[data-nav]').forEach(a => { const active = a.dataset.nav === (route === 'exam' || (route === 'quiz' && state.session?.mode === 'exam') ? 'exam' : ['progress', 'mistakes', 'bookmarks', 'results'].includes(route) ? 'progress' : 'home'); a.classList.toggle('active', active); if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  document.title = `${route === 'quiz' && state.session ? `Question ${state.session.index + 1} · ` : ''}En route — Le permis Alberta, en français`;
  if (focus) { main.focus({ preventScroll: true }); window.scrollTo({ top: 0, behavior: 'instant' }); }
}

let dialogAction = null;
function confirmAction(title, description, confirmLabel, callback, cancelLabel = 'Revenir') {
  const dialog = document.querySelector('dialog');
  dialog.querySelector('.eyebrow').textContent = 'VOTRE SESSION';
  document.querySelector('#dialog-title').textContent = title;
  document.querySelector('#dialog-description').textContent = description;
  document.querySelector('#confirm-finish').textContent = confirmLabel;
  document.querySelector('#cancel-finish').textContent = cancelLabel;
  dialogAction = callback;
  dialog.showModal();
  document.querySelector('#cancel-finish').focus();
}
document.querySelector('#cancel-finish').addEventListener('click', () => { document.querySelector('dialog').close(); dialogAction = null; render({ focus: false }); });
document.querySelector('dialog').addEventListener('cancel', () => { dialogAction = null; render({ focus: false }); });
document.querySelector('#confirm-finish').addEventListener('click', () => { const action = dialogAction; dialogAction = null; document.querySelector('dialog').close(); action?.(); });
function start(options) {
  const run = () => { state.session = makeSession(questions, { ...options, outcomes: state.outcomes }); save(); go('quiz'); };
  if (state.session) confirmAction('Commencer une nouvelle session ?', 'Une session est déjà en cours. La nouvelle la remplacera. Vos réponses d’entraînement déjà vérifiées restent dans vos progrès.', 'Nouvelle session', run, 'Garder ma session');
  else run();
}
function finish() {
  const complete = () => { completedSession = structuredClone(state.session); state = finishSession(state, questions); save(); go('results'); };
  const result = scoreSession(state.session, questions);
  if (state.session.mode === 'exam' && result.skipped) confirmAction('Il reste des questions sans réponse.', `${result.skipped} question(s) seront comptées comme incorrectes si vous terminez maintenant. Vous pouvez encore y revenir.`, 'Terminer l’examen', complete, 'Continuer l’examen');
  else complete();
}
function moveNext() {
  const s = state.session;
  if (s.index < s.ids.length - 1) { s.index++; save(); render(); }
  else finish();
}
main.addEventListener('change', event => {
  if (event.target.matches('input[name="answer"]')) {
    selected = Number(event.target.value);
    main.querySelector('[data-action="answer"]').disabled = false;
  }
});
main.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = button.dataset.action;
  if (action === 'daily') { if (state.session) go('quiz'); else start({ mode: 'practice' }); }
  else if (action === 'topic') start({ mode: 'practice', topic: button.dataset.topic });
  else if (action === 'exam') start({ mode: 'exam' });
  else if (action === 'mistakes') start({ mode: 'mistakes', ids: mistakes().map(q => q.id) });
  else if (action === 'bookmarks') start({ mode: 'bookmarks', ids: state.bookmarks });
  else if (state.session) {
    const s = state.session, q = questions.find(q => q.id === s.ids[s.index]);
    if (action === 'bookmark') {
      state.bookmarks = state.bookmarks.includes(q.id) ? state.bookmarks.filter(id => id !== q.id) : [...state.bookmarks, q.id];
      save();
      const saved = state.bookmarks.includes(q.id);
      button.setAttribute('aria-pressed', String(saved));
      button.setAttribute('aria-label', saved ? 'Retirer des questions enregistrées' : 'Enregistrer cette question');
      button.innerHTML = `${icon('bookmark')}${saved ? 'Enregistrée' : 'Enregistrer'}`;
    } else if (action === 'answer' && Number.isInteger(selected)) {
      if (s.mode !== 'exam' && Number.isInteger(s.answers[q.id])) return;
      s.answers[q.id] = selected;
      if (s.mode !== 'exam') state = recordPractice(state, q, selected);
      save();
      if (s.mode === 'exam') moveNext();
      else { render({ focus: false }); const feedback = main.querySelector('.feedback'); feedback.tabIndex = -1; feedback.focus({ preventScroll: true }); feedback.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); }
    } else if (action === 'next' || action === 'skip') moveNext();
    else if (action === 'previous' && s.index > 0) { s.index--; save(); render(); }
    else if (action === 'jump') { s.index = Number(button.dataset.index); save(); render(); }
  }
});
window.addEventListener('hashchange', () => render());
async function init() {
  try {
    const response = await fetch(new URL('questions.json', import.meta.url));
    if (!response.ok) throw new Error('Chargement indisponible');
    questions = await response.json();
    try { state = readState(localStorage.getItem(STORAGE_KEY), questions); }
    catch { document.querySelector('#storage-notice').hidden = false; }
    render({ focus: false });
  } catch {
    main.innerHTML = `${pageTop('UNE PETITE PAUSE', 'Les questions n’ont pas pu être chargées.', 'Vérifiez votre connexion, puis réessayez.')}<button class="button primary" id="retry">Réessayer</button>`;
    document.querySelector('#retry').addEventListener('click', init);
  }
}
init();
