// The annotation page header carries both entries into a batch: "Continuous"
// and "Multi-select" sit next to each other, never both at once. Multi-select
// swaps itself for Exit / Select all / Clear, and the checkboxes only exist
// while it is on.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');
const POOL_KEY = 'dsh.prompt-pool.v1';
const NOTES_KEY = 'dsh.prompt-pool.notes.v1';
const registrations = [];
const store = new Map();

let cells = [];
let cursor = 0;
const resetHooks = () => { cursor = 0; };
const slot = (init) => {
  const index = cursor++;
  if (!(index in cells)) cells[index] = typeof init === 'function' ? init() : init;
  return index;
};

const reactStub = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  Fragment: 'Fragment',
  useState: (init) => {
    const index = slot(init);
    return [cells[index], (next) => { cells[index] = typeof next === 'function' ? next(cells[index]) : next; }];
  },
  useRef: (init) => cells[slot(() => ({ current: init }))],
  useMemo: (factory) => { slot(() => null); return factory(); },
  useCallback: (fn) => { slot(() => fn); return fn; },
  useEffect: () => { cursor += 1; },
  useSyncExternalStore: (subscribe, getSnapshot) => {
    const value = getSnapshot();
    return value && typeof value === 'object' && 'open' in value ? { ...value, open: true } : value;
  },
};

global.window = {
  __ModuleLoader__: {
    load(spec) {
      spec.factory((name) => {
        if (name === 'react') return reactStub;
        throw new Error('unexpected require: ' + name);
      }).apply({
        effect: (fn) => { const dispose = fn(); return typeof dispose === 'function' ? dispose : () => {}; },
        get: (name) => (name === 'betterSidebar'
          ? { registerTab: (descriptor) => { registrations.push({ slot: 'betterSidebar.tab', component: descriptor.component }); return () => {}; } }
          : undefined),
        inject: (deps, cb) => { if (typeof cb === 'function') cb({ get: () => undefined }); return () => {}; },
        locale: { register: () => () => {}, bind: () => (key) => key, subscribe: () => () => {}, getLocale: () => ({ id: 'zh' }) },
        slots: {
          inject: (key, cb) => { const dispose = cb(); return typeof dispose === 'function' ? dispose : () => {}; },
          register: (options, component) => { registrations.push({ slot: options.name, component }); return () => {}; },
        },
        layout: { selectPanel: () => {} },
      });
    },
  },
  addEventListener: () => {},
  setTimeout: () => 0,
  clearTimeout: () => {},
  location: { reload: () => {} },
};
global.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
};

const note = (id, body, order) => ({
  id, sessionId: 's1', nodeKey: 'node-1', quote: 'q' + order, prefix: '', suffix: '',
  offset: order * 10, order, kind: 'comment', body, images: [], createdAt: order, updatedAt: order,
});
store.set(POOL_KEY, JSON.stringify({ version: 2, seeded: 2, categories: [], settings: {}, items: [], tray: [] }));
store.set(NOTES_KEY, JSON.stringify({ version: 1, items: [note('n1', 'b1', 1), note('n2', 'b2', 2)] }));

new Function('window', 'localStorage', 'require', source)(global.window, global.localStorage, () => reactStub);
const page = registrations.find((entry) => entry.slot === 'betterSidebar.tab');
const pageProps = {
  sessionId: 's1',
  scope: { sessionId: 's1' },
  useWorkspaces: () => ({
    items: [{ id: 'w1', workspaceId: 'w1', name: 'W', sessionIds: ['s1'] }],
    currentId: 'w1',
  }),
};

