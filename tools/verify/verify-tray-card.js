// The send-queue card: an empty queue keeps a quiet strip at the bottom, and a
// queued row wears one mark that says what it is instead of a word chip.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');
const STORAGE_KEY = 'dsh.prompt-pool.v1';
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
  useMemo: (factory) => cells[slot(factory)],
  useCallback: (fn) => cells[slot(() => fn)],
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
        effect: (fn) => fn() || (() => {}),
        get: (name) => (name === 'betterSidebar'
          ? {
              registerTab: (descriptor) => { registrations.push({ slot: 'betterSidebar.tab', component: descriptor.component }); return () => {}; },
              updateTab: () => {},
            }
          : undefined),
        inject: (deps, cb) => { cb({ get: () => undefined }); },
        locale: { register: () => () => {}, bind: () => (key) => key, subscribe: () => () => {}, getLocale: () => ({ id: 'zh' }) },
        slots: {
          inject: (key, cb) => { cb(); },
          register: (options, component) => { registrations.push({ slot: options.name, component }); },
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
global.localStorage = { getItem: (key) => (store.has(key) ? store.get(key) : null), setItem: (key, value) => store.set(key, String(value)) };

const panelProps = {
  sessionId: 's1',
  initialScope: 'workspace',
  useInput: () => ({ draft: '', phase: 'plain', queue: [], attachmentIds: [] }),
  inputActions: {
    captureInsertion: () => ({ start: 0, end: 0, draftRev: 1 }),
    insertText: () => true,
    setDraft: () => {},
    submit: () => {},
    addAttachments: () => {},
    removeAttachment: () => {},
    pruneAttachments: () => {},
    persistDraft: () => {},
  },
  useWorkspaces: () => ({ items: [{ id: 'w1', workspaceId: 'w1', name: 'W', sessionIds: ['s1'] }], currentId: 'w1' }),
  useSession: () => ({}),
};

const data = (settings, items, tray) => JSON.stringify({ version: 2, seeded: 2, categories: [], settings, items, tray });

const nodes = (node, out) => {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((child) => nodes(child, out)); return out; }
  out.push(node);
  if (node.children) node.children.forEach((child) => nodes(child, out));
  return out;
};
const texts = (node, out) => {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) node.forEach((child) => texts(child, out));
  else if (node && typeof node === 'object' && node.children) node.children.forEach((child) => texts(child, out));
  return out;
};
const byName = (tree, name) => nodes(tree, []).filter((node) => typeof node.type === 'function' && node.type.name === name);
const byClass = (tree, name) => nodes(tree, []).filter((node) => node.props && String(node.props.className || '').split(' ').indexOf(name) >= 0);
// The pool list behind the card also draws type marks, so a queued row is read
// through its own chip rather than by counting marks on the whole panel.
const chipMarks = (tree) => byClass(tree, 'pp-chip').map((chip) => byName(chip, 'TypeMark')[0] || null);

const load = (settings, items, tray) => {
  store.set(STORAGE_KEY, data(settings, items, tray));
  delete global.window.__dshPromptPoolStoreV1;
  const before = registrations.length;
  new Function('window', 'localStorage', 'require', source)(global.window, global.localStorage, () => reactStub);
  const entry = registrations.slice(before).find((candidate) => candidate.slot === 'conversation.input.overlay');
  active = entry;
  cells = [];
  resetHooks();
  const out = entry.component(panelProps);
  resetHooks();
  return out && typeof out.type === 'function' ? out.type(out.props || panelProps) : out;
};
let active = null;
const paint = () => {
  resetHooks();
  const out = active.component(panelProps);
  resetHooks();
  return out && typeof out.type === 'function' ? out.type(out.props || panelProps) : out;
};

const failures = [];
const fail = (message) => failures.push(message);

const ITEMS = [
  { id: 'i1', group: 'workspace:w1', title: '一', body: '第一条', images: [], type: 'idea' },
  { id: 'i2', group: 'workspace:w1', title: '二', body: '第二条', images: [], type: '' },
];

// The composer at the foot is the only card: the queue lists above it, the
// body below it, and nothing is hidden behind a mode switch.

const TAIL = [
  { key: 'k1', itemId: 'i1', body: '第一条', images: [], type: 'prompt', source: null },
  { key: 'k2', itemId: 'i2', body: '第二条', images: [], type: 'prompt', source: null },
];
const textareaOf = (tree) => byClass(tree, 'pp-compose-text')[0] || null;
const checkboxes = (tree) => nodes(tree, []).filter((node) => node.type === 'button'
  && String((node.props || {}).className || '').split(' ').indexOf('pp-check') >= 0);
