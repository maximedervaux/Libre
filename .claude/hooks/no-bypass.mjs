// Claude Code hook: agents may not skip the checks, rewrite a pushed branch, or deliver on main.
// It stops slips, not a determined bypass: the real lock is the protection of `main` on GitHub.
import { fileURLToPath } from 'node:url';

/** Splits a shell line into commands, and each command into words without their quotes. */
function parse(command) {
  const text = command
    .replace(/@(['"])\r?\n[\s\S]*?\n\1@/g, '""') // PowerShell here-strings
    .replace(/(<<-?\s*(['"]?)(\w+)\2[^\n]*)\n[\s\S]*?\n\s*\3(?=\s|$)/g, '$1') // heredocs
    .replace(/[\\`]\r?\n/g, ' '); // continued lines
  const commands = [[]];
  for (const [token] of text.matchAll(/(?:"(?:\\.|[^"\\])*"|'[^']*'|[^\s;|&"'()])+|[;|&\n()]/g)) {
    if (/^[;|&\n()]$/.test(token)) commands.push([]);
    else commands.at(-1).push(token.replace(/"((?:\\.|[^"\\])*)"|'([^']*)'/g, '$1$2'));
  }
  return commands;
}

const isShort = (arg, letter) => new RegExp(`^-[a-zA-Z]*${letter}[a-zA-Z]*$`).test(arg);
const isMain = (ref) => /^(?:.*:)?(?:refs\/heads\/)?main$/.test(ref);

function gitRefusal(args) {
  let at = 0;
  while (args[at]?.startsWith('-')) at += /^-[cC]$/.test(args[at]) ? 2 : 1;
  const [name, ...rest] = args.slice(at);
  const configured = [...args.slice(0, at), ...(name === 'config' ? rest : [])];
  if (configured.some((arg) => /core\.hooksPath/i.test(arg))) {
    return 'Le hook pre-commit ne se désactive pas.';
  }
  if (rest.includes('--no-verify')) return '--no-verify est interdit : corriger la cause.';
  // In « -nm x », what follows m is the message.
  if (name === 'commit' && rest.some((arg) => isShort(arg.replace(/m.*$/, ''), 'n'))) {
    return 'git commit -n est interdit.';
  }
  if (name === 'push') {
    if (rest.some((arg) => /^(--force|--mirror|\+)/.test(arg) || isShort(arg, 'f'))) {
      return 'Le push forcé est interdit.';
    }
    if (rest.some(isMain)) return 'main ne se met à jour que par une PR, fusionnée par Maxime.';
  }
  return null;
}

function ghRefusal(args) {
  const merges = args[0] === 'pr' && args[1] === 'merge';
  const callsMerge = args[0] === 'api' && args.some((arg) => /\/merges?$/.test(arg));
  return merges || callsMerge ? 'Seul Maxime fusionne les PR.' : null;
}

/** @returns {string | null} why the command is refused */
export function refusal(command) {
  for (const words of parse(command)) {
    const at = words.findIndex((word) => /(^|[\\/])(git|gh)(\.exe)?$/.test(word));
    if (at === -1) continue;
    const check = /gh(\.exe)?$/.test(words[at]) ? ghRefusal : gitRefusal;
    const reason = check(words.slice(at + 1));
    if (reason !== null) return reason;
  }
  return null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const reason = refusal(JSON.parse(input).tool_input?.command ?? '');
  if (reason !== null) {
    console.error(reason);
    process.exitCode = 2; // blocks the call, and shows the reason to the agent
  }
}
