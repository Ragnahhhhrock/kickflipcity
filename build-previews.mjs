import {build} from 'esbuild';
await build({entryPoints:['previews-src/preview.js'],bundle:true,minify:true,format:'iife',target:'es2019',outfile:'public/previews/preview.js',legalComments:'none'});
console.log('built public/previews/preview.js');
