import test from 'node:test';
import assert from 'node:assert/strict';
import { renderCompatibilityEngineCodes } from '../../src/presentation/components/compatibility-markup.js';
import { escapeHtml } from '../../src/presentation/components/html-escape.js';

test('engine codes preserve separators and escape markup', () => {
  assert.equal(renderCompatibilityEngineCodes(' ABT, <code> ', escapeHtml),
    '<span class="compat-engine-code">ABT, </span><span class="compat-engine-code">&lt;code&gt;</span>');
  assert.equal(renderCompatibilityEngineCodes(null, escapeHtml), '<span class="compat-engine-code"></span>');
});
