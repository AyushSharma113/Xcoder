
import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  symlink,
  rm,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { readWorkspaceFile } from "../tools/filesystem.js";

test("reads a file inside the workspace", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));

  try {
    await writeFile(path.join(root, "example.ts"), "const answer = 42;");

    const result = await readWorkspaceFile(
      { workspaceRoot: root },
      "example.ts",
    );

    assert.equal(result.content, "const answer = 42;");
    assert.equal(result.error, undefined);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects path traversal outside workspace", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));

  try {
    const result = await readWorkspaceFile(
      { workspaceRoot: root },
      "../outside.txt",
    );

    assert.equal(result.content, undefined);
    assert.ok(result.error);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("blocks sensitive environment files", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));

  try {
    await writeFile(path.join(root, ".env"), "SECRET=value");

    const result = await readWorkspaceFile(
      { workspaceRoot: root },
      ".env",
    );

    assert.equal(result.content, undefined);
    assert.ok(result.error);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects files exceeding the configured size limit", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));

  try {
    await writeFile(path.join(root, "large.txt"), "A".repeat(100));

    const result = await readWorkspaceFile(
      { workspaceRoot: root, maxFileBytes: 50 },
      "large.txt",
    );

    assert.equal(result.content, undefined);
    assert.match(result.error ?? "", /exceeds/i);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects symlinks pointing outside workspace", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));
  const outside = await mkdtemp(path.join(os.tmpdir(), "xcoder-outside-"));

  try {
    await writeFile(path.join(outside, "secret.txt"), "secret data");

    try {
      await symlink(
        path.join(outside, "secret.txt"),
        path.join(root, "linked.txt"),
      );
    } catch {
      t.skip("Symbolic link creation is unavailable.");
      return;
    }

    const result = await readWorkspaceFile(
      { workspaceRoot: root },
      "linked.txt",
    );

    assert.equal(result.content, undefined);
    assert.ok(result.error);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("rejects directory paths when reading files", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "xcoder-test-"));

  try {
    await mkdir(path.join(root, "src"));

    const result = await readWorkspaceFile(
      { workspaceRoot: root },
      "src",
    );

    assert.equal(result.content, undefined);
    assert.match(result.error ?? "", /regular file/i);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
