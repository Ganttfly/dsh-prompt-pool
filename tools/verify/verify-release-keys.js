// Proves the two exits of one selection stay honest: a release removes only the
// keys it sent, and the summary card keeps the text the user edited.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');
const KEY = 'dsh.prompt-pool.v1';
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
  useRef: (init) => {
    const index = slot(() => ({ current: init }));
    return cells[index];
  },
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
        effect: (fn) => fn() || (() => {}),
        get: (name) =>
          name === 'betterSidebar'
            ? { registerTab: (descriptor) => { registrations.push({ slot: 'betterSidebar.tab', component: descriptor.component }); } }
            : undefined,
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

global.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
};

store.set(KEY, JSON.stringify({
  version: 2,
  seeded: 2,
  categories: [],
  settings: { queueCollapsed: false },
  items: [
    { id: 'i1', group: 'workspace:w1', title: 'one', body: 'first', images: [], createdAt: 1, updatedAt: 1 },
    { id: 'i2', group: 'workspace:w1', title: 'two', body: 'second', images: [], createdAt: 1, updatedAt: 1 },
    { id: 'i3', group: 'workspace:w1', title: 'three', body: 'third', images: [], createdAt: 1, updatedAt: 1 },
  ],
  tray: [
    { key: 'k1', itemId: 'i1', body: 'first', images: [] },
    { key: 'k2', itemId: 'i2', body: 'second', images: [] },
  ],
}));

const composer = { draft: '', phase: 'plain', queue: [], attachmentIds: [], pendingSubmissions: [] };
const inputActions = {
  captureInsertion: () => ({ start: 0, end: 0, draftRev: 1 }),
  insertText: () => true,
  setDraft: (text) => { composer.draft = text; },
  submit: () => { composer.queue.push(composer.draft); composer.draft = ''; },
  addAttachments: () => {},
  removeAttachment: () => {},
  pruneAttachments: () => {},
  persistDraft: () => {},
};
const panelProps = {
  sessionId: 's1',
  initialScope: 'workspace',
  useInput: () => composer,
  inputActions,
  useWorkspaces: () => ({ items: [{ id: 'w1', workspaceId: 'w1', name: 'W', path: 'C:\\proj\\w1', sessionIds: ['s1'] }], currentId: 'w1' }),
  useSession: () => ({ pendingSubmissions: [] }),
};

new Function('window', 'localStorage', 'require', source)(global.window, global.localStorage, () => reactStub);
const entry = registrations.find((candidate) => candidate.slot === 'conversation.input.overlay');
const storeRef = global.window.__dshPromptPoolStoreV1;

