# WSL Remote

Open a WSL 2 folder in VSCodium on Windows. Edit files and run terminals inside your Linux distribution. Other compatible VS Code builds can use WSL Remote too.

[![Open VSX](https://img.shields.io/open-vsx/v/n2ns/wsl-remote?style=flat&label=Open%20VSX&color=007ec6)](https://open-vsx.org/extension/n2ns/wsl-remote)
[![Open VSX downloads](https://img.shields.io/open-vsx/dt/n2ns/wsl-remote?style=flat&label=Open%20VSX%20downloads&color=2ea44f)](https://open-vsx.org/extension/n2ns/wsl-remote)
[![CI](https://img.shields.io/github/actions/workflow/status/n2ns/wsl-remote/ci.yml?branch=main&style=flat&label=CI)](https://github.com/n2ns/wsl-remote/actions/workflows/ci.yml)
[![License](https://img.shields.io/github/license/n2ns/wsl-remote?style=flat&label=License&color=64748b)](https://github.com/n2ns/wsl-remote/blob/main/LICENSE)
[![Stars](https://img.shields.io/github/stars/n2ns/wsl-remote?style=flat&label=Stars&color=e3b341&logo=github)](#-star-history)

[Install from Open VSX](https://open-vsx.org/extension/n2ns/wsl-remote) · [Marketplace](https://marketplace.visualstudio.com/items?itemName=n2ns.wsl-remote) · [First connection](#first-connection) · [Troubleshooting](#troubleshooting)

WSL Remote is an independent, Apache-2.0-licensed implementation. It is not affiliated with Microsoft or with the `jeanp413.open-remote-wsl` extension. Do not install it next to that extension or next to Microsoft's `ms-vscode-remote.remote-wsl`: each of them resolves `wsl+` windows, and two resolvers for the same authority conflict.

## Requirements

- Windows 10 21H1 or later, or Windows 11, with WSL 2.
- VSCodium or another compatible editor with VS Code API `^1.135.0` and the [resolver API](#enabling-the-resolver-api).
- Inside the distribution, install `tar` plus either `wget` or `curl`. Alpine also needs `libstdc++`.

## Installation

- From the registry: search for **WSL Remote** in the Extensions view, or run `codium --install-extension n2ns.wsl-remote`. VSCodium installs from [Open VSX](https://open-vsx.org/extension/n2ns/wsl-remote); editors configured for the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=n2ns.wsl-remote) find the same extension there.
- From a file: download `wsl-remote-<version>.vsix` from the [releases page](https://github.com/n2ns/wsl-remote/releases) and run `codium --install-extension wsl-remote-0.0.3.vsix`, substituting the filename you downloaded.

Then enable the resolver API as described in the next section.

## Enabling the resolver API

Connecting to a remote uses the `resolvers` API proposal. VSCodium grants it only to extensions listed under `enable-proposed-api` in `argv.json`. On first start WSL Remote detects that it is not listed and offers to add itself; the file is backed up first. Continue to [First connection](#first-connection) after accepting the prompt. A window reload alone will not apply the change.

To do it by hand, run **Preferences: Configure Runtime Arguments** and add:

```jsonc
{
    "enable-proposed-api": ["n2ns.wsl-remote"]
}
```

## First connection

1. After enabling the resolver API, quit the editor completely and reopen it.
2. Run **WSL: Connect to WSL** from the Command Palette for the default distribution, or **WSL: Connect to WSL using Distro...** to pick one.
3. Wait for the editor server to start. Choose **File → Open Folder** and open your Linux project. Look for `WSL: <distribution>` in the workspace label.

![VSCodium connected to Ubuntu through WSL Remote, with a Linux folder open and the WSL distribution visible in the status bar](docs/images/connected.png)

To check the terminal too, open a new integrated terminal and run `uname -s`. In the WSL window it should print `Linux`.

If the connection fails, run **WSL: Show Log** and check [Troubleshooting](#troubleshooting).

⭐ If WSL Remote makes it easier to work across Windows and Linux, [star WSL Remote on GitHub](https://github.com/n2ns/wsl-remote).

## `codium` from a WSL shell

VSCodium's launcher looks for the WSL extension named in `VSCODE_WSL_EXTENSION_ID` (default `jeanp413.open-remote-wsl`). Export the variable in your shell profile inside the distribution:

```sh
export VSCODE_WSL_EXTENSION_ID=n2ns.wsl-remote
```

Afterwards `codium .` in a plain WSL shell opens the folder in a WSL window. Inside the integrated terminal of a WSL window `codium` already works without this.

## What it does

- Opens folders and workspaces inside a WSL 2 distribution: Remote Explorer view, status bar menu, command palette, `Reopen Folder in WSL`.
- Downloads and starts the editor's own server (`codium-server` for VSCodium) inside the distribution. If `sha256sum` is installed and the publisher's `.sha256` file downloads successfully with a nonempty checksum, WSL Remote verifies the archive before extraction. A lock serializes installations across windows.
- Runs one server per window as a child of the editor. When the window closes or the editor dies, the server process stops. The installed files remain available for the next connection.
- Reconnects to the running server after a dropped connection instead of starting a new one.
- Forwards ports. When WSL does not forward `localhost` (NAT mode with `localhostForwarding=false`), the connection and the forwarded ports go to the distribution's IP address instead. For that the server listens on all interfaces in NAT mode and on loopback in mirrored mode; the connection token protects it either way.
- Works on Alpine (`libstdc++` required), on distributions without `which` or with an unusual `PATH`, and with distribution names containing dots and dashes.
- **`server-env-setup` hook.** Before the server starts, `~/.vscodium-server/server-env-setup` (more precisely `~/<serverDataFolderName>/server-env-setup`) is sourced inside the distribution, exactly like Microsoft's extension does with `~/.vscode-server/server-env-setup`. Variables exported there reach the remote extension host and every terminal. This is the mechanism tools such as plan-swap use to give each editor its own `CODEX_HOME`.
- **Compatible server layout.** The server runs from `~/<serverDataFolderName>/bin/<commit>` with `--start-server`, and the launcher's pid is written to `~/<serverDataFolderName>/.<commit>.pid`, the same files Microsoft's and jeanp413's extensions use, so tools that locate or restart the server through them (plan-swap's automatic restart, for example) keep working.
- `wsl-remote.extensionHostEnv` sets environment variables on the remote extension host from the Windows side.

## Settings

| Setting | Default | Meaning |
|---|---|---|
| `wsl-remote.serverDownloadUrlTemplate` | `""` | Overrides the server download URL. Placeholders: `${quality}`, `${version}`, `${commit}`, `${os}`, `${arch}`, `${release}`. Empty uses product.json, then VSCodium's GitHub releases. |
| `wsl-remote.connectHost` | `auto` | `auto`, `localhost` or `distroIp`. |
| `wsl-remote.serverEnvSetup` | `true` | Source `server-env-setup` before the server starts. |
| `wsl-remote.extensionHostEnv` | `{}` | Environment variables for the remote extension host; `null` removes one. |
| `wsl-remote.defaultExtensions` | `[]` | Extensions to install in the distribution on first start. |
| `wsl-remote.serverStartTimeout` | `180` | Seconds to wait for the server. |
| `wsl-remote.installLockTimeout` | `300` | Seconds to wait for another window's installation, added to the start timeout while waiting. |
| `wsl-remote.debug` | `false` | Trace the setup script. |

## Troubleshooting

- **WSL: Show Log** shows what the setup script did: environment hook found or not, download URL, checksum, networking mode, server port.
- Set `wsl-remote.debug` to `true` for a `set -x` trace of the setup script.
- A corrupted download is deleted automatically; reload the window to download again.
- If the window shows "No remote extension installed to resolve wsl", the `resolvers` proposal is not enabled yet; see above.

## Development

```sh
npm install
npm run check      # typecheck, lint, unit tests
npm run build      # dist/extension.js
npm run package    # wsl-remote-<version>.vsix
```

The unit tests run with Node's test runner and do not need the editor. Shell scripts are checked with `shellcheck -s sh`.

## More from N2NS Lab

- [PlanSwap](https://github.com/n2ns/plan-swap) — Compare Claude Code and Codex usage and switch accounts, including Antigravity CLI accounts.

## ⭐ Star History

<a href="https://www.star-history.com/#n2ns/wsl-remote&amp;Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=n2ns/wsl-remote&amp;type=Date&amp;theme=dark">
    <img src="https://api.star-history.com/svg?repos=n2ns/wsl-remote&amp;type=Date" alt="WSL Remote Star History" width="100%">
  </picture>
</a>

## License

Apache-2.0. See [LICENSE](LICENSE).

The proposed VS Code API declarations in `types/` retain their Microsoft copyright
and [MIT license](LICENSES/vscode-MIT.txt).

---

Built by [N2NS Lab](https://n2ns.com).
