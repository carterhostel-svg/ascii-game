import Noise from './vendor/FastNoiseLite.js';
window.Noise=Noise;
for(const src of ['world.js','game.js'])await new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.body.append(s)});
await import('./physics.js');
