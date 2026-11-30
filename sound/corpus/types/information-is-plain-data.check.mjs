const repoSource = /^(?:\.|\/|@\/|~\/|#)/;
const errorName = /(?:Error|Exception)$/;

const importSources = (program) =>
  new Map(
    program.body
      .filter((statement) => statement.type === 'ImportDeclaration')
      .flatMap((statement) => statement.specifiers.map((specifier) => [specifier.local.name, statement.source.value])),
  );

const classNameOf = (node) => node.id?.name ?? (node.parent.type === 'VariableDeclarator' ? node.parent.id.name : undefined);

const isImportedFromRepo = (imports, name) => repoSource.test(imports.get(name) ?? '');

const isErrorClass = (localClasses, superClass) =>
  superClass?.type === 'Identifier' &&
  (errorName.test(superClass.name) || isErrorClass(localClasses, localClasses.get(superClass.name)?.superClass));

const isRepoClass = ({ imports, localClasses }, superClass) => {
  if (isErrorClass(localClasses, superClass)) return false;
  if (superClass.type === 'Identifier') return localClasses.has(superClass.name) || isImportedFromRepo(imports, superClass.name);
  return superClass.type === 'MemberExpression' && superClass.object.type === 'Identifier' && !errorName.test(superClass.property.name ?? '') && isImportedFromRepo(imports, superClass.object.name);
};

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'A class never extends a class the repo defines: shared behavior is a function over a union, a variant is a tagged record.' },
    messages: {
      extendsRepoClass:
        'This class extends {{base}}, a class this repo defines. Share the behavior as a function over a union, and make each variant a tagged record.',
    },
    schema: [],
  },
  create(context) {
    const localClasses = new Map();
    const subclasses = [];
    const collect = (node) => {
      const name = classNameOf(node);
      if (name) localClasses.set(name, node);
      if (node.superClass) subclasses.push(node);
    };
    return {
      ClassDeclaration: collect,
      ClassExpression: collect,
      'Program:exit'(program) {
        const known = { imports: importSources(program), localClasses };
        for (const node of subclasses) {
          if (isRepoClass(known, node.superClass)) {
            context.report({ node: node.superClass, messageId: 'extendsRepoClass', data: { base: context.sourceCode.getText(node.superClass) } });
          }
        }
      },
    };
  },
};

export const cases = {
  valid: [
    { code: 'export class NotFound extends Error { readonly kind = "not-found"; }' },
    { code: 'export class BadInput extends TypeError {}' },
    { code: 'class AppError extends Error {} export class Timeout extends AppError {}' },
    { code: 'import { AppError } from "./errors"; export class Timeout extends AppError {}' },
    { code: 'import { HttpException } from "@nestjs/common"; export class Gone extends HttpException {}' },
    { filename: 'case.tsx', code: 'import React from "react"; export class Boundary extends React.Component { componentDidCatch() {} render() { return this.props.children; } }' },
    { filename: 'case.tsx', code: 'import { Component } from "react"; export class Boundary extends Component { render() { return null; } }' },
    { code: 'export class Counter extends HTMLElement { connectedCallback() { this.textContent = "0"; } }' },
    { code: 'import { EventEmitter } from "node:events"; export class Pool extends EventEmitter { close() {} }' },
    { code: 'import { LitElement } from "lit"; export class Card extends LitElement {}' },
    { code: 'export class Connection { constructor(socket) { this.socket = socket; } close() { this.socket.end(); } }' },
    { code: 'export interface Square extends Shape { side: number }' },
    { code: 'import * as errors from "./errors"; export class Timeout extends errors.AppError {}' },
    { code: 'export const withLog = (Base) => class extends Base {};' },
  ],
  invalid: [
    { code: 'class Shape { area() { return 0; } } export class Square extends Shape { side = 1; }', errors: 1 },
    { code: 'import { Shape } from "./shape"; export class Circle extends Shape {}', errors: 1 },
    { code: 'import Base from "../base"; export const Admin = class extends Base {};', errors: 1 },
    { code: 'import { Repo } from "@/data/repo"; export class OrderRepo extends Repo {}', errors: 1 },
    { code: 'import * as model from "./model"; export class Order extends model.Entity {}', errors: 1 },
    { code: 'export class Animal {} export class Dog extends Animal {} export class Puppy extends Dog {}', errors: 2 },
  ],
};
