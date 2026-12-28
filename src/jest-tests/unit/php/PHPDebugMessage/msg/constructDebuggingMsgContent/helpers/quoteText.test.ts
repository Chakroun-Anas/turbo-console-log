import { quoteText } from '@/debug-message/php/PHPDebugMessage/msg/constructDebuggingMsgContent/helpers/quoteText';

describe('PHP quoteText', () => {
  it('should escape the dollar sign between double quotes', () => {
    expect(quoteText('$user:', '"')).toBe('"\\$user:"');
  });

  it('should leave the dollar sign as it is between single quotes', () => {
    expect(quoteText('$user:', "'")).toBe("'$user:'");
  });

  it('should escape the quote it writes with', () => {
    expect(quoteText(`$a["x"]['y']`, '"')).toBe(`"\\$a[\\"x\\"]['y']"`);
    expect(quoteText(`$a["x"]['y']`, "'")).toBe(`'$a["x"][\\'y\\']'`);
  });

  it('should leave a backslash typed in the message prefix as it is', () => {
    expect(quoteText('\\n🚀', '"')).toBe('"\\n🚀"');
  });
});
