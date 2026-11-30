// The facts the tool needs from the game's game_info.cfg.

export function readGameInfo(text) {
  const value = (key) => {
    const m = text.match(new RegExp(`^${key}=(.*)$`, "m"));
    return m ? JSON.parse(m[1]) : undefined;
  };
  return { name: value("name"), repoUrl: value("repo_url") };
}

export function githubRepo(repoUrl) {
  const m = /github\.com\/([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(repoUrl ?? "");
  if (!m) throw new Error(`not a GitHub repo URL: ${repoUrl}`);
  return `${m[1]}/${m[2]}`;
}
