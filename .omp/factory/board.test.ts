import { expect, test } from 'bun:test';
import type { SessionEntry, TaskToolDetails } from '@oh-my-pi/pi-coding-agent';
import {
  approvalTarget, assertCurrentCard, column, controls, decision, dispatch, entryType, modelEntryType, nextStep, record, restore, revise,
  setDisabledRoles, setMarketing, setStaffing, settle, staffingOptions, teamSummary, type Card,
} from './board';
import { reportEntryType, route, team, verifiedReport, workerResult, type Job } from './team';
import { serveDashboard } from './web';
import { assertWorkspace } from './workspace';

const task: Card = { id: 1, stage: 'Backlog', request: 'Keep drafts private', priority: 'High', reports: {} };
const skills = [...Object.values(team).flatMap(m => m.skill ?? []), team.manager.architectureSkill, 'learn-from-engineering-work'];
const lookup = (id: string) => ({ id, type: 'message', message: { role: 'assistant', content: [{type:'text',text:`Evidence ${id}`}] } } as SessionEntry);
function spawn(job: Job) {
  return {agent:`factory-${job.role}`, parentToolCallId:job.callId, itemIndex:0, invocationKind:'task'};
}
function nativeResult(job: Job, output: string) {
  const result = {agent:`factory-${job.role}`, id:job.name, assignment:job.task,
    task:`Complete assignment thoroughly:\n\n${job.task}`, exitCode:0, output};
  return {details:{results:[result]} as TaskToolDetails};
}
function evidenceEntry(job: Job, id: string, output: string) {
  return {type:'custom', id, customType:reportEntryType, data:verifiedReport(job, nativeResult(job, output))} as SessionEntry;
}
function finish(card: Card, verdict = 'READY', plan?: string) {
  const step = nextStep(card)!;
  const run = dispatch(card, step, lookup, skills);
  const job = run.job!;
  route(job, spawn(job));
  const selection = step === 'Intake' && plan !== '' ? `TEAM: ${plan ?? 'Backend'}` :
    step === 'Architecture' ? `ASSIGN: ${plan ?? 'Backend, Frontend, DevOps'}` : '';
  const id = card.reports[step] ? `${card.reports[step]}-retry` : step;
  return settle(run, evidenceEntry(job, id, `Findings\n${selection}\nFACTORY: ${verdict}`));
}
const proposed = finish(finish(task, 'READY', 'Backend, Frontend, DevOps, Marketing'));
const spec = finish(proposed);
const ready: Card = {...spec, stage:'Architecture'};
test('operator gates and ordered specialists precede independent verification and Product delivery', () => {
  expect(decision(spec)).toBe('Architecture');
  expect(nextStep(spec)).toBeUndefined();
  let card = ready;
  for (const stage of ['Architecture','Backend','Frontend','DevOps','Review','Security','Acceptance','Delivery','Launch'] as const) {
    expect(nextStep(card)).toBe(stage);
    expect(decision(card)).toBeUndefined();
    card = finish(card);
  }
  expect(decision(card)).toBe('Done');
  expect(nextStep({...card,stage:'Done'})).toBeUndefined();
  for (const step of ['Intake', 'Positioning', 'Security']) {
    expect(decision({...card,reports:{...card.reports,[step]:undefined}})).toBeUndefined();
  }
  expect(decision({...spec,reports:{...spec.reports,Intake:undefined}})).toBeUndefined();
});
test('only the last successful implementation moves to Verify, before Review starts', () => {
  const plan = finish(ready, 'READY', 'Backend, Frontend');
  const partial = finish(plan);
  const running = dispatch(partial, 'Frontend', lookup, skills).card;
  const blocked = finish(partial, 'BLOCKED');
  for (const card of [plan, partial, running, blocked]) {
    expect(column(card)).toBe(1);
    expect(controls(card).review).toBe(false);
  }
  const complete = finish(blocked);
  expect(column(complete)).toBe(2);
  expect(controls(complete)).toMatchObject({step:'Review', review:true, approval:undefined});
  expect(complete.reports.Review).toBeUndefined();
  expect(column(dispatch(complete, 'Review', lookup, skills).card)).toBe(2);
  expect(column(finish(complete, 'CHANGES'))).toBe(1);
  expect(column(finish(finish(ready, 'READY', 'DevOps')))).toBe(2);
});
test('approval starts Architecture without an idle snapshot and a restart never repeats the approval', () => {
  for (const scope of [spec, finish(finish(task))]) {
    const stage = approvalTarget(scope, lookup);
    if (stage !== 'Architecture') throw new Error('Expected scope approval');
    expect(() => dispatch(scope,stage,lookup,skills)).toThrow('not scheduled');
    const running = dispatch({...scope,stage},stage,lookup,skills).card;
    expect(controls(running)).toMatchObject({step:undefined,approval:undefined});
    expect(column(running)).toBe(1);
    const board = restore([scope,running].map(data => ({type:'custom',customType:entryType,data} as SessionEntry)));
    const paused = board.cards.get(scope.id)!;
    expect(paused.problem).toContain('Interrupted');
    expect(nextStep(paused)).toBe('Architecture');
    expect(() => approvalTarget(paused,lookup)).toThrow('not awaiting approval');
    record(board,dispatch(paused,'Architecture',lookup,skills).card);
    expect(board.history.get(scope.id)?.filter(e => e.label.startsWith('Operator approved')).map(e => e.label))
      .toEqual(['Operator approved → Architecture']);
  }
});

