import type { InsertedFileCase } from './types';

const cartTotal = `export const cartTotal = (items: Item[]) => {
  const prices = items.map((item) => item.price);
  const paid = items.filter((item) => item.price).map((item) => item.price.amount);
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0);
};`;

/** A property selected alone is logged as the whole chain: in the arrow function that has it. */
export const propertyInShortArrowCases: InsertedFileCase[] = [
  {
    name: 'the property an arrow function returns is logged in it',
    code: cartTotal,
    line: 2,
    selectedVar: 'price',
    selectionColumn: 42,
    expected: cartTotal.replace(
      '(item) => item.price);',
      `(item) => {
    console.log("🚀 ~ cartTotal ~ item.price:", item.price)
    return item.price;
  });`,
    ),
  },
  {
    name: 'a property in an arrow function of a return is logged in the arrow function',
    code: cartTotal,
    line: 4,
    selectedVar: 'quantity',
    selectionColumn: 61,
    expected: cartTotal.replace(
      '=> sum + item.price * item.quantity, 0)',
      `=> {
    console.log("🚀 ~ cartTotal ~ item.quantity:", item.quantity)
    return sum + item.price * item.quantity;
  }, 0)`,
    ),
  },
  {
    name: 'the arrow function opened is the one of the property selected',
    code: cartTotal,
    line: 3,
    selectedVar: 'price',
    selectionColumn: 43,
    expected: cartTotal.replace(
      '=> item.price).map',
      `=> {
    console.log("🚀 ~ cartTotal ~ item.price:", item.price)
    return item.price;
  }).map`,
    ),
  },
  {
    name: 'a property in the JSX of an arrow function is logged in it',
    code: `export const List = ({ users }) => (
  <ul>
    {users.map((user) => <li key={user.id}>{user.name}</li>)}
  </ul>
);`,
    fileExtension: '.jsx',
    line: 3,
    selectedVar: 'name',
    selectionColumn: 49,
    expected: `export const List = ({ users }) => (
  <ul>
    {users.map((user) => {
      console.log("🚀 ~ List ~ user.name:", user.name)
      return <li key={user.id}>{user.name}</li>;
    })}
  </ul>
);`,
  },
];
