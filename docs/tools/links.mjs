// 把頁面裡的 GitHub 固定連結（blob/<sha>、tree/<sha>）對齊到各 submodule 目前的 HEAD。
// 指向 submodule 的連結若用分支名（如 blob/main），只回報，不自動改：分支上的內容會跟著上游變。
import { execFileSync } from 'child_process';
import path from 'path';

const git = (args, cwd) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const repoKey = url => {
  const m = /github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i.exec(url);
  return m ? `${m[1]}/${m[2]}`.toLowerCase() : null;
};

// owner/repo（小寫）→ submodule 路徑，讀自 .gitmodules
export function submodulePaths(root) {
  let out = '';
  try {
    out = git(['config', '-f', '.gitmodules', '--get-regexp', '^submodule\\..*\\.(path|url)$'], root);
  } catch {
    return new Map(); // 還沒有 .gitmodules
  }
  const byName = new Map();
  for (const line of out.split('\n')) {
    const sp = line.indexOf(' ');
    const key = line.slice(0, sp), val = line.slice(sp + 1);
    const name = key.slice('submodule.'.length, key.lastIndexOf('.'));
    const field = key.slice(key.lastIndexOf('.') + 1);
    byName.set(name, { ...byName.get(name), [field]: val });
  }
  const map = new Map();
  for (const { path: p, url } of byName.values()) {
    const k = url && repoKey(url);
    if (k && p && !map.has(k)) map.set(k, p);
  }
  return map;
}

const LINK = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(blob|tree)\/([^/"'#?\s<>]+)/g;

export function syncLinks(html, root) {
  const paths = submodulePaths(root);
  const heads = new Map();
  const head = p => {
    if (!heads.has(p)) heads.set(p, git(['rev-parse', 'HEAD'], path.join(root, p)));
    return heads.get(p);
  };
  const changed = new Map(), unpinned = new Set(), outside = new Set();
  const out = html.replace(LINK, (all, owner, repo, kind, ref) => {
    const k = `${owner}/${repo}`.toLowerCase();
    const p = paths.get(k);
    if (!p) { outside.add(`${owner}/${repo}`); return all; }
    if (!/^[0-9a-f]{40}$/.test(ref)) { unpinned.add(`${owner}/${repo}/${kind}/${ref}`); return all; }
    const sha = head(p);
    if (sha === ref) return all;
    changed.set(p, (changed.get(p) || 0) + 1);
    return `https://github.com/${owner}/${repo}/${kind}/${sha}`;
  });
  return { html: out, changed, unpinned, outside };
}