test('marketing prepares positioning before approval and drafts only from reviewed delivery', () => {
  expect(decision(proposed)).toBeUndefined();
  expect(dispatch(proposed,'Positioning',lookup,skills).job?.role).toBe('marketing');
  expect(nextStep(revise(spec,'Narrow the audience'))).toBe('Specification');
  let card = finish(ready,'READY','Backend');
  for (let i=0;i<5;i++) card = finish(card);
  expect(nextStep(card)).toBe('Launch');
  expect(decision(card)).toBeUndefined();
  const kit = dispatch(card,'Launch',lookup,skills).job!;
  expect(kit.role).toBe('marketing');
  for (const source of ['Positioning','Delivery','Acceptance']) expect(kit.task).toContain(`Evidence ${source}`);
  expect(kit.task).not.toContain('Evidence Security');
  expect(decision(finish(card,'BLOCKED'))).toBeUndefined();
});
test('without Marketing both decisions still stop the team and require the enabled reports', () => {
  const initial = setDisabledRoles(task, ['marketing', 'devops']);
  const intake = finish(initial, 'READY', 'Backend, Frontend');
  expect(decision(finish(intake, 'BLOCKED'))).toBeUndefined();
  const scope = finish(intake);
  expect(nextStep(scope)).toBeUndefined();
  expect(approvalTarget(scope, lookup)).toBe('Architecture');
  for (const step of ['Intake', 'Specification']) {
    expect(decision({...scope, reports:{...scope.reports, [step]:undefined}})).toBeUndefined();
    expect(() => approvalTarget(scope, id => id === step ? undefined : lookup(id))).toThrow(`${step} evidence unavailable`);
  }
  expect(() => dispatch(scope, 'Architecture', lookup, skills)).toThrow('not scheduled');
  expect(nextStep(revise(scope, 'Clarify scope'))).toBe('Specification');
  let card: Card = {...scope, stage:'Architecture'};
  for (const step of ['Architecture', 'Backend', 'Frontend', 'Review', 'Security', 'Acceptance', 'Delivery']) {
    expect(nextStep(card)).toBe(step);
    expect(decision(card)).toBeUndefined();
    if (step === 'Delivery') expect(decision(finish(card, 'BLOCKED'))).toBeUndefined();
    card = finish(card, 'READY', 'Backend, Frontend');
  }
  expect(nextStep(card)).toBeUndefined();
  expect(approvalTarget(card, lookup)).toBe('Done');
  expect(card.reports.Positioning).toBeUndefined();
  expect(card.reports.Launch).toBeUndefined();
  for (const step of ['Intake', 'Specification', 'Architecture', 'Backend', 'Frontend', 'Review', 'Security', 'Acceptance', 'Delivery']) {
    expect(decision({...card, reports:{...card.reports, [step]:undefined}})).toBeUndefined();
    expect(() => approvalTarget(card, id => id === step ? undefined : lookup(id))).toThrow(`${step} evidence unavailable`);
  }
});

