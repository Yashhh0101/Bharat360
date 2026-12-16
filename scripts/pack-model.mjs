import { readFile, writeFile } from 'node:fs/promises'
import { MeshoptEncoder } from 'meshoptimizer/encoder'
import sharp from 'sharp'

// Input is the reviewed Mint file layout, not an arbitrary GLB.
const [, , input, output, edge] = process.argv
const bytes = await readFile(input)
const len = bytes.readUInt32LE(12)
const gltf = JSON.parse(bytes.subarray(20, 20 + len))
const views = gltf.bufferViews.map(({byteOffset, byteLength}) => bytes.subarray(28 + len + byteOffset, 28 + len + byteOffset + byteLength))
const attrs = gltf.accessors
if (views.length !== 7 || attrs.length !== 4 || attrs[3].componentType !== 5125 ||
    attrs.some((a,i)=>a.bufferView!==i || a.byteOffset)) throw Error('Unexpected Mint layout')
await MeshoptEncoder.ready
const idx = new Uint32Array(views[3].buffer, views[3].byteOffset, attrs[3].count)
const [remap, used] = MeshoptEncoder.reorderMesh(idx,true,false)
if (used > 65535 || remap.length > attrs[0].count) throw Error('Unexpected vertex count')
for(let i=0;i<3;i++){
  const stride = [12,12,8][i]
  const stream = Buffer.alloc(used * stride)
  for(let v=0;v<remap.length;v++){
    if(remap[v] < used) views[i].copy(stream, remap[v]*stride, v*stride, (v+1)*stride)
  }
  views[i] = stream
  attrs[i].count = used
}
attrs[3].componentType = 5123
views[3] = Buffer.from(new Uint16Array(idx).buffer)
for (const img of gltf.images){
  const dim = Number(edge) / (img.name==='orm'?2:1)
  const stream = sharp(views[img.bufferView]).resize(dim,dim,{fit:'inside',withoutEnlargement:true})
  views[img.bufferView] = await stream.jpeg({quality:img.name==='normal'?85:84,mozjpeg:true,chromaSubsampling:img.name==='normal'?'4:4:4':'4:2:0'}).toBuffer()
  img.mimeType = 'image/jpeg'
}
let offset = 0
const bin = Buffer.concat(views.flatMap((view,i)=>{
  gltf.bufferViews[i].byteOffset=offset
  gltf.bufferViews[i].byteLength=view.length
  const pad = Buffer.alloc((4-view.length%4)%4)
  offset += view.length + pad.length
  return [view,pad]
}))
gltf.buffers[0].byteLength = bin.length
gltf.asset.generator = 'Bharat360 / meshoptimizer + sharp'
const doc = Buffer.from(JSON.stringify(gltf))
const json = Buffer.concat([doc,Buffer.alloc((4-doc.length%4)%4,0x20)])
const u32 = value => {const b=Buffer.alloc(4);b.writeUInt32LE(value);return b}
await writeFile(output,Buffer.concat([Buffer.from('glTF'),u32(2),u32(28+json.length+bin.length),u32(json.length),Buffer.from('JSON'),json,u32(bin.length),Buffer.from('BIN\0'),bin]))