const pills = (tree) => nodes(tree, []).filter((node) => node.type === 'button'
  && String((node.props || {}).className || '').split(' ').indexOf('pp-summary-mode') >= 0);
// The list starts in single mode: the header's Multi-select button is what
// turns the row checkboxes on.
const enterMulti = () => {
  const button = nodes(paint(), []).find((node) => node.type === 'button'
    && texts(node, []).join('') === 'note.review.multiSelect');
  if (!button) { fail('the panel offers no multi-select button'); return paint(); }
  button.props.onClick({ stopPropagation() {} });
  return paint();
};

// 1. An empty queue keeps the composer, with no rows and no send.
{
  const tree = load({}, ITEMS, []);
  if (byClass(tree, 'pp-chip').length !== 0) fail('an empty queue rendered rows');
  const area = textareaOf(tree);
  if (!area) fail('the empty queue lost the composer');
  else if (area.props.value !== '') fail('the empty composer is not empty');
  if (!area || area.props.placeholder !== 'summary.idleHint') fail('the idle composer does not say how to fill it');
  const send = nodes(tree, []).find((node) => node.type === 'button'
    && String((node.props || {}).className || '').indexOf('pp-compose-send') >= 0);
  if (!send) fail('the composer has no send button');
  else if (!send.props.disabled) fail('the empty composer offers to send');
  else if (send.props.title !== 'summary.send') fail('the send circle has no label');
}

// 2. A queued prompt wears its type mark, not a word chip.
{
  const tree = load({}, ITEMS, [TAIL[0]]);
  const marks = chipMarks(tree);
  if (marks.length !== 1) fail(`a one-row queue rendered ${marks.length} type mark(s), expected 1`);
  else {
    if (marks[0].props.name !== 'bulb') fail(`the idea prompt wore "${marks[0].props.name}", expected bulb`);
    if (marks[0].props.tone !== '#f97316') fail(`the idea mark wore tone ${marks[0].props.tone}`);
    if (marks[0].props.title !== 'prompt.type.idea') fail(`the idea mark titled "${marks[0].props.title}"`);
  }
  if (byClass(tree, 'pp-chip-source').length !== 0) fail('the word chip is still rendered next to the mark');
}

// 2b. The queue folds from its header and keeps its count visible.
{
  let tree = load({}, ITEMS, TAIL);
  const toggle = () => nodes(tree, []).find((node) => node.type === 'button'
    && String((node.props || {}).className || '').split(' ').indexOf('pp-compose-dock-toggle') >= 0);
  const dock = () => byClass(tree, 'pp-compose-dock')[0];
  let button = toggle();
  if (!button) fail('the queue has no collapse control');
  else {
    if (button.props['aria-expanded'] !== 'true') fail('the queue does not start expanded');
    if (byClass(tree, 'pp-tray').length !== 1) fail('the expanded queue hides its rows');
    button.props.onClick({});
    tree = paint();
    button = toggle();
    if (byClass(tree, 'pp-tray').length !== 0) fail('collapsing the queue left its rows');
    if (!button || button.props['aria-expanded'] !== 'false') fail('the collapsed queue does not say it is collapsed');
    if (!dock() || String(dock().props.className).indexOf('is-collapsed') < 0) fail('the collapsed queue lost its class');
    if (byClass(tree, 'pp-compose-dock-hint').length === 0) fail('the collapsed queue lost its count');
    if (byClass(tree, 'pp-compose-action').length !== 0) fail('the collapsed queue still offers Clear');
    if (byClass(tree, 'pp-compose-release').length !== 0) fail('the collapsed queue still offers Send');
    button.props.onClick({});
    tree = paint();
    if (byClass(tree, 'pp-tray').length !== 1) fail('expanding the queue did not bring the rows back');
    if (byClass(tree, 'pp-compose-action').length === 0) fail('expanding the queue did not bring Clear back');
    if (byClass(tree, 'pp-compose-release').length === 0) fail('expanding the queue did not bring Send back');
  }
}

// 3. An annotation row wears the annotation's own kind.
{
  const tray = [{
    key: 'k2', itemId: '', body: '【原文】x', images: [], type: 'annotation',
    source: { noteId: 'n1', kind: 'disagree', quote: 'x', body: 'y', order: 1 },
  }];
  const tree = load({}, ITEMS, tray);
  const mark = chipMarks(tree)[0];
  if (!mark) fail('the annotation row rendered no mark');
  else {
    if (mark.props.name !== 'x') fail(`the disagree annotation wore "${mark.props.name}", expected x`);
    if (mark.props.tone !== '#ef4444') fail(`the disagree mark wore tone ${mark.props.tone}`);
  }
}

