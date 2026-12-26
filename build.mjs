import {build} from 'esbuild';import fs from 'fs';
const files=fs.readdirSync('src').filter(f=>f.endsWith('.js')).sort();
fs.mkdirSync('build',{recursive:true});
fs.writeFileSync('build/entry.js',files.map(f=>fs.readFileSync('src/'+f,'utf8')).join('\n'));
await build({entryPoints:['build/entry.js'],bundle:true,minify:true,format:'iife',target:'es2019',outfile:'public/game.js',legalComments:'none'});
console.log('built public/game.js');
