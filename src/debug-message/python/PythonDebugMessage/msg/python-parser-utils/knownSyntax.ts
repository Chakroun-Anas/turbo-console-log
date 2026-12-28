/**
 * Python that the parser has no rule for, written with syntax it knows. Every
 * replacement has the length of the original, so all the offsets stay right.
 */

interface Token {
  text: string;
  from: number;
  /** Number of brackets open around the token. */
  depth: number;
  /** Whether it is the first word of a statement. */
  startsStatement: boolean;
}

type Edit = { from: number; to: number; text: string };

const TOKEN =
  /(?:\b[A-Za-z]{1,2})?(?:"""(?:\\[^]|[^\\])*?"""|'''(?:\\[^]|[^\\])*?'''|"(?:\\[^]|[^"\\\n])*"|'(?:\\[^]|[^'\\\n])*')|#.*|\\\r?\n|\n|[\p{L}_][\p{L}\p{N}_]*|\*\*|[=!<>:]=|[^\s]/gu;

const isString = (text: string): boolean => /["']$/.test(text);
const isName = (text: string): boolean => /^[\p{L}_]/u.test(text);

function tokensOf(source: string): Token[] {
  const tokens: Token[] = [];
  let depth = 0;
  let startsStatement = true;
  for (const { 0: text, index: from } of source.matchAll(TOKEN)) {
    if (text === '\n') {
      if (depth === 0) startsStatement = true;
      continue;
    }
    if (text.startsWith('#') || text.startsWith('\\')) continue;
    if (/^[)\]}]$/.test(text)) depth = Math.max(0, depth - 1);
    tokens.push({ text, from, depth, startsStatement });
    if (/^[([{]$/.test(text)) depth++;
    // `async with`: the statement starts with its next word too
    startsStatement =
      (startsStatement && text === 'async') || (depth === 0 && text === ';');
  }
  return tokens;
}

/** The index of the token that closes the bracket at `open`, or of the last one. */
function closingIndex(tokens: Token[], open: number): number {
  for (let index = open + 1; index < tokens.length; index++) {
    const { depth, text } = tokens[index];
    if (depth === tokens[open].depth && /^[)\]}]$/.test(text)) return index;
  }
  return tokens.length - 1;
}

/** The tokens of a header, from the word after its keyword to its `:`. */
function headerAfter(tokens: Token[], keyword: number): Token[] {
  for (let index = keyword + 1; index < tokens.length; index++) {
    const { depth, startsStatement, text } = tokens[index];
    if (depth === 0 && text === ':') return tokens.slice(keyword + 1, index);
    if (startsStatement) return [];
  }
  return [];
}

/** `with f() as (a, b):` becomes `with f() , (a, b):`. */
function namesOfWith(header: Token[]): Edit[] {
  const isInBrackets =
    header[0]?.text === '(' && closingIndex(header, 0) === header.length - 1;
  return header
    .filter(
      ({ text, depth }) => text === 'as' && depth === (isInBrackets ? 1 : 0),
    )
    .map(({ from }) => ({ from, to: from + 2, text: ', ' }));
}

/** `except A, B, C:` becomes `except A| B| C:`. */
function errorsOfExcept(header: Token[]): Edit[] {
  return header
    .filter(({ text, depth }) => text === ',' && depth === 0)
    .map(({ from }) => ({ from, to: from + 1, text: '|' }));
}

/**
 * `case Call(func=Name() as result, args=[]):` becomes
 * `case Call(func=Name   |  result, args=_ ):`.
 */
function namesOfPattern(header: Token[]): Edit[] {
  return header.flatMap(({ text, depth, from }, index) => {
    if (text === 'as' && depth > 0) return [{ from, to: from + 2, text: '| ' }];
    const next = header[index + 1];
    if (!next || !['()', '[]', '{}'].includes(text + next.text)) return [];
    const isCall = text === '(' && isName(header[index - 1]?.text ?? '');
    return [
      { from, to: from + 1, text: isCall ? ' ' : '_' },
      { from: next.from, to: next.from + 1, text: ' ' },
    ];
  });
}

