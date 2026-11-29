import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validatePack, joinPack} from '../content.js';
import {emptyState, makeSession, readState, scoreSession, finishSession} from '../engine.js';

function fixture() {
  const q = {id:'example/q001',legacyId:1,classes:['7'],topic:'safety',difficulty:1,concept:'example-rule',optionIds:['a','b','c','d'],correctOptionId:'a',references:[{url:'https://www.alberta.ca/drivers-road-test',label:{fr:'Source',en:'Source'},section:'Preparation',accessedAt:'2026-11-29'}],review:{status:'reviewed',reviewedAt:'2026-11-29',method:'Source and bilingual review'}};
  const pack = {schemaVersion:1,packId:'example',questions:[q]};
  const text = {question:'Question?',options:{a:'First',b:'Second',c:'Third',d:'Fourth'},explanation:'Because the referenced rule applies.'};
  const locales = {fr:{locale:'fr',packId:'example',questions:{[q.id]:structuredClone(text)}},en:{locale:'en',packId:'example',questions:{[q.id]:structuredClone(text)}}};
  return {q,pack,locales};
}
test('draft questions never enter public sessions; both locales use the same answer identity', () => {
  const {q,pack,locales} = fixture();
  locales.fr.questions[q.id].options.a = 'Premier';
  const fr = joinPack(pack,locales,{language:'fr'}), en = joinPack(pack,locales,{language:'en'});
  assert.equal(fr[0].answers[0].text,'Premier');
  assert.equal(en[0].answers[0].text,'First');
  assert.equal(fr[0].answers.find(a=>a.correct).id,en[0].answers.find(a=>a.correct).id);
  q.review.status = 'draft'; assert.equal(joinPack(pack,locales).length,0);
});
test('invalid answer identities, incomplete translations, unsafe media and unofficial sources fail publication', () => {
  for (const mutate of [
    f=>{f.q.correctOptionId='missing';},
    f=>{delete f.locales.en.questions[f.q.id].options.b;},
    f=>{f.q.image='assets/../../secret';},
    f=>{f.q.references[0].url='https://alberta.ca.example.com/guide';},
    f=>{f.q.references[0].url='javascript:alert(1)';}
  ]) {const f=fixture();mutate(f);assert.throws(()=>validatePack(f.pack,f.locales));}
});
test('migration retains old numeric bookmarks, outcomes and active answer-zero sessions', () => {
  const f=fixture(), current=joinPack(f.pack,f.locales);
  const old=[{...current[0],id:1}];
  const state=emptyState(); state.outcomes={1:{correct:true,answer:0}};state.bookmarks=[1];
  state.session=makeSession(old,{ids:[1]}); state.session.answers[1]=0;
  const restored=readState(JSON.stringify(state),current);
  assert.deepEqual(restored.bookmarks,['example/q001']);
  assert.equal(restored.outcomes['example/q001'].correct,true);
  assert.equal(restored.session.answers['example/q001'],0);
  assert.equal(scoreSession(restored.session,current).correct,1);
});
test('reordering canonical options preserves resumed answers and display order using stable option IDs', () => {
  const f=fixture(), original=joinPack(f.pack,f.locales);
  const state=emptyState(); state.session=makeSession(original);state.session.answers[f.q.id]=0;
  const oldOrder=state.session.orders[f.q.id].map(i=>original[0].answers[i].id);
  f.q.optionIds=['d','c','b','a'];const updated=joinPack(f.pack,f.locales);
  const restored=readState(JSON.stringify(state),updated);
  assert.equal(restored.session.answers[f.q.id],3);
  assert.equal(scoreSession(restored.session,updated).correct,1);
  assert.deepEqual(restored.session.orders[f.q.id].map(i=>updated[0].answers[i].id),oldOrder);
});
test('class filters and class5 scoring never claim an official mock-test pass', () => {
  const f=fixture(); f.q.classes=['5'];const bank=joinPack(f.pack,f.locales);
  assert.equal(makeSession(bank,{licenceClass:'7'}),null);
  assert.throws(()=>makeSession(bank,{mode:'exam',licenceClass:'5'}));
  const state=emptyState();state.session=makeSession(bank,{licenceClass:'5',language:'en'});state.session.answers[f.q.id]=0;
  const done=finishSession(state,bank), restored=readState(JSON.stringify(done),bank);
  assert.equal(restored.history[0].passed,false);
  assert.equal(restored.history[0].licenceClass,'5');
  assert.equal(restored.history[0].session.answers[f.q.id],0);
});

test('published packs preserve the entire legacy bank and its answer keys in both languages', () => {
  const read = path => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url),'utf8'));
  const legacy = read('questions.json');
  const pack = read('data/packs/class7-core/questions.json');
  const locales = {fr:read('data/packs/class7-core/locales/fr.json'),en:read('data/packs/class7-core/locales/en.json')};
  validatePack(pack,locales);
  assert.equal(pack.questions.length,111);
  const french=joinPack(pack,locales,{language:'fr'}), english=joinPack(pack,locales,{language:'en'});
  const byLegacy=new Map(french.map(q=>[q.legacyId,q]));
  for (const old of legacy) {
    const q=byLegacy.get(old.id);
    assert.ok(q,`legacy question ${old.id}`);
    assert.equal(q.question,old.question);
    assert.equal(q.explanation,old.explanation);
    assert.equal(q.image,old.image);
    assert.deepEqual(q.answers.map(({text,correct})=>({text,correct})),old.answers);
    const en=english.find(item=>item.id===q.id);
    assert.equal(en.answers.find(a=>a.correct).id,q.answers.find(a=>a.correct).id);
  }
  const state=emptyState();state.session=makeSession(legacy,{mode:'exam'});state.bookmarks=[1,111];state.session.answers[state.session.ids[0]]=0;
  // The released engine stored positional answers, without stable choice IDs.
  delete state.session.choiceIds;
  const migrated=readState(JSON.stringify(state),french);
  assert.equal(migrated.session.ids.length,30);
  assert.equal(Object.values(migrated.session.answers)[0],0);
  assert.deepEqual(migrated.bookmarks,[byLegacy.get(1).id,byLegacy.get(111).id]);
});
