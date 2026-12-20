import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { JudgeInvestigationRequest, JudgeInvestigationResult, StartActivationRequest, SubagentActivationLike, SubagentResultLike } from '../dist/investigate.js';

/** Create a fresh temporary directory for one investigation test. */
export function tempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'investigate-'));
}

export const finding = {
  cause: 'The workspace package is not built, so the binary is missing.',
  evidence: ['package.json declares a build script', 'dist/ does not exist'],
  fix: 'Run npm run build before the command.',
  needs_user: false,
  question: '',
};

export const failureCase = {
  tool: 'bash',
  signature: 'bash: command not found: pnpm',
  failure: 'command not found: pnpm\nexit code 127',
  count: 3,
  userText: 'please run the tests',
  cwd: '/app/data/project',
  storePath: '/root/.dsh/self-improvement',
  calls: [
    { name: 'read', arguments: '{"file_path":"package.json"}' },
    { name: 'bash', arguments: '{"command":"pnpm test"}' },
  ],
};

/** A judge that answers one investigation verdict. */
export function fakeJudge(
  answer: JudgeInvestigationResult = { ok: true, verdict: 'fix_now', confidence: 0.9, reason: 'the evidence names the cause', model: 'p/m' },
) {
  const calls: JudgeInvestigationRequest[] = [];
  return {
    calls,
    judgeInvestigation: async (request: JudgeInvestigationRequest): Promise<JudgeInvestigationResult> => {
      calls.push(request);
      return answer;
    },
  };
}

interface FakeSubagentsOptions {
  text?: string;
  result?: Promise<SubagentResultLike>;
  startActivation?: (spec: StartActivationRequest, disposed: string[]) => Promise<SubagentActivationLike>;
  dispose?: () => void;
}

/** A subagents service whose activation answers one text. */
export function fakeSubagents({ text = JSON.stringify(finding), result, startActivation, dispose = () => {} }: FakeSubagentsOptions = {}) {
  const specs: StartActivationRequest[] = [];
  const disposed: string[] = [];
  return {
    specs,
    disposed,
    startActivation: async (spec: StartActivationRequest): Promise<SubagentActivationLike> => {
      specs.push(spec);
      if (typeof startActivation === 'function') return startActivation(spec, disposed);
      const activation: SubagentActivationLike & { name: string } = {
        childId: 'child-1',
        name: 'agent-1',
        result: result ?? Promise.resolve({ output: [{ type: 'text', text }], stopReason: 'completed' }),
        dispose: async () => {
          disposed.push('child-1');
          dispose();
        },
      };
      return activation;
    },
  };
}

export const parent = { session: { id: 's1' } };
export const agents = { get: (id: string) => (id === 's1' ? parent : undefined) };
