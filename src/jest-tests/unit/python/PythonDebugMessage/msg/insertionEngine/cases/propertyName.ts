import type { PythonInsertionCase } from './types';

const greet = `class Greeter:
    def greet(self, user, rows):
        first = user.profile.first_name
        self.status = first
        if self.status == '':
            return user.profile.nickname
        send(name=user.name)
        name = user.name
        cost = rows[0].price
        total = self.count().total
        return f'Hello {user.title}'`;

function logged(value: string, indent = 8): string {
  return `${' '.repeat(indent)}print("🚀 ~ Greeter ~ greet ~ ${value}:", ${value})`;
}

/** A double-click on a property selects its name only, without its object. */
const propertyNameCases: PythonInsertionCase[] = [
  {
    name: 'a property in a chain is logged with the object it belongs to',
    code: greet,
    line: 3,
    selectedVar: 'profile',
    logLine: 4,
    log: logged('user.profile'),
  },
  {
    name: 'the last property of a chain is logged with the whole chain',
    code: greet,
    line: 3,
    selectedVar: 'first_name',
    logLine: 4,
    log: logged('user.profile.first_name'),
  },
  {
    name: 'a property that is given a value is logged after the assignment',
    code: greet,
    line: 4,
    selectedVar: 'status',
    logLine: 5,
    log: logged('self.status'),
  },
  {
    name: 'a property in a condition is logged before the if',
    code: greet,
    line: 5,
    selectedVar: 'status',
    logLine: 5,
    log: logged('self.status'),
  },
  {
    name: 'a property in a return is logged before it',
    code: greet,
    line: 6,
    selectedVar: 'nickname',
    logLine: 6,
    log: logged('user.profile.nickname', 12),
  },
  {
    name: 'the name of an argument is not a variable: the property is logged',
    code: greet,
    line: 7,
    selectedVar: 'name',
    logLine: 8,
    log: logged('user.name'),
  },
  {
    name: 'a variable with the name of the property it reads stays a variable',
    code: greet,
    line: 8,
    selectedVar: 'name',
    logLine: 9,
    log: logged('name'),
  },
  {
    name: 'a property after an index keeps the index',
    code: greet,
    line: 9,
    selectedVar: 'price',
    logLine: 10,
    log: logged('rows[0].price'),
  },
  {
    name: 'a property inside an f-string is logged with its object',
    code: greet,
    line: 11,
    selectedVar: 'title',
    logLine: 11,
    log: logged('user.title'),
  },
  {
    name: 'a variable selected next to a property of its name',
    code: 'label = user.name + name',
    line: 1,
    selectedVar: 'name',
    selectionColumn: 20,
    logLine: 2,
    log: 'print("🚀 ~ name:", name)',
  },
  {
    name: 'a property selected after a variable of its name',
    code: 'label = name + user.name',
    line: 1,
    selectedVar: 'name',
    selectionColumn: 20,
    logLine: 2,
    log: 'print("🚀 ~ user.name:", user.name)',
  },
];

export default propertyNameCases;
