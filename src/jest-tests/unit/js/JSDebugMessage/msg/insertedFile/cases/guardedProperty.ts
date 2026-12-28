import { insertedLog, type InsertedFileCase } from './types';

/** A property logged before the check that protects it must not throw. */
export const guardedPropertyCases: InsertedFileCase[] = [
  insertedLog(
    'a property the condition protects is read without risk',
    '.tsx',
    `export function Header({ user }: Props) {
>>  console.log("🚀 ~ Header ~ user?.isAdmin:", user?.isAdmin)
  if (user && «user.isAdmin») {
    return <AdminHeader />;
  }
  return <h1>{user ? user.name : 'Guest'}</h1>;
}`,
  ),
  insertedLog(
    'a property alone the condition protects is read without risk',
    '.js',
    `>>console.log("🚀 ~ order.user?.name:", order.user?.name)
if (order.user && order.user.«name») {
  greet(order.user.name);
}`,
  ),
  insertedLog(
    'a property protected by its opposite is read without risk',
    '.js',
    `function check(user) {
>>  console.log("🚀 ~ check ~ user?.roles:", user?.roles)
  if (!user || !«user.roles») {
    return false;
  }
  return true;
}`,
  ),
  insertedLog(
    'a property protected in what is returned is read without risk',
    '.js',
    `function nameOf(user) {
>>  console.log("🚀 ~ nameOf ~ user?.name:", user?.name)
  return user !== null ? «user.name» : 'Guest';
}`,
  ),
  insertedLog(
    'an item of a list the condition protects is read without risk',
    '.js',
    `>>console.log("🚀 ~ rows?.[0]:", rows?.[0])
if (rows && «rows[0]») {
  use(rows[0]);
}`,
  ),
  insertedLog(
    'a property no check protects is logged as it is written',
    '.js',
    `>>console.log("🚀 ~ user.isAdmin:", user.isAdmin)
if (isReady && «user.isAdmin») {
  open();
}`,
  ),
  insertedLog(
    'a property protected by a deeper one is read without risk',
    '.ts',
    `function first(field?: Field) {
>>  console.log("🚀 ~ first ~ field?.value:", field?.value)
  return field?.value.length ? String(«field.value»[0]) : undefined;
}`,
  ),
  insertedLog(
    'a property protected by the opposite of a deeper one is read without risk',
    '.ts',
    `class Mask {
  read() {
>>    console.log("🚀 ~ Mask ~ read ~ this.child?.element:", this.child?.element)
    if (!this.child?.element.parent || this.child.«element» !== this.root) {
      return;
    }
    this.open();
  }
}`,
  ),
];
