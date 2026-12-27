import * as acorn from 'acorn';
import { tsPlugin } from '@sveltejs/acorn-typescript';
import type { AcornNode } from './types';
import { ambientModuleScope } from './ambientModuleScope';
import { extractVueScript } from './vue';
import { extractHtmlScript } from './html';
import { extractSvelteScript } from './svelte';
import { extractAstroScript } from './astro';
import { flowCast, flowSyntax } from './flow';
import { typeScriptNames } from './typeScriptNames';
import { typeScriptSyntax } from './typeScriptSyntax';
import { adjustASTLocations } from './adjustASTLocations';

/**
 * Parses JavaScript/TypeScript source code into an Acorn AST.
 * Supports JSX and Flow types in JavaScript files, and Vue SFC, HTML, Svelte, and Astro files by extracting script content and adjusting line numbers.
 *
 * @param sourceCode - The source code to parse
 * @param fileExtension - Optional file extension (e.g., '.vue', '.html', '.svelte', '.astro', '.js', '.ts')
 * @param selectionLine - Optional line number for context-aware script extraction (0-based)
 * @returns The parsed AST with adjusted locations for Vue SFC, HTML, Svelte, and Astro files
 * @throws Error if parsing fails
 */
export function parseCode(
  sourceCode: string,
  fileExtension: string,
  selectionLine: number,
): AcornNode {
  let codeToParse = sourceCode;
  let lineOffset = 0;
  let byteOffset = 0;
  const extension = fileExtension?.toLowerCase();
  const isVueFile = extension === '.vue';
  const isHtmlFile = extension === '.html';
  const isSvelteFile = extension === '.svelte';
  const isAstroFile = extension === '.astro';

  // Determine if JSX should be enabled based on file extension
  // JSX is explicitly needed for .jsx and .tsx files
  // Vue, Svelte, and Astro script blocks contain pure TS/JS, not JSX
  // Note: .js files may contain JSX (React projects), handled via fallback parsing
  const needsJsx = extension === '.jsx' || extension === '.tsx';

  // Extract script from Vue SFC if applicable
  if (isVueFile) {
    const extracted = extractVueScript(sourceCode, selectionLine);

    if (!extracted) {
      throw new Error(
        'No <script> block found in this .vue file. Add a <script> or <script setup> section to use Turbo logging.',
      );
    }

    codeToParse = extracted.scriptContent;
    lineOffset = extracted.lineOffset;
    byteOffset = extracted.byteOffset;
  }

  // Extract script from HTML file if applicable
  if (isHtmlFile) {
    const extracted = extractHtmlScript(sourceCode, selectionLine);

    if (!extracted) {
      throw new Error(
        'No <script> block found in this HTML file. Add a <script> section to use Turbo logging.',
      );
    }

    codeToParse = extracted.scriptContent;
    lineOffset = extracted.lineOffset;
    byteOffset = extracted.byteOffset;
  }

  // Extract script from Svelte file if applicable
  if (isSvelteFile) {
    const extracted = extractSvelteScript(sourceCode, selectionLine);

    if (!extracted) {
      throw new Error(
        'No <script> block found in this Svelte file. Add a <script> or <script context="module"> section to use Turbo logging.',
      );
    }

    codeToParse = extracted.scriptContent;
    lineOffset = extracted.lineOffset;
    byteOffset = extracted.byteOffset;
  }

  // Extract script from Astro file if applicable
  if (isAstroFile) {
    const extracted = extractAstroScript(sourceCode, selectionLine);

    if (!extracted) {
      throw new Error(
        'No frontmatter or <script> block found in this Astro file. Add frontmatter (---...---) or a <script> section to use Turbo logging.',
      );
    }

    codeToParse = extracted.scriptContent;
    lineOffset = extracted.lineOffset;
    byteOffset = extracted.byteOffset;
  }

  // The first error is the one to show: the next parsers are for other syntaxes
  let firstError: unknown;
  for (const { parser, sourceType } of parsersFor(needsJsx, extension)) {
    try {
      const ast = parser().parse(codeToParse, {
        ecmaVersion: 'latest',
        sourceType,
        locations: true,
        // Valid in a CommonJS file and in the frontmatter of an Astro file
        allowReturnOutsideFunction: true,
      }) as AcornNode;

      // Adjust AST locations if we extracted from Vue SFC, HTML, Svelte, or Astro file
      return lineOffset > 0 || byteOffset > 0
        ? adjustASTLocations(ast, lineOffset, byteOffset)
        : ast;
    } catch (error) {
      firstError ??= error;
    }
  }

  throw new Error(
    `Failed to parse source code: ${firstError instanceof Error ? firstError.message : 'Unknown error'}`,
  );
}

/** Files where Flow types can be: TypeScript has its own files. */
const FLOW_EXTENSIONS = new Set(['.js', '.jsx', '.mjs', '.cjs']);

/** A way to read a file. */
interface FileParser {
  parser: () => TurboParser;
  sourceType: 'module' | 'script';
}

/**
 * The parsers to try, in order. A `.js` file can hold JSX, common in React
 * projects, and Flow types. A CommonJS file is a script: it can use names that
 * are reserved in a module, such as `package`.
 */
function parsersFor(
  needsJsx: boolean,
  extension: string | undefined,
): FileParser[] {
  const parsers = [() => createParser(needsJsx)];
  if (!needsJsx) parsers.push(() => createParser(true));
  const scripts = [...parsers];
  if (extension && FLOW_EXTENSIONS.has(extension)) {
    parsers.push(() => createParser(true).extend(flowSyntax));
  }
  return [
    ...parsers.map((parser) => ({ parser, sourceType: 'module' as const })),
    ...scripts.map((parser) => ({ parser, sourceType: 'script' as const })),
  ];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type TurboParser = any;

function createParser(jsx: boolean): TurboParser {
  return acorn.Parser.extend(
    tsPlugin({ jsx }),
    ambientModuleScope,
    typeScriptNames,
    typeScriptSyntax,
    flowCast,
  );
}
