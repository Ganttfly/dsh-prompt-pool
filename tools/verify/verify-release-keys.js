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
  const trayGrip = nodes(tree, []).find((node) => String(node.props && node.props.className || '').indexOf('pp-tray-grip') >= 0);
  if (!trayGrip) failures.push('the Outbox card has no height grip');
  else {
    trayGrip.props.onKeyDown({ key: 'ArrowUp', preventDefault: () => {} });
    if (!(storeRef.get().settings.trayHeight > 0)) failures.push('the Outbox grip did not save a height');
    trayGrip.props.onDoubleClick();
    if (storeRef.get().settings.trayHeight !== 0) failures.push('double-click did not reset the Outbox height');
  }
  // The summary is the other exit of the same selection. It only opens on an
  // empty queue, so an entry can never sit in two outboxes at once.
  storeRef.set({ ...storeRef.get(), tray: [] });
  tree = render();
  const selectEntry = nodes(tree, []).find(
    (node) => node.type === 'button' && Array.isArray(node.children) && node.children.indexOf('select.enter') >= 0,
  );
  if (!selectEntry) failures.push('the selection entry was not found');
  else {
    selectEntry.props.onClick();
    tree = render();
    const checkOf = () => nodes(tree, []).filter(
      (node) => node.type === 'button' && String(node.props && node.props.className || '') === 'pp-check',
    );
    const checks = checkOf();
    if (checks.length < 2) failures.push('the rows have no selection checkbox');
    else {
      const pick = { stopPropagation: () => {} };
      checks[0].props.onClick(pick);
      tree = render();
      checkOf()[1].props.onClick(pick);
      tree = render();
      const summarize = nodes(tree, []).find(
        (node) => node.type === 'button' && Array.isArray(node.children) && node.children.indexOf('select.summary') >= 0,
      );
      if (!summarize) failures.push('the summarize action was not found');
      else {
        summarize.props.onClick();
        tree = render();
        const summaryCard = nodes(tree, []).find(
          (node) => typeof node.type === 'function' && node.type.name === 'SummarizeCard',
        );
        if (!summaryCard) failures.push('the summarize card did not open');
        else {
          const pageCells = cells;
          cells = [];
          resetHooks();
          let confirmed = null;
          let mode = 'execute';
          const cardProps = {
            ...summaryCard.props,
            onConfirm: (text) => { confirmed = text; },
            onMode: (next) => { mode = next; },
          };
          const cardNodes = () => {
            resetHooks();
            return nodes(summaryCard.type({ ...cardProps, mode }), []);
          };
          const textOf = (list) => {
            const area = list.find((node) => node.type === 'textarea');
            return area ? String(area.props.value) : '';
          };
          let preview = cardNodes();
          const initial = textOf(preview);
          if (initial.indexOf('summary.intro.execute') < 0) failures.push('the summary draft has no opening line');
          if (initial.indexOf('1. first') < 0 || initial.indexOf('2. second') < 0) {
            failures.push('the summary draft does not carry the selected prompts in order');
          }
          const modes = preview.filter(
            (node) => node.type === 'button' && String(node.props.className || '') === 'pp-summary-mode',
          );
          if (modes.length !== 2) failures.push('the summarize card does not offer both modes');
          else {
            if (modes[0].props['aria-checked'] !== 'false' || modes[1].props['aria-checked'] !== 'true') {
              failures.push('the summarize card does not default to the execute mode');
            }
            modes[0].props.onClick();
            preview = cardNodes();
            if (textOf(preview).indexOf('summary.intro.plan') < 0) {
              failures.push('switching to plan did not rewrite the opening line');
            }
          }
          const edit = preview.find((node) => node.type === 'textarea');
          if (!edit) failures.push('the summary draft is not editable');
          else {
            edit.props.onChange({ target: { value: 'edited summary' } });
            mode = 'execute';
            preview = cardNodes();
            if (textOf(preview) !== 'edited summary') failures.push('the summary draft did not keep the edit');
            const stale = preview.find(
              (node) => Array.isArray(node.children) && node.children.indexOf('summary.stale') >= 0,
            );
            if (!stale) failures.push('a rewritten draft does not offer to regenerate');
            const send = preview.find(
              (node) => node.type === 'button' && String(node.props.className || '').indexOf('pp-note-btn-primary') >= 0,
            );
            if (!send) failures.push('the summarize card has no send action');
            else {
              send.props.onClick();
              if (confirmed !== 'edited summary') failures.push('the summary did not keep the edited text');
            }
          }
          cells = pageCells;
          resetHooks();
        }
      }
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
