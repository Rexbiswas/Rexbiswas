import { spawnSync } from "node:child_process";
const run = (cmd,args) => { const r=spawnSync(cmd,args,{stdio:"inherit",shell:process.platform==="win32"}); if(r.status!==0) process.exit(r.status??1); };
run("node",["src/fetch.mjs"]);
run("node",["src/render.mjs"]);
run("node",["scripts/validate.mjs"]);
