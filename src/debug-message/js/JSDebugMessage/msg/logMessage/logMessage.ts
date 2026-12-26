import { TextDocument } from 'vscode';
import { LogMessageType, LogMessage, LogContextMetadata } from '@/entities';
import {
  findEnumMember,
  findObjectLiteralKey,
  isInCondition,
  isLoopVariable,
  isReadInOwnValue,
  selectionStart,
  type AcornNode,
} from '../acorn-utils';
import {
  arrayAssignmentChecker,
  binaryExpressionChecker,
  functionCallAssignmentChecker,
  functionParameterChecker,
  logTypeOrder,
  namedFunctionAssignmentChecker,
  objectFunctionCallAssignmentChecker,
  objectLiteralChecker,
  primitiveAssignmentChecker,
  propertyAccessAssignmentChecker,
  templateStringChecker,
  ternaryChecker,
  propertyAccessPath,
  rawPropertyAccessChecker,
  propertyMethodCallChecker,
  withinReturnStatementChecker,
  withinConditionBlockChecker,
  wanderingExpressionChecker,
} from './helpers';

/** What declares or assigns the selected name, on any line of its value. */
const ASSIGNMENT_TYPES = new Set([
  LogMessageType.NamedFunctionAssignment,
  LogMessageType.ObjectFunctionCallAssignment,
  LogMessageType.FunctionCallAssignment,
  LogMessageType.PropertyAccessAssignment,
  LogMessageType.ObjectLiteral,
  LogMessageType.ArrayAssignment,
  LogMessageType.TemplateString,
  LogMessageType.Ternary,
  LogMessageType.BinaryExpression,
  LogMessageType.PrimitiveAssignment,
]);

