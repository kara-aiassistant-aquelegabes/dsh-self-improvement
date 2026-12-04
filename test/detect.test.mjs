import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify, compilePatterns, failureText, isFailure, nudgeText, userText } from '../lib/detect.js';
import { CAPABILITY_PATTERNS, CORRECTION_PATTERNS } from '../lib/config.js';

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