test('the EM picks only Backend for internal work without operator exclusions, also on retries and corrections', () => {
  const intake = finish(task, 'READY', 'Backend');
  const scope = finish(intake);
  expect(controls(scope)).toMatchObject({approval:'Architecture', step:undefined, skill:true});
  expect(teamSummary(scope)).toContain('Marketing: skipped');
  expect(() => dispatch(scope, 'Positioning', lookup, skills)).toThrow('not scheduled');
  const approved: Card = {...scope, stage:'Architecture'};
  expect(dispatch(approved,'Architecture',lookup,skills).job?.task).toContain('specialists from: Backend.');
  const expanded = finish(approved, 'READY', 'Backend, Frontend');
  expect(expanded.problem).toContain('Frontend is outside');
  expect(nextStep(expanded)).toBe('Architecture');
  const assigned = finish(expanded, 'READY', 'Backend');
  expect(() => dispatch(assigned, 'Frontend', lookup, skills)).toThrow('not assigned');
  const rework = finish(finish(assigned), 'CHANGES');
  expect(finish(rework, 'READY', 'DevOps').problem).toContain('DevOps is outside');
  let delivery = finish(rework, 'READY', 'Backend');
  for (const step of ['Backend', 'Review', 'Security', 'Acceptance', 'Delivery']) {
    expect(nextStep(delivery)).toBe(step);
    delivery = finish(delivery);
  }
  expect(nextStep(delivery)).toBeUndefined();
  expect(() => dispatch(delivery, 'Launch', lookup, skills)).toThrow('not scheduled');
  expect(approvalTarget(delivery, lookup)).toBe('Done');
});

test('malformed, duplicate, missing and disallowed EM selections never authorize Product or an approval', () => {
  const limited = setDisabledRoles(task, ['marketing', 'frontend']);
  for (const team of ['', 'Marketing', 'Backend, Unknown', 'Security, Backend', 'Backend, Backend', 'Backend, Marketing',
    'Backend, Frontend', 'Backend\nTEAM: DevOps', 'Backend\nunrelated text']) {
    const bad = finish(limited, 'READY', team);
    expect(bad.problem).toBeTruthy();
    expect(nextStep(bad)).toBe('Intake');
    expect(() => dispatch(bad, 'Specification', lookup, skills)).toThrow('not scheduled');
    expect(decision(bad)).toBeUndefined();
    expect(nextStep(finish(bad, 'READY', 'Backend'))).toBe('Specification');
  }
  const blocked = finish(task,'BLOCKED','Backend, Marketing');
  expect(blocked.emTeam).toBeUndefined();
  expect(nextStep(blocked)).toBe('Intake');
});

test('operator overrides win over the recommendation, can be reset and never defeat an exclusion', () => {
  const scope = finish(finish(task, 'READY', 'Frontend'));
  const include = setMarketing(scope, 'include');
  expect(nextStep(include)).toBe('Positioning');
  expect(decision(setMarketing(include, ''))).toBe('Architecture');
  const active = dispatch(include, 'Positioning', lookup, skills).card;
  for (const card of [active,finish(include),ready,setDisabledRoles(task,['marketing'])]) {
    expect(() => setMarketing(card, 'skip')).toThrow('locked');
  }
  expect(() => setMarketing(task,'other')).toThrow('Invalid');
  expect(() => setDisabledRoles(setMarketing(task,'include'),['marketing'])).toThrow('override');
  const skip = setMarketing(proposed,'skip');
  expect(approvalTarget(skip,lookup)).toBe('Architecture');
  expect(nextStep(setMarketing(skip,''))).toBe('Positioning');
  expect(decision(revise(skip,'Clarify scope'))).toBeUndefined();
  const assigned: Card = {...setStaffing(scope,'Backend'),stage:'Architecture'};
  expect(finish(assigned,'READY','Frontend').problem).toBeTruthy();
  expect(nextStep(finish(assigned,'READY','Backend'))).toBe('Backend');
  expect(nextStep(finish(setStaffing(assigned,''),'READY','Frontend'))).toBe('Frontend');
  let delivery = finish({...finish(include),stage:'Architecture'},'READY','Frontend');
  for (let i=0;i<5;i++) delivery = finish(delivery);
  expect(nextStep(delivery)).toBe('Launch');
});

