// On Windows, agy is often installed inside WSL. Running `wsl.exe -d <distro> -- agy ...`
// keeps the CLI's own login state and filesystem visible to the process.
export function buildAgyCommand({ agyPath, wslDistro, platform, usageArgs }) {
  const args = Array.isArray(usageArgs) ? usageArgs : []
  const distro = typeof wslDistro === 'string' ? wslDistro.trim() : ''
  if (platform === 'win32' && distro) {
    return { command: 'wsl.exe', args: ['-d', distro, '--', agyPath, ...args] }
  }
  return { command: agyPath, args: [...args] }
}