const nodes = (node, out) => {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { for (const child of node) nodes(child, out); return out; }
  out.push(node);
  if (node.children) for (const child of node.children) nodes(child, out);
  return out;
};
const render = () => {
  resetHooks();
  const out = entry.component(panelProps);
  if (out && typeof out.type === 'function') {
    resetHooks();
    return out.type(out.props || panelProps);
  }
  return out;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const failures = [];

(async () => {
  let tree = render();
  // The composer is the only card now: ticking a row fills it, and the row's
  // route marks that line. There is no separate summary card to open.
  const checkOf = (current) => nodes(current, []).filter(
    (node) => node.type === 'button' && String(node.props && node.props.className || '') === 'pp-check',
  );
  const pillsOf = (current) => nodes(current, []).filter(
    (node) => node.type === 'button' && String(node.props && node.props.className || '') === 'pp-summary-mode',
  );
  const areaOf = (current) => nodes(current, []).find((node) => node.type === 'textarea'
    && String(node.props && node.props.className || '') === 'pp-compose-text');
  const pick = { stopPropagation: () => {} };
  // The list starts in single mode; the header's Multi-select turns the
  // checkboxes on, the same way the annotation page does.
  const texts = (node) => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(texts).join('');
    if (node && typeof node === 'object') return texts(node.children || []);
    return '';
  };
  const multi = nodes(tree, []).find((node) => node.type === 'button'
    && texts(node) === 'note.review.multiSelect');
  if (!multi) failures.push('the list offers no multi-select button');
  else {
    multi.props.onClick(pick);
    tree = render();
  }
  const checks = checkOf(tree);
  if (checks.length < 2) failures.push('the rows have no selection checkbox');
  else {
    checks[0].props.onClick(pick);
    tree = render();
    checkOf(tree)[1].props.onClick(pick);
    tree = render();
    let pills = pillsOf(tree);
    if (pills.length !== 4) failures.push('a ticked row does not carry both routing pills');
    else if (pills[0].props['aria-checked'] !== 'true' || pills[1].props['aria-checked'] !== 'false') {
      failures.push('a ticked row does not start on plan');
    }
    if (pills.length === 4) {
      pills[3].props.onClick(pick);
      tree = render();
    }
    const area = areaOf(tree);
    if (!area) failures.push('the composer is missing');
    else {
      const initial = String(area.props.value);
      if (initial.indexOf('summary.intro.execute') < 0) {
        failures.push('one execute entry did not switch the batch to the execute contract');
      }
      if (initial.indexOf('1. first') < 0 || initial.indexOf('2. summary.mark.execute second') < 0) {
        failures.push('the summary draft does not mark the entries in order');
      }
      if (area.props.placeholder !== 'summary.previewHint') failures.push('the composer does not say how the text is built');
      area.props.onChange({ target: { value: 'edited summary' } });
      tree = render();
      let edited = areaOf(tree);
      if (!edited || String(edited.props.value) !== 'edited summary') failures.push('the summary draft did not keep the edit');
      pills = pillsOf(tree);
      if (pills.length !== 4) failures.push('the routed rows lost their pills');
      else {
        pills[1].props.onClick(pick);
        tree = render();
      }
      edited = areaOf(tree);
      if (!edited || String(edited.props.value) !== 'edited summary') failures.push('a re-route overwrote the typed draft');
      const regenerate = nodes(tree, []).find((node) => node.type === 'button'
        && Array.isArray(node.children) && node.children.indexOf('summary.regenerate') >= 0);
      if (!regenerate) failures.push('a rewritten draft does not offer to regenerate');
      const save = nodes(tree, []).find((node) => node.type === 'button'
        && Array.isArray(node.children) && node.children.indexOf('summary.savePrompt') >= 0);
      if (!save) failures.push('the composer cannot save the batch as a prompt');
      else {
        const before = storeRef.get().items.length;
        save.props.onClick();
        const added = storeRef.get().items.slice(before);
        if (added.length !== 1 || String(added[0].body) !== 'edited summary') {
          failures.push('saving the batch did not take the edited text');
        }
      }
      const send = nodes(tree, []).find((node) => node.type === 'button'
        && String((node.props || {}).className || '').indexOf('pp-compose-send') >= 0);
      if (!send) failures.push('the composer has no send action');
      else if (send.props.disabled) failures.push('a filled composer cannot send');
    }
  }
  // Back to a queue for the release check: two entries, then a row is queued and
  // another removed while the release is running.
  storeRef.set({
    ...storeRef.get(),
    tray: [
      { key: 'k1', itemId: 'i1', body: 'first', images: [] },
      { key: 'k2', itemId: 'i2', body: 'second', images: [] },
    ],
  });
  tree = render();
  const release = nodes(tree, []).find(
    (node) => node.type === 'button' && Array.isArray(node.children) && node.children.indexOf('tray.release') >= 0,
  );
  if (!release) {
    failures.push('the release button was not found');
  } else {
    const pending = release.props.onClick();
    // A row is queued and another is removed while the release is running.
    const current = storeRef.get();
    storeRef.set({
      ...current,
      tray: [
        ...current.tray.filter((queued) => queued.key !== 'k2'),
        { key: 'k3', itemId: 'i3', body: 'third', images: [] },
      ],
    });

    let settled = false;
    Promise.resolve(pending).then(() => { settled = true; }, () => { settled = true; });
    for (let i = 0; i < 300 && !settled; i += 1) {
      render();
      await sleep(10);
    }
    await pending;
    tree = render();
    const left = storeRef.get().tray.map((queued) => queued.key);
    if (left.length !== 1 || left[0] !== 'k3') failures.push(`the tray ended as [${left.join(', ')}], expected [k3]`);
  }

  for (const failure of failures) console.error('[fail]', failure);
  console.log(failures.length === 0 ? '[ok] a release keeps concurrent queue edits and the summary keeps edited text' : `[fail] ${failures.length} check(s)`);
  if (failures.length > 0) process.exitCode = 1;
})();
