# scripts

<!-- agents-index:begin -->
## Index

### `build-client.mjs`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `CliError.constructor` | 54-58 | `message, exitCode = 1` | Create the error with its message and process exit code. |
| `parseArgs` | 67-120 | `argv` | Parse the command line arguments. |
| `applyOption` | 123-127 | `options, name, value` | Store one parsed option on the options object. |
| `packageRoot` | 130-139 | `start` | Nearest directory containing package.json, starting from a path. |
| `resolveEsbuild` | 149-177 | `cwd = process.cwd(), entryPath` | Resolve esbuild from the target project of the entry file, cwd, script directory or a sibling dsh-skills checkout. |
| `wrapClient` | 186-201 | `code, id` | Wrap a CommonJS bundle text in the lazy-CJS module loader registration. |
| `renderClientScript` | 204-217 | `{ entry, out, id }` | Render a self-contained copy of this script with embedded defaults. |
| `emitClientScript` | 220-226 | `{ path: scriptPath, entry, out, id, cwd = process.cwd() }` | Write a self-contained client build script with embedded defaults. |
| `packageNameOf` | 229-233 | `specifier` | Package name of an import specifier, keeping the scope. |
| `inputPackage` | 236-243 | `input` | Package name extracted from a metafile input path. |
| `verifyBundle` | 251-293 | `{ wrapped, id, metafile, externals }` | Verify the emitted registration and that configured externals stayed external. |
| `buildClient` | 301-345 | `{ entry, out, id, externals, check, cwd = process.cwd() }` | Build the wrapped client bundle in memory and write or compare it. |
| `main` | 353-395 | `argv = process.argv.slice(2)` | Run the CLI and return the process exit code. |

### `repair-session-log.mjs`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `nudgeMessage` | 39-50 | `text` | Build the message object the plugin should have steered with. |
| `isBrokenSplice` | 58-63 | `row` | Whether one spliced row carries something that is not a message. |
| `repairRow` | 74-82 | `row` | Rewrite one row, replacing every non-object in `inserted` with a message. |
| `split` | 90-100 | `plain` | Split one decoded log into its header line and its rows. |
| `encode` | 111-118 | `header, rows` | Re-encode a header plus rows as a header frame and body frames. |
| `validate` | 129-144 | `buffer, dshRoot` | Validate a repaired buffer with the harness's own reader when it is reachable. |
| `repairFile` | 152-188 | `file, options` | Repair one file; returns what happened without writing unless asked. |
| `expand` | 196-205 | `target` | Every session log under one path. |
| `main` | 211-234 | `argv` | Repair every session log named on the command line, writing only with --write. |
| `defaultRoot` | 241-245 | none | Use the known install path only when it is really there. |

### `smoke-panel.mjs`

| Function | Lines | Parameters | Description |
| --- | --- | --- | --- |
| `chromiumPath` | 24-35 | none | Resolve an existing Chromium executable from the environment, Playwright or its cache. |
| `check` | 47-49 | `condition, message` | Throw with the given message when the condition does not hold. |
<!-- agents-index:end -->
