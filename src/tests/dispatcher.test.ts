import { filesystemTools } from "../tools/definitions.js";
import { dispatchToolCall, ToolRegistry } from "../tools/dispatcher.js";
import test from "node:test";
import assert from "node:assert/strict";


const registry: ToolRegistry = new Map([
  [
    "list_files",
    {
      definition: filesystemTools[0],
      handler: (args) => `Listed: ${String(args.path)}`,
    },
  ],
]);



test("executes a registered tool with valid arguments", async () => {
  const result = await dispatchToolCall(
    {
      id: "call-1",
      name: "list_files",
      arguments: { path: "." },
    },
    registry,
  );

 assert.equal(result.isError, false);
  assert.equal(result.content, "Listed: .");
  assert.equal(result.toolCallId, "call-1");
});




test("rejects an unknown tool", async () => {
  const result = await dispatchToolCall(
    {
      id: "call-2",
      name: "delete_everything",
      arguments: {},
    },
    registry,
  );

  assert.equal(result.isError, true);
  assert.match(result.content, /Unknown tool/);
});

test("does not execute a handler with invalid arguments", async () => {
  let handlerCalled = false;

  const testRegistry: ToolRegistry = new Map([
    [
      "list_files",
      {
        definition: filesystemTools[0],
        handler: () => {
          handlerCalled = true;
          return "unexpected";
        },
      },
    ],
  ]);

  const result = await dispatchToolCall(
    {
      id: "call-3",
      name: "list_files",
      arguments: { command: "unexpected" },
    },
    testRegistry,
  );

  assert.equal(result.isError, true);
  assert.equal(handlerCalled, false);
});

test("converts handler failures into structured errors", async () => {
  const failingRegistry: ToolRegistry = new Map([
    [
      "list_files",
      {
        definition: filesystemTools[0],
        handler: () => {
          throw new Error("internal details");
        },
      },
    ],
  ]);

  const result = await dispatchToolCall(
    {
      id: "call-4",
      name: "list_files",
      arguments: { path: "." },
    },
    failingRegistry,
  );

  assert.equal(result.isError, true);
  assert.equal(result.content, "Tool execution failed.");
  assert.doesNotMatch(result.content, /internal details/);
});

