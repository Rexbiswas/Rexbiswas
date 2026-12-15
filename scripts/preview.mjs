import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
const root = process.cwd();
const mime = {".html":"text/html",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".css":"text/css"};
const server = http.createServer(async (req,res)=>{
 let p=path.join(root,decodeURIComponent(req.url.split("?")[0]));
 if(req.url==="/" ) p=path.join(root,"README.md");
 try { const data=await fs.readFile(p); res.writeHead(200,{"Content-Type":mime[path.extname(p)]||"text/plain"});res.end(data); }
 catch {res.writeHead(404);res.end("Not found. Run npm run build first.");}
});
server.listen(4173,()=>console.log("Preview server: http://localhost:4173 (serves project files; use GitHub to inspect README rendering)."));
