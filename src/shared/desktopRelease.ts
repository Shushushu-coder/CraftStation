// Keep electron-builder, the main process and every manual update link on the same feed.
// This file is also loaded directly by the packaging script under Node 24.
export const desktopRelease = { owner: "Shushushu-coder", repo: "CraftStation" } as const;
export const desktopRepositoryUrl = `https://github.com/${desktopRelease.owner}/${desktopRelease.repo}`;
export const desktopReleasesUrl = `${desktopRepositoryUrl}/releases`;
