import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(path, 'utf8');
const startCommand = 'claude --setting-sources project,user --strict-mcp-config --no-chrome';

test('participant docs give one 1-to-1 route with a check for each build step', () => {
  const solo = read('SOLO.md');
  const participantPart = solo.slice(0, solo.indexOf('\n## Trainer'));
  const scripts = JSON.parse(read('package.json')).scripts;

  for (const heading of [
    '## Assignment 0 ·',
    '## Assignment 1 ·',
    '### Assignment 1b ·',
    '## Assignment 2 ·',
    '## Assignment 3a ·',
    '## Assignment 3b ·',
    '## Assignment 4 ·',
  ]) {
    assert.ok(solo.includes(heading), `SOLO.md has ${heading}`);
  }
  assert.ok(scripts['check:mcp'], 'step 3a has check:mcp');
  assert.match(participantPart, /npm run check:mcp[\s\S]{0,400}(?:pass|passes|all pass)/, 'Assignment 3a stops on check:mcp');
  for (const step of [1, 2, 3]) {
    assert.ok(scripts[`check:${step}`] && scripts[`lesson${step}`], `step ${step} has a check and a lesson script`);
    assert.match(participantPart, new RegExp(`npm run check:${step}[\\s\\S]{0,400}(?:pass|passes|both pass|all pass)`), `Assignment ${step} stops on its check`);
    assert.match(participantPart, new RegExp(`Do not run lesson${step}`), `Claude Code does not start Assignment ${step}'s live run`);
    assert.match(participantPart, new RegExp(`npm run lesson${step} -- WL-\\d{4}`), `Assignment ${step} gives a Day 3 WL ticket live command`);
  }
  assert.doesNotMatch(participantPart, /n8n\/support-triage\.json/, 'the core participant path uses only n8n/day3-review-queue.json');
  assert.doesNotMatch(participantPart, /git (?:checkout|switch)|trainer evidence|reference folder/i, 'participants need no branch and no trainer material');
  assert.ok(read('README.md').includes(`cd aetherlink-day4-n8n-to-agent\nnpm ci\n${startCommand}`));
  const setup = read('docs/SETUP.md');
  for (const platform of ['Windows PowerShell', 'WSL', 'Linux and macOS']) {
    const section = setup.split('## ' + platform + '\n')[1].split('\n## ')[0];
    assert.ok(section.includes('npm run verify\n' + startCommand + '\n```'), platform + ' runs shell checks before opening Claude Code');
  }
  assert.equal(JSON.parse(read('.claude/settings.json')).autoMemoryEnabled, false);
});

test('the sanitized Day 3 n8n source defines the complete app contract', () => {
  const workflow = JSON.parse(read('n8n/day3-review-queue.json'));
  const names = new Set(workflow.nodes.map((node) => node.name));
  for (const node of [
    'When chat message received',
    'AI Agent',
    'Simple Memory',
    'Structured Output Parser',
    'Switch',
    'Risk Agent',
    'Customer Reply Agent',
    'Customer Context Agent',
    'Get row(s) in Data table',
    'Save Low draft',
    'Save Medium draft',
    'Save High draft',
  ]) {
    assert.ok(names.has(node), `n8n/day3-review-queue.json contains ${node}`);
  }
});
