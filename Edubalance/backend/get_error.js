import { execSync } from 'child_process';
import fs from 'fs';

try {
  execSync('node server.js', { stdio: 'pipe' });
} catch (err) {
  fs.writeFileSync('server_crash.log', err.stderr.toString('utf8'));
}
