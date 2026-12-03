// The prompt list starts in single mode; the header's Multi-select button turns
// the row checkboxes on, swaps itself for Exit / Select all / Clear selection,
// and leaving multi-select drops the ticks.
const fs = require('fs');
const path = require('path');

const source = fs.readFileSync(path.join(__dirname, '..', '..', 'plugin', 'client.js'), 'utf8');
const POOL_KEY = 'dsh.prompt-pool.v1';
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
  localStorage: null,
};
global.localStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => store.set(key, String(value)),
};

const item = (id, title, body) => ({
  id, group: 'workspace:w1', title, body, images: [], type: 'idea', createdAt: 1, updatedAt: 1,
});
store.set(POOL_KEY, JSON.stringify({
  version: 2, seeded: 2, categories: [], settings: {},
  items: [item('i1', 'one', 'first'), item('i2', 'two', 'second')],
  tray: [],
}));

new Function('window', 'localStorage', 'require', source)(global.window, global.localStorage, () => reactStub);
const page = registrations.find((entry) => entry.slot === 'betterSidebar.tab');
const pageProps = {
  sessionId: 's1',
  initialScope: 'workspace',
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
const checkboxes = (tree) => nodes(tree, []).filter((node) => node.type === 'button'
  && String(node.props && node.props.className || '') === 'pp-check');

const failures = [];
const check = (ok, label) => {
  if (ok) console.log('[ok] ' + label);
  else { failures.push(label); console.error('[fail] ' + label); }
};

const guides = (source.match(/h\(EmptyGuide, \{/g) || []).length;
check(source.indexOf('function EmptyGuide({ iconName, title, rows, tone })') >= 0,
  'one empty guide serves every list');
check(guides === 3, 'both prompt lists and the annotation list share it');
check(source.indexOf("title: translate('page.emptyTitle')") >= 0
  && source.indexOf("title: translate('note.emptyTitle')") >= 0,
  'each list states what is missing in a large centred line');
check(source.indexOf("'.pp-guide-title{color:var(--pp-ink);font-size:16px;font-weight:600") >= 0
  && source.indexOf("'.pp-guide-icon{display:inline-flex;flex:none;margin-top:2px;color:var(--pp-accent)}") >= 0,
  'the title is large and centred, the hints are small with an accent icon');

let tree = render();
check(labels(tree).indexOf('note.review.multiSelect') >= 0, 'the prompt header offers Multi-select');
check(checkboxes(tree).length === 0, 'single mode keeps the prompt checkboxes off');

const enter = buttonByText(tree, 'note.review.multiSelect');
check(Boolean(enter), 'the Multi-select button is reachable');
if (enter) enter.props.onClick();
tree = render();
check(labels(tree).indexOf('note.review.exitMulti') >= 0, 'Multi-select swaps itself for Exit');
check(labels(tree).indexOf('note.review.selectAll') >= 0, 'Multi-select offers Select all');
check(labels(tree).indexOf('note.review.clearAll') >= 0, 'Multi-select offers Clear selection');
check(checkboxes(tree).length === 2, 'multi-select shows a checkbox on every prompt');
check(checkboxes(tree).every((node) => node.props['data-checked'] === 'false'), 'multi-select starts unticked');

// The batch is the action: the row's own buttons step aside, and the route
// pills take their place in the same slot, so a tick swaps what sits on the
// right instead of adding a line to the row.
const actionNames = (root) => nodes(root, []).filter(
  (node) => node.type && node.type.name === 'RowActionIcon',
).map((node) => node.props && node.props.name);
check(actionNames(tree).length === 0, 'multi-select takes the prompt row actions away');
checkboxes(tree)[0].props.onClick({ stopPropagation() {} });
tree = render();
check(actionNames(tree).length === 0, 'ticking a prompt does not bring its actions back');
const routeSlot = nodes(tree, []).find(
  (node) => String(node.props && node.props.className || '') === 'pp-row-actions is-batch',
);
const routePills = routeSlot ? nodes(routeSlot, []).filter(
  (node) => String(node.props && node.props.className || '') === 'pp-summary-mode',
) : [];
check(routePills.length === 2, 'a ticked prompt puts Plan first / Execute now in the action slot');

const all = buttonByText(tree, 'note.review.selectAll');
if (all) all.props.onClick();
tree = render();
check(checkboxes(tree).length === 2 && checkboxes(tree).every((node) => node.props['data-checked'] === 'true'),
  'Select all ticks every prompt');

const none = buttonByText(tree, 'note.review.clearAll');
if (none) none.props.onClick();
tree = render();
check(checkboxes(tree).every((node) => node.props['data-checked'] === 'false'), 'Clear selection drops every tick');

const leave = buttonByText(tree, 'note.review.exitMulti');
if (leave) leave.props.onClick();
tree = render();
check(labels(tree).indexOf('note.review.multiSelect') >= 0, 'leaving multi-select restores the Multi-select button');
check(checkboxes(tree).length === 0, 'leaving multi-select hides the prompt checkboxes');

// Saving what the field holds files it where the user is looking: the shared
// pool's active tab is a destination, not a detour back into the workspace.
// The page mounts fresh for each scope, the way the sidebar opens it.
const renderAs = (props) => {
  cells = [];
  resetHooks();
  const out = page.component(props);
  resetHooks();
  return out && typeof out.type === 'function' ? out.type(out.props || props) : out;
};
const textareas = (node) => nodes(node, []).filter((entry) => entry.type === 'textarea'
  && String(entry.props && entry.props.className || '') === 'pp-compose-text');
const saveButton = (node) => nodes(node, []).find((entry) => entry.type === 'button'
  && textOf(entry) === 'summary.savePrompt');
const lastItem = () => {
  const saved = JSON.parse(store.get(POOL_KEY));
  return saved.items[saved.items.length - 1];
};

// The field's “+” adds images: the strip rides between the box and its row,
// and removing the last image takes the strip away without touching the text.
let imageTree = renderAs(pageProps);
const pickers = nodes(imageTree, []).filter((node) => node.type && node.type.name === 'ImagePicker');
check(pickers.length === 1 && pickers[0].props.title === 'image.add',
  'the field offers an image picker at its left edge');
if (pickers.length === 1) {
  pickers[0].props.onChange([{ id: 'img1', type: 'image/png', name: 'a.png', size: 1, path: '', thumb: '' }]);
}
imageTree = render();
const strips = nodes(imageTree, []).filter((node) => node.type && node.type.name === 'ImageStrip'
  && Array.isArray(node.props.images) && node.props.images.length === 1);
check(strips.length === 1, 'a picked image rides above the field row');
if (strips.length === 1) strips[0].props.onRemove({ id: 'img1' });
imageTree = render();
const left = nodes(imageTree, []).filter((node) => node.type && node.type.name === 'ImageStrip'
  && Array.isArray(node.props.images) && node.props.images.length > 0);
check(left.length === 0, 'removing the last image clears the strip');

// Ctrl+V drops an image in the same place the “+” does, through the same
// clipboard reader the annotation editor already uses.
imageTree = renderAs(pageProps);
const field = textareas(imageTree)[0];
check(Boolean(field) && typeof field.props.onPaste === 'function',
  'the field accepts a paste gesture');
check(source.includes('const files = imageFilesFromClipboard(event);')
  && source.includes('appendImageAssets(files, Array.isArray(props.images) ? props.images : [], props.onError)'),
  'a pasted image becomes a field attachment');

let sharedTree = renderAs({ ...pageProps, initialScope: 'global' });
// TabBar is a component, so its buttons only exist once rendered; its props
// carry the same onSelect the buttons call, which is enough to pick a tab.
const tabBar = nodes(sharedTree, []).find((entry) => entry.props && Array.isArray(entry.props.tabs)
  && entry.props.tabs.some((tab) => tab.id === 'builtin:oftenuse'));
check(Boolean(tabBar), 'the shared pool offers the Often used tab');
if (tabBar) tabBar.props.onSelect('builtin:oftenuse');
sharedTree = render();
const sharedArea = textareas(sharedTree)[0];
check(Boolean(sharedArea), 'single mode keeps the shared field on screen');
if (sharedArea) sharedArea.props.onChange({ target: { value: 'keep this in often used' } });
sharedTree = render();
const sharedSave = saveButton(sharedTree);
check(Boolean(sharedSave), 'a typed prompt can be saved from the field');
if (sharedSave) sharedSave.props.onClick();
let saved = lastItem();
check(saved && saved.group === 'builtin:oftenuse', 'the Often used tab is the destination of the save');
check(saved && saved.title === '' && saved.body === 'keep this in often used',
  'the shared tab gets one untitled prompt with the typed body');
// The save lands with its editor open, the way a filed annotation does: the
// row is created, then the list puts the title/body editor in front of it.
sharedTree = render();
const openEditor = nodes(sharedTree, []).find((node) => node.props && node.props.className === 'pp-edit');
check(Boolean(openEditor), 'saving opens the new prompt in the row editor');
check(openEditor && nodes(openEditor, []).some((node) => node.props && node.props.value === 'keep this in often used'),
  'the editor opens on the saved text');
// Cancel is "do not keep this": a row created only to hold the editor goes
// away again, so a prefilled draft is never filed behind the user's back.
if (openEditor) {
  const cancel = nodes(openEditor, []).find((node) => node.type === 'button'
    && String(node.props && node.props.className || '') === 'pp-mini' && textOf(node) === 'row.cancel');
  check(Boolean(cancel), 'the row editor offers Cancel');
  if (cancel) cancel.props.onClick();
  check(lastItem() && lastItem().id === 'i2', 'Cancel drops the fresh save instead of keeping it');
  sharedTree = render();
  check(!nodes(sharedTree, []).some((node) => node.props && node.props.className === 'pp-edit'),
    'Cancel closes the editor');
}

// The workspace list keeps its own destination: opening Prompt pool on the
// workspace still files the same gesture into that workspace.
let workspaceTree = renderAs(pageProps);
const workspaceArea = textareas(workspaceTree)[0];
check(Boolean(workspaceArea), 'the workspace field is on screen');
if (workspaceArea) workspaceArea.props.onChange({ target: { value: 'keep this in the workspace' } });
workspaceTree = render();
const workspaceSave = saveButton(workspaceTree);
if (workspaceSave) workspaceSave.props.onClick();
saved = lastItem();
check(saved && saved.group === 'workspace:w1', 'the workspace list still files saves into the workspace');

// An image picked into the field rides with the prompt when it is saved.
let imageField = renderAs(pageProps);
const imagePickers = nodes(imageField, []).filter((node) => node.type && node.type.name === 'ImagePicker');
if (imagePickers.length === 1) {
  imagePickers[0].props.onChange([{ id: 'img2', type: 'image/png', name: 'b.png', size: 1, path: '', thumb: '' }]);
}
imageField = render();
const imageArea = textareas(imageField)[0];
if (imageArea) imageArea.props.onChange({ target: { value: 'prompt with a screenshot' } });
imageField = render();
const imageSave = saveButton(imageField);
check(Boolean(imageSave), 'an image prompt can be saved from the field');
if (imageSave) imageSave.props.onClick();
const imageSaved = lastItem();
check(imageSaved && Array.isArray(imageSaved.images) && imageSaved.images.length === 1
  && imageSaved.images[0].id === 'img2', 'the picked image travels with Save as prompt');

// Inserting a prompt copies it into the field whole: the text lands as before,
// and its pictures join the strip instead of being left behind in the pool.
const insertAction = (tree, needle) => {
  let found = null;
  const walk = (node, row) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((child) => walk(child, row));
      return;
    }
    const cls = String(node.props && node.props.className || '');
    const nextRow = cls.split(/\s+/).indexOf('pp-row') >= 0 ? node : row;
    if (nextRow && node.type && node.type.name === 'RowActionIcon' && node.props && node.props.name === 'insert'
      && textOf(nextRow).indexOf(needle) >= 0) found = node;
    (node.children || []).forEach((child) => walk(child, nextRow));
  };
  walk(tree, null);
  return found;
};
let carryTree = renderAs(pageProps);
const insert = insertAction(carryTree, 'prompt with a screenshot');
check(Boolean(insert), 'the saved image prompt offers Insert');
if (insert) insert.props.onClick();
carryTree = render();
const carried = nodes(carryTree, []).filter((node) => node.type && node.type.name === 'ImageStrip'
  && Array.isArray(node.props.images) && node.props.images.some((image) => image.id === 'img2'));
check(carried.length === 1, 'inserting a prompt carries its picture into the field');
const carriedArea = textareas(carryTree)[0];
check(Boolean(carriedArea) && String(carriedArea.props.value || '').indexOf('prompt with a screenshot') >= 0,
  'inserting a prompt still carries its text');
check((source.match(/mergeComposeImages\(prev, images\)/g) || []).length === 2,
  'both composer trees merge inserted images');

// Both prompt trees hand the field the pictures of the ticked rows too; the
// annotation test alongside this one exercises the rendering itself.
check((source.match(/attachedImages: imagesForItems\(summaryEntries\)/g) || []).length === 2,
  'both prompt trees show the ticked rows\' pictures in the field');
check((source.match(/attachedImages: imagesForNotes\(scopeNotes\)/g) || []).length === 2,
  'both annotation trees show the ticked notes\' pictures in the field');

// A typed message with no ticked row is sent as itself, images included.
check((source.match(/if \(items\.length === 0 && !typed\) return false;/g) || []).length === 2,
  'both composers accept a typed message with nothing ticked');
check((source.match(/const typed = typeof summaryText === 'string' \? summaryText\.trim\(\) : '';/g) || []).length === 2,
  'both composers read the typed text before falling back to a summary');
check((source.match(/translate\('status\.sent'\)/g) || []).length === 4,
  'a plain send and a typed annotation both report success');
check((source.match(/const typedImages = normalizeImages\(composeImages, Number\.MAX_SAFE_INTEGER\);/g) || []).length === 2,
  'a typed annotation carries the field images');

// A long body clips at two lines and offers its rest on demand; the row's
// four icons wait for hover, while the batch route pills stay put.
const shortTree = renderAs(pageProps);
check(!nodes(shortTree, []).some((node) => String(node.props && node.props.className || '') === 'pp-body-more'),
  'rows have no separate expand control: the editor shows the rest');
check(/\.pp-row-actions\{display:flex;align-items:center;justify-content:flex-end;gap:2px;flex:none;margin-left:auto\}/.test(source),
  'row icons sit in the flow at the right edge, always visible');
check(!source.includes('.pp-row:hover .pp-row-actions') && !source.includes('mask-image:linear-gradient(to right,#000 calc(100% - 210px)'),
  'nothing floats over the tail or fades its pictures');
check(/\.pp-row \+ \.pp-row\{border-top:1px solid color-mix\(in srgb,var\(--pp-line-2,var\(--pp-line\)\) 60%,transparent\)\}/.test(source),
  'consecutive entries are divided by a hairline');
check(/\.pp-row-media\{margin-left:auto;display:flex;align-items:center;flex:none;max-width:45%/.test(source),
  'attachments sit at the row tail, hugging the icons');
check(source.indexOf('onOpen: (image) => onOpenImage(image, item.images)') >= 0,
  'pictures open with their siblings for stepping');
check(/\.pp-row-actions\.is-batch\{min-width:156px;justify-content:flex-end\}/.test(source),
  'the batch slot keeps its route pills visible');

check(source.indexOf("'.pp-body{color:var(--pp-ink-2);font-size:12px;line-height:1.5") >= 0 && source.indexOf("'.pp-notes-text{color:var(--pp-ink-2);font-size:12px;line-height:1.5") >= 0 && source.indexOf("'.pp-compose .pp-chip-t{") >= 0 && source.indexOf('line-height:1.5;color:var(--pp-ink-2)') >= 0,
  'prompt, annotation and queue bodies share one size, leading and tone');
check(source.indexOf("'.pp-compose .pp-chip-actions .pp-icon{width:24px;height:24px;border-radius:6px;color:color-mix(in srgb,var(--pp-ink-2) 62%,transparent)") >= 0 && source.indexOf("'.pp-chip .pp-icon{width:24px;height:24px}'") >= 0 && source.indexOf("'.pp-actions .pp-icon svg,.pp-chip-actions .pp-icon svg{width:16px;height:16px}'") >= 0,
  'queue, prompt and annotation icons share one size, glyph and resting tone');
check(source.indexOf('const shown = overflow ? Math.max(1, limit - 1) : limit;') >= 0 && source.indexOf('props.onOpen(list[visible.length], list);') >= 0,
  'a fourth picture turns the third slot into a +N counter that opens the gallery');
check(source.indexOf("'.pp-image{position:relative;display:inline-flex;box-sizing:border-box;width:44px;height:44px") >= 0 && source.indexOf("'.pp-image-more{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:32px;min-width:0;padding:0") >= 0 && source.indexOf("'.pp-chip .pp-image-more{box-sizing:border-box;width:28px;height:28px;min-width:0;padding:0") >= 0,
  'the +N tile is exactly as wide as a picture tile, border included');
check(source.indexOf("key: 'edit', name: 'edit', label: translate('row.edit')") >= 0 && source.indexOf("key: 'edit', name: 'edit', label: translate('note.edit')") >= 0,
  'both row kinds offer a visible pencil into the editor');
check(source.indexOf("'.pp-main{flex:1;min-width:0;cursor:text}'") >= 0 && source.indexOf('.pp-row:hover .pp-body,.pp-notes-row:hover .pp-notes-text{color:var(--pp-ink)}') >= 0,
  'hovering a row turns the text cursor on and the body ink up');
check(source.indexOf('.pp-row:hover .pp-row-action,.pp-row:focus-within .pp-row-action') >= 0 && source.indexOf('color:color-mix(in srgb,var(--pp-ink-2) 62%,transparent)') >= 0,
  'row icons rest dim and darken with the row or themselves');
check(source.indexOf("const openImage = (image, siblings)") >= 0 && source.indexOf("stepImage(event.key === 'ArrowLeft' ? -1 : 1)") >= 0,
  'preview opens with the row pictures and steps through them');
check(source.indexOf("className: 'pp-lightbox-nav is-prev'") >= 0 && source.indexOf("className: 'pp-lightbox-nav is-next'") >= 0,
  'the lightbox shows an arrow on either side');
check(source.indexOf("'.pp-lightbox-stage{position:relative") >= 0 && source.indexOf("'.pp-lightbox-nav.is-prev{left:-52px}'") >= 0 && source.indexOf("'.pp-lightbox-nav.is-next{right:-52px}'") >= 0,
  'the arrows sit right beside the picture, not at the screen edges');
check(source.indexOf("padding:0 56px}") >= 0 && source.indexOf('@media (max-width:720px){.pp-lightbox-body{padding:0}') >= 0,
  'the page leaves room for the arrows and tucks them inside on a narrow screen');
check(/icon\('store'\),\s*\n\s*translate\('summary\.savePrompt'\)/.test(source), 'the save chip wears the store mark');
check(source.indexOf("icon: 'store',") >= 0, 'the tray menu save row wears the store mark');
check(source.indexOf('resetSettings() {') >= 0
  && /resetSettings\(\) \{\s*\n\s*mutate\(\(state\) => \(\{ \.\.\.state, settings: normalizeSettings\(\{\}\) \}\)\)/.test(source),
  'the store can put every setting back to its default');
check((source.match(/poolActions\.resetSettings\(\);/g) || []).length === 1,
  'one confirmation button resets the settings');
check(source.indexOf("className: 'pp-mini pp-set-reset'") >= 0
  && source.indexOf("translate('settings.resetTitle')") >= 0,
  'the settings header carries a reset button behind a confirmation');

// The header grows a bin: pressing it opens a confirmation, and only a yes
// empties the list. The confirmation state itself lives in a hook, which the
// test harness rewinds per render, so its wiring is checked at the source.
const clearOf = (tree) => nodes(tree, []).find((node) => node.type === 'button'
  && node.props && node.props.title === 'list.clearTitle');
const rowsNow = () => JSON.parse(store.get(POOL_KEY)).items;
const beforeClear = rowsNow().length;
const clearTree = renderAs(pageProps);
const clearButton = clearOf(clearTree);
check(Boolean(clearButton), 'the prompt header offers a clear-list button');
check(Boolean(clearButton) && clearButton.props.disabled === false,
  'the clear-list button is enabled while rows exist');
check((source.match(/const \[clearAsk, setClearAsk\] = useState\(null\);/g) || []).length === 2,
  'both trees hold the confirmation state');
check((source.match(/clearAsk\r?\n\s+\? h\(ConfirmModal, \{/g) || []).length === 2,
  'both trees confirm before deleting');
check(source.indexOf("translate(scope === 'notes' ? 'list.clearNotesTitle' : 'list.clearTitle')") >= 0,
  'the annotation bin says it removes annotations');
check((source.match(/translate\('list\.clearNotesTitle'\)/g) || []).length >= 1,
  'the notes view bin names annotations too');
check((source.match(/translate\(clearAsk === 'notes' \? 'list\.clearNotesConfirm' : 'list\.clearConfirm'/g) || []).length === 2,
  'each list asks with its own wording');
check((source.match(/notesActions\.removeMany\(gone\.map\(\(note\) => note\.id\)\);/g) || []).length === 2,
  'both trees delete the annotations of the current session');
check((source.match(/for \(const entry of gone\) poolActions\.remove\(entry\.item\.id\);/g) || []).length === 2,
  'both trees delete every prompt of the current list');
check((source.match(/onClearAll: \(\) => setClearAsk\('notes'\)/g) || []).length === 2,
  'both annotation lists wire their own clear action');
check((source.match(/notesActions\.restore\(gone\);/g) || []).length === 2
  && (source.match(/for \(const entry of gone\) poolActions\.restore\(entry\.item, entry\.index\);/g) || []).length === 2,
  'the deletion stays undoable');
check(rowsNow().length === beforeClear, 'nothing is deleted before the user says yes');

for (const failure of failures) console.error('[fail]', failure);
console.log(failures.length === 0
  ? '[ok] prompt selection starts single and Multi-select turns it on'
  : `[fail] ${failures.length} check(s)`);
if (failures.length > 0) process.exitCode = 1;
