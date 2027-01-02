// Read-only post-deployment checks. Verify the exact production bytes without a login.
const fs=require("node:fs"),assert=require("node:assert/strict");
const root=new URL(process.argv[2]);
assert(root.protocol==="https:"&&root.pathname.endsWith("/"));
const release=fs.readFileSync("dist/index.html","utf8").match(/data-release="(\w+)"/)[1];
const urls=["speech-worker.js?v="+release,
  ...root.hostname==="tucicards.pages.dev"?require("../speech-pack.js").items.map(p=>p.name):[],
  "","?__tuci_check="+Date.now(),"sw.js","offline-list.js","manifest.webmanifest",
  ...Array.from(fs.readFileSync("dist/offline-list.js","utf8").matchAll(/"((?:core|ui|packs)\/[^"]+)":/g),m=>m[1]),
  "glacier-og.jpg","plates/glacier.webp","audio/uk/photosynthesis-word.mp3","audio/photosynthesis-word.mp3",
  ...Array.from(fs.readFileSync("dist/index.html","utf8").matchAll(/(?:href|src)="([^"]+\.(?:css|js)(?:\?v=\w+)?)"/g),m=>m[1])];
(async()=>{
  const count=urls.length;
  async function check(){
    while(urls.length){
      const url=urls.shift(),file=url.split("?")[0]||"index.html";
      const response=await fetch(new URL(url,root),{redirect:"error",signal:AbortSignal.timeout(25000)});
      assert.equal(response.status,200,file);
      const ext=file.split(".").pop();
      const mime={jpg:/^image\/jpeg/i,mjs:/^(text|application)\/javascript/i,json:/^application\/json/i,html:/^text\/html/i,js:/^(text|application)\/javascript/i,css:/^text\/css/i,webp:/^image\/webp/i,mp3:/^audio\/(mpeg|mp3)/i};
      if(ext==="bin")assert.ok(["*","https://abideresearch.github.io"].includes(response.headers.get("access-control-allow-origin")),"Speech backup CORS");
      if(mime[ext])assert.match(response.headers.get("content-type")||"",mime[ext],file);
      assert(Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync("dist/"+file)),"Stale or altered: "+file);
    }
  }
  await Promise.all(Array.from({length:4},check));
  if(root.hostname.endsWith(".pages.dev")||root.hostname.endsWith(".workers.dev")){
    const missing=await fetch(new URL("audio/missing-tuci-check.mp3",root),{redirect:"error",signal:AbortSignal.timeout(15000)});
    assert.equal(missing.status,404,"Missing files should return 404");
  }
  console.log(root.href,release,count,"live assets matched");
})().catch(err=>{console.error(err.message);process.exitCode=1});
