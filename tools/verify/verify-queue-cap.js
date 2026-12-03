// The send queue is capped per workspace: the status line prints the room left
// (`N / 20`), and a twenty-first "add" is refused with a notice instead of growing
// the queue. Both the row action and the composer's "Add to queue" obey it.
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
const byClass = (tree, name) => nodes(tree, []).filter((node) => node.props && String(node.props.className || '').split(' ').indexOf(name) >= 0);
const byName = (tree, name) => nodes(tree, []).filter((node) => typeof node.type === 'function' && node.type.name === name);

let active = null;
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
const paint = () => {
  resetHooks();
  const out = active.component(panelProps);
  resetHooks();
  return out && typeof out.type === 'function' ? out.type(out.props || panelProps) : out;
};

const failures = [];
const fail = (message) => failures.push(message);
const trayLength = () => global.window.__dshPromptPoolStoreV1.get().tray.length;

const ITEMS = [
  { id: 'i1', group: 'workspace:w1', title: '一', body: '第一条', images: [], type: 'idea' },
  { id: 'i2', group: 'workspace:w1', title: '二', body: '第二条', images: [], type: '' },
];
const row = (index) => ({
  key: 'k' + index,
  itemId: 'i1',
  body: '第一条',
  images: [],
  targetWorkspaceId: 'w1',
  targetSessionId: '',
  type: 'prompt',
  source: null,
});
const queueButtons = (tree) => byName(tree, 'RowActionIcon').filter((node) => node.props && node.props.label === 'row.select');

// 1. Source level: the cap is one constant, the helper is shared, and the
//    status line asks for both numbers.
{
  if (!source.includes('const MAX_TRAY = 20;')) fail('MAX_TRAY is not 20');
  if (!source.includes('function trayRoomLeft(tray, workspaceId, sessionId)')) fail('trayRoomLeft is missing');
  if (!source.includes("translate('tray.selected', { n: entries.length, max: MAX_TRAY })")) fail('the status line does not print the cap');
  if (!source.includes("'共 {n} / {max} 条'")) fail('the Chinese status line lost its cap');
  if (!source.includes("'{n} / {max} queued'")) fail('the English status line lost its cap');
  const fullNotices = source.split("translate('tray.full'").length - 1;
  if (fullNotices < 2) fail(`only ${fullNotices} add path(s) report a full queue, expected 2`);
}

// 2. A full queue refuses the twenty-first row action.
{
  const tray = Array.from({ length: 20 }, (_, index) => row(index));
  const tree = load({}, ITEMS, tray);
  const buttons = queueButtons(tree);
  if (buttons.length !== 2) fail(`the list offered ${buttons.length} queue buttons, expected 2`);
  else buttons[0].props.onClick();
  paint();
  if (trayLength() !== 20) fail(`a full queue grew to ${trayLength()} row(s)`);
  if (global.window.__dshPromptPoolStoreV1.get().items.length !== 2) fail('a refused add still consumed the prompt');
}

// 3. The twentieth row still goes in.
{
  const tray = Array.from({ length: 19 }, (_, index) => row(index));
  const tree = load({ keepAfterQueue: true }, ITEMS, tray);
  const buttons = queueButtons(tree);
  if (buttons.length !== 2) fail(`the list offered ${buttons.length} queue buttons, expected 2`);
  else buttons[0].props.onClick();
  paint();
  if (trayLength() !== 20) fail(`the twentieth add left ${trayLength()} row(s)`);
}

// 4. The cap counts one workspace's rows only: another workspace's queue does
//    not block this one.
{
  const tray = Array.from({ length: 20 }, (_, index) => ({
    ...row(index),
    key: 'w2-' + index,
    targetWorkspaceId: 'w2',
  }));
  const tree = load({ keepAfterQueue: true }, ITEMS, tray);
  const buttons = queueButtons(tree);
  if (buttons.length !== 2) fail(`the other workspace offered ${buttons.length} queue buttons, expected 2`);
  else buttons[0].props.onClick();
  paint();
  if (trayLength() !== 21) fail(`a full other workspace blocked this one (tray ${trayLength()})`);
}

