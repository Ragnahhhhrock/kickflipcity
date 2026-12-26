import {build} from 'esbuild';
await build({entryPoints:['game3d/main.js'],bundle:true,minify:true,format:'iife',target:'es2019',outfile:'build/neon/game.js',legalComments:'none'});
console.log('built build/neon/game.js (3D neon downhill, not deployed)');
