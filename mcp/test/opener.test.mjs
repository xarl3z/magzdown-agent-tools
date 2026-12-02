import test from "node:test";
import assert from "node:assert/strict";
import { magzdownUrl } from "../dist/encode.js";
import { openerCommand } from "../dist/opener.js";

// What cmd.exe runs for `cmd.exe /d /s /c <rest>` when Node passes the args
// verbatim: the args joined by spaces, and with /s the first and last quote
// of <rest> removed. Then cmd splits on & | < > that are outside quotes.
function cmdView({ args, windowsVerbatimArguments }) {
  assert.equal(windowsVerbatimArguments, true);
  const c = args.indexOf("/c");
  assert.ok(args.includes("/s"), "needs /s so only the outer quotes are stripped");
  const rest = args.slice(c + 1).join(" ");
  assert.ok(rest.startsWith('"') && rest.endsWith('"'));
  const line = rest.slice(1, -1);

  const tokens = [];
  let cur = "";
  let inQuotes = false;
  for (const ch of line) {
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes && "&|<>".includes(ch)) assert.fail(`unquoted ${ch} would split the command: ${line}`);
    if (!inQuotes && ch === " ") {
      if (cur) tokens.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  assert.equal(inQuotes, false, "unbalanced quotes");
  if (cur) tokens.push(cur);
  return tokens;
}

const unquote = (t) => t.replace(/^"|"$/g, "");

test("windows runs start through cmd.exe, with an empty title first", () => {
  const url = magzdownUrl("# Hi");
  const cmd = openerCommand(url, "win32");
  assert.equal(cmd.command, "cmd.exe");
  assert.deepEqual(cmdView(cmd), ["start", '""', `"${url}"`]);
});

test("windows keeps ?source=agent, a # fragment and & in one quoted argument", () => {
  const url = "https://www.magzdown.com/open?source=agent&ref=a|b#AQAjIEhp^x<y>";
  const [start, title, target] = cmdView(openerCommand(url, "win32"));
  assert.equal(start, "start");
  assert.equal(title, '""');
  assert.equal(unquote(target), url);
});

test("windows encodes a double quote so it cannot close the quoted URL", () => {
  const url = 'https://www.magzdown.com/open?source=agent&q="x"&y=1#AQAj';
  const [, , target] = cmdView(openerCommand(url, "win32"));
  assert.equal(unquote(target), "https://www.magzdown.com/open?source=agent&q=%22x%22&y=1#AQAj");
});

test("macOS uses open and Linux uses xdg-open, with the URL as one argument", () => {
  const url = magzdownUrl("# Hi & bye");
  assert.deepEqual(openerCommand(url, "darwin"), { command: "open", args: [url] });
  assert.deepEqual(openerCommand(url, "linux"), { command: "xdg-open", args: [url] });
  assert.deepEqual(openerCommand(url, "freebsd"), { command: "xdg-open", args: [url] });
});
