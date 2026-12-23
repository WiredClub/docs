import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { isMap, parseDocument } from 'yaml';

const MINIMUM_BADGE_AGE_DAYS = 21;
const MINIMUM_ELIGIBLE_PAGES = 3;
const DOCS = 'src/content/docs/';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' });
}

// Use os offsets do YAML para preservar comentários, aspas e quebras de linha do restante da página.
export function withoutNewBadge(source) {
  const match = source.match(/^(\uFEFF?---\r?\n)([\s\S]*?)^---[ \t]*\r?$/m);
  if (!match || match.index !== 0 || !match[2].includes('NOVO')) return null;

  const [, opening, yaml] = match;
  const doc = parseDocument(yaml);
  if (doc.errors.length) throw doc.errors[0];
  const sidebar = doc.get('sidebar');
  if (!isMap(sidebar) || sidebar.flow) return null;
  const badge = sidebar.get('badge');
  if (!isMap(badge) || badge.flow || badge.items.length !== 2 ||
      badge.get('text') !== 'NOVO' || badge.get('variant') !== 'note') return null;

  // Se o badge for o único campo, não deixe um "sidebar" nulo.
  const pair = sidebar.items.length === 1
    ? doc.contents.items.find(item => item.key.value === 'sidebar')
    : sidebar.items.find(item => item.key.value === 'badge');
  const start = yaml.lastIndexOf('\n', pair.key.range[0] - 1) + 1;
  return source.slice(0, opening.length + start) + source.slice(opening.length + pair.value.range[1]);
}

function badgeCommit(path) {
  // No histórico da main, o primeiro pai representa o estado anterior à integração de cada PR.
  // O blob anterior continua acessível pelo hash mesmo quando a página muda de nome.
  const history = git('log', '--first-parent', '--follow', '--raw', '--no-abbrev', '--format=%H', '--', path);
  for (const [, commit, before] of history.matchAll(/^([a-f0-9]+)\n\n:\d+ \d+ ([a-f0-9]+) /gm)) {
    if (/^0+$/.test(before) || withoutNewBadge(git('cat-file', 'blob', before)) === null) {
      return commit;
    }
  }
  throw new Error('Não foi possível identificar a origem do badge em ' + path);
}

async function mergedPull(commit) {
  const repo = process.env.GITHUB_REPOSITORY || 'WiredClub/docs';
  const response = await fetch('https://api.github.com/repos/' + repo + '/commits/' + commit + '/pulls', {
    headers: {
      Accept: 'application/vnd.github+json',
      ...(process.env.GITHUB_TOKEN && { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }),
    },
  });
  if (!response.ok) throw new Error('GitHub retornou HTTP ' + response.status + ' para ' + commit);
  const pulls = (await response.json()).filter(pr =>
    pr.base.ref === 'main' && pr.base.repo.full_name === repo && pr.merged_at);
  return pulls.find(pr => pr.merge_commit_sha === commit) ?? (pulls.length === 1 ? pulls[0] : null);
}

export async function cleanup({ write = false, now = Date.now() } = {}) {
  if (git('rev-parse', '--is-shallow-repository').trim() === 'true') {
    throw new Error('A consulta precisa do histórico completo do Git (fetch-depth: 0).');
  }
  if (git('status', '--porcelain', '--untracked-files=no', '--', DOCS)) {
    throw new Error('Há alterações locais nas páginas. Execute a consulta com as páginas sem alterações.');
  }

  const cutoff = now - MINIMUM_BADGE_AGE_DAYS * 86_400_000;
  const pulls = new Map();
  const pages = [];
  const paths = git('ls-files', '-z', '--', DOCS + '*.md', DOCS + '*.mdx').split('\0').filter(Boolean);
  for (const path of paths) {
    const updated = withoutNewBadge(readFileSync(path, 'utf8'));
    if (updated === null) continue;
    const commit = badgeCommit(path);
    if (!pulls.has(commit)) pulls.set(commit, await mergedPull(commit));
    const pr = pulls.get(commit);
    if (!pr || !Number.isFinite(Date.parse(pr.merged_at))) {
      console.warn('Sem PR de origem confirmado. Badge mantido em ' + path);
      continue;
    }
    if (Date.parse(pr.merged_at) <= cutoff) pages.push({ path, updated, pr });
  }

  // Só altere arquivos depois de concluir todas as consultas, inclusive em caso de erro da API.
  const ready = pages.length >= MINIMUM_ELIGIBLE_PAGES;
  if (write && ready) {
    for (const { path, updated } of pages) writeFileSync(path, updated);
  }
  return { ready, pages };
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { write: { type: 'boolean' } } });
  const { pages, ready } = await cleanup({ write: values.write });
  console.log('Páginas com o badge **NOVO** há pelo menos ' + MINIMUM_BADGE_AGE_DAYS + ' dias: ' + pages.length);
  if (!ready) console.log('\nAguardando pelo menos ' + MINIMUM_ELIGIBLE_PAGES + ' páginas elegíveis.');
  if (pages.length) {
    console.log('\n| Página | PR de origem | Data de merge (UTC) |\n| --- | --- | --- |');
    for (const { path, pr } of pages) {
      console.log('| `' + path.slice(DOCS.length) + '` | #' + pr.number + ' | ' + pr.merged_at + ' |');
    }
  }
}
