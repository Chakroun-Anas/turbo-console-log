import type { AcornNode } from '../types';
import type { Parser as FlowParser } from './flowType';

/**
 * Parser plugin for the casts of Flow. The TypeScript parser reads
 * `(value: Type)` in case it is a parameter, and leaves a node that starts
 * after the value. It is the value, as `(value as Type)` is.
 */
export function flowCast(Parser: FlowParser): FlowParser {
  return class extends Parser {
    parseParenAndDistinguishExpression(
      canBeArrow: boolean,
      forInit: unknown,
    ): AcornNode {
      const node = super.parseParenAndDistinguishExpression(
        canBeArrow,
        forInit,
      );
      if (node.type === 'TSTypeCastExpression') {
        node.type = 'TSAsExpression';
        this.resetStartLocationFromNode(node, node.expression);
      }
      return node;
    }
  };
}
