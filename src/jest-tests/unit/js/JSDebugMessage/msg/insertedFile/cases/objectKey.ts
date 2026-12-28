import { insertedLog, withLog, type InsertedFileCase } from './types';

const updateForm = `export function updateForm(form: Form, target: Target) {
  const { name, value } = target;
  const next = { ...form, [name]: value };
  setForm({ ...form, [name]: value });
  save({
    ...form,
    [name]: value,
  });
  return next;
}`;

const toVideo = `export function toVideo(row: Row) {
  const video = { id: row.key, title: row.label };
  const providers = [{ provide: row.key }];
  setState({ status: 'error', error: row.label });
  const { grid } = { grid: { ridge: row.key, id: row.id } };
  return video;
}`;

export const objectKeyCases: InsertedFileCase[] = [
  {
    name: 'a variable used as a key is logged as a variable',
    code: updateForm,
    line: 3,
    selectedVar: 'name',
    expected: withLog(
      updateForm,
      4,
      '  console.log("🚀 ~ updateForm ~ name:", name)',
    ),
  },
  {
    name: 'a variable used as a key of an argument is logged as a variable',
    code: updateForm,
    line: 4,
    selectedVar: 'name',
    expected: withLog(
      updateForm,
      5,
      '  console.log("🚀 ~ updateForm ~ name:", name)',
    ),
  },
  {
    name: 'a variable used as a key over several lines is logged before the statement',
    code: updateForm,
    line: 7,
    selectedVar: 'name',
    expected: withLog(
      updateForm,
      5,
      '  console.log("🚀 ~ updateForm ~ name:", name)',
    ),
  },
  {
    name: 'a key whose letters are in the name of its object is logged with it',
    code: toVideo,
    line: 2,
    selectedVar: 'id',
    selectionColumn: 18,
    expected: withLog(
      toVideo,
      3,
      '  console.log("🚀 ~ toVideo ~ video.id:", video.id)',
    ),
  },
  {
    name: 'a key whose letters are in another word, without its column',
    code: toVideo,
    line: 2,
    selectedVar: 'id',
    expected: withLog(
      toVideo,
      3,
      '  console.log("🚀 ~ toVideo ~ video.id:", video.id)',
    ),
  },
  {
    name: 'a key of a list whose letters are in the name of the list is logged as its value',
    code: toVideo,
    line: 3,
    selectedVar: 'provide',
    expected: withLog(
      toVideo,
      3,
      '  console.log("🚀 ~ toVideo ~ row.key:", row.key)',
    ),
  },
  {
    name: 'a key whose letters are in a text is logged as its value',
    code: toVideo,
    line: 4,
    selectedVar: 'error',
    selectionColumn: 30,
    expected: withLog(
      toVideo,
      4,
      '  console.log("🚀 ~ toVideo ~ row.label:", row.label)',
    ),
  },
  insertedLog(
    'a key whose value is a call is logged as this call',
    '.ts',
    `function open() {
>>  console.log("🚀 ~ open ~ t('Hello'):", t('Hello'))
  dialog.show({ «title»: t('Hello') });
}`,
  ),
  insertedLog(
    'a key whose value is a new object is logged as this object',
    '.ts',
    `function open() {
>>  console.log("🚀 ~ open ~ new Date(start):", new Date(start))
  return { «from»: new Date(start), to: new Date(end) };
}`,
  ),
  insertedLog(
    'a key whose value changes a variable is not read twice',
    '.ts',
    `function open() {
>>  console.log(\`🚀 ~ open ~ "id":\`, "id")
  return { «id»: count++ };
}`,
  ),
  insertedLog(
    'a key in the call a class field holds is logged as its own call',
    '.ts',
    `class Login {
  form = new FormGroup({ «name»: new FormControl('') });
  constructor() {
>>    console.log("🚀 ~ Login ~ new FormControl(''):", new FormControl(''))
    this.open();
  }
}`,
  ),
];