/** `[a for a, *_ in rows]` becomes `[a for a,  _ in rows]`. */
function starsOfComprehension(tokens: Token[], keyword: number): Edit[] {
  const { depth } = tokens[keyword];
  const edits: Edit[] = [];
  for (let index = keyword + 1; index < tokens.length; index++) {
    const { text, from, depth: inner } = tokens[index];
    if (inner < depth || (inner === depth && text === 'in')) return edits;
    if (text === '*' && inner === depth) {
      edits.push({ from, to: from + 1, text: ' ' });
    }
  }
  return edits;
}

/** `[T: A = B, U = C]` becomes `[T: A | B, U : C]`, without the default of `*Ts`. */
function typeParameters(source: string, list: Token[]): Edit[] {
  const [{ depth: outside }] = list;
  const edits: Edit[] = [];
  let first = 1;
  for (let index = 1; index < list.length; index++) {
    const { text, depth, from } = list[index];
    const isEnd = index === list.length - 1;
    if (depth !== outside + 1 && !isEnd) continue;
    if (text === '=') {
      const parameter = list.slice(first, index);
      if (parameter[0]?.text.startsWith('*')) {
        const end =
          list.find(
            (token, at) =>
              at > index && token.depth === outside + 1 && token.text === ',',
          ) ?? list[list.length - 1];
        edits.push({
          from,
          to: end.from,
          text: source.slice(from, end.from).replace(/[^\s]/g, ' '),
        });
      } else {
        const hasBound = parameter.some((token) => token.text === ':');
        edits.push({ from, to: from + 1, text: hasBound ? '|' : ':' });
      }
    }
    if (text === ',') first = index + 1;
  }
  return edits;
}

/** `Callable[[*Ts], None]` and `*args: *Ts` lose the star of the type. */
function unpackedTypes(tokens: Token[]): Edit[] {
  // The brackets of `tuple[...]`, and the lists in them, are not values
  const inType: boolean[] = [];
  return tokens.flatMap(({ text, from }, index) => {
    const before = tokens[index - 1]?.text ?? '';
    if (/^[([{]$/.test(text)) {
      const isSubscript =
        text === '[' && (isName(before) || before === ']' || isString(before));
      inType.push(
        isSubscript || (text === '[' && Boolean(inType[inType.length - 1])),
      );
    } else if (/^[)\]}]$/.test(text)) {
      inType.pop();
    }
    const isTypeStart =
      (inType[inType.length - 1] && /^[[,]$/.test(before)) || before === ':';
    return text === '*' && isTypeStart
      ? [{ from, to: from + 1, text: ' ' }]
      : [];
  });
}

/** In `rf"\{{"`, the backslash is a character like the others. */
function rawBraces({ text, from }: Token): Edit[] {
  if (!/^(rf|fr)["']/i.test(text)) return [];
  return [...text.matchAll(/\\(?=[{}])/g)].map(({ index }) => ({
    from: from + index,
    to: from + index + 1,
    text: ' ',
  }));
}

export function inKnownSyntax(source: string): string {
  const tokens = tokensOf(source);
  const edits = unpackedTypes(tokens);
  tokens.forEach((token, index) => {
    edits.push(...rawBraces(token));
    if (token.text === 'for' && token.depth > 0) {
      edits.push(...starsOfComprehension(tokens, index));
    }
    if (!token.startsStatement) return;
    const { text } = token;
    if (text === 'with') edits.push(...namesOfWith(headerAfter(tokens, index)));
    if (text === 'except') {
      edits.push(...errorsOfExcept(headerAfter(tokens, index)));
    }
    if (text === 'case') {
      edits.push(...namesOfPattern(headerAfter(tokens, index)));
    }
    const isList = tokens[index + 2]?.text === '[';
    if (/^(class|def|type)$/.test(text) && isList) {
      const list = tokens.slice(index + 2, closingIndex(tokens, index + 2) + 1);
      edits.push(...typeParameters(source, list));
    }
  });

  let known = '';
  let done = 0;
  for (const { from, to, text } of edits.sort((a, b) => a.from - b.from)) {
    if (from < done) continue;
    known += source.slice(done, from) + text;
    done = to;
  }
  return known + source.slice(done);
}
