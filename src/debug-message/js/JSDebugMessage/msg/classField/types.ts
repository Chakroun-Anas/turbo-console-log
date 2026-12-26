import type { LogPlace } from '../logPlace';
import type { AcornNode, PropertyDefinition } from '../acorn-utils';

export type ClassNode = AcornNode & {
  id?: AcornNode | null;
  superClass?: AcornNode | null;
  body: AcornNode & { body: AcornNode[] };
};

/** A selection in a class field, and in none of its functions. */
export type FieldSelection = {
  field: PropertyDefinition;
  classNode: ClassNode;
  /** Every node around the selection, outermost first. */
  nodes: AcornNode[];
};

export type ClassFieldLog =
  | { expression: string; place: LogPlace }
  /** Nothing can be logged: what to tell the user. */
  | { reason: string };