// 4. A reviewed batch wears the summary mark; a prompt whose pool item is gone
//    falls back to the plain prompt glyph.
{
  const tray = [
    { key: 'k3', itemId: '', body: '【原文】x', images: [], type: 'review', source: null },
    { key: 'k4', itemId: 'gone', body: '脱离池子的一条', images: [], type: 'prompt', source: null },
  ];
  const tree = load({}, ITEMS, tray);
  const marks = chipMarks(tree);
  if (marks.length !== 2) fail(`two queued rows rendered ${marks.length} mark(s)`);
  else {
    if (marks[0].props.name !== 'review') fail(`the reviewed batch wore "${marks[0].props.name}"`);
    if (marks[1].props.name !== 'prompt') fail(`the orphaned prompt wore "${marks[1].props.name}", expected prompt`);
  }
}

// 5. A queued row can be reordered, edited and dropped — never duplicated.
{
  const tree = load({}, ITEMS, [TAIL[0]]);
  const chip = byClass(tree, 'pp-chip')[0];
  const actions = nodes(chip, []).filter((node) => typeof node.type === 'function' && node.type.name === 'IconButton' && node.props);
  const names = actions.map((node) => node.props.label);
  if (names.indexOf('tray.duplicate') >= 0) fail('a queued row still offers a duplicate action');
  for (const label of ['row.up', 'row.down', 'row.edit', 'tray.remove']) {
    if (names.indexOf(label) < 0) fail(`a queued row lost its ${label} action`);
  }
  if (source.includes('duplicateTray')) fail('the duplicate action survived in the actions object');
}

// 6. Ticking rows fills the composer in list order; the row's route marks its
//    line; taking a pick back keeps the typed text and offers a regenerate.
{
  load({}, ITEMS, []);
  let tree = enterMulti();
  const checks = checkboxes(tree);
  if (checks.length !== 2) fail(`the list offered ${checks.length} checkbox(es), expected 2`);
  checks.forEach((check) => check.props.onClick({ stopPropagation() {} }));
  tree = paint();
  let area = textareaOf(tree);
  if (!area) fail('the composer vanished after ticking');
  else {
    const value = String(area.props.value || '');
    if (value.indexOf('1. 第一条') < 0) fail('the first pick is missing from the draft');
    if (value.indexOf('2. 第二条') < 0) fail('the second pick is not numbered second');
  }
  const route = pills(tree).filter((pill) => texts(pill, []).indexOf('summary.mode.execute.short') >= 0);
  if (route.length !== 2) fail(`the ticked rows rendered ${route.length} immediate pills, expected 2`);
  else {
    route[1].props.onClick({ stopPropagation() {} });
    tree = paint();
    area = textareaOf(tree);
    const value = String((area && area.props.value) || '');
    if (value.indexOf('2. summary.mark.execute 第二条') < 0) fail('the second line lost its immediate mark');
    if (value.indexOf('summary.mark.execute 第一条') >= 0) fail('the first line picked up the second row route');
  }
  area = textareaOf(tree);
  area.props.onChange({ target: { value: 'edited draft' } });
  tree = paint();
  checks[0].props.onClick({ stopPropagation() {} });
  tree = paint();
  area = textareaOf(tree);
  if (!area || area.props.value !== 'edited draft') fail('a fresh tick overwrote the typed draft');
  const regenerate = nodes(tree, []).find((node) => node.type === 'button' && texts(node, []).indexOf('summary.regenerate') >= 0);
  if (!regenerate) fail('a stale draft offers no way to regenerate');
  else {
    regenerate.props.onClick();
    tree = paint();
    area = textareaOf(tree);
    if (!area || String(area.props.value).indexOf('1. summary.mark.execute 第二条') < 0) fail('regenerating did not rebuild the draft');
  }
}

// 7. Source-level: the pieces this relies on are still in one place.
{
  if (!source.includes('function trayMarkOf(entry, items)')) fail('trayMarkOf is missing');
  if (!source.includes('const mark = trayMarkOf(entry, props.items);')) fail('the row no longer asks trayMarkOf for its mark');
  if (source.includes('pp-chip-source')) fail('the word chip markup or its CSS survived');
  if (!source.includes("'.pp-compose{")) fail('the composer shell has no style of its own');
  if (source.includes('pp-queue-strip-empty')) fail('the old empty-queue strip survived');
}

for (const message of failures) console.error('[fail]', message);
console.log(failures.length === 0 ? '[ok] the composer is the one card, and a row wears one mark' : '[fail] ' + failures.length + ' check(s)');
if (failures.length > 0) process.exitCode = 1;
