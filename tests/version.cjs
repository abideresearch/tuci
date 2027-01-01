// Keep a machine-checked inventory without changing the project's protected README.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const deck=require("../words.js"),groups=require("../deck-index.js").create(deck),reading=require("../reading.js");
const packageData=require("node:vm").runInNewContext(require("./offline-list.cjs")+"PACKAGE");
const files=Object.keys(packageData.files);
const counts=[
  ["Words",deck.length],["Study sets",groups.themes.length],
  ["Readings",reading.ids.length],["Reading gaps",reading.ids.reduce((n,id)=>n+reading.make(id).gaps.length+reading.make(id,1).gaps.length,0)],
  ["Context prompts",deck.reduce((n,w)=>n+w.contexts.length,0)],
  ["Word completion prompts",deck.reduce((n,w)=>n+w.passages.length,0)],
  ["Plates",files.filter(f=>f.startsWith("plates/")&&f.endsWith(".webp")).length],["Audio clips",files.filter(f=>f.endsWith(".mp3")).length],
  ["Offline files",files.length]
];
const speech=require("../speech-pack.js");
const md=`# Tuci Core 2.4 · release ${packageData.release}

[One-minute lesson](https://tucicards.pages.dev/#minute) · [Expression practice](docs/learning-2.4.md) · [Speaking practice](https://tucicards.pages.dev/#speak) · [Practice design](docs/learning-2.3.md) · [Try three words](https://tucicards.pages.dev/#demo) · [Study online](https://tucicards.pages.dev/) · [Lesson design](docs/learning-2.2.md) · [GitHub Pages backup](https://abideresearch.github.io/tuci/)

| Content | Count |
| --- | ---: |
${counts.map(([k,v])=>"| "+k+" | "+v+" |").join("\n")}

Optional English speech · ${speech.version} · ${speech.items.length} parts · ${speech.items.reduce((n,r)=>n+r.bytes,0)} bytes, installed independently of the offline course. [Speech test notes](docs/speech-2.1.md)

To copy progress from GitHub Pages, open the records menu on the new site in the same browser and approve the copy on the old site. The two sites keep separate local copies. They do not sync. Backups are additive and keep existing schedules and corrections on conflicts.

Regenerate after the offline manifest with \`node tests/version.cjs --write\`. Run \`sh tests/run.sh\` to check the inventory.
`;
const file=path.join(__dirname,"../VERSION.md");
if(process.argv.includes("--write"))fs.writeFileSync(file,md);
else assert.equal(fs.readFileSync(file,"utf8"),md,"Regenerate VERSION.md");
