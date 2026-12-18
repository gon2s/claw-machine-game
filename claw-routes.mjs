// Explicit allowlist. Never serve arbitrary workspace files from the phone preview.
export function previewFile(path) {
  if (path === '/') return './뽑혀야-산다.html'
  if (/^\/v3(?:\/(?:wolf|wheel|cat|ultra))?\/?$/.test(path)) return './claw-v3.html'
  if (/^\/v2(?:\/(?:wolf|wheel|cat|ultra))?\/?$/.test(path)) return './claw-v2.html'
}
