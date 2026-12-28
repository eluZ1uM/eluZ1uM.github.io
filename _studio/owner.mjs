import {randomBytes,createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const secret=randomBytes(16).toString('hex');
const digest=createHash('sha256').update(secret).digest('hex');
const sql=`INSERT OR REPLACE INTO tickets(id,kind,challenge,expires)
 SELECT 'owner-setup','setup','${digest}',unixepoch()+300
 WHERE NOT EXISTS(SELECT 1 FROM members WHERE owner=1) RETURNING id`;
const result=execFileSync(process.execPath,['node_modules/wrangler/bin/wrangler.js','d1','execute','eluz1um-account','--remote','--command',sql,'--json'],{encoding:'utf8',env:{...process.env,WRANGLER_HIDE_BANNER:'true'}});
console.log('https://eluz1um.github.io/admin/');
if(JSON.parse(result)[0].results.length){
 console.log('Выбери «Первый вход» и вставь этот одноразовый код в течение 5 минут. Никому его не передавай.');
 console.log(secret);
}else console.log('Владелец уже назначен. Войди с ключом доступа.');
