// Find the requested tool in a registry.
// Validate its arguments using your existing validateToolArguments().
// Execute only the registered handler.
// Return a structured result, including errors, without crashing the agent loop.

import { ToolCall, ToolDefinition } from "../model/types.js";
import { validateToolArguments } from "./validation.js";

export interface ToolHandler {
  (args: Record<string, unknown>): Promise<unknown> | unknown;
}

export interface RegisteredTool {
  definition: ToolDefinition;
  handler: ToolHandler;
}

export interface ToolExecutionResult {
  toolCallId: string;
  name: string;
  content: string;
  isError: boolean;
}

export type ToolRegistry = Map<string, RegisteredTool>;

function serializeResult(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }

  try {
    const serialized = JSON.stringify(value);
    return serialized ?? "null";
  } catch {
    return "Tool returned a result that could not be serialized.";
  }
}

export async function dispatchToolCall(
  call: ToolCall,
  registry: ToolRegistry,
): Promise<ToolExecutionResult> {
  const registeredTool = registry.get(call.name);

  if (!registeredTool) {
    return {
      toolCallId: call.id,
      name: call.name,
      content: `Unknown tool: "${call.name}".`,
      isError: true,
    };
  }

  const validation = validateToolArguments(
    registeredTool.definition,
    call.arguments,
  );

  if (!validation.valid) {
    return {
      toolCallId: call.id,
      name: call.name,
      content: `Invalid tool arguments: ${validation.errors.join(" ")}`,
      isError: true,
    };
  }

  try {
    const result = await registeredTool.handler(call.arguments);

    return {
      toolCallId: call.id,
      name: call.name,
      content: serializeResult(result),
      isError: false,
    };
  } catch {
    return {
      toolCallId: call.id,
      name: call.name,
      content: "Tool execution failed.",
      isError: true,
    };
  }
}
