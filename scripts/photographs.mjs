import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import sharp from 'sharp'
const path=process.argv[2], out='public/images'
mkdirSync(out,{recursive:true})
const photos=JSON.parse(readFileSync('data/photo-sources.json','utf8'))
const old=existsSync('IMAGE_MANIFEST.json')?JSON.parse(readFileSync('IMAGE_MANIFEST.json','utf8')):[]
const variants=[['',1440,'webp',81],['-card',640,'webp',79],['-thumb',288,'webp',78],['-mobile',800,'avif',51]]
for (const [idx,p] of photos.entries()) {
  const published=old.find(o=>o.destinationId===p.destinationId&&o.sha256===p.sha256)
  if (published && Object.values(published.variants).length===variants.length && Object.values(published.variants).every(v=>existsSync('public'+v.path))) {
      p.variants=published.variants
      Object.assign(p,p.variants.hero)
      continue
  }
  const source=join(path,p.destinationId+'.jpg')
  const original=sharp(source,{limitInputPixels:32000000}).rotate()
  p.variants={}
  for(const [suffix,maxWidth,format,quality] of variants) {
    const width=idx<5&&!suffix ? 1920 : maxWidth
    const url='/images/'+p.destinationId+suffix+'.'+format
    const file='public'+url
    const options={quality,effort:format==='avif'?3:4}
    const size=await original.clone().resize({width,height:Math.round(width*1.16),fit:'inside',withoutEnlargement:true})
      .toFormat(format,options).toFile(file)
    if(!size.size||!existsSync(file))throw Error('Image did not encode')
    p.variants[suffix.slice(1)||'hero']={path:url,width:size.width,height:size.height,bytes:size.size}
  }
  Object.assign(p,p.variants.hero)
  console.log(idx+1,'/',photos.length,p.destinationId)
}
writeFileSync(join(path,'published-images.json'),JSON.stringify(photos))

