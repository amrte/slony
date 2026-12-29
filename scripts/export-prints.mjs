// Writes the STL and 3MF files that the page would offer, for pipeline/check_prints.py.
// Usage: OUT=folder node scripts/export-prints.mjs id ...
import {toSTL,to3MF} from '../src/export.js';import fs from 'fs';
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptDecoder} from 'meshoptimizer';await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const id of process.argv.slice(2)){const d=await io.read(`public/models/${id}/print.glb`);const n=d.getRoot().listNodes().find(n=>n.getMesh());const p=n.getMesh().listPrimitives()[0];const a=p.getAttribute('POSITION'),m=n.getWorldMatrix(),v=[],o=new Float32Array(a.getCount()*3);
for(let i=0;i<a.getCount();i++){a.getElement(i,v);for(let k=0;k<3;k++)o[i*3+k]=m[k]*v[0]+m[4+k]*v[1]+m[8+k]*v[2]+m[12+k]}
const g={attributes:{position:{array:o}},index:{array:p.getIndices().getArray()}};
fs.writeFileSync(`${process.env.OUT}/${id}.stl`,Buffer.from(await toSTL(g,100,id).arrayBuffer()));fs.writeFileSync(`${process.env.OUT}/${id}.3mf`,Buffer.from(await to3MF(g,100,{title:id,designer:'A & B',licence:'CC'}).arrayBuffer()))}
