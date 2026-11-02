import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const mainSource = await readFile(new URL("../preview/main.ts", import.meta.url), "utf8");
const moduleSource = await readFile(new URL("../src/operations-module.ts", import.meta.url), "utf8");
const styleSource = await readFile(new URL("../preview/styles.ts", import.meta.url), "utf8");

function sourceSection(source, start, end) {
  const startIndex = source.indexOf(start);
  assert.notEqual(startIndex, -1, `Missing source marker: ${start}`);
  const endIndex = source.indexOf(end, startIndex + start.length);
  assert.notEqual(endIndex, -1, `Missing source marker: ${end}`);
  return source.slice(startIndex, endIndex);
}

test("normal renders retain the mounted MFE shell", () => {
  const renderSource = sourceSection(mainSource, "function render(): void", "export function mountInternalOperationsMfe");
  assert.doesNotMatch(renderSource, /appRoot\.replaceChildren\s*\(/);
  assert.match(renderSource, /:scope > \.app-shell/);
  assert.match(renderSource, /if \(!shell\.isConnected\)/);
});

test("contract updates do not unmount or clear the MFE", () => {
  const updateSource = sourceSection(moduleSource, "    async update(input)", "    unmount() {");
  assert.doesNotMatch(updateSource, /unmountInternal\s*\(/);
  assert.doesNotMatch(updateSource, /innerHTML|replaceChildren/);
  assert.match(updateSource, /mounted\.update\(getRegistryProps\(\)\)/);
});

test("scroll preservation crosses shadow roots and suppresses browser anchoring", () => {
  const composedParentSource = sourceSection(
    mainSource,
    "function getComposedParentElement",
    "function captureAppRootAncestorScrollState",
  );
  assert.match(composedParentSource, /root instanceof ShadowRoot/);
  assert.match(composedParentSource, /root\.host instanceof HTMLElement/);
  const activeElementSource = sourceSection(
    mainSource,
    "function getMfeActiveElement",
    "function captureAppRootAncestorScrollState",
  );
  assert.match(activeElementSource, /root instanceof ShadowRoot \? root\.activeElement/);
  assert.match(styleSource, /\.page-content\s*\{[\s\S]*?overflow-anchor:\s*none;/);
  assert.match(styleSource, /\.page-content\s*\{[\s\S]*?scroll-behavior:\s*auto;/);
});

test("every programmatically-created button has an explicit type", () => {
  const sourceFile = ts.createSourceFile(
    "preview/main.ts",
    mainSource,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const missingTypes = [];

  function visit(node) {
    if (
      ts.isCallExpression(node)
      && ts.isIdentifier(node.expression)
      && node.expression.text === "createElement"
      && node.arguments[0]
      && ts.isStringLiteral(node.arguments[0])
      && node.arguments[0].text === "button"
    ) {
      const initializer = node.arguments[1];
      const parameter = initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))
        ? initializer.parameters[0]?.name
        : null;
      const parameterName = parameter && ts.isIdentifier(parameter) ? parameter.text : null;
      let hasExplicitType = false;
      if (initializer && parameterName) {
        function findTypeAssignment(child) {
          if (
            ts.isBinaryExpression(child)
            && child.operatorToken.kind === ts.SyntaxKind.EqualsToken
            && ts.isPropertyAccessExpression(child.left)
            && ts.isIdentifier(child.left.expression)
            && child.left.expression.text === parameterName
            && child.left.name.text === "type"
          ) {
            hasExplicitType = true;
          }
          ts.forEachChild(child, findTypeAssignment);
        }
        findTypeAssignment(initializer.body);
      }
      if (!hasExplicitType) {
        const position = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
        missingTypes.push(position.line + 1);
      }
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  assert.deepEqual(missingTypes, [], `Buttons without an explicit type at lines: ${missingTypes.join(", ")}`);
});