// 5. "Add to queue" from the composer obeys the same cap.
{
  const tray = Array.from({ length: 20 }, (_, index) => row(index));
  let tree = load({}, ITEMS, tray);
  const area = byClass(tree, 'pp-compose-text')[0];
  if (!area) fail('the composer is missing');
  else {
    area.props.onChange({ target: { value: '加一条' } });
    tree = paint();
    const enqueue = nodes(tree, []).find((node) => node.type === 'button'
      && node.props && node.props.title === 'summary.queueOne');
    if (!enqueue) fail('the composer lost its Add to queue button');
    else {
      if (enqueue.props['aria-label'] !== 'summary.queueOne') fail('the queue icon has no name for hover and screen readers');
      if (!enqueue.children || !enqueue.children[0] || enqueue.children[0].type !== 'svg') fail('the composer queue button stopped being an icon');
      enqueue.props.onClick();
    }
    paint();
    if (trayLength() !== 20) fail(`Add to queue grew a full queue to ${trayLength()} row(s)`);
  }
}

// 6. The status line sits in the queue card's head and asks for both numbers.
{
  const tree = load({}, ITEMS, [row(0)]);
  const hint = byClass(tree, 'pp-compose-dock-hint')[0];
  if (!hint) fail('the queue card has no status line');
  else if (hint.children[0] !== 'tray.selected') fail(`the status line reads "${hint.children[0]}"`);
}

// 7. An empty queue is a dashed placeholder, and its count still reads 0 / 20.
{
  const tree = load({}, ITEMS, []);
  const dock = byClass(tree, 'pp-compose-dock')[0];
  if (!dock || String(dock.props.className || '').split(' ').indexOf('is-empty') < 0) fail('the empty queue lost its placeholder state');
  else {
    const hint = byClass(tree, 'pp-compose-dock-hint')[0];
    if (!hint || !hint.children || !hint.children[0]) fail('the empty queue does not show its count');
    if (byClass(tree, 'pp-compose-release').length) fail('the empty queue still offers Send');
    if (byClass(tree, 'pp-compose-dock-toggle').length) fail('the empty queue still offers a fold control');
  }
}

// 7b. On a global tab the head names the workspace the queue targets.
{
  if (!source.includes("translate('tray.workspace', { name: props.workspaceName })")) fail('the workspace label lost its bracket copy');
  if (!source.includes("props.workspaceName ? h('span', { className: 'pp-compose-workspace' }")) fail('the workspace label is not tied to the head');
  if (!source.includes('workspaceName: workspaceNameOf(workspaceList, currentWorkspaceId)')) fail('the page stopped passing the workspace name');
  if (!source.includes('workspaceName: workspaceNameOf(workspaces.items, currentWorkspaceId)')) fail('the panel stopped passing the workspace name');
  if (!source.includes('position:absolute;left:50%;transform:translateX(-50%)')) fail('the workspace label is not centred');
  if (!source.includes('font-weight:600')) fail('the workspace label is not bold');
}

// 8. Empty, open and folded are one strip, with one dashed base and a tinted head.
{
  if (!source.includes("'.pp-compose-dock{position:relative;display:flex;flex-direction:column;margin:0 10px 2px;padding:0;border:1px dashed")) {
    fail('the queue card lost its one dashed base style');
  }
  if (!source.includes('background:color-mix(in srgb,var(--pp-compose-accent) 7%,transparent)')) fail('the queue head lost its tint');
  if (source.includes('.pp-compose-dock.is-empty .pp-compose-dock-head')) fail('the empty queue keeps a private head style');
  if (source.includes('.pp-compose-dock.is-collapsed .pp-compose-dock-head')) fail('the folded queue keeps a private head style');
  const states = [load({}, ITEMS, [])];
  states.push(load({}, ITEMS, [row(0)]));
  const folded = load({}, ITEMS, [row(0)]);
  byClass(folded, 'pp-compose-dock-toggle')[0].props.onClick();
  states.push(paint());
  states.forEach((tree, index) => {
    const dock = byClass(tree, 'pp-compose-dock')[0];
    if (!dock) fail('state ' + index + ' lost the queue card');
    else {
      const title = byClass(tree, 'pp-compose-dock-title')[0];
      if (!title || !title.children || !title.children[0] || title.children[0].type !== 'svg') {
        fail('state ' + index + ' lost the queue glyph');
      }
    }
  });
}

if (!source.includes("'.pp-chip .pp-images{flex:none;margin-top:0;align-self:center;flex-wrap:nowrap;max-width:none}'")) {
  fail('queue thumbnails must stay on one line');
}
if (!source.includes("h(ImageStrip, { images: entry.images, compact: true, max: 3, onOpen: (image) => props.onOpenImage(image, entry.images) })")) {
  fail('queue rows cap the strip at three slots and show the remainder count');
}

for (const message of failures) console.error('[fail]', message);
console.log(failures.length === 0 ? '[ok] the queue stops at twenty rows and the status line says so' : '[fail] ' + failures.length + ' check(s)');
if (failures.length > 0) process.exitCode = 1;