const nodes = (node, out) => {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((child) => nodes(child, out)); return out; }
  out.push(node);
  if (node.children) node.children.forEach((child) => nodes(child, out));
  return out;
};
const textOf = (node) => {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object') return '';
  if (Array.isArray(node)) return node.map(textOf).join('');
  return (node.children || []).map(textOf).join('');
};
const render = () => {
  resetHooks();
  const out = page.component(pageProps);
  resetHooks();
  return out && typeof out.type === 'function' ? out.type(out.props || pageProps) : out;
};
const headerButtons = (tree) => {
  const head = nodes(tree, []).find((node) => String(node.props && node.props.className || '') === 'pp-head-tools');
  return head ? nodes(head, []).filter((node) => node.type === 'button') : [];
};
const labels = (tree) => headerButtons(tree).map((node) => textOf(node));
const buttonByText = (tree, label) => headerButtons(tree).find((node) => textOf(node) === label);
// Paragraph annotation lives inside the field now, next to Save as prompt.
const fieldButtons = (tree) => {
  const bar = nodes(tree, []).find((node) => String(node.props && node.props.className || '') === 'pp-compose-trailing');
  return bar ? nodes(bar, []).filter((node) => node.type === 'button') : [];
};
const fieldLabels = (tree) => fieldButtons(tree).map((node) => textOf(node));
const fieldButtonByText = (tree, label) => fieldButtons(tree).find((node) => textOf(node) === label);
let notesCells = [];
const notesTree = (tree) => {
  const element = nodes(tree, []).find((node) => typeof node.type === 'function' && node.type.name === 'NotesView');
  if (!element) return null;
  const outer = cells;
  cells = notesCells;
  resetHooks();
  const output = element.type(element.props);
  notesCells = cells;
  cells = outer;
  return output;
};
const checkboxes = (tree) => {
  const view = notesTree(tree);
  return view ? nodes(view, []).filter((node) => node.type === 'input'
    && String(node.props && node.props.className || '').indexOf('pp-note-check') >= 0) : [];
};

const failures = [];
const check = (ok, label) => {
  if (ok) console.log('[ok] ' + label);
  else { failures.push(label); console.error('[fail] ' + label); }
};

let tree = render();
// ScopeBar order: annotations, prompts, shared.
const scope = nodes(tree, []).find((node) => typeof node.type === 'function' && node.type.name === 'ScopeBar');
if (scope) nodes(scope.type(scope.props || {}), []).filter((node) => node.type === 'button')[0].props.onClick();
tree = render();

check(labels(tree).indexOf('note.pick.page') < 0, 'the header leaves Continuous to the field');
check(labels(tree).indexOf('note.review.multiSelect') >= 0, 'the header offers Multi-select');
check(fieldLabels(tree).indexOf('note.pick.page') >= 0, 'the field offers Paragraph annotation');
check(fieldLabels(tree).indexOf('note.pick.page') < fieldLabels(tree).indexOf('summary.savePrompt'),
  'Continuous sits before Save as prompt, inside the field');
check(checkboxes(tree).length === 0, 'single mode keeps the row checkboxes off');
const pageView = notesTree(tree);
check(pageView !== null && !nodes(pageView, []).some((node) => String(node.props && node.props.className || '') === 'pp-notes-head'),
  'the page leaves no empty head strip where the button used to sit');

// First-run discovery: a dismissible tip above the list, and an onboarding
// card when there is nothing to list yet.
const coach = (tree) => {
  const view = notesTree(tree);
  return view ? nodes(view, []).filter((node) => String(node.props && node.props.className || '') === 'pp-notes-coach') : [];
};
check(coach(tree).length === 1, 'a first-run tip explains right-click annotation');
const dismiss = nodes(coach(tree)[0], []).find((node) => node.type === 'button');
check(Boolean(dismiss) && textOf(dismiss) === 'note.coach.dismiss', 'the tip can be dismissed');
if (dismiss) dismiss.props.onClick();
tree = render();
check(coach(tree).length === 0, 'dismissing the tip keeps it gone');
check(JSON.parse(store.get(POOL_KEY)).settings.noteCoachSeen === true, 'dismissing the tip is remembered');
check(source.indexOf('coach: state.settings.noteCoachSeen !== true && notesList.length > 0') >= 0,
  'an empty list leaves the tip to the onboarding card');
check(source.indexOf('if (pool.settings.noteCoachSeen !== true) poolActions.setSetting(\'noteCoachSeen\', true);') >= 0,
  'saving the first note retires the tip');
check(source.indexOf("title: translate('note.emptyTitle')") >= 0
  && source.indexOf("h(EmptyGuide, {") >= 0,
  'an empty annotation list opens with the shared guide');
