const $ = selector => document.querySelector(selector);
const dialog = $('dialog'), detail = $('#detail'), content = $('#content');
const key = location.hash.slice(1) || sessionStorage.getItem('factory');
if (key) sessionStorage.setItem('factory', key);
history.replaceState(null, '', '/');
let state, page = 'Board', sending = false, selected, generation = 0;
const pages = ['Board', 'Approvals', 'Team', 'Agents', 'Learning', 'Skills'];
const gate = {Ready:'Approve specification', Done:'Accept delivery', Applying:'Approve skill change', Adopted:'Accept learning'};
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
  for (const [value, name] of options) menu.add(new Option(name, value, false, value === current));
  menu.onchange = () => change(menu.value);
  field.append(menu);
  return field;
}
async function api(path, command) {
  const response = await fetch('/api/' + path, {
    method: command ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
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
async function send(action, value = '', id, role, revision = state.revision) {
  if (sending) return;
  sending = true;
  generation++;
  try {
    state = await api('action', { action, id, value, role, revision });
    $('#notice').textContent = '';
    if (action === 'new' || action === 'learn') {
      page = action === 'new' ? 'Board' : 'Learning';
      id = state.cards.at(-1).id;
    }
    render();
    if (id) inspect(id);
  } catch (error) { warn(error); }
  finally { sending = false; }
}
function compose(action, title, id) {
  selected = undefined;
  const revision = state.revision;
  const form = el('form'), input = el('textarea'), label = el('label', title);
  input.required = true;
  input.maxLength = 6000;
  label.append(input);
  form.append(label, el('button', action === 'new' ? 'Create task' : 'Save feedback', 'primary'));
  form.onsubmit = e => { e.preventDefault(); send(action, input.value, id, undefined, revision); };
  detail.replaceChildren(form);
  dialog.showModal();
  input.focus();
}
function inspect(id) {
  const card = state.cards.find(c => c.id === id);
  if (!card) return;
  selected = id;
  const revision = state.revision, c = card.controls;
  const act = (name, value) => send(name, value, id, undefined, revision);
  const actions = el('div', null, 'actions');
  detail.replaceChildren(el('small', `#${id} / ${card.stage}`), el('h2', card.request));
  if (card.problem) detail.append(el('p', card.problem, 'warning'));
  if (card.plan) detail.append(el('p', 'Implementation: ' + card.plan.join(' → ')));
  if (c.approval) detail.append(el('p', 'Your decision · ' + gate[c.approval], 'warning'));
  if (c.step && c.step !== 'Applying') {
    const title = state.team[state.owner[c.step]]?.title || 'Main';
    detail.append(el('p', `Next: ${title} · ${c.step}`));
    if (c.task) actions.append(button('Run team', () => act('run'), 'primary'));
    actions.append(button('Step: ' + c.step, () => act('step')));
  }
  if (card.pending) actions.append(button('Stop work', () => confirm('Interrupt this assignment and keep edits?') && act('stop')));
  if (['Applying','Adopted'].includes(c.approval) || c.step === 'Applying') detail.append(el('p','Use /factory → Learning for workspace skill changes.'));
  if (c.revise) actions.append(button('Request changes', () => compose('revise', 'What needs to change?', id)));
  if (c.task && !card.pending) actions.append(button('Record lesson', () => compose('learn', 'What did you learn?', id)));
  detail.append(actions);
  if (c.priority) detail.append(select('Priority', state.priorities.map(p => [p,p]), card.priority, v => act('priority',v)));
  if (c.staff) detail.append(select('Specialists', [['','Tech Lead decides'], ...state.staffingChoices.map(s => [s.join(','),s.join(' + ')])], card.staffing?.join(',') || '', v => act('staff',v)));
  if (c.skill) detail.append(select('Additional skill', [['','Automatic'], ...state.skills.map(s => [s.name,s.name])], card.skill || '', v => act('skill',v)));
  const history = el('div');
  detail.append(el('h3', 'Decisions & evidence'), history);
  dialog.showModal();
  api('history/' + id).then(events => {
    if (!history.isConnected) return;
    if (!events.length) history.append(el('p', 'No reports yet.', 'empty'));
    for (const event of events) {
      const item = el('details');
      item.open = !history.childElementCount;
      item.append(el('summary', event.label + (event.superseded ? ' · superseded' : '')));
      if (event.agent) item.append(el('small', [event.agent,event.model].filter(Boolean).join(' / ')));
      if (event.text) item.append(el('pre',event.text));
      history.append(item);
    }
    if (['Ready','Done'].includes(c.approval)) actions.prepend(button(gate[c.approval], () => {
      if (confirm(`Reviewed the evidence for #${id}? ${gate[c.approval]}?`)) act('approve',c.approval);
    }, 'primary'));
  }).catch(warn);
}
function tile(card) {
  const c = card.controls;
  const node = button('', () => inspect(card.id), 'tile');
  node.append(el('small', `#${card.id}  /  ${card.priority}`), el('p',card.request),
    el('span', gate[c.approval] || (card.problem ? 'Blocked · ' : card.pending ? 'Running · ' : '') + card.stage, c.approval || card.problem ? 'warning' : 'stage'));
  if (c.step) node.append(el('span', 'Next · ' + (state.team[state.owner[c.step]]?.title || c.step)));
  return node;
}
function render() {
  const approvals = state.cards.filter(c => c.controls.approval);
  $('#project').textContent = state.project;
  $('h1').textContent = page === 'Board' ? 'Delivery board' : page;
  $('nav').replaceChildren(...pages.map(name => {
    const tab = button(name === 'Approvals' ? `${name} (${approvals.length})` : name, () => { page = name; render(); $('nav').children[pages.indexOf(name)].focus(); });
    if (name === page) tab.setAttribute('aria-current','page');
    return tab;
  }));
  content.replaceChildren();
  if (page === 'Board') {
    if (approvals.length) content.append(button(`Your approval needed · ${approvals.length}   →`, () => { page = 'Approvals'; render(); }, 'warning flow'));
    const flow = el('div', null, 'flow');
    for (const phase of ['Manager','Product','Your approval','Tech Lead','Specialists','Review','Security','QA','Product','Your acceptance']) {
      if (flow.childElementCount) flow.append(' → ');
      flow.append(el(phase.startsWith('Your') ? 'b' : 'span', phase));
    }
    const grid = el('div', null, 'board');
    content.append(flow, grid);
    state.columns.forEach((name,index) => {
      const cards = state.cards.filter(c => c.controls.task && c.column === index).sort((a,b) => state.priorities.indexOf(a.priority) - state.priorities.indexOf(b.priority));
      const lane = el('section',null,'lane'), heading = el('div',null,'row');
      heading.append(el('h3',name),el('small',cards.length));
      lane.append(heading, ...cards.map(tile));
      if (!cards.length) lane.append(index ? el('p',['','No builds in progress','No checks pending','No accepted deliveries'][index],'empty') : button('＋ Add a request', () => $('#create').click(), 'tile'));
      grid.append(lane);
    });
  } else if (page === 'Team') {
    const grid = el('div',null,'team');
    for (const [role,member] of Object.entries(state.team)) {
      const box = el('article',null,'box');
      box.append(el('small', member.skill),el('h2',member.title),el('p',member.duty),select('Model', [['','OMP routing'],...state.models.map(m => [m,m])],state.selectedModels[role] || '',v => send('model',v,undefined,role)));
      grid.append(box);
    }
    content.append(grid);
  } else if (page === 'Agents' || page === 'Skills') {
    const list = el('div',null,'list');
    for (const entry of page === 'Agents' ? state.agents : state.skills) {
      const box = el('article',null,'box');
      box.append(el('h3',entry.name || entry.id),el('p',entry.description || [entry.status,entry.model,entry.progress != null ? `${entry.progress}%` : ''].filter(Boolean).join(' · ')));
      list.append(box);
    }
    content.append(list);
  } else {
    const cards = page === 'Approvals' ? approvals : state.cards.filter(c => !c.controls.task);
    if (!cards.length) content.append(el('p',page === 'Approvals' ? 'No decisions waiting for you.' : 'Open a task and choose Record lesson.','empty'));
    const grid = el('div',null,'team');
    grid.append(...cards.map(tile));
    content.append(grid);
  }
}
async function sync() {
  if (sending || document.hidden) return;
  const stamp = ++generation;
  try {
    const update = await api('state?since=' + (state?.revision ?? ''));
    if (stamp !== generation) return;
    const changed = update.cards || (page === 'Agents' && JSON.stringify(state.agents) !== JSON.stringify(update.agents));
    state = {...state,...update};
    $('#connection').textContent = state.busy ? '● Working' : '● Connected';
    if (changed) render();
    if (update.cards && selected && dialog.open) inspect(selected);
  } catch (error) { $('#connection').textContent = 'Disconnected · reopen /factory-web'; }
}
$('#close').onclick = () => dialog.close();
$('#create').onclick = () => state && compose('new','What should we build?');
sync();
setInterval(sync, 1800);