test('an older open specification goes to EM once and retains Product evidence through interruption and resume', () => {
  const legacy: Card = {...task, sessionId:'owned', stage:'Specification', reports:{Intake:'old-intake', Specification:'existing'}};
  const resume = (cards:Card[]) => restore(cards.map(data=>({type:'custom',customType:entryType,data} as SessionEntry)), 'owned');
  const current = resume([legacy]).cards.get(1)!;
  expect(controls(current)).toMatchObject({step:'Intake',approval:undefined});
  const run = dispatch(current,'Intake',lookup,skills);
  expect(run.job?.task).toContain('Evidence existing');
  const retry = resume([legacy,run.card]).cards.get(1)!;
  expect(nextStep(retry)).toBe('Intake');
  const invalid = finish(retry,'READY','Other');
  expect(invalid.problem).toBeTruthy();
  expect(decision(invalid)).toBeUndefined();
  const updated = finish(invalid,'READY','Frontend, Backend');
  const board = resume([legacy,run.card,invalid,updated]);
  const restored = board.cards.get(1)!;
  expect(restored.reports.Specification).toBe('existing');
  expect(approvalTarget(restored,lookup)).toBe('Architecture');
  expect(() => approvalTarget(restored, id => id === restored.reports.Intake ? undefined : lookup(id))).toThrow('Intake evidence unavailable');
  expect(nextStep(restored)).toBeUndefined();
  expect(board.history.get(1)?.some(event=>event.label.includes('without Marketing'))).toBe(true);
  expect(nextStep(finish(current,'READY','Frontend, Marketing'))).toBe('Positioning');
  expect(nextStep({...current,stage:'Ready'})).toBe('Architecture');
  expect(decision({...spec,emTeam:undefined})).toBe('Architecture');
  expect(nextStep({...spec,emTeam:undefined,stage:'Delivery',reports:{...spec.reports,Delivery:'delivered'}})).toBe('Launch');
});

test('task agent edits are limited to optional roles before dispatch and cannot contradict Staff', () => {
  for (const role of ['manager', 'product', 'reviewer', 'security', 'qa', 'unknown']) {
    expect(() => setDisabledRoles(task, [role])).toThrow();
  }
  expect(() => setDisabledRoles(task, ['devops','devops'])).toThrow('Duplicate');
  expect(() => setDisabledRoles(task, ['frontend','backend','devops'])).toThrow('at least one');
  expect(() => setDisabledRoles(setStaffing(task,'Backend'), ['backend'])).toThrow('Staff');
  const limited = setDisabledRoles(task, ['frontend','devops']);
  expect(staffingOptions(limited)).toEqual([['Backend']]);
  expect(() => setStaffing(limited, 'Backend,DevOps')).toThrow('DevOps is disabled');
  expect(setStaffing(limited, 'Backend').staffing).toEqual(['Backend']);
  expect(staffingOptions(setDisabledRoles(limited, []))).toEqual(staffingOptions(task));
  for (const locked of [dispatch(limited,'Intake',lookup,skills).card, finish(limited), ready,
    {...task, stage:'Idea' as const}, {...task, stage:'Done' as const}]) {
    expect(controls(locked).agents).toBe(false);
    expect(() => setDisabledRoles(locked, [])).toThrow('Backlog');
  }
});

