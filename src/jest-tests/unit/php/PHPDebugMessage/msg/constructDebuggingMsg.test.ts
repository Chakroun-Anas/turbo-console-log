import { constructDebuggingMsg } from '@/debug-message/php/PHPDebugMessage/msg/constructDebuggingMsg';
import { buildLogMessage } from '@/debug-message/php/PHPDebugMessage/msg/constructDebuggingMsgContent/helpers/buildLogMessage';
import { parseCode } from '@/debug-message/php/PHPDebugMessage/msg/php-parser-utils';
import { extensionPropertiesMock } from '@/jest-tests/mocks';
import { getPhpParser } from '@/jest-tests/mocks/helpers';

describe('PHP constructDebuggingMsg', () => {
  it.each([false, true])(
    'emits string literals for backtick settings with wrapping %s',
    (wrapLogMessage) => {
      const props = {
        ...extensionPropertiesMock,
        quote: '`',
        wrapLogMessage,
        logMessagePrefix: "Dev's 🚀",
      };
      const label = `${props.logMessagePrefix} ~ $x:`;
      const content = buildLogMessage([label], 'myLogger', props.quote, '$x');
      const output = constructDebuggingMsg(props, content, '', 'myLogger');
      const ast = parseCode(`<?php\n${output}`, getPhpParser());

      const body = {
        expression: { arguments: [{ left: { kind: 'string', value: label } }] },
      };
      const wrapper = { expression: { arguments: [{ kind: 'string' }] } };
      expect(ast.children).toMatchObject(
        wrapLogMessage ? [wrapper, body, wrapper] : [body],
      );
    },
  );
});
