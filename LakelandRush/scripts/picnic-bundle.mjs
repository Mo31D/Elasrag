import {readFileSync} from 'node:fs';
import {inflateRawSync} from 'node:zlib';
import {createHash} from 'node:crypto';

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

// Extract only the owner-authored GLBs from the complete 12-flavour kit.
// Source Blender files, photographs and generators are not deployed or executed.
export function flavourAssets(){
 const zip=readFileSync(new URL('../Lakeside_Picnic_12_Flavour_Kit.zip',import.meta.url)),entries=new Map();
 let end=zip.length-22;while(end>=Math.max(0,zip.length-65557)&&zip.readUInt32LE(end)!==0x06054b50)end--;
 if(end<0||zip.readUInt32LE(end)!==0x06054b50)throw Error('Invalid flavour ZIP');
 let p=zip.readUInt32LE(end+16);
 for(let i=0;i<zip.readUInt16LE(end+10);i++){
  if(zip.readUInt32LE(p)!==0x02014b50)throw Error('Invalid flavour directory');
  const method=zip.readUInt16LE(p+10),size=zip.readUInt32LE(p+20),raw=zip.readUInt32LE(p+24),nl=zip.readUInt16LE(p+28),ex=zip.readUInt16LE(p+30),cl=zip.readUInt16LE(p+32),local=zip.readUInt32LE(p+42);
  const name=zip.toString('utf8',p+46,p+46+nl);p+=46+nl+ex+cl;
  if(name!=='manifest.json'&&!/^[a-z0-9-]+\.glb$/.test(name))continue;
  if(entries.has(name)||raw>1024*1024||zip.readUInt32LE(local)!==0x04034b50)throw Error('Invalid flavour entry '+name);
  const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28);
  const data=method===0?zip.subarray(start,start+size):method===8?inflateRawSync(zip.subarray(start,start+size),{maxOutputLength:1024*1024}):null;
  if(!data||data.length!==raw)throw Error('Invalid flavour size '+name);entries.set(name,data);
 }
 const manifest=JSON.parse(entries.get('manifest.json').toString('utf8')),ids=new Set(['jersey','thunder','sticky','blackcurrant','pistachio','raspberry','crushed','biscoff','rum','mint','choc','cookies']),output=new Map(),meta={};
 if(manifest.entries.length!==12)throw Error('Expected twelve flavours');
 for(const entry of manifest.entries){
  const id=entry.catalogueId,b=entries.get(entry.assembledGLB);
  if(!ids.delete(id)||!b||b.length!==entry.bytes||createHash('sha256').update(b).digest('hex')!==entry.sha256)throw Error('Invalid flavour asset '+id);
  if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(4)!==2||b.readUInt32LE(8)!==b.length||b.readUInt32LE(16)!==0x4e4f534a)throw Error('Invalid GLB '+id);
  const gltf=JSON.parse(b.toString('utf8',20,20+b.readUInt32LE(12)));
  const nodes=new Set(gltf.nodes.map(n=>n.name));
  for(const name of [entry.coneNode,entry.scoopNode,entry.scoopPivotNode,...entry.scoopAttachments])if(!nodes.has(name))throw Error('Missing authored part '+id+' '+name);
  if([...(gltf.images??[]),...(gltf.buffers??[])].some(n=>n.uri))throw Error('External flavour resource '+id);
  output.set('assets/picnic-flavours-v1/'+id+'.glb',b);
  meta[id]={cone:entry.coneNode,scoop:entry.scoopNode,pivot:entry.scoopPivotNode,attachments:entry.scoopAttachments};
 }
 if(ids.size)throw Error('Incomplete flavour kit');
 output.set('assets/picnic-flavours-v1/manifest.json',Buffer.from(JSON.stringify(meta)));
 return output;
}

/** @returns {import('vite').Plugin[]} */
export function picnicBundlePlugin(){
  return [
    {name:'picnic-runtime-assets',apply:'build',buildStart(){for(const [fileName,source] of [...picnicAssets(),...flavourAssets()])this.emitFile({type:'asset',fileName,source});}},
    {name:'picnic-dev-assets',apply:'serve',configureServer(server){
      const files=new Map([...picnicAssets(),...flavourAssets()]);
      server.middlewares.use((req,res,next)=>{
        const url=(req.url||'').split('?')[0], key=url.replace(/^\/LakelandRush\//,'/').replace(/^\//,'');
        if(!files.has(key))return next();
        res.setHeader('Content-Type',key.endsWith('.glb')?'model/gltf-binary':'application/json');
        res.end(files.get(key));
      });
    }}
  ];
}
