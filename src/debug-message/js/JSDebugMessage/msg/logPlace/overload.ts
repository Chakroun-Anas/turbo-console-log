import {
  isBlockStatement,
  patternBindsName,
  type AcornNode,
  type BlockStatement,
} from '../acorn-utils';
import { statementsOf } from './surroundings';
import type { LoggedSelection } from './types';

type Declared = AcornNode & {
  id?: AcornNode | null;
  key?: AcornNode;
  value?: Declared;
  declaration?: Declared | null;
  body?: AcornNode | AcornNode[] | null;
  params?: AcornNode[];
  static?: boolean;
};

/** The function a statement or a member of a class declares. */
function functionOf(node: Declared): Declared {
  return node.declaration ?? node.value ?? node;
}

/**
 * The body of the function that runs for the signature `owner`, an overload
 * that TypeScript removes. Undefined when there is none with this parameter.
 */
export function bodyOfOverload(
  { nodes, code, names }: LoggedSelection,
  owner: AcornNode,
): BlockStatement | undefined {
  const nameOf = (node: Declared): string | undefined => {
    const name = node.key ?? functionOf(node).id;
    return name
      ? `${!!node.static} ${code.slice(name.start, name.end)}`
      : undefined;
  };
  // The signature is in its member, or in its `export`, next to the others
  const index = nodes.findIndex((node) => functionOf(node) === owner);
  const signature = nodes[index] as Declared | undefined;
  const parent = nodes[index - 1] as Declared | undefined;
  if (!signature || !parent) return undefined;

  const siblings =
    parent.type === 'ClassBody'
      ? (parent.body as Declared[])
      : (statementsOf(parent) ?? []);
  return siblings
    .filter((sibling) => nameOf(sibling) === nameOf(signature))
    .map(functionOf)
    .filter(({ params }) =>
      names.every((name) => params?.some((it) => patternBindsName(it, name))),
    )
    .map(({ body }) => body)
    .find(
      (body): body is BlockStatement =>
        !!body && !Array.isArray(body) && isBlockStatement(body),
    );
}
