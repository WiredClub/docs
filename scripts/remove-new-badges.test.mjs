import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { cleanup, withoutNewBadge } from './remove-new-badges.mjs';

const badge = '  badge:\n    text: NOVO\n    variant: note\n';
const page = '---\nsidebar:\n  label: "Teste"\n' + badge + '  order: 1\n---\nTexto\n';

test('preserva a formatação e ignora outros badges e exemplos no corpo', () => {
  const crlf = page.replaceAll('\n', '\r\n');
  assert.equal(withoutNewBadge(crlf), page.replace(badge, '').replaceAll('\n', '\r\n'));
  assert.equal(withoutNewBadge(page.replace('note', 'tip')), null);
  assert.equal(withoutNewBadge(page.replace('NOVO', 'RASCUNHO') + badge), null);
  assert.equal(withoutNewBadge(page.replace('sidebar:', 'infobox:')), null);
});

test('conta páginas, usa o merge que adicionou o badge e aguarda 21 dias completos', async (t) => {
  const original = process.cwd();
  const repo = mkdtempSync(join(tmpdir(), 'wired-badges-'));
  t.after(() => {
    process.chdir(original);
    rmSync(repo, { recursive: true, force: true });
  });
  process.chdir(repo);
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'Teste');
  git('config', 'user.email', 'teste@example.org');
  const commit = () => {
    git('add', 'src');
    git('commit', '-qm', 'teste', '--no-gpg-sign');
    return git('rev-parse', 'HEAD');
  };
  const docs = 'src/content/docs/';
  mkdirSync(docs, { recursive: true });
  const save = (name, text) => writeFileSync(docs + name, text);
  save('a.md', page.replace('NOVO', 'RASCUNHO'));
  commit();
  git('switch', '-qc', 'paginas');
  for (const file of ['a.md', 'b.mdx', 'c.mdx', 'd.mdx']) save(file, page);
  commit();
  git('switch', '-q', 'main');
  git('merge', '--no-ff', '--no-gpg-sign', '-qm', 'merge', 'paginas');
  const first = git('rev-parse', 'HEAD');
  save('a.md', page + 'Correção\n');
  save('c.mdx', page.replace(badge, ''));
  save('d.mdx', page.replace(badge, ''));
  commit();
  save('c.mdx', page);
  const second = commit();
  save('d.mdx', page);
  commit();

  const pulls = new Map([
    [first, { number: 1, merged_at: '2026-12-01T12:00:00Z' }],
    [second, { number: 2, merged_at: '2026-12-03T12:00:00Z' }],
  ]);
  const full_name = process.env.GITHUB_REPOSITORY || 'WiredClub/docs';
  t.mock.method(globalThis, 'fetch', async url => {
    const sha = url.split('/').at(-2);
    const pr = pulls.get(sha);
    const base = { ref: 'main', repo: { full_name } };
    return Response.json(pr ? [{ ...pr, base, merge_commit_sha: sha }] : []);
  });
  const now = Date.parse('2026-12-24T12:00:00Z');
  const early = await cleanup({ now: now - 1, write: true });
  assert.equal(early.pages.length, 2);
  assert.equal(git('diff'), '');
  assert.equal((await cleanup({ now })).ready, true);
  assert.equal(git('diff'), '');

  const result = await cleanup({ now, write: true });
  assert.deepEqual(result.pages.map(p => p.pr.number), [1, 1, 2]);
  assert.equal(readFileSync(docs + 'a.md', 'utf8'), page.replace(badge, '') + 'Correção\n');
  assert.equal(readFileSync(docs + 'd.mdx', 'utf8'), page);
});
