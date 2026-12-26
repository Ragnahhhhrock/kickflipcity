import {build} from 'esbuild';
await build({entryPoints:['game3d/main.js'],bundle:true,minify:true,format:'iife',target:'es2019',outfile:'public/game.js',legalComments:'none'});
console.log('built public/game.js');
