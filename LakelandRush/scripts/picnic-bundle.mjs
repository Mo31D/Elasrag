import {readFileSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';

const prefix='LakelandRush/public/interiors/lakeside-picnic/';
const target='assets/lakeside-picnic-v4/';
const names=['Lakeside_Picnic_Fixtures.glb','Lakeside_Picnic_Interior_Ceiling_V.glb','Lakeside_Picnic_Sample_Stock.glb','Lakeside_Picnic_Vendor_Apron.glb','Lakeside_Picnic_Slots.json','interior-bundle.json','product-assignments.json'];
export function picnicAssets(){
  const zip=readFileSync(new URL('../Lakeside_Picnic_J9_Runtime_Assets.zip',import.meta.url));
  let end=zip.length-22;
  while(end>=Math.max(0,zip.length-65557)&&zip.readUInt32LE(end)!==0x06054b50)end--;
  if(end<0||zip.readUInt32LE(end)!==0x06054b50)throw Error('Invalid picnic ZIP');
  const count=zip.readUInt16LE(end+10), files=new Map();
  let p=zip.readUInt32LE(end+16);
  for(let i=0;i<count;i++){
    if(zip.readUInt32LE(p)!==0x02014b50)throw Error('Invalid picnic ZIP directory');
    const method=zip.readUInt16LE(p+10),size=zip.readUInt32LE(p+20),rawSize=zip.readUInt32LE(p+24),nl=zip.readUInt16LE(p+28),ex=zip.readUInt16LE(p+30),cl=zip.readUInt16LE(p+32),local=zip.readUInt32LE(p+42);
    const path=zip.toString('utf8',p+46,p+46+nl);p+=46+nl+ex+cl;
    if(!path.startsWith(prefix)||!names.includes(path.slice(prefix.length)))continue;
    if(rawSize>8*1024*1024||zip.readUInt32LE(local)!==0x04034b50)throw Error('Invalid picnic entry');
    const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28),compressed=zip.subarray(start,start+size);
    const data=method===0?compressed:method===8?inflateRawSync(compressed,{maxOutputLength:8*1024*1024}):null;
    if(!data||data.length!==rawSize)throw Error('Invalid picnic entry size: '+path);
    files.set(target+path.slice(prefix.length),data);
  }
  if(files.size!==names.length)throw Error('Incomplete picnic asset bundle');
  for(const name of names.filter(n=>n.endsWith('.glb'))){
    const bytes=files.get(target+name);
    if(bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(4)!==2||bytes.readUInt32LE(8)!==bytes.length)throw Error('Invalid GLB: '+name);
  }
  return files;
}
/** @returns {import('vite').Plugin[]} */
export function picnicBundlePlugin(){
  return [
    {name:'picnic-runtime-assets',apply:'build',buildStart(){for(const [fileName,source] of picnicAssets())this.emitFile({type:'asset',fileName,source});}},
    {name:'picnic-dev-assets',apply:'serve',configureServer(server){
      const files=picnicAssets();
      server.middlewares.use((req,res,next)=>{
        const url=(req.url||'').split('?')[0], key=url.replace(/^\/LakelandRush\//,'/').replace(/^\//,'');
        if(!files.has(key))return next();
        res.setHeader('Content-Type',key.endsWith('.glb')?'model/gltf-binary':'application/json');
        res.end(files.get(key));
      });
    }}
  ];
}