export function logMessage(
  ast: AcornNode,
  document: TextDocument,
  selectionLine: number,
  selectedVar: string,
  selectionColumn?: number,
): LogMessage {
  const logMsgTypesChecks: {
    [key in LogMessageType]: () => {
      isChecked: boolean;
      metadata?: Pick<LogMessage, 'metadata'> | LogContextMetadata;
    };
  } = {
    [LogMessageType.WithinReturnStatement]: () =>
      withinReturnStatementChecker(ast, document, selectionLine, selectedVar),
    [LogMessageType.WithinConditionBlock]: () =>
      withinConditionBlockChecker(ast, document, selectionLine, selectedVar),
    [LogMessageType.ObjectLiteral]: () =>
      objectLiteralChecker(ast, selectionLine, selectedVar),
    [LogMessageType.FunctionParameter]: () =>
      functionParameterChecker(
        ast,
        document,
        selectionLine,
        selectedVar,
        selectionColumn,
      ),
    [LogMessageType.ArrayAssignment]: () =>
      arrayAssignmentChecker(ast, selectionLine, selectedVar),
    [LogMessageType.TemplateString]: () =>
      templateStringChecker(ast, document, selectionLine, selectedVar),
    [LogMessageType.Ternary]: () =>
      ternaryChecker(ast, document, selectionLine, selectedVar),
    [LogMessageType.BinaryExpression]: () =>
      binaryExpressionChecker(ast, selectionLine, selectedVar),
    [LogMessageType.RawPropertyAccess]: () =>
      rawPropertyAccessChecker(
        ast,
        document,
        selectionLine,
        selectedVar,
        selectionColumn,
      ),
    [LogMessageType.PropertyMethodCall]: () =>
      propertyMethodCallChecker(
        ast,
        document,
        selectionLine,
        selectedVar,
        selectionColumn,
      ),
    [LogMessageType.ObjectFunctionCallAssignment]: () =>
      objectFunctionCallAssignmentChecker(ast, selectionLine, selectedVar),
    [LogMessageType.FunctionCallAssignment]: () =>
      functionCallAssignmentChecker(ast, selectionLine, selectedVar),
    [LogMessageType.NamedFunctionAssignment]: () =>
      namedFunctionAssignmentChecker(ast, selectionLine, selectedVar),
    [LogMessageType.PrimitiveAssignment]: () =>
      primitiveAssignmentChecker(ast, selectionLine, selectedVar),
    [LogMessageType.WanderingExpression]: () =>
      wanderingExpressionChecker(ast, document, selectionLine, selectedVar),
    [LogMessageType.PropertyAccessAssignment]: () =>
      propertyAccessAssignmentChecker(
        ast,
        document,
        selectionLine,
        selectedVar,
      ),
  };

  // It has a value in the loop only, whatever else has its name on the line
  if (
    isLoopVariable(ast, document, selectionLine, selectedVar, selectionColumn)
  ) {
    return { logMessageType: LogMessageType.PrimitiveAssignment };
  }

  // A key is not a variable, whatever gives it its value: `port: readPort()`
  if (
    selectionColumn !== undefined &&
    isKey(ast, document, selectionLine, selectedVar, selectionColumn)
  ) {
    const { isChecked, metadata } =
      logMsgTypesChecks[LogMessageType.RawPropertyAccess]();
    if (isChecked) {
      return {
        logMessageType: LogMessageType.RawPropertyAccess,
        metadata: metadata as LogContextMetadata,
      };
    }
  }

  // Whatever the type, a property selected alone is not a variable to log. A
  // parameter is one, even next to a property of the same name:
  // `watch(() => route.params.id, (id) => {`
  const propertyMetadata = (
    logMessageType: LogMessageType,
  ): LogContextMetadata | undefined => {
    if (logMessageType === LogMessageType.FunctionParameter) return undefined;
    const deepObjectPath = propertyAccessPath(
      ast,
      document,
      selectionLine,
      selectedVar,
      selectionColumn,
    );
    return deepObjectPath
      ? ({ deepObjectPath } as LogContextMetadata)
      : undefined;
  };

  const isReadOnly = isReadInOwnValue(
    ast,
    document,
    selectionLine,
    selectedVar,
    selectionColumn,
  );

  const doesNotFitRead = (logMessageType: LogMessageType): boolean =>
    ASSIGNMENT_TYPES.has(logMessageType) ||
    // The condition can be the one of a statement further out
    (logMessageType === LogMessageType.WithinConditionBlock &&
      !isInCondition(
        ast,
        document,
        selectionLine,
        selectedVar,
        selectionColumn,
      ));

  for (const { logMessageType } of logTypeOrder) {
    if (isReadOnly && doesNotFitRead(logMessageType)) continue;
    const { isChecked, metadata } =
      logMsgTypesChecks[logMessageType as keyof typeof logMsgTypesChecks]();
    if (isChecked) {
      return {
        logMessageType,
        metadata:
          logMessageType === LogMessageType.RawPropertyAccess
            ? metadata
            : withPath(
                metadata as LogContextMetadata | undefined,
                propertyMetadata(logMessageType),
              ),
      };
    }
  }
  return {
    logMessageType: isReadOnly
      ? LogMessageType.WanderingExpression
      : LogMessageType.PrimitiveAssignment,
  };
}

/** Whether the selection is the key of an object, or a member of an enum. */
function isKey(
  ast: AcornNode,
  document: TextDocument,
  line: number,
  selectedVar: string,
  selectionColumn: number,
): boolean {
  const start = selectionStart(document, line, selectedVar, selectionColumn);
  if (start === undefined) return false;
  const end = start + selectedVar.length;
  const key = findObjectLiteralKey(ast, start, end, selectedVar);
  return key ? !key.property.shorthand : !!findEnumMember(ast, start, end);
}

/** What the checker found, with the path of a property selected alone. */
function withPath(
  found: LogContextMetadata | undefined,
  path: LogContextMetadata | undefined,
): LogContextMetadata | undefined {
  return found && path ? { ...found, ...path } : (found ?? path);
}
