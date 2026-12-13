import Noise from '../vendor/FastNoiseLite.js';
window.Noise=Noise;
for(const src of ['world.js','game.js','../vendor/recast-meshopt.bundle.js','../vendor/effekseer/effekseer.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=src+'?v=1797188372';s.onload=ok;s.onerror=no;document.body.append(s)});
await import('./physics.js?v=1797188372');
await import('./enemies.js?v=1797188372');
