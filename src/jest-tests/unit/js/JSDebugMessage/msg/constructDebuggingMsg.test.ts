import { constructDebuggingMsg } from '@/debug-message/js/JSDebugMessage/msg/constructDebuggingMsg';
import { extensionPropertiesMock } from '@/jest-tests/mocks';

describe('JS constructDebuggingMsg', () => {
  it.each([false, true])(
    'supports a one-letter custom logger with wrapping %s',
    (wrapLogMessage) => {
      const props = { ...extensionPropertiesMock, wrapLogMessage };
      const content = 'd("🚀 ~ x:", x)';
      const output = constructDebuggingMsg(props, content, '  ', 'd');
      const wrapper = '  d("🚀 ----🚀")';

      expect(output.split('\n')).toEqual(
        wrapLogMessage ? [wrapper, '  ' + content, wrapper] : ['  ' + content],
      );
    },
  );
});
