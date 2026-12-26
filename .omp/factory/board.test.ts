import { expect, test } from 'bun:test';
import type { SessionEntry } from '@oh-my-pi/pi-coding-agent';
import { decision, dispatch, entryType, nextStep, restore, revise, settle, type Card } from './board';
import { claim, route, team } from './team';
import { serveDashboard } from './web';

const task: Card = { id: 1, stage: 'Backlog', request: 'Keep drafts private', priority: 'High', reports: {} };
const skills = [...Object.values(team).map(m => m.skill), 'learn-from-engineering-work'];
const lookup = (id: string) => ({ id, type: 'message', message: { role: 'assistant', content: [{type:'text',text:`Evidence ${id}`}] } } as SessionEntry);
function finish(card: Card, verdict = 'READY', plan = 'Backend, Frontend, DevOps') {
  const step = nextStep(card)!;
  const run = dispatch(card, step, lookup, skills);
  const job = run.job!;
  const agent = `factory-${job.role}`;
  claim(job, 'call', { tasks: [{agent}] });
  route(job, {agent, parentToolCallId:'call', itemIndex:0, invocationKind:'task'});
  const result = {agent, id:'worker', assignment:job.task, task:`Complete assignment thoroughly:\n\n${job.task}`, exitCode:0, output:`Findings\nASSIGN: ${plan}\nFACTORY: ${verdict}`};
  return settle(run, [
    { type:'message', message:{role:'user',content:run.prompt} },
    { type:'message', id:step, message:{role:'toolResult',toolName:'task',toolCallId:'call',details:{results:[result]}} },
    { type:'message', message:{role:'assistant',stopReason:'stop',content:[]} },
  ] as unknown as SessionEntry[]);
}
const spec = finish(finish(task));
const ready: Card = {...spec, stage:'Ready'};
test('operator gates and ordered specialists precede independent verification and Product delivery', () => {
  expect(decision(spec)).toBe('Ready');
  expect(nextStep(spec)).toBeUndefined();
  let card = ready;
  for (const stage of ['Architecture','Backend','Frontend','DevOps','Review','Security','Acceptance','Delivery'] as const) {
    expect(nextStep(card)).toBe(stage);
    expect(decision(card)).toBeUndefined();
    card = finish(card);
  }
  expect(decision(card)).toBe('Done');
  expect(nextStep({...card,stage:'Done'})).toBeUndefined();
  expect(decision({...card,reports:{...card.reports,Security:undefined}})).toBeUndefined();
});
test('QA returns findings to Lead, not the author verdict to QA; changes invalidate approvals', () => {
  const build = finish(finish(ready,'READY','Backend'));
  const qa = finish(finish(build));
  expect(dispatch(qa,'Acceptance',lookup,skills).job?.task).not.toContain('Evidence Backend');
  expect(decision(finish(qa,'BLOCKED'))).toBeUndefined();
  const correction = finish(qa,'CHANGES');
  expect(nextStep(correction)).toBe('Architecture');
  expect(dispatch(correction,'Architecture',lookup,skills).job?.task).toContain('Evidence Acceptance');
  expect(revise(qa,'Fix it').reports.Security).toBeUndefined();
  expect(nextStep(finish(finish(correction,'READY','Backend')))).toBe('Review');
});
test('invalid staffing or missing skills cannot launch a developer', () => {
  for (const plan of ['','Backend, Backend','Admin','DevOps']) expect(finish({...ready,staffing:['Backend']},'READY',plan).problem).toBeTruthy();
  expect(() => dispatch(task,'Intake',lookup,[])).toThrow('Missing skill');
});
test('wrong, duplicate and missing worker calls cannot produce evidence', () => {
  const run = dispatch(task,'Intake',lookup,skills);
  expect(claim(run.job!,'other',{agent:'factory-backend'}).block).toBe(true);
  claim(run.job!,'valid',{agent:'factory-manager'});
  expect(claim(run.job!,'again',{agent:'factory-manager'}).block).toBe(true);
  expect(settle(run,[lookup('old')]).problem).toBeTruthy();
  const restored = restore([{type:'custom',customType:entryType,data:run.card} as SessionEntry]);
  expect(restored.cards.get(1)?.problem).toContain('Interrupted');
  expect(restored.cards.get(1)?.pending).toBeUndefined();
});
test('dashboard rejects anonymous reads and cross-origin writes', async () => {
  let calls = 0;
  const server = serveDashboard({ state:()=>({}), history:()=>[], apply:async()=>{calls++;} });
  try {
    const url = new URL(server.url);
    expect((await fetch(url.origin+'/api/state')).status).toBe(401);
    for (const origin of ['https://other.invalid',url.origin]) {
      const response = await fetch(url.origin+'/api/action',{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+url.hash.slice(1),'Content-Type':'application/json'},body:JSON.stringify({action:'run',revision:1})});
      expect(response.status).toBe(origin===url.origin?200:403);
    }
    expect(calls).toBe(1);
  } finally { server.stop(); }
});
