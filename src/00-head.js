import * as THREE from 'three';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const angDiff=(a,b)=>{let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;};
const fmt=n=>Math.round(n).toLocaleString('en-US');
let time=0,state='title',score=0;
