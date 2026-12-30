import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readPending } from '../dist/journal/pending.js';
import { mount } from './apply-harness.ts';

test('the mounted plugin feeds session events into the journal buffer and ignores subagent origins', () => {
  const { emit, dir } = mount();
  emit('session/event', { id: 'main-session', header: { agentPreset: 'web' } }, { type: 'turn/start', data: { turn: 1 } });
  emit(
    'session/event',
    { id: 'main-session', header: { agentPreset: 'web' } },
    { type: 'user/message', data: { content: [{ type: 'text', text: 'hello journal' }], source: { kind: 'user' } } },
  );
  emit('session/event', { id: 'main-session', header: { agentPreset: 'web' } }, { type: 'turn/end', data: { turn: 1 } });
  const saved = readPending(dir).sessions['main-session'];
  assert.ok(saved !== undefined);
  assert.equal(saved.events[0]!.text, 'hello journal');

  emit(
    'session/event',
    { id: 'child-session', header: { origin: 'subagent' } },
    { type: 'user/message', data: { content: [{ type: 'text', text: 'child prompt' }], source: { kind: 'user' } } },
  );
  assert.equal(readPending(dir).sessions['child-session'], undefined);
});
