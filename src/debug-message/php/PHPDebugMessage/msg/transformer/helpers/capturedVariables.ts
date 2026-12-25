import {
  walk,
  type ArrowFunc,
  type Closure,
  type Parameter,
  type PHPNode,
  type Variable,
} from '../../php-parser-utils';

/** Available in every function without a `use`. */
const ALWAYS_AVAILABLE = new Set([
  '_GET',
  '_POST',
  '_SERVER',
  '_SESSION',
  '_COOKIE',
  '_FILES',
  '_ENV',
  '_REQUEST',
  'GLOBALS',
  'this',
]);

function parameterName({ name }: Parameter): string {
  const text =
    typeof name === 'string' ? name : (name as { name: string }).name;
  return text.replace(/^\$/, '');
}

function addVariable(node: PHPNode, names: Set<string>): void {
  const { name } = node as Variable;
  if (node.kind === 'variable' && typeof name === 'string') {
    names.add(name.replace(/^\$/, ''));
  }
}

/** The variables `node` reads from around it, in the order they are written. */
function variablesFromOutside(node: PHPNode): Set<string> {
  const names = new Set<string>();
  walk(node, (child: PHPNode, parent?: PHPNode): boolean | void => {
    if (child.kind === 'arrowfunc') {
      capturedVariables(child as ArrowFunc).forEach((name) => names.add(name));
      return false;
    }
    if (child.kind === 'closure') {
      (child as Closure).uses?.forEach((use) => addVariable(use, names));
      return false;
    }
    // `Grid::$gap` is a property of the class, not a variable
    const isStaticProperty =
      parent?.kind === 'staticlookup' &&
      (parent as { offset?: PHPNode }).offset === child;
    if (!isStaticProperty) addVariable(child, names);
  });
  return names;
}

/**
 * The variables an arrow function takes from around it by itself, and that a
 * regular function has to name in its `use`.
 */
export function capturedVariables({
  arguments: args,
  body,
}: ArrowFunc): string[] {
  const parameters = new Set(args.map(parameterName));
  return [...variablesFromOutside(body)].filter(
    (name) => !parameters.has(name) && !ALWAYS_AVAILABLE.has(name),
  );
}
