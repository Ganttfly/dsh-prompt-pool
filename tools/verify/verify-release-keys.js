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
  // The summary is the other exit of the same picks. Its strip is the only way
  // in, and it only opens on an empty queue, so an entry can never sit in two
  // outboxes at once.
  storeRef.set({ ...storeRef.get(), tray: [] });
  tree = render();
  const selectEntry = nodes(tree, []).find(
    (node) => node.type === 'button' && Array.isArray(node.children) && node.children.indexOf('summary.enter') >= 0,
  );
  if (!selectEntry) failures.push('the summary entry was not found');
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
      const shell = nodes(tree, []).find(
        (node) => typeof node.type === 'function' && node.type.name === 'SummaryComposer',
      );
      if (!shell) failures.push('the summary card did not open');
      else {
        // Routing lives inside the ticked row, not on the card: two pills per
        // pick, both starting on plan, and the compiled text follows them.
        const pillsOf = () => nodes(tree, []).filter(
          (node) => node.type === 'button' && String(node.props.className || '') === 'pp-summary-mode',
        );
        let pills = pillsOf();
        if (pills.length !== 4) failures.push('a ticked row does not carry both routing pills');
        else if (pills[0].props['aria-checked'] !== 'true' || pills[1].props['aria-checked'] !== 'false') {
          failures.push('a ticked row does not start on plan');
        }
        if (pills.length === 4) {
          pills[3].props.onClick({ stopPropagation: () => {} });
          tree = render();
        }
        const routed = nodes(tree, []).find(
          (node) => typeof node.type === 'function' && node.type.name === 'SummaryComposer',
        );
        if (!routed) failures.push('the summary card closed when a row was routed');
        else {
          const pageCells = cells;
          cells = [];
          resetHooks();
          const Composer = routed.type;
          let confirmed = null;
          let saved = null;
          let cleared = false;
          const cardProps = {
            ...routed.props,
            onConfirm: (text) => { confirmed = text; },
            onSave: (text) => { saved = text; },
            onClear: () => { cleared = true; },
          };
          const cardNodes = (props) => {
            resetHooks();
            return nodes(Composer(props || cardProps), []);
          };
          const textOf = (list) => {
            const area = list.find((node) => node.type === 'textarea');
            return area ? String(area.props.value) : '';
          };
          let preview = cardNodes();
          const initial = textOf(preview);
          if (initial.indexOf('summary.intro.execute') < 0) {
            failures.push('one execute entry did not switch the batch to the execute contract');
          }
          if (initial.indexOf('1. first') < 0 || initial.indexOf('2. summary.mark.execute second') < 0) {
            failures.push('the summary draft does not mark the entries in order');
          }
          const hint = preview.find(
            (node) => Array.isArray(node.children) && node.children.indexOf('summary.previewHint') >= 0,
          );
          if (!hint) failures.push('the summarize card does not say how the text is built');
          const clear = preview.find(
            (node) => node.type === 'button'
              && Array.isArray(node.children) && node.children.indexOf('summary.clear') >= 0,
          );
          if (!clear) failures.push('the summarize card has no clear-selection action');
          else clear.props.onClick();
          if (!cleared) failures.push('clearing the selection did not reach the page');
          const edit = preview.find((node) => node.type === 'textarea');
          if (!edit) failures.push('the summary draft is not editable');
          else {
            edit.props.onChange({ target: { value: 'edited summary' } });
            // Re-routing the batch rewrites the generated text; the hand-edited
            // body must survive and only offer to regenerate.
            preview = cardNodes({ ...cardProps, modes: {} });
            if (textOf(preview) !== 'edited summary') failures.push('the summary draft did not keep the edit');
            const stale = preview.find(
              (node) => Array.isArray(node.children) && node.children.indexOf('summary.stale') >= 0,
            );
            if (!stale) failures.push('a rewritten draft does not offer to regenerate');
            const save = preview.find(
              (node) => node.type === 'button' && String(node.props.className || '').indexOf('pp-review-secondary') >= 0,
            );
            if (!save) failures.push('the summarize card cannot save the batch as a prompt');
            else {
              save.props.onClick();
              if (saved !== 'edited summary') failures.push('saving the batch did not take the edited text');
            }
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
