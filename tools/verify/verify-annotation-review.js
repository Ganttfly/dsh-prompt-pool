// Proves the annotation page now runs on the shared composer: the checked
// annotations compile into the prompt field live, the send queue stays hidden,
// routing is per row, and the old summary card is gone.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');
const STORAGE_KEY = 'dsh.prompt-pool.v1';
const NOTES_KEY = 'dsh.prompt-pool.notes.v1';
const store = new Map();
const registrations = [];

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
    const array = cells;
    return [array[index], (next) => { array[index] = typeof next === 'function' ? next(array[index]) : next; }];
  },
  useRef: (init) => { const index = slot(() => ({ current: init })); return cells[index]; },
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
        get: (name) => (name === 'uiConversation'
          ? { interactions: { register: () => () => {} } }
          : name === 'betterSidebar'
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

const note = (id, kind, quote, body, order, extra) => ({
  id, sessionId: 's1', nodeKey: 'node-1', quote, prefix: '', suffix: '', offset: order * 10,
  order, kind, body, images: [], createdAt: order, updatedAt: order,
  ...(extra || {}),
});
store.set(STORAGE_KEY, JSON.stringify({ version: 2, seeded: 2, categories: [], settings: {}, items: [], tray: [] }));
store.set(NOTES_KEY, JSON.stringify({
  version: 1,
  items: [
    note('n1', 'agree', 'q1', 'b1', 1, { context: '你想我按照 A 执行，还是按照 B 执行？', contextKind: 'question',
      images: [{ id: 'ni1', type: 'image/png', name: 'shot.png', path: '', size: 10, thumb: '' }] }),
    note('n2', 'todo', 'q2', 'b2', 2),
    note('n3', 'comment', 'q3', 'b3', 3),
    note('n4', 'disagree', 'q4', 'b4', 4),
  ],
}));

const inserted = [];
const inputActions = {
  captureInsertion: () => ({ start: 0, end: 0, draftRev: 1 }),
  insertText: (text) => { inserted.push(text); return true; },
  setDraft: () => {},
  submit: () => {},
  addAttachments: () => {},
  removeAttachment: () => {},
  pruneAttachments: () => {},
  persistDraft: () => {},
};
const panelProps = {
  sessionId: 's1',
  useInput: () => ({ draft: '', phase: 'plain', queue: [], attachmentIds: [] }),
  inputActions,
  useWorkspaces: () => ({
    items: [{ workspaceId: 'w1', name: 'Workspace', sessionIds: ['s1'] }],
    currentId: 'w1',
  }),
  useSession: () => ({}),
};

new Function('window', 'localStorage', 'require', source)(global.window, global.localStorage, () => reactStub);
const panelEntry = registrations.find((entry) => entry.slot === 'conversation.input.overlay');

const walk = (node, out) => {
  if (!node || typeof node !== 'object') return out;
  if (Array.isArray(node)) { node.forEach((child) => walk(child, out)); return out; }
  out.push(node);
  if (node.children) node.children.forEach((child) => walk(child, out));
  return out;
};
const nodes = (tree) => walk(tree, []);
const textOf = (node) => {
  if (typeof node === 'string') return node;
  if (!node || typeof node !== 'object') return '';
  if (Array.isArray(node)) return node.map(textOf).join('');
  return (node.children || []).map(textOf).join('');
};
const renderPanel = () => {
  resetHooks();
  const out = panelEntry.component(panelProps);
  if (out && typeof out.type === 'function') {
    resetHooks();
    return out.type(out.props || panelProps);
  }
  return out;
};
const failures = [];
const check = (ok, label) => {
  if (ok) console.log('[ok] ' + label);
  else { failures.push(label); console.error('[fail] ' + label); }
};

const textarea = (root) => nodes(root).find((node) => node.type === 'textarea'
  && String(node.props && node.props.className || '') === 'pp-compose-text');
const textValue = (root) => (textarea(root) ? String(textarea(root).props.value || '') : '');
const findNotes = (root) => nodes(root).find((node) => typeof node.type === 'function' && node.type.name === 'NotesView');
let notesCells = [];
const renderNotes = (root) => {
  const element = findNotes(root);
  if (!element) return null;
  const outer = cells;
  cells = notesCells;
  resetHooks();
  const output = element.type(element.props);
  notesCells = cells;
  cells = outer;
  return output;
};
const row = (root, id) => {
  const tree = renderNotes(root);
  return tree ? nodes(tree).find((node) => node.props && node.props['data-note-id'] === id) : null;
};
const checkboxOf = (root, id) => {
  const target = row(root, id);
  return target ? nodes(target).find((node) => node.type === 'input' && node.props && node.props.type === 'checkbox') : null;
};
const radiosOf = (root, id) => {
  const target = row(root, id);
  return target ? nodes(target).filter((node) => node.type === 'input' && node.props && node.props.type === 'radio') : [];
};

const modeButton = (root, label) => {
  const view = renderNotes(root);
  return view ? nodes(view).find((node) => node.type === 'button'
    && textOf(node) === label) : null;
};
const multiButton = (root) => modeButton(root, 'note.review.multiSelect');
const leaveMulti = (root) => modeButton(root, 'note.review.exitMulti');

let tree = renderPanel();
check(Boolean(textarea(tree)), 'the annotation page mounts the shared prompt field');

// A typed draft with nothing ticked is itself a prompt: saving files it into
// the current workspace instead of asking for annotations first.
const draftField = textarea(tree);
if (draftField) draftField.props.onChange({ target: { value: 'typed into the field' } });
tree = renderPanel();
const saveDraft = nodes(tree).find((node) => node.type === 'button' && textOf(node) === 'summary.savePrompt');
check(Boolean(saveDraft), 'the annotation field offers Save as prompt');
if (saveDraft) saveDraft.props.onClick();
const savedStore = JSON.parse(store.get(STORAGE_KEY) || '{"items":[]}');
const filedPrompt = savedStore.items[savedStore.items.length - 1];
check(Boolean(filedPrompt) && filedPrompt.body === 'typed into the field' && filedPrompt.group === 'workspace:w1',
  'an untied draft is filed into the current workspace');
tree = renderPanel();
check(textValue(tree) === '', 'saving the draft clears the field');
check(textValue(tree) === '', 'single mode starts with an empty field');
const initialBoxes = nodes(renderNotes(tree)).filter((node) => node.type === 'input'
  && node.props && node.props.type === 'checkbox'
  && String(node.props.className || '') === 'pp-note-check');
check(initialBoxes.length === 0, 'single mode shows no checkboxes');

const enterMulti = multiButton(tree);
check(Boolean(enterMulti), 'the page offers a multi-select button');
if (enterMulti) enterMulti.props.onClick();
tree = renderPanel();
check(textValue(tree).indexOf('note.review.heading') >= 0, 'multi-select starts from the generated summary prompt');
for (const body of ['b1', 'b2', 'b3', 'b4']) {
  check(textValue(tree).indexOf(body) >= 0, `the generated prompt carries ${body}`);
}
check(!nodes(tree).some((node) => String(node.props && node.props.className || '').indexOf('pp-compose-dock') >= 0),
  'the send queue stays hidden on the annotation page');
check(!nodes(tree).some((node) => typeof node.type === 'function' && node.type.name === 'ReviewPromptCard'),
  'the old summary card is gone');
check(!nodes(tree).some((node) => String(node.props && node.props.className || '').indexOf('pp-review-dock') >= 0),
  'the old review dock is gone');

const rowsTree = renderNotes(tree);
const boxes = nodes(rowsTree).filter((node) => node.type === 'input'
  && node.props && node.props.type === 'checkbox'
  && String(node.props.className || '') === 'pp-note-check');
check(boxes.length === 4 && boxes.every((node) => node.props.checked === true),
  'every annotation starts checked');

// A checked note with a picture shows it in the field, but the row keeps it:
// only pictures picked by hand carry a remove button.
const card = nodes(tree).find((node) => String(node.props && node.props.className || '') === 'pp-compose-card');
const strip = card && nodes(card).find((node) => typeof node.type === 'function' && node.type.name === 'ImageStrip');
check(Boolean(strip) && strip.props.images.some((image) => image.id === 'ni1'),
  'a checked note picture rides in the field');
check(strip && typeof strip.props.canRemove === 'function'
  && strip.props.canRemove({ id: 'ni1' }) === false,
  'a note picture cannot be removed from the field');

const n3box = checkboxOf(tree, 'n3');
check(Boolean(n3box), 'a row keeps its checkbox');
if (n3box) n3box.props.onChange();
tree = renderPanel();
check(textValue(tree).indexOf('b3') < 0, 'unchecking a row drops it from the prompt');
check(textValue(tree).indexOf('b1') >= 0, 'the other rows stay in the prompt');

check(radiosOf(tree, 'n3').length === 0, 'an unchecked row hides its routing choice');
const n1radios = radiosOf(tree, 'n1');
check(n1radios.length === 2 && n1radios.every((node) => node.props.checked === (node.props.value === 'plan')),
  'a checked row offers plan and execute, plan first');
const execute = n1radios.find((node) => node.props.value === 'execute');
if (execute) execute.props.onChange();
tree = renderPanel();
check(textValue(tree).indexOf('note.review.immediateMark.agree') >= 0, 'the execute route marks its line in the prompt');
check(nodes(row(tree, 'n1')).some((node) => node.type === 'input' && node.props.value === 'execute' && node.props.checked === true),
  'the execute route stays selected');

const field = textarea(tree);
if (field) field.props.onChange({ target: { value: 'hand edited' } });
tree = renderPanel();
check(textValue(tree) === 'hand edited', 'the prompt can be edited by hand');
const n2box = checkboxOf(tree, 'n2');
if (n2box) n2box.props.onChange();
tree = renderPanel();
const regenerate = nodes(tree).find((node) => node.type === 'button' && textOf(node) === 'summary.regenerate');
check(Boolean(regenerate), 'changing the selection under a hand edit offers regenerate');
if (regenerate) regenerate.props.onClick();
tree = renderPanel();
check(textValue(tree).indexOf('note.review.heading') >= 0, 'regenerate restores the generated prompt');

// Summary mode is a pure checkbox batch: no row actions are offered there.
const summaryInsert = nodes(row(tree, 'n2')).find((node) => typeof node.type === 'function'
  && node.type.name === 'RowActionIcon' && node.props && node.props.name === 'insert');
check(!summaryInsert, 'summary mode keeps row actions out of the batch');
const exitButton = leaveMulti(tree);
check(Boolean(exitButton), 'multi-select offers an exit button');
if (exitButton) exitButton.props.onClick();
tree = renderPanel();
const insertAction = nodes(row(tree, 'n2')).find((node) => typeof node.type === 'function'
  && node.type.name === 'RowActionIcon' && node.props && node.props.name === 'insert');
check(Boolean(insertAction), 'single mode lets a row insert itself into the field');
if (insertAction) insertAction.props.onClick();
tree = renderPanel();
check(textValue(tree).indexOf('b2') >= 0, 'inserting a row shows that one note in the field');
check(textValue(tree).indexOf('note.review.heading') < 0,
  'a single row does not carry the summary contract');
check(textValue(tree).indexOf('note.prompt.quote') >= 0 && textValue(tree).indexOf('note.prompt.body') >= 0,
  'a single row reads as its passage and its note');

// Inserting the same row again only moves the focus; the passage stays single.
const beforeInsert = textValue(tree);
const insertAgain = nodes(row(tree, 'n2')).find((node) => typeof node.type === 'function'
  && node.type.name === 'RowActionIcon' && node.props && node.props.name === 'insert');
if (insertAgain) insertAgain.props.onClick();
tree = renderPanel();
check(textValue(tree) === beforeInsert, 'inserting the same row again keeps the field unchanged');
check((textValue(tree).match(/b2/g) || []).length === 1, 'the passage still appears once');

for (const failure of failures) console.error('[fail]', failure);
console.log(failures.length === 0
  ? '[ok] the annotation page builds its prompt in the shared field'
  : `[fail] ${failures.length} check(s)`);
check((source.match(/markStored: true/g) || []).length === 3, 'every annotation save keeps the stored marker');
check(source.indexOf('notesActions.patch(note.id, { promotedGroup: group, promotedAt: Date.now() })') >= 0, 'a filed batch marks its notes');
if (failures.length > 0) process.exitCode = 1;
