// Publish only the validated static package. The public landing page has its own
// URL and stays outside the offline study package.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const root=path.join(__dirname,"..");
const generated=require("../tests/offline-list.cjs");
assert.equal(generated,fs.readFileSync(path.join(root,"offline-list.js"),"utf8"));
const manifest=JSON.parse(generated.slice(generated.indexOf("const PACKAGE=")+14,generated.lastIndexOf(";")));
const assets=new Map(Object.entries(manifest.files).map(([url,hash])=>[url.split("?")[0],hash]));
for(const file of ["portal/index.html","sw.js","offline-list.js","LICENSE","THIRD-PARTY-NOTICES.txt"])assets.set(file,null);
assert(assets.size+2+require("../speech-pack.js").items.length<=20000,"Free plan file ceiling exceeded. Review media storage before deploying.");
// Tabs opened before 2.3.1 can finish their initial module load during rollout.
const startup=require("./startup.cjs");
for(const old of startup.legacy)assets.set(old,null);
const out=path.join(root,"dist");
if(fs.existsSync(out)){
  assert(fs.lstatSync(out).isDirectory()&&fs.existsSync(path.join(out,"_headers"))&&
    fs.readFileSync(path.join(out,"_headers"),"utf8").startsWith("# Tuci static assets\n"),"Refusing to replace unrecognized dist/");
  fs.rmSync(out,{recursive:true});
}
fs.mkdirSync(out);
fs.writeFileSync(path.join(out,"_headers"),`# Tuci static assets
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/
  Cache-Control: public, max-age=0, must-revalidate
/index.html
  Cache-Control: public, max-age=0, must-revalidate
/portal/
  Cache-Control: public, max-age=0, must-revalidate
/sw.js
  Cache-Control: no-cache
/offline-list.js
  Cache-Control: no-cache
/start.js
  Cache-Control: public, max-age=86400
/catalog.js
  Cache-Control: public, max-age=86400
/styles.css
  Cache-Control: public, max-age=86400
/fsrs-6.0.1.js
  Cache-Control: public, max-age=31536000, immutable
/previews/*
  Cache-Control: public, max-age=86400
/speech/*
  Access-Control-Allow-Origin: https://abideresearch.github.io
`);
// Keep a missing script or clip from being served the study page as HTTP 200.
const missing=`<!doctype html><html lang="zh-Hans"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>图词 · 页面未找到</title>
<style>body{margin:15vh auto;padding:0 7%;max-width:34em;font:18px/1.7 system-ui;background:#faf8ef;color:#193e35}a{color:inherit}</style>
<h1>找不到这个页面</h1><p>链接可能已失效。你可以从图词首页继续学习。</p><a href="/">返回图词首页</a></html>`;
fs.writeFileSync(path.join(out,"404.html"),missing);
let bytes=Buffer.byteLength(missing);
for(const [file,hash] of assets){
  assert(file==="portal/index.html"||/^(?:(?:audio\/(?:uk\/)?[\w-]+\.mp3|(?:ui|core)\/[\w-]+\.mjs|packs\/[\w-]+\.json|(?:plates|previews)\/[\w-]+\.webp)|[\w.-]+)$/.test(file));
  const input=path.join(root,file),output=path.join(out,file);
  assert(fs.lstatSync(input).isFile()&&fs.realpathSync(input)===input);
  const data=file==="portal/index.html"?Buffer.from(startup.portal()):fs.readFileSync(input);
  assert(data.length&&data.length<=25*1024*1024,file);
  if(hash)assert.equal("sha256-"+createHash("sha256").update(data).digest("base64"),hash,file);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,data);
  bytes+=data.length;
}
const extra=require("./speech.cjs").stage(out);
console.log("Optional speech package",extra.length,"parts,", extra.reduce((n,p)=>n+p.bytes,0),"bytes");
const words=require("../words.js").length;
if(words>=2000)console.warn("Review R2 and measured demand before adding more media. No paid upgrade is automatic.");
console.log(manifest.release,words,"words,",assets.size+2+extra.length,"files including headers,",bytes,"bytes before headers");
