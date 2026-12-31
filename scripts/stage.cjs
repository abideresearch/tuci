// Publish only the validated static package. No credentials, tests, sources of
// the separate landing page, or temporary files can enter the deployment.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const root=path.join(__dirname,"..");
const generated=require("../tests/offline-list.cjs");
assert.equal(generated,fs.readFileSync(path.join(root,"offline-list.js"),"utf8"));
const manifest=JSON.parse(generated.slice(generated.indexOf("const PACKAGE=")+14,generated.lastIndexOf(";")));
const assets=new Map(Object.entries(manifest.files).map(([url,hash])=>[url.split("?")[0],hash]));
for(const file of ["sw.js","offline-list.js","LICENSE","THIRD-PARTY-NOTICES.txt"])assets.set(file,null);
assert(assets.size+1<=20000,"Free plan file ceiling exceeded. Review media storage before deploying.");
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
  Cache-Control: public, max-age=0, must-revalidate
`);
let bytes=0;
for(const [file,hash] of assets){
  assert(/^(?:(?:audio\/(?:uk\/)?[\w-]+\.mp3|plates\/[\w-]+\.webp)|[\w.-]+)$/.test(file));
  const input=path.join(root,file),output=path.join(out,file);
  assert(fs.lstatSync(input).isFile()&&fs.realpathSync(input)===input);
  const data=fs.readFileSync(input);
  assert(data.length&&data.length<=25*1024*1024,file);
  if(hash)assert.equal("sha256-"+createHash("sha256").update(data).digest("base64"),hash,file);
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,data);
  bytes+=data.length;
}
const words=require("../words.js").length;
if(words>=2000)console.warn("Review R2 and measured demand before adding more media. No paid upgrade is automatic.");
console.log(manifest.release,words,"words,",assets.size+1,"files including headers,",bytes,"bytes before headers");