test('a fork or a stale terminal picker cannot overwrite the owning session’s current task', () => {
  const board = restore([]);
  const original = {...task, sessionId:'owner'};
  record(board, original);
  const saveSelection = (sessionId: string) => {
    assertCurrentCard(board, original, sessionId);
    record(board, setDisabledRoles(original, ['marketing']));
  };
  expect(() => saveSelection('fork')).toThrow('another session');
  const running = dispatch(original, 'Intake', lookup, skills).card;
  record(board, running);
  expect(() => saveSelection('owner')).toThrow('card changed');
  expect(board.cards.get(1)?.pending).toBe(running.pending);
  expect(controls(board.cards.get(1)!).agents).toBe(false);
});
test('exclusions survive interruption and rework without leaking to another card or a legacy task', () => {
  const limited = setDisabledRoles(task, ['marketing','frontend','devops']);
  const interrupted = dispatch(limited,'Intake',lookup,skills).card;
  const entries = [task, limited, interrupted, task, {...task,id:2}].map(data => ({type:'custom',customType:entryType,data} as SessionEntry));
  const board = restore(entries);
  const retry = board.cards.get(1)!;
  expect(retry.problem).toContain('Interrupted');
  expect(nextStep(retry)).toBe('Intake');
  expect(() => setDisabledRoles(retry, [])).toThrow();
  expect(nextStep(finish(finish(board.cards.get(2)!, 'READY', 'Frontend, Marketing')))).toBe('Positioning');
  expect(board.history.get(1)?.some(item => item.label.includes('Marketing'))).toBe(true);
  expect(board.history.get(2)).toEqual([]);
  const scope = finish(finish(retry));
  expect(decision(scope)).toBe('Architecture');
  const approved: Card = {...scope, stage:'Architecture'};
  for (const step of ['Positioning','Launch','DevOps','Frontend'] as const) {
    expect(() => dispatch(approved,step,lookup,skills)).toThrow('disabled');
  }
  const invalid = finish(approved,'READY','Frontend, Backend');
  expect(invalid.problem).toContain('Frontend is disabled');
  expect(nextStep(invalid)).toBe('Architecture');
  const build = finish(finish(invalid,'READY','Backend'));
  const qa = finish(finish(build));
  expect(nextStep(qa)).toBe('Acceptance');
  const correction = finish(qa,'CHANGES');
  expect(nextStep(correction)).toBe('Architecture');
  expect(finish(correction,'READY','DevOps').problem).toContain('DevOps is disabled');
  expect(nextStep(finish(finish(correction,'READY','Backend')))).toBe('Review');
});
test('old lead selections carry over only without an explicit manager preference', () => {
  const choice = (role: string, model?: string) => ({type:'custom',customType:modelEntryType,data:{role,model}} as SessionEntry);
  const legacy = [choice('lead','first'),choice('lead','latest')];
  expect(restore(legacy).models).toEqual({manager:'latest'});
  expect(restore([choice('manager','preferred'),...legacy]).models.manager).toBe('preferred');
  expect(restore([...legacy,choice('manager')]).models.manager).toBeUndefined();
});
test('Technical EM receives the approved scope and the original intake before planning', () => {
  const architecture = dispatch(ready,'Architecture',lookup,skills).job!;
  expect(architecture.role).toBe('manager');
  expect(architecture.task).toContain('Evidence Intake');
  expect(architecture.task).toContain('Evidence Specification');
  expect(architecture.task).toContain('skill://design-contracts-and-invariants');
});
test('QA returns findings to the EM, not the author verdict to QA; changes invalidate approvals', () => {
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
test('only the native worker for this attempt can supply evidence, never Main or a stale retry', () => {
  const source = finish(ready, 'READY', 'Backend');
  const run = dispatch(source, 'Backend', lookup, skills);
  const job = run.job!;
  const event = spawn(job);
  const result = nativeResult(job, 'Verified.\nFACTORY: READY');
  const worker = result.details.results[0];
  for (const change of [{agent:'factory-manager'}, {invocationKind:'eval'}, {parentToolCallId:'unrelated'}, {itemIndex:1}]) {
    expect(route(job, {...event, ...change})?.block).toBe(true);
  }
  expect(verifiedReport(job, result)).toBeUndefined();
  job.model = 'local/reviewer';
  expect(route(job, event)).toMatchObject({model:job.model});
  expect(route(job, event)?.block).toBe(true);
  expect(verifiedReport(job, {...result, isError:true})).toBeUndefined();
  for (const invalid of [{assignment:'Another assignment'}, {agent:'factory-manager'}, {aborted:true},
    {truncated:true}, {exitCode:1}, {error:'Worker failed'}]) {
    expect(verifiedReport(job, {details:{...result.details,results:[{...worker,...invalid}]}})).toBeUndefined();
  }
  expect(verifiedReport(job, {details:{...result.details, results:[worker,worker]}})).toBeUndefined();
  expect(verifiedReport(job, {details:{...result.details, async:{jobId:'other',type:'task',state:'running'}}})).toBeUndefined();
  const previous = dispatch(source, 'Backend', lookup, skills).job!;
  route(previous, spawn(previous));
  for (const entry of [undefined,lookup('summary'),evidenceEntry(previous,'stale',worker.output)]) {
    expect(settle(run,entry).reports.Backend).toBeUndefined();
  }
  const reviewed = settle(run,evidenceEntry(job,'backend-report',worker.output));
  expect(reviewed.reports.Backend).toBe('backend-report');
  expect(column(reviewed)).toBe(2);
  expect(nextStep(reviewed)).toBe('Review');
  const legacy = {type:'message', message:{role:'toolResult', toolName:'task', details:result.details}} as SessionEntry;
  expect(workerResult(legacy)?.output).toBe(worker.output);
});

test('two concurrent EMs can finish in reverse order without trading decisions, evidence or versions', () => {
  const board = restore([]);
  const a = dispatch(task, 'Intake', lookup, skills);
  const b = dispatch(setDisabledRoles({...task,id:2,request:'New search field'},['backend']), 'Intake', lookup, skills);
  const entries: SessionEntry[] = [];
  function save(card: Card) {
    record(board,card);
    entries.push({type:'custom',customType:entryType,data:card} as SessionEntry);
  }
  save(a.card);
  const versionA = board.revision;
  save(b.card);
  expect(() => dispatch(a.card,'Intake',lookup,skills)).toThrow('not scheduled');
  expect(route(a.job!,spawn(b.job!))?.block).toBe(true);
  route(a.job!,spawn(a.job!));
  route(b.job!,spawn(b.job!));
  const reportB = evidenceEntry(b.job!,'b','New field\nTEAM: Frontend\nFACTORY: READY');
  expect(verifiedReport(a.job!, nativeResult(b.job!, 'TEAM: Frontend\nFACTORY: READY'))).toBeUndefined();
  expect(settle(a,reportB).reports).toEqual({});
  entries.push(reportB);
  save(settle(b,reportB));
  expect(board.cards.get(1)?.pending).toBe(a.card.pending);
  expect(board.changed.get(1)).toBe(versionA);
  expect(board.nextId).toBe(3);
  const resumed = restore(entries);
  expect(resumed.cards.get(1)?.problem).toContain('Interrupted');
  expect(resumed.cards.get(2)?.emTeam?.specialists).toEqual(['Frontend']);
  save(settle(a,evidenceEntry(a.job!,'a','Private drafts\nTEAM: Backend\nFACTORY: READY')));
  expect(board.history.get(1)?.at(-1)?.report).toBe('a');
  expect(board.history.get(2)?.at(-1)?.report).toBe('b');
  expect(board.cards.get(1)?.emTeam?.specialists).toEqual(['Backend']);
  expect(nextStep(board.cards.get(2)!)).toBe('Specification');
});

test('legacy shared-checkout plans cannot pass as worktree deliveries, but completed decisions stand', () => {
  const original = {project:'app',directory:'/source/app',branch:'main'};
  const plan = {...finish(ready,'READY','Backend'),startedIn:original};
  const partial = finish(plan);
  const resume = (data:Card) => restore([{type:'custom',customType:entryType,data} as SessionEntry]).cards.get(data.id)!;
  const migrated = resume(partial);
  expect(nextStep(migrated)).toBe('Architecture');
  expect(migrated.problem).toContain('shared checkout');
  expect(migrated.reports.Backend).toBeUndefined();
  expect(migrated.reports.Specification).toBe(plan.reports.Specification);
  const worktree = {...original,key:'1-123456789abc',base:'a'.repeat(40),branch:'factory/1-123456789abc',directory:'/source/app-factory-1-123456789abc'};
  const isolated = resume({...partial,worktree});
  expect(nextStep(isolated)).toBe('Review');
  expect(revise(isolated,'Narrow the change').worktree).toEqual(worktree);
  let delivered: Card = partial;
  while (nextStep(delivered)) delivered = finish(delivered);
  expect(approvalTarget(resume(delivered),lookup)).toBe('Done');
  expect(resume({...delivered,stage:'Done'}).stage).toBe('Done');
});

const snapshot = (data:Card) => ({type:'custom',customType:entryType,data} as SessionEntry);

test('a failed chat batch locks only the completed specialist’s card without granting approval', () => {
  const card = {...task,sessionId:'owner'};
  const other = {id:'Factory2Backend',agent:'factory-backend',exitCode:0};
  const batch = {type:'message',message:{role:'toolResult',toolName:'task',isError:true,details:{results:[
    {...other,exitCode:1}, {...other,aborted:true}, {...other,error:'Worker failed'}, {...other,id:[other.id]},
    {id:'Factory1Frontend',agent:'factory-frontend',exitCode:0,output:'FACTORY: READY'},
  ]}}} as unknown as SessionEntry;
  const entries = [snapshot(setDisabledRoles(card,['marketing'])),snapshot({...card,id:2}),batch,snapshot(card)];
  const board = restore(entries,'owner');
  const linked = board.cards.get(1)!;
  expect(board.failures.get('task')).toBe(1);
  expect(linked).toMatchObject({stage:'Backlog',chatBuild:'Frontend',disabledRoles:['marketing']});
  expect(() => setDisabledRoles(linked, [])).toThrow('Backlog');
  expect(linked.reports).toEqual({});
  expect(controls(linked)).toMatchObject({step:'Intake',approval:undefined,revise:false});
  expect(() => approvalTarget(linked,lookup)).toThrow('not awaiting approval');
  expect(controls(board.cards.get(2)!).agents).toBe(true);
  expect(controls(restore(entries,'fork').cards.get(1)!).agents).toBe(true);
});

test('linked chat work is visible only on its own board and never grants approval or skips Intake', () => {
  const card = {...task,sessionId:'owner'};
  const result = {id:'Factory1Frontend',agent:'factory-frontend',exitCode:0,output:'FACTORY: READY'};
  const action = (worker:typeof result) => ({type:'message',message:{role:'toolResult',toolName:'task',
    details:{results:[{id:'Factory1Manager',agent:'factory-manager',exitCode:0},worker]}}} as unknown as SessionEntry);
  const limited = setDisabledRoles(card, ['marketing']);
  const entries = [snapshot(limited),snapshot({...card,id:2}),action(result),snapshot({...card,priority:'Low'}),
    snapshot(setDisabledRoles(card,['frontend'])),snapshot({...card,sessionId:'fork'})];
  const board = restore(entries,'owner');
  const linked = board.cards.get(1)!;
  expect(column(linked)).toBe(2);
  expect(linked.sessionId).toBe('owner');
  expect(linked.disabledRoles).toEqual(['marketing']);
  expect(board.history.get(1)?.filter(event => event.role === 'frontend')).toHaveLength(1);
  expect(column(board.cards.get(2)!)).toBe(0);
  expect(linked.reports).toEqual({});
  expect(controls(linked)).toMatchObject({agents:false,step:'Intake',review:true,revise:false,approval:undefined});
  expect(() => approvalTarget(linked, lookup)).toThrow('not awaiting approval');
  expect(column(finish(linked))).toBe(0);
  expect(column(restore(entries,'fork').cards.get(1)!)).toBe(0);
  expect(restore(entries.slice(0,4),'owner').cards.get(1)?.priority).toBe('Low');
  for (const worker of [{...result,agent:'factory-backend'},{...result,id:'FactoryFrontend'},{...result,exitCode:1}]) {
    expect(column(restore([snapshot(card),action(worker)],'owner').cards.get(1)!)).toBe(0);
  }

  const disabled = setDisabledRoles(card,['frontend']);
  const restored = restore([snapshot(disabled), action(result), snapshot(card)],'owner');
  const locked = restored.cards.get(1)!;
  expect(locked).toMatchObject({stage:'Backlog', chatBuild:'Frontend', disabledRoles:['frontend']});
  expect(restored.history.get(1)?.filter(event => event.role === 'frontend')).toHaveLength(1);
  expect(column(locked)).toBe(2);
  expect(controls(locked)).toMatchObject({agents:false, step:'Intake', approval:undefined, revise:false});
  expect(locked.reports).toEqual({});
  expect(() => setDisabledRoles(locked, [])).toThrow('Backlog');
  expect(() => setStaffing(locked, 'Frontend')).toThrow('Frontend is disabled');
  expect(finish(locked, 'READY', 'Frontend').problem).toContain('Frontend is disabled');
  expect(nextStep(finish(locked, 'READY', 'Backend'))).toBe('Specification');

  const stale = dispatch(card, 'Intake', lookup, skills).card;
  const history = [snapshot(disabled), action(result), snapshot(card), snapshot(stale)];
  const retry = restore(history, 'owner').cards.get(1)!;
  expect(retry).toMatchObject({stage:'Intake', chatBuild:'Frontend', disabledRoles:['frontend']});
  expect(nextStep(retry)).toBe('Intake');
  expect(finish(retry, 'READY', 'Frontend').problem).toContain('Frontend is disabled');
  const invalid = finish(card, 'READY', 'Frontend');
  const rejected = restore([...history, snapshot(invalid), snapshot(finish(invalid))], 'owner').cards.get(1)!;
  expect(controls(rejected)).toMatchObject({step:'Intake',approval:undefined,agents:false});
  const valid = restore([...history, snapshot(finish(card, 'READY', 'Backend'))], 'owner').cards.get(1)!;
  expect(nextStep(valid)).toBe('Specification');
  expect(() => setStaffing(valid, 'Frontend')).toThrow('Frontend is disabled');
});

test('explicit Marketing inclusion keeps both gates when the EM recommended only Backend', () => {
  const automatic = finish(finish(task, 'READY', 'Backend'));
  expect(approvalTarget(automatic, lookup)).toBe('Architecture');
  const included = setMarketing(automatic, 'include');
  const scope = restore([snapshot(automatic),snapshot(included)]).cards.get(1)!;
  expect(decision(scope)).toBeUndefined();
  expect(nextStep(scope)).toBe('Positioning');
  const positioned = finish(scope);
  expect(approvalTarget(positioned, lookup)).toBe('Architecture');
  let delivery = finish({...positioned,stage:'Architecture'}, 'READY', 'Backend');
  for (const step of ['Backend','Review','Security','Acceptance','Delivery']) {
    expect(nextStep(delivery)).toBe(step);
    delivery = finish(delivery);
  }
  expect(decision(delivery)).toBeUndefined();
  expect(nextStep(delivery)).toBe('Launch');
  expect(approvalTarget(finish(delivery), lookup)).toBe('Done');
});
test('a matching project name is not permission to run in another checkout or branch', () => {
  const bound = {project:'app',directory:'/first/app',branch:'feature'};
  expect(() => assertWorkspace(bound,{...bound,directory:'/other/app'})).toThrow('/first/app');
  expect(() => assertWorkspace(bound,{...bound,branch:'main'})).toThrow('feature');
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
    const response = await fetch(url.origin+'/api/action',{method:'POST',headers:{Origin:url.origin,Authorization:'Bearer '+url.hash.slice(1),
      'Content-Type':'application/json'},body:JSON.stringify({action:'agents',id:1,revision:1})});
    expect(response.status).toBe(400);
    expect(calls).toBe(1);
  } finally { server.stop(); }
});
