// SessionStart hook: inject the short session pointer file as context (cross-platform).
import { readFileSync } from 'node:fs';
try {
  const s = readFileSync('.claude/session/STATE.md', 'utf8');
  console.log('Session state (.claude/session/STATE.md). Resume from here; read the active doc before acting.\n\n' + s);
} catch { console.log('No active session state.'); }
