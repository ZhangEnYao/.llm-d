// 把頁面裡的 GitHub 固定連結（blob/<commit>、tree/<commit>）對齊到各 submodule 目前的 HEAD。
// 指向 submodule 的連結若用分支名（如 blob/main），只回報，不自動改：分支上的內容會跟著上游變。
import { execFileSync } from 'child_process';
import path from 'path';

const runGit = (argumentList, workingDirectory) =>
  execFileSync('git', argumentList, { cwd: workingDirectory, encoding: 'utf8' }).trim();

const repositoryKey = url => {
  const match = /github\.com[/:]([^/]+)\/([^/]+?)(?:\.git)?\/?$/i.exec(url);
  return match ? `${match[1]}/${match[2]}`.toLowerCase() : null;
};

// owner/repository（小寫）→ submodule 路徑，讀自 .gitmodules
export function submodulePaths(repositoryRoot) {
  let output = '';
  try {
    output = runGit(['config', '-f', '.gitmodules', '--get-regexp', '^submodule\\..*\\.(path|url)$'], repositoryRoot);
  } catch {
    return new Map(); // 還沒有 .gitmodules
  }
  const submodulesByName = new Map();
  for (const line of output.split('\n')) {
    const spaceIndex = line.indexOf(' ');
    const key = line.slice(0, spaceIndex), value = line.slice(spaceIndex + 1);
    const name = key.slice('submodule.'.length, key.lastIndexOf('.'));
    const field = key.slice(key.lastIndexOf('.') + 1);
    submodulesByName.set(name, { ...submodulesByName.get(name), [field]: value });
  }
  const pathsByRepository = new Map();
  for (const { path: submodulePath, url } of submodulesByName.values()) {
    const key = url && repositoryKey(url);
    if (key && submodulePath && !pathsByRepository.has(key)) pathsByRepository.set(key, submodulePath);
  }
  return pathsByRepository;
}

const GITHUB_LINK_PATTERN = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(blob|tree)\/([^/"'#?\s<>]+)/g;

export function syncLinks(html, repositoryRoot) {
  const pathsByRepository = submodulePaths(repositoryRoot);
  const headCommits = new Map();
  const headCommitOf = submodulePath => {
    if (!headCommits.has(submodulePath)) {
      headCommits.set(submodulePath, runGit(['rev-parse', 'HEAD'], path.join(repositoryRoot, submodulePath)));
    }
    return headCommits.get(submodulePath);
  };
  const changedLinkCounts = new Map();
  const unpinnedLinks = new Set();
  const repositoriesOutsideSubmodules = new Set();
  const updatedHtml = html.replace(GITHUB_LINK_PATTERN, (fullLink, owner, repository, kind, reference) => {
    const submodulePath = pathsByRepository.get(`${owner}/${repository}`.toLowerCase());
    if (!submodulePath) {
      repositoriesOutsideSubmodules.add(`${owner}/${repository}`);
      return fullLink;
    }
    if (!/^[0-9a-f]{40}$/.test(reference)) {
      unpinnedLinks.add(`${owner}/${repository}/${kind}/${reference}`);
      return fullLink;
    }
    const commit = headCommitOf(submodulePath);
    if (commit === reference) return fullLink;
    changedLinkCounts.set(submodulePath, (changedLinkCounts.get(submodulePath) || 0) + 1);
    return `https://github.com/${owner}/${repository}/${kind}/${commit}`;
  });
  return { html: updatedHtml, changedLinkCounts, unpinnedLinks, repositoriesOutsideSubmodules };
}
