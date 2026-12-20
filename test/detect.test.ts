import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify, compilePatterns, failureText, isFailure, nudgeMessage, nudgeText, presetSkipped, userText } from '../dist/detect.js';
import { CAPABILITY_PATTERNS, CORRECTION_PATTERNS } from '../dist/config.js';

const compiled = compilePatterns({ correction: CORRECTION_PATTERNS, capability: CAPABILITY_PATTERNS });

test('a Portuguese correction is a signal', () => {
  assert.equal(classify('Não é isso, o exit code era 1.', compiled)?.signal, 'correction');
  assert.equal(classify('Na verdade o arquivo fica em outro lugar.', compiled)?.signal, 'correction');
});

test('an English correction is a signal', () => {
  assert.equal(classify("That's wrong, the tests failed.", compiled)?.signal, 'correction');
  assert.equal(classify('You are wrong about the cache.', compiled)?.signal, 'correction');
});

test('a capability request is its own signal', () => {
  assert.equal(classify('Seria bom se você pudesse ler o PDF.', compiled)?.signal, 'capability');
  assert.equal(classify('Can you also summarize the diff?', compiled)?.signal, 'capability');
});

test('ordinary talk is not a signal', () => {
  assert.equal(classify('Roda os testes e me diz o resultado.', compiled), undefined);
  assert.equal(classify('Obrigado, ficou bom.', compiled), undefined);
  assert.equal(classify('', compiled), undefined);
});

test('a broken pattern is skipped, not fatal', () => {
  const out = compilePatterns({ correction: ['([unclosed', 'errado'], capability: [] });
  assert.equal(out.correction.length, 1);
  assert.equal(classify('está errado', out)?.signal, 'correction');
});

test('user text is read from the message content blocks', () => {
  assert.equal(userText({ role: 'user', content: [{ type: 'text', text: 'oi' }] }), 'oi');
  assert.equal(userText({ role: 'user', content: 'plain' }), 'plain');
  assert.equal(userText({ role: 'user', content: [{ type: 'image', url: 'x' }] }), '');
  assert.equal(userText(undefined), '');
});

test('a failed tool result is detected from isError or error', () => {
  assert.equal(isFailure({ message: { isError: true, content: [] } }), true);
  assert.equal(isFailure({ error: { name: 'AbortError', message: 'x' } }), true);
  assert.equal(isFailure({ message: { isError: false, content: [] } }), false);
  assert.equal(isFailure(undefined), false);
});

test('failure text carries the error and the code', () => {
  const text = failureText({
    message: { isError: true, content: [{ type: 'text', text: 'exit 1: tests failed' }] },
    error: { name: 'Error', code: 'E_NO_TESTS', message: 'nothing ran' },
  });
  assert.match(text, /tests failed/);
  assert.match(text, /E_NO_TESTS/);
  assert.equal(failureText({ message: { content: [] } }, 5).length <= 5, true);
});

test('the nudge names the signal and the tool', () => {
  const text = nudgeText('correction', 'não é isso');
  assert.match(text, /learning_log/);
  assert.match(text, /corrected you/);
  assert.match(text, /não é isso/);
});

test('the nudge is a user message object, not a bare string', () => {
  const message = nudgeMessage('tool_error', 'bash');
  assert.equal(message.role, 'user');
  assert.equal(typeof message.id, 'string');
  assert.match(message.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.deepEqual(message.content, [{ type: 'text', text: nudgeText('tool_error', 'bash') }]);
  assert.equal(message.source.kind, 'self-improvement');
  assert.equal(message.source.form, 'notice');
  assert.equal(typeof message.source.summary, 'string');
  assert.notEqual(nudgeMessage('tool_error', 'bash').id, message.id, 'each nudge needs its own identity');
});

test('a preset on the skip list stays quiet', () => {
  assert.equal(presetSkipped(['chat-primary'], 'chat-primary'), true);
  assert.equal(presetSkipped(['chat-primary', 'desk-primary'], 'desk-primary'), true);
  assert.equal(presetSkipped(['chat-primary'], 'chat'), false, 'a prefix is not the same preset');
  assert.equal(presetSkipped(['chat-primary'], undefined), false);
  assert.equal(presetSkipped([], 'chat-primary'), false, 'an empty list skips nothing');
  assert.equal(presetSkipped(undefined, 'chat-primary'), false);
});

