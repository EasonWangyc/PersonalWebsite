import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,writeFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import sharp from 'sharp';
import {scan,prepare,place} from './photos.mjs';

test('地点取自目录，日期和无地点的散片不作为地名',()=>{
  assert.equal(place('南京/2026-01-01/a.jpg'),'南京');
  assert.equal(place('20260101 南京/a.jpg'),'南京');
  assert.equal(place('2026-01-01/南京/a.jpg'),'南京');
  assert.equal(place('2026-01-01/a.jpg'),'');
  assert.equal(place('a.jpg'),'');
});

test('按清单选图，保持页序，旋转后移除元数据，隔离重名文件',async()=>{
  const temp=await mkdtemp(join(tmpdir(),'journey-test-'));
  const root=join(temp,'source'), out=join(temp,'output');
  await mkdir(out);
  const data=await sharp({create:{width:80,height:45,channels:3,background:'#2288aa'}})
    .withMetadata({orientation:6}).withExifMerge({IFD0:{Artist:'private-artist'}}).jpeg().toBuffer();
  for(const dir of ['20260101 南京','南京/第二次']){
    await mkdir(join(root,dir),{recursive:true});
    await writeFile(join(root,dir,'DSC.jpg'),data);
  }
  await writeFile(join(root,'other.NEF'),data);
  const manifest=await scan(root);
  assert.equal(manifest.skipped,1);
  assert.equal(manifest.albums.length,1);
  const album=manifest.albums[0];
  assert.equal(album.photos.length,2);
  await assert.rejects(prepare(manifest,out),/未选择/);
  album.photos.reverse().forEach((item,i)=>Object.assign(item,{include:true,alt:'示例'+i}));
  const [book]=await prepare(manifest,out);
  assert.deepEqual(book.photos.map(a=>a.alt),['示例0','示例1']);
  assert.equal((await readdir(out)).length,4);
  assert.doesNotMatch(JSON.stringify(book),/DSC|private-artist|第二次|source/);
  for(const photo of book.photos){
    assert.equal(photo.width,45);
    assert.equal(photo.height,80);
    assert.equal((await sharp(join(out,photo.large)).metadata()).exif,undefined);
  }
  assert.deepEqual(await readFile(join(root,album.photos[0].file)),data);
  album.photos[0].file='../escape.jpg';
  await assert.rejects(prepare(manifest,out),/无效照片路径/);
});
