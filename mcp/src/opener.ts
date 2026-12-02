export interface OpenerCommand {
  command: string;
  args: string[];
  // Windows only: pass args to cmd.exe as written. Node's default quoting
  // follows MSVC rules, which cmd.exe does not understand.
  windowsVerbatimArguments?: boolean;
}

// How to open a URL in the default browser on each platform.
//
// `start` is a cmd.exe builtin, not an executable, so on Windows the command
// is `cmd.exe /d /s /c "start "" "<url>""`:
// - /s makes cmd strip only the outer pair of quotes around the command.
// - The empty "" is the window title. Without it, start takes the quoted
//   URL as the title and opens nothing.
// - The URL sits inside double quotes, so & | < > ^ in it are literal.
//   A " inside the URL would end the quoted string, so it becomes %22.
export function openerCommand(url: string, platform: NodeJS.Platform = process.platform): OpenerCommand {
  if (platform === "darwin") return { command: "open", args: [url] };
  if (platform === "win32") {
    const quoted = `"${url.replace(/"/g, "%22")}"`;
    return {
      command: "cmd.exe",
      args: ["/d", "/s", "/c", `"start "" ${quoted}"`],
      windowsVerbatimArguments: true,
    };
  }
  return { command: "xdg-open", args: [url] };
}
