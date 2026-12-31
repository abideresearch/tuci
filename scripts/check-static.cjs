// Read-only post-deployment checks. Verify the exact production bytes without a login.
const fs=require("node:fs"),assert=require("node:assert/strict");
const root=new URL(process.argv[2]);
assert(root.protocol==="https:"&&root.pathname.endsWith("/"));
const release=fs.readFileSync("dist/index.html","utf8").match(/data-release="(\w+)"/)[1];
const urls=["","?__tuci_check="+Date.now(),"sw.js","offline-list.js","manifest.webmanifest",
  "plates/glacier.webp","audio/uk/photosynthesis-word.mp3","audio/photosynthesis-word.mp3",
  ...Array.from(fs.readFileSync("dist/index.html","utf8").matchAll(/(?:href|src)="([^"]+\.(?:css|js)(?:\?v=\w+)?)"/g),m=>m[1])];
(async()=>{
  const count=urls.length;
  async function check(){
    while(urls.length){
      const url=urls.shift(),file=url.split("?")[0]||"index.html";
      const response=await fetch(new URL(url,root),{redirect:"error",signal:AbortSignal.timeout(25000)});
      assert.equal(response.status,200,file);
      assert(Buffer.from(await response.arrayBuffer()).equals(fs.readFileSync("dist/"+file)),"Stale or altered: "+file);
    }
  }
  await Promise.all(Array.from({length:4},check));
  console.log(root.href,release,count,"live assets matched");
})().catch(err=>{console.error(err.message);process.exitCode=1});