check(source.indexOf("'note.onboard.batch': '或打开「开始段落批注」，逐段点选'") >= 0,
  'the guide names the field chip by its full label');
check(/icon\('pickRun'\),\s*\n\s*translate\(pickingHere \? 'note\.pick\.stop' : 'note\.pick\.page'\)/.test(source),
  'the field chip draws the run mark, not the selection pointer');
check(source.indexOf("case 'pickRun':") >= 0
  && source.indexOf("icon('pickRun')") >= 0
  && source.indexOf("icon: 'pickRun'") >= 0,
  'Paragraph annotation carries a mark of its own, apart from the selection pointer');

const enter = buttonByText(tree, 'note.review.multiSelect');
if (enter) enter.props.onClick();
tree = render();
check(fieldLabels(tree).indexOf('note.pick.page') < 0, 'Multi-select hides Paragraph annotation');
check(labels(tree).indexOf('note.review.exitMulti') >= 0, 'Multi-select swaps itself for Exit');
check(labels(tree).indexOf('note.review.selectAll') >= 0, 'Multi-select offers Select all');
check(labels(tree).indexOf('note.review.clearAll') >= 0, 'Multi-select offers Clear selection');
check(checkboxes(tree).length === 2 && checkboxes(tree).every((node) => node.props.checked === true),
  'multi-select ticks every annotation');

const leave = buttonByText(tree, 'note.review.exitMulti');
if (leave) leave.props.onClick();
tree = render();
check(fieldLabels(tree).indexOf('note.pick.page') >= 0, 'leaving multi-select restores Paragraph annotation');
check(labels(tree).indexOf('note.review.multiSelect') >= 0, 'leaving multi-select restores the Multi-select button');

const start = fieldButtonByText(tree, 'note.pick.page');
if (start) start.props.onClick();
tree = render();
check(labels(tree).indexOf('note.review.multiSelect') < 0, 'paragraph annotation hides Multi-select');
check(source.indexOf("closestOf(event.target, '.pp-pick-bar, .pp-page, .pp-panel, .pp-note-layer, .pp-modal')") >= 0,
  'a press on the field chip reaches its click handler instead of ending the pick');
check(fieldLabels(tree).indexOf('note.pick.stop') >= 0, 'picking turns Continuous into End paragraph annotation');

const stop = fieldButtonByText(tree, 'note.pick.stop');
if (stop) stop.props.onClick();
tree = render();
check(fieldLabels(tree).indexOf('note.pick.page') >= 0 && fieldLabels(tree).indexOf('note.pick.stop') < 0,
  'ending paragraph annotation restores the Continuous label');
check(labels(tree).indexOf('note.review.multiSelect') >= 0, 'ending paragraph annotation brings Multi-select back');
check((source.match(/tone: 'note',\s*\n(?:\s+busy: false,\s*\n)?\s+generated: notesShownGenerated/g) || []).length === 2, 'both annotation composers follow the tab theme');
check(source.indexOf("'.pp-compose.pp-compose-note{--pp-compose-accent:var(--pp-annotation,var(--pp-note))}'") >= 0,
  'the annotation composer border uses the annotation theme colour');
check(source.indexOf("border:1px dashed var(--pp-compose-border)") >= 0,
  'the queue border shares the composer border colour');
check(!source.includes('.pp-notes-row:hover .pp-row-actions') && source.indexOf('onOpen: (image) => openImage(image, note.images)') >= 0,
  'annotation rows keep their icons fixed and let pictures open for stepping');
check(source.indexOf("className: 'pp-notes-media'") >= 0 && source.indexOf("'data-batch': single ? undefined : 'true'") >= 0,
  'annotation thumbnails sit at the row tail and the batch keeps its own lane');
check(source.indexOf('.pp-notes-row + .pp-notes-row{border-top-color:') >= 0,
  'consecutive annotations are divided by a hairline');

for (const failure of failures) console.error('[fail]', failure);
console.log(failures.length === 0
  ? '[ok] annotation modes share the header and stay exclusive'
  : `[fail] ${failures.length} check(s)`);
if (failures.length > 0) process.exitCode = 1;
