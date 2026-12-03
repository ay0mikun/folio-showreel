import {build} from 'esbuild';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// Keep the particle effect lazy; the editor itself loads in one request.
await build({entryPoints:['dist/app.js'],outfile:'dist/app.bundle.js',bundle:true,minify:true,format:'esm',target:['chrome100','safari16','firefox110'],external:['./image-reveal.mjs*'],legalComments:'eof'});
let html=await readFile('dist/index.html','utf8');
for(const [pattern,file] of [[/app(?:\.bundle)?\.js\?v=[^"\s]+/g,'app.bundle.js'],[/style\.css\?v=[^"\s]+/g,'style.css']]){
  const hash=createHash('sha256').update(await readFile(`dist/${file}`)).digest('hex').slice(0,10);
  html=html.replace(pattern,`${file}?v=${hash}`);
}
await writeFile('dist/index.html',html);
