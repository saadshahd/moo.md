import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const sourceExtensions = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];
const compiledToSource = { '.js': ['.ts', '.tsx'], '.jsx': ['.tsx'], '.mjs': ['.mts'], '.cjs': ['.cts'] };
const relativeSpecifier = /^\.\.?(\/|$)/;
const staticImport = /^[ \t]*(?:import|export)\b[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]|^[ \t]*import\s*['"]([^'"]+)['"]/gm;

const isFile = (path) => existsSync(path) && statSync(path).isFile();
const importsByFile = new Map();

const candidates = (base) => {
  const extension = sourceExtensions.find((ext) => base.endsWith(ext));
  const swapped = (compiledToSource[extension] ?? []).map((ext) => base.slice(0, -extension.length) + ext);
  return [base, ...swapped, ...sourceExtensions.map((ext) => base + ext), ...sourceExtensions.map((ext) => join(base, `index${ext}`))];
};

const resolveImport = (importer, specifier) =>
  relativeSpecifier.test(specifier) ? candidates(join(dirname(importer), specifier)).find(isFile) : undefined;

const importsOf = (file) => {
  const { mtimeMs } = statSync(file);
  const known = importsByFile.get(file);
  if (known?.mtimeMs === mtimeMs) return known.imports;
  const imports = [...readFileSync(file, 'utf8').matchAll(staticImport)]
    .map(([, from, bare]) => resolveImport(file, from ?? bare))
    .filter(Boolean);
  importsByFile.set(file, { mtimeMs, imports });
  return imports;
};

const pathBack = (start, target) => {
  const seen = new Set();
  const walk = (file) => {
    if (file === target) return [file];
    if (seen.has(file)) return undefined;
    seen.add(file);
    for (const next of importsOf(file)) {
      const rest = walk(next);
      if (rest) return [file, ...rest];
    }
    return undefined;
  };
  return walk(start);
};

const sourceOf = (node) =>
  ['ImportDeclaration', 'ExportAllDeclaration', 'ExportNamedDeclaration'].includes(node.type) ? node.source?.value : undefined;

export default {
  meta: {
    type: 'problem',
    docs: { description: 'Modules never import each other in a circle: an import path that leads back to the importing file is a cycle.' },
    messages: {
      cycle: 'This import leads back to this file: {{path}}. In a cycle neither side is the stabler one. Move what both sides use into a module neither imports, or turn one import around.',
    },
    schema: [],
  },
  create: (context) => ({
    Program(program) {
      const self = context.filename;
      const root = dirname(self);
      for (const node of program.body) {
        const specifier = sourceOf(node);
        const target = specifier && resolveImport(self, specifier);
        const cycle = target && pathBack(target, self);
        if (cycle) context.report({ node, messageId: 'cycle', data: { path: [self, ...cycle].map((file) => relative(root, file)).join(' → ') } });
      }
    },
  }),
};

export const cases = {
  valid: [
    { code: 'import { b } from "../valid-1/case.ts";\nexport const a = b;' },
    { code: 'import { readFileSync } from "node:fs";\nexport const b = readFileSync;' },
    { code: 'import { gone } from "./missing";\nexport const c = gone;' },
    { code: 'export const d = () => import("../valid-4/case.ts");' },
    { code: 'import { d } from "../valid-3/case.ts";\nexport const e = d;' },
  ],
  invalid: [
    { code: 'import { b } from "../invalid-1/case.ts";\nexport const a = b;', errors: 1 },
    { code: 'import { a } from "../invalid-0/case.ts";\nexport const b = a;', errors: 1 },
    { code: 'export * from "../invalid-3/case";\nexport const c = 1;', errors: 1 },
    { code: 'import type { C } from "../invalid-2/case.js";\nexport type D = C;', errors: 1 },
    { code: 'export { e } from "./case.ts";\nexport const e = 1;', errors: 1 },
  ],
};
