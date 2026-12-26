const $ = selector => document.querySelector(selector);
const dialog = $('dialog'), detail = $('#detail'), content = $('#content');
const key = location.hash.slice(1) || sessionStorage.getItem('factory');
if (key) sessionStorage.setItem('factory', key);
history.replaceState(null, '', '/');
let state, page = 'Board', sending = false, selected, generation = 0;
const home = {origin:location.origin,key};
const sessions = [home];
let active = home;
const allCards = () => sessions.flatMap(session => session.data?.cards ?? []);
const shortId = sessionId => sessionId.slice(-8);
function updateSession(session, update) {
  if (!update.sessionId || !update.current || (session.data && session.data.sessionId !== update.sessionId)) {
    throw new Error('Session changed. Reopen /factory-web and reconnect.');
  }
  if (update.cards) {
    for (const card of update.cards) {
      card.session = session;
      // Already-running OMP sessions may still group completed builds under Build.
      if ((card.stage === 'Backlog' && card.chatBuild) ||
          (card.plan?.includes(card.stage) && card.controls.step === 'Review')) card.column = 2;
    }
  }
  const data = session.data = {...session.data,...update};
  // A connected session can still be running a pre-tracking extension. Its
  // roster is live, but a name alone is never evidence or a workflow change.
  let activityChanged = false;
  for (const card of data.cards) {
    if (card.chatBuild !== undefined || card.sessionId !== data.sessionId || card.stage !== 'Backlog') continue;
    const prefix = `Factory${card.id}`;
    let worker;
    for (const agent of data.agents) {
      if (!agent.id.startsWith(prefix)) continue;
      const step = agent.id.slice(prefix.length);
      if (!['Frontend','Backend','DevOps'].includes(step) || card.disabledRoles?.includes(data.owner[step])) continue;
      if (agent.status === 'running') {
        worker = agent;
        break;
      }
      if (agent.status === 'idle' || agent.status === 'parked') worker ??= agent;
    }
    const build = worker?.id.slice(prefix.length);
    if (build !== card.liveBuild || worker?.status !== card.workerStatus) {
      activityChanged = true;
      card.liveBuild = build;
      card.workerStatus = worker?.status;
      card.column = !worker ? 0 : worker.status === 'running' ? 1 : 2;
    }
  }
  session.offline = false;
  if (active === session) state = session.data;
  return activityChanged;
}
function focusSession(session) {
  active = session;
  state = session.data;
  render();
}
function sessionList() {
  selected = undefined;
  detail.replaceChildren(el('h2','Connected sessions'),el('p','All cards share the board. Choose a session for new tasks, models, agents and skills.'));
  for (const session of sessions) {
    const row = el('div',null,'box');
    const data = session.data;
    row.append(locationRow(session.offline ? 'Offline' : 'Session',data.current),
      el('small',`${data.current.directory} · ${data.sessionId}`));
    const use = button(session === active ? 'Selected' : 'Use this session', () => {
      dialog.close();
      focusSession(session);
    });
    use.disabled = session === active || session.offline;
    row.append(use);
    if (session !== home) row.append(button('Disconnect', () => {
      sessions.splice(sessions.indexOf(session),1);
      if (session === active) focusSession(home);
      else render();
      sessionList();
    }));
    detail.append(row);
  }
  const form = el('form'), label = el('label','Private link from /factory-web --no-open'), input = el('input');
  input.type = 'password';
  input.autocomplete = 'off';
  input.required = true;
  label.append(input);
  const connect = el('button','Connect session','primary');
  form.append(label,el('small','Only connect trusted local projects. Connections last until page reload.'),connect);
  form.onsubmit = async event => {
    event.preventDefault();
    const match = /^(http:\/\/127\.0\.0\.1:[1-9]\d{0,4})\/#([a-f0-9-]{36})$/.exec(input.value.trim());
    input.value = '';
    if (!match) return warn(new Error('Use a private local Factory link.'));
    connect.disabled = true;
    try {
      const session = {origin:match[1],key:match[2]};
      const data = await api('state',undefined,session);
      if (!dialog.open || !form.isConnected) return;
      if (sessions.some(s => s.data.sessionId === data.sessionId || s.origin === session.origin)) throw new Error('Session already connected.');
      updateSession(session,data);
      sessions.push(session);
      dialog.close();
      page = 'Board';
      render();
    } catch (error) { warn(error); }
    finally { connect.disabled = false; }
  };
  detail.append(form);
  dialog.showModal();
}
const pages = ['Board', 'Approvals', 'Team', 'Agents', 'Learning', 'Skills'];
const subtitles = [
  'Track work from intake to acceptance across connected sessions.',
  'Review the evidence before approving or requesting changes.',
  'Choose the model for each role’s next assignment.',
  'Main and the workers in this session.',
  'Lessons, proposed improvements and adopted changes.',
  'Skills available in this OMP session.',
];
const paths = [
  'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9 M8 12l3 3 5-6',
  'M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M3 21v-2a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v2 M18 4q6 3 0 7',
  'M2 12h5l3-9 4 18 3-9h5',
  'M12 5Q6 2 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 1v15',
  'M14 7l4-4a6 6 0 0 0-8 7l-7 7a3 3 0 0 0 4 4l7-7a6 6 0 0 0 7-8l-4 4z',
];
function icon(path) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns,'svg'), line = document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  line.setAttribute('d',path);
  svg.append(line);
  return svg;
}
const themes = {
  system:'M2 4h20v14H2z M12 18v3 M8 21h8',
  light:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  dark:'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Z',
};
function theme(mode) {
  document.documentElement.dataset.theme = mode;
  const toggle = $('#theme');
  toggle.replaceChildren(icon(themes[mode]));
  toggle.title = `Theme: ${mode}`;
  toggle.setAttribute('aria-label', toggle.title);
  toggle.onclick = () => {
    const next = {system:'light',light:'dark',dark:'system'}[mode];
    localStorage.setItem('theme',next);
    theme(next);
  };
}
theme(localStorage.getItem('theme') || 'system');
document.addEventListener('keydown', event => {
  if (dialog.open || event.metaKey || event.ctrlKey || event.altKey || !state) return;
  if (event.key.toLowerCase() === 'n') $('#create').click();
  if (/^[1-6]$/.test(event.key)) $('nav').children[Number(event.key)-1].click();
});
const gate = {Architecture:'Approve plan & run team', Done:'Accept delivery', Applying:'Approve skill change', Adopted:'Accept learning'};
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, click, cls) {
  const node = el('button', text, cls);
  node.type = 'button';
  node.onclick = click;
  return node;
}
function select(label, options, current, change) {
  const field = el('label', label), menu = el('select');
  menu.id = 'task-' + label.replaceAll(' ', '-');
  for (const [value, name] of options) menu.add(new Option(name, value, false, value === current));
  menu.onchange = () => change(menu.value);
  field.append(menu);
  return field;
}
function chooseModel(role) {
  selected = undefined;
  const revision = state.revision;
  const title = state.team[role].title;
  const current = state.selectedModels[role] || '';
  const form = el('form', null, 'model-picker');
  const options = el('fieldset');
  options.append(el('legend', 'Model for the next assignment'));
  const save = el('button', 'Save model', 'primary');
  save.disabled = true;
  for (const value of ['', ...state.models]) {
    const label = el('label');
    const radio = el('input');
    radio.type = 'radio';
    radio.name = 'model';
    radio.value = value;
    radio.checked = value === current;
    radio.onchange = () => { save.disabled = value === current; };
    label.append(radio, el('span', value || 'OMP routing'));
    options.append(label);
  }
  form.append(el('h2', title), options, save);
  form.onsubmit = async event => {
    event.preventDefault();
    const value = new FormData(form).get('model');
    if (value === null || sending) return;
    save.disabled = true;
    if (await send('model', value, undefined, role, revision)) {
      if (form.isConnected) {
        dialog.close();
        document.getElementById(`model-${role}`)?.focus({preventScroll:true});
      }
    } else save.disabled = false;
  };
  detail.replaceChildren(form);
  dialog.showModal();
  const checked = options.querySelector(':checked') || options.querySelector('input');
  checked.focus({preventScroll:true});
  checked.scrollIntoView({block:'nearest'});
}
async function api(path, command, session = active) {
  const response = await fetch(session.origin + '/api/' + path, {
    credentials:'omit', signal: AbortSignal.timeout(command ? 30000 : 5000),
    method: command ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + session.key, 'Content-Type': 'application/json' },
    body: command && JSON.stringify(command), redirect: 'error',
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}
function warn(error) {
  $('#notice').textContent = error.message;
  if (dialog.open) detail.prepend(el('p', error.message, 'warning'));
}
async function send(action, value = '', id, role, revision = state.revision, current = state.current) {
  if (sending) return;
  sending = true;
  const editor = detail.firstElementChild;
  const picker = $('.task-agents');
  if (picker) picker.disabled = true;
  generation++;
  try {
    const session = active;
    const {sessionId} = state;
    const update = await api('action', { action, id, value, role, revision, sessionId, directory:current.directory, branch:current.branch },session);
    updateSession(session,update);
    if (active !== session) return render();
    $('#notice').textContent = action === 'guide' ? `Guidance sent to #${id} · ${shortId(sessionId)}` : '';
    if (action === 'new' || action === 'learn') {
      page = action === 'new' ? 'Board' : 'Learning';
      id = update.createdId;
      if (!id) dialog.close();
    }
    render();
    // A late reply must not reopen a dismissed editor or replace another task.
    if (id && dialog.open) {
      if (editor.isConnected) inspect(id);
      else if (selected) inspect(selected);
    }
    return true;
  } catch (error) {
    if (action === 'agents' && picker?.isConnected && dialog.open) {
      const feedback = picker.querySelector('[role=status]');
      feedback.className = 'warning';
      feedback.textContent = `Agents not saved. ${error.message}`;
    } else if (editor.isConnected) warn(error);
    else $('#notice').textContent = error.message;
  }
  finally {
    sending = false;
    const current = $('.task-agents');
    if (current) current.disabled = false;
  }
}
function locationText(place) {
  return place ? `${place.project} · ${place.branch}` : 'Not recorded';
}
function locationRow(label, place) {
  const row = el('div',null,'location');
  row.append(icon('M6 8v8 M6 16Q6 11 17 11V8 M9 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M20 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M9 19a3 3 0 1 1-6 0 3 3 0 1 1 6 0'));
  if (label) row.append(el('small',label));
  row.append(el('span',locationText(place)));
  if (place) row.title = place.directory;
  return row;
}
function showWorkspace() {
  const current = state.current;
  $('#project').replaceChildren(locationRow(shortId(state.sessionId),current));
  $('#sessions').textContent = `Sessions (${sessions.length})`;
  const running = $('#running');
  running.replaceChildren();
  for (const card of allCards().filter(c => c.pending)) {
    const row = el('div',null,'row');
    row.append(button(`${card.session.offline ? 'Offline' : 'Running'} #${card.id} · ${card.stage} →`, () => inspect(card.id,card.session)),
      locationRow(shortId(card.sessionId),card.worktree ?? card.startedIn));
    running.append(row);
  }
  const info = $('#workspace');
  if (!info) return;
  const card = state.cards.find(c => c.id === selected);
  const place = card?.worktree ?? current;
  info.replaceChildren(el('summary',locationText(place)),el('small',place.directory),el('small',`Session ${card?.sessionId ?? state.sessionId}`));
  if (active.offline) info.append(el('p','Offline. Reconnect the original OMP session.', 'warning'));
  if (!card) return;
  const differs = p => p && (p.directory !== current.directory || p.branch !== current.branch);
  if (differs(card.createdIn)) info.append(locationRow('Created in',card.createdIn));
  if (card.worktree) {
    info.append(el('small',`Task worktree · base ${card.worktree.base.slice(0,12)}`), locationRow('Session checkout',current));
  } else if (card.startedIn) info.append(locationRow(card.pending ? 'Started in' : 'Last run',card.startedIn));
  if (differs(card.createdIn) || differs(card.startedIn)) {
    info.open = true;
    info.append(el('p','Workspace changed. Return to the original checkout to run this task.', 'warning'));
  }
}
function workspaceInfo() {
  const info = el('details');
  info.id = 'workspace';
  detail.append(info);
  showWorkspace();
}
function compose(action, title, id) {
  selected = undefined;
  const {revision,current} = state;
  const form = el('form'), input = el('textarea'), label = el('label', title);
  input.required = true;
  input.maxLength = 6000;
  label.append(input);
  form.append(label, el('button', action === 'new' ? 'Create task' : action === 'guide' ? 'Send guidance' : 'Save feedback', 'primary'));
  form.onsubmit = e => { e.preventDefault(); send(action, input.value, id, undefined, revision, current); };
  detail.replaceChildren();
  workspaceInfo();
  detail.append(form);
  dialog.showModal();
  input.focus();
}
function taskAgents(card, act, controls, expanded) {
  const saved = card.disabledRoles ?? [];
  const title = role => state.team[role]?.title ?? role;
  if (!act || !card.controls.agents || !state.optionalRoles?.length) {
    if (state.optionalRoles?.length) {
      const status = saved.length ? 'Disabled: ' + saved.map(title).join(', ') : 'All available';
      detail.append(el('p',`Task agents${card.controls.agents ? '' : ' locked'} · ${status}`));
    }
    return;
  }

  const group = el('fieldset', null, 'task-agents');
  group.disabled = sending;
  const hint = el('p','Checked roles are available, not assigned. Keep at least one specialist enabled. Dispatch or prior work linked from chat locks this selection. Both approvals remain required.');
  hint.id = 'agent-policy';
  group.setAttribute('aria-describedby','agent-policy agent-feedback');
  const choices = el('div',null,'agent-choices');
  const inputs = state.optionalRoles.map(role => {
    const label = el('label'), input = el('input');
    input.type = 'checkbox';
    input.id = 'agent-' + role;
    input.value = role;
    input.checked = input.defaultChecked = !saved.includes(role);
    label.append(input,title(role));
    choices.append(label);
    return input;
  });
  const feedback = el('p');
  feedback.id = 'agent-feedback';
  feedback.setAttribute('role','status');
  const disabled = () => inputs.filter(input => !input.checked).map(input => input.value);
  const save = button('Save agents', async () => {
    if (sending) return;
    feedback.textContent = 'Saving agents…';
    await act('agents',disabled().join(','));
    if (group.isConnected && dialog.open && !dialog.contains(document.activeElement)) save.focus();
  }, 'primary');
  const enable = button('Enable all', () => {
    for (const input of inputs) input.checked = true;
    update();
    inputs[0].focus();
  });
  const undo = button('Discard edits', () => {
    for (const input of inputs) input.checked = input.defaultChecked;
    update();
    inputs[0].focus();
  });
  function update() {
    const off = disabled();
    const dirty = inputs.some(input => input.checked !== input.defaultChecked);
    const conflicts = card.staffing?.filter(step => off.includes(state.owner[step]));
    const error = !inputs.some(input => input.checked && input.value !== 'marketing')
      ? 'Keep at least one specialist enabled: Frontend, Backend or DevOps.'
      : conflicts?.length ? `Staff includes ${conflicts.join(' + ')}. Re-enable them or discard edits and change Specialists first.`
      : card.marketingOverride === 'include' && off.includes('marketing')
        ? 'Marketing is set to Include. Re-enable it or discard edits and change Marketing in Task settings first.' : '';
    controls.disabled = dirty;
    summary.textContent = 'Task agents · ' + (dirty ? 'Unsaved edits' : saved.length ? `${saved.length} disabled` : 'All available');
    save.disabled = !dirty || !!error;
    enable.disabled = !off.length;
    undo.disabled = !dirty;
    feedback.className = error ? 'warning' : '';
    feedback.textContent = error || (dirty ? 'Save or discard edits before other actions.' : saved.length ? 'Disabled: ' + saved.map(title).join(', ') : 'All available');
  }
  group.onchange = update;
  const buttons = el('div',null,'actions');
  buttons.append(save,enable,undo);
  group.append(el('legend','Available to the EM'),hint,choices,feedback,buttons);
  const section = el('details', null, 'agent-settings');
  section.open = expanded;
  const summary = el('summary');
  section.append(summary,group);
  detail.append(section);
  update();
}
function stageLabel(card) {
  if (card.stage === 'Backlog' && (card.chatBuild || card.liveBuild)) {
    return card.workerStatus === 'running' ? `${card.liveBuild} · running in chat` : 'Needs verification';
  }
  if (card.plan?.includes(card.stage) && card.column === 2) return 'Awaiting review';
  return card.stage;
}
function inspect(id, session = active) {
  const refresh = active === session && dialog.open && id === selected;
  const expanded = refresh && $('.agent-settings')?.open;
  const settingsOpen = refresh && $('.task-options')?.open;
  const focusId = refresh && detail.contains(document.activeElement) && document.activeElement.id;
  function showCard() {
    if (!dialog.open) return dialog.showModal();
    // Replacing the form or a saved setting removes the focused control.
    if (dialog.contains(document.activeElement)) return;
    const previous = focusId && document.getElementById(focusId);
    (previous || $('.agent-settings summary') || $('#close')).focus();
  }
  if (active !== session) focusSession(session);
  const card = state.cards.find(c => c.id === id);
  if (!card) return;
  selected = id;
  const revision = state.revision, c = card.controls;
  const act = (name, value) => send(name, value, id, undefined, revision);
  const actions = el('div', null, 'actions');
  const build = card.stage === 'Backlog' && (card.chatBuild || card.liveBuild);
  detail.replaceChildren(el('small', `#${id} / ${stageLabel(card)}`), el('h2', card.request));
  workspaceInfo();
  if (card.stage === 'Backlog' && card.chatBuild) {
    detail.append(el('p',`${card.chatBuild} work in chat locked the agent selection. Start at Intake to verify it; no approvals recorded.`));
  } else if (build) {
    detail.append(el('p',`Worker: Factory${card.id}${build} (${card.workerStatus}). Supervised workflow: Backlog. Inspect existing work at Intake; no approvals were recorded.`));
  }
  if (c.task && card.teamSummary) detail.append(el('p',card.teamSummary));
  if (c.task && !card.teamSummary && c.step === 'Positioning') {
    detail.append(el('p','This session still uses the previous routing rules. Restart OMP and resume the session for EM team selection.', 'warning'));
  }
  if (active.offline || card.sessionId !== state.sessionId) {
    if (c.task) taskAgents(card);
    detail.append(el('p','Read only. Open the original session to act on this task.'));
    showCard();
    return;
  }
  if (card.pending) actions.append(button('Send guidance', () => compose('guide',`Guidance for #${id} · ${card.stage}`,id),'primary'));
  if (card.problem) detail.append(el('p', card.problem, 'warning'));
  if (card.plan) detail.append(el('p', 'Implementation: ' + card.plan.join(' → ')));
  if (c.approval) detail.append(el('p', 'Your decision · ' + gate[c.approval], 'warning'));
  if (c.step && c.step !== 'Applying') {
    const title = state.team[state.owner[c.step]]?.title || 'Main';
    detail.append(el('p', `Next: ${title} · ${c.step}`));
    if (c.task) actions.append(button('Run team', () => act('run'), 'primary'));
    actions.append(button('Step: ' + c.step, () => act('step')));
  }
  if (card.pending) actions.append(button('Stop work', () => confirm(`Stop only #${id} and keep existing edits?`) && act('stop')));
  if (['Applying','Adopted'].includes(c.approval) || c.step === 'Applying') detail.append(el('p','Use /factory → Learning for workspace skill changes.'));
  if (c.revise) actions.append(button('Request changes', () => compose('revise', 'What needs to change?', id)));
  if (c.task && !card.pending) actions.append(button('Record lesson', () => compose('learn', 'What did you learn?', id)));
  const controls = el('fieldset',null,'card-controls');
  controls.append(actions);
  const options = el('details', null, 'task-options');
  options.open = settingsOpen;
  options.append(el('summary', 'Task settings'));
  if (c.priority) options.append(select('Priority', state.priorities.map(p => [p,p]), card.priority, v => act('priority',v)));
  if (c.staff) {
    const choices = state.staffingChoices.filter(steps => steps.every(step => !card.disabledRoles?.includes(state.owner[step])));
    options.append(select('Specialists', [['','Technical EM decides'], ...choices.map(s => [s.join(','),s.join(' + ')])], card.staffing?.join(',') || '', v => act('staff',v)));
  }
  if (c.marketing) options.append(select('Marketing', [['','Technical EM decides'],['include','Include Marketing'],['skip','Skip Marketing']],
    card.marketingOverride || '', v => act('marketing',v)));
  if (c.skill) options.append(select('Additional skill', [['','Automatic'], ...state.skills.map(s => [s.name,s.name])], card.skill || '', v => act('skill',v)));
  if (options.childElementCount > 1) controls.append(options);
  detail.append(controls);
  if (c.task) taskAgents(card,act,controls,expanded);
  const history = el('div');
  detail.append(el('h3', 'Decisions & evidence'), history);
  showCard();
  api('history/' + id).then(events => {
    if (!history.isConnected) return;
    if (!events.length) history.append(el('p', 'No reports yet.', 'empty'));
    for (const event of events) {
      const item = el('details');
      item.open = !history.childElementCount || (!event.superseded &&
        ((c.approval === 'Architecture' && event.label === 'Specification') ||
         (c.approval === 'Done' && event.label === 'Delivery') || event.label === 'Launch'));
      item.append(el('summary', event.label + (event.superseded ? ' · superseded' : '')));
      if (event.agent) item.append(el('small', [event.agent,event.model].filter(Boolean).join(' / ')));
      if (event.text) {
        const kit = event.label === 'Launch' && !event.superseded && event.text.endsWith('\nFACTORY: READY');
        const text = kit ? event.text.replace(/\nFACTORY: READY$/, '') : event.text;
        item.append(el('pre',text));
        if (kit) {
          const copy = button('Copy launch kit', async () => {
            try {
              await navigator.clipboard.writeText(text);
              copy.textContent = 'Copied';
            } catch { copy.textContent = 'Select the text above to copy'; }
          });
          item.append(copy);
        }
      }
      history.append(item);
    }
    if (['Architecture','Done'].includes(c.approval)) actions.prepend(button(gate[c.approval], () => {
      const action = c.approval === 'Architecture' ? 'Approve the plan and start Architecture now? The team runs until a decision or blocker.' : 'Accept delivery?';
      if (confirm(`Reviewed the evidence for #${id}? ${action}`)) act('approve',c.approval);
    }, 'primary'));
  }).catch(warn);
}
function tile(card) {
  const node = button('', () => inspect(card.id,card.session), 'tile');
  node.id = `card-${card.session.data.sessionId}-${card.id}`;
  node.setAttribute('aria-haspopup','dialog');
  const meta = el('span',null,'tile-meta');
  const priority = card.priority === 'Normal' ? '' : ` · ${card.priority} priority`;
  const decision = gate[card.controls.approval];
  const stage = stageLabel(card);
  const status = card.session.offline ? `Offline · ${stage}` :
    decision || (card.problem ? 'Blocked · ' : card.pending ? 'Running · ' : '') + stage;
  const tone = card.session.offline || card.problem || decision ? 'attention' :
    card.pending || card.workerStatus === 'running' || card.stage === 'Done' || card.stage === 'Adopted' ? 'progress' : '';
  meta.append(el('small',`#${card.id}${priority}`),el('b',status,tone));
  node.append(el('span',card.request,'tile-title'),meta);
  if (sessions.length > 1) {
    const place = (card.pending && card.startedIn) || card.createdIn;
    const source = el('small',shortId(card.sessionId),'tile-source');
    if (place) source.prepend(el('span',locationText(place)));
    node.append(source);
  }
  return node;
}
function render() {
  const combined = allCards();
  const approvals = combined.filter(c => c.controls.approval);
  showWorkspace();
  $('h1').textContent = page === 'Board' ? 'Delivery board' : page;
  $('#subtitle').textContent = subtitles[pages.indexOf(page)];
  $('nav').replaceChildren(...pages.map((name,index) => {
    const tab = button(name, () => { page = name; render(); $('nav').children[index].focus(); });
    tab.prepend(icon(paths[index]));
    if (name === 'Approvals') tab.append(el('span',approvals.length,approvals.length ? 'badge pending' : 'badge'));
    if (name === page) tab.setAttribute('aria-current','page');
    return tab;
  }));
  content.replaceChildren();
  if (page === 'Board') {
    const tasks = combined.filter(c => c.controls.task);
    const metrics = el('section',null,'metrics');
    for (const [label,value,hint,target] of [
      ['Open tasks',tasks.filter(c => c.stage !== 'Done').length,`${tasks.filter(c => c.pending).length} running`],
      ['Approvals',approvals.length,approvals.length ? 'Waiting for you →' : 'None pending','Approvals'],
      ['Team roles',Object.keys(state.team).length,`${Object.values(state.selectedModels).filter(Boolean).length} model overrides`,'Team'],
      ['Completed',tasks.filter(c => c.stage === 'Done').length,'Accepted deliveries'],
    ]) {
      const metric = target ? button('',() => $('nav').children[pages.indexOf(target)].click()) : el('div');
      metric.append(el('span',label),el('b',value),el('small',hint));
      if (target === 'Approvals' && value) metric.className = 'pending';
      metrics.append(metric);
    }
    const grid = el('div', null, 'board');
    content.append(metrics, grid);
    state.columns.forEach((name,index) => {
      const cards = tasks.filter(c => c.column === index).sort((a,b) => state.priorities.indexOf(a.priority) - state.priorities.indexOf(b.priority));
      const lane = el('section',null,'lane'), heading = el('div',null,'row');
      heading.append(el('h3',name),el('small',cards.length));
      lane.append(heading, ...cards.map(tile));
      if (!cards.length) lane.append(index ? el('p',['','No builds in progress','No checks pending','No accepted deliveries'][index],'empty') : button('＋ Add a request', () => $('#create').click(), 'tile'));
      grid.append(lane);
    });
    const flow = el('section',null,'flow');
    flow.append(el('h3','Delivery workflow'));
    const steps = el('div');
    for (const phase of ['EM selects team','Product','Positioning if needed','Your approval','EM architecture','Specialists','Review','Security','QA','Product','Launch kit if needed','Your acceptance']) {
      if (steps.childElementCount) steps.append(' → ');
      steps.append(el(phase.startsWith('Your') ? 'b' : 'span',phase));
    }
    flow.append(steps);
    content.append(flow);
  } else if (page === 'Team') {
    const groups = [
      ['Planning', ['manager','product','marketing']],
      ['Implementation', ['frontend','backend','devops']],
      ['Verification', ['reviewer','security','qa']],
    ];
    for (const [title,roles] of groups) {
      const group = el('section',null,'roster');
      group.append(el('h2',title));
      const rows = el('div');
      for (const role of roles) {
        const member = state.team[role];
        const row = el('article');
        const identity = el('div');
        identity.append(el('h3',member.title),el('small',member.skill ?? 'Role instructions'));
        if (member.architectureSkill) identity.append(el('div',member.architectureSkill,'architecture-skill'));
        const current = state.selectedModels[role];
        const picker = button('', () => chooseModel(role), 'model-button');
        picker.id = `model-${role}`;
        picker.setAttribute('aria-label', `${member.title} model: ${current || 'OMP routing'}`);
        picker.setAttribute('aria-haspopup', 'dialog');
        picker.append(el('span', current || 'OMP routing', current ? 'override' : ''),icon('M6 9l6 6 6-6'));
        row.append(identity,el('p',member.duty),picker);
        rows.append(row);
      }
      group.append(rows);
      content.append(group);
    }
  } else if (page === 'Agents' || page === 'Skills') {
    const list = el('div',null,'list');
    for (const entry of page === 'Agents' ? state.agents : state.skills) {
      const box = el('article',null,'box');
      box.append(el('h3',entry.name || entry.id),el('p',entry.description || [entry.status,entry.model,entry.progress != null ? `${entry.progress}%` : ''].filter(Boolean).join(' · ')));
      list.append(box);
    }
    content.append(list);
  } else {
    const cards = page === 'Approvals' ? approvals : combined.filter(c => !c.controls.task);
    if (!cards.length) content.append(el('p',page === 'Approvals' ? 'No decisions waiting for you.' : 'Open a task and choose Record lesson.','empty'));
    const grid = el('div',null,'team');
    grid.append(...cards.map(tile));
    content.append(grid);
  }
}
async function sync() {
  if (sending || document.hidden) return;
  const stamp = generation;
  await Promise.all(sessions.map(async session => {
    if (session.polling) return;
    session.polling = true;
    try {
      const previous = session.data;
      const update = await api('state?since=' + (previous?.revision ?? ''), undefined, session);
      if (stamp !== generation || !sessions.includes(session)) return;
      const offline = session.offline;
      const moved = update.current?.directory !== previous?.current.directory || update.current?.branch !== previous?.current.branch;
      const changed = updateSession(session,update) || update.cards || offline || (session === active && page === 'Agents' &&
        JSON.stringify(previous.agents) !== JSON.stringify(update.agents));
      if (changed) render();
      else if (moved) showWorkspace();
      if (changed && session === active && selected && dialog.open) {
        const before = previous?.cards.find(card => card.id === selected);
        const after = state.cards.find(card => card.id === selected);
        if (!offline && before?.revision !== undefined && before.revision === after?.revision &&
            previous.modelRevision === state.modelRevision) return;
        const draft = $('.card-controls:disabled') && $('.task-agents');
        if (draft) {
          if (!draft.disabled) {
            const editing = draft.contains(document.activeElement);
            draft.disabled = true;
            draft.parentElement.open = true;
            const feedback = draft.querySelector('[role=status]');
            feedback.className = 'warning';
            feedback.textContent = 'Board changed. Reload to review the latest settings before editing.';
            const reload = button('Discard edits and reload', () => inspect(selected));
            reload.setAttribute('aria-describedby',feedback.id);
            draft.after(reload);
            if (editing) reload.focus();
          }
        } else inspect(selected);
      }
    } catch (error) {
      if (stamp !== generation || !sessions.includes(session)) return;
      if (session.data && !session.offline) {
        session.offline = true;
        render();
        if (session === active && selected && dialog.open) inspect(selected);
      } else if (!session.data) $('#notice').textContent = 'Restart OMP and open /factory-web.';
    } finally { session.polling = false; }
  }));
  const offline = sessions.filter(s => s.offline || !s.data).length;
  $('#connection').textContent = offline ? `${offline} offline` : sessions.some(s => s.data.busy) ? '● Working' : '● Connected';
}
$('#sessions').onclick = () => state && sessionList();
$('#close').onclick = () => dialog.close();
dialog.onclose = () => {
  // Saving or syncing replaces the tile that originally opened the dialog.
  if (!dialog.open && selected && (dialog.contains(document.activeElement) || document.activeElement === document.body)) {
    (document.getElementById(`card-${state.sessionId}-${selected}`) ?? $('#create')).focus();
  }
};
$('#create').onclick = () => state && compose('new','What should we build?');
sync();
setInterval(sync, 1800);
