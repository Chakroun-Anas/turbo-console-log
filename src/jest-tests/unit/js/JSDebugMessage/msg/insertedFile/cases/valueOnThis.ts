import { withLog, type InsertedFileCase } from './types';

const field = `export class Field {
  constructor(notify: (value: string) => void) {
    this.onChange = (value) => {
      this.value = value;
      notify(value);
    };
  }

  reset() {
    this.onChange = () => {
      this.value = '';
    };
    this.countries = [
      { name: 'France', code: 'FR' },
      { name: 'Morocco', code: 'MA' },
    ];
    this.state.codes = [
      'FR',
    ];
  }
}

Field.prototype.focus = function () {
  this.input.focus();
};
module.exports.run = async () => {
  await start();
};`;

/** What is put on an object is read through it. */
export const valueOnThisCases: InsertedFileCase[] = [
  {
    name: 'a function put on this is logged with this',
    code: field,
    line: 3,
    selectedVar: 'onChange',
    expected: withLog(
      field,
      7,
      '    console.log("🚀 ~ Field ~ constructor ~ this.onChange:", this.onChange)',
    ),
  },
  {
    name: 'a second function put under the same name is logged after itself',
    code: field,
    line: 10,
    selectedVar: 'onChange',
    expected: withLog(
      field,
      13,
      '    console.log("🚀 ~ Field ~ reset ~ this.onChange:", this.onChange)',
    ),
  },
  {
    name: 'a function put on a prototype is logged with it',
    code: field,
    line: 23,
    selectedVar: 'focus',
    expected: withLog(
      field,
      26,
      'console.log("🚀 ~ Field.prototype.focus:", Field.prototype.focus)',
    ),
  },
  {
    name: 'a function put on module.exports is logged with it',
    code: field + '\n',
    line: 26,
    selectedVar: 'run',
    expected: withLog(
      field + '\n',
      29,
      'console.log("🚀 ~ module.exports.run:", module.exports.run)',
    ),
  },
  {
    name: 'a list over several lines put on this is logged after it',
    code: field,
    line: 13,
    selectedVar: 'countries',
    expected: withLog(
      field,
      17,
      '    console.log("🚀 ~ Field ~ reset ~ this.countries:", this.countries)',
    ),
  },
  {
    name: 'a list over several lines put deeper on this is logged after it',
    code: field,
    line: 17,
    selectedVar: 'codes',
    expected: withLog(
      field,
      20,
      '    console.log("🚀 ~ Field ~ reset ~ this.state.codes:", this.state.codes)',
    ),
  },
];
