const fs=require('fs'),cp=require('child_process'),assert=require('assert'),path=require('path'),crypto=require('crypto');
process.chdir(__dirname);
fs.mkdirSync('build',{recursive:true});
const {read,unpack,decompress}=require('./image-utils.cjs');
const base='inputs/vendor_boot-KSUN-v3.4.2-emerald.img';
const output='build/vendor_boot-KSUN-v3.4.2-SUSFS-LATE-R2-emerald.img';
const img=fs.readFileSync(base),init=unpack(decompress(read(base).main)).get('init').data;
assert.equal(crypto.createHash('sha256').update(img).digest('hex'),'19fda8f7de72de6c8c30dcb4f59377244929b9472a594226b2af914c3fc231f7');
const ko=fs.readFileSync('inputs/susfs_guard_lkm.ko');
assert.equal(init.readUInt32BE(0),0x7f454c46);
assert.equal(init.readUInt16LE(18),183);
// A first-stage init cannot depend on the Android dynamic linker.
for(let p=0;p<init.readUInt16LE(56);p++)assert.notEqual(init.readUInt32LE(Number(init.readBigUInt64LE(32))+p*init.readUInt16LE(54)),3);
assert.equal(crypto.createHash('sha256').update(ko).digest('hex'),'4599d9e1fa0f47c81de7bbb04480a0c7816c3f0244374be58e95c0f4b77058cb');
const u=n=>img.readUInt32LE(n),page=u(12),align=n=>Math.ceil(n/page)*page;
assert.equal(img.toString('ascii',0,8),'VNDRBOOT');assert.equal(u(8),4);assert.equal(u(2116),2);assert.equal(u(2120),108);
const oldDtb=page+align(u(24)),oldTable=oldDtb+align(u(2100)),oldCfg=oldTable+align(u(2112));
const main=img.subarray(page+u(oldTable+4),page+u(oldTable+4)+u(oldTable));
const rec=img.subarray(page+u(oldTable+112),page+u(oldTable+112)+u(oldTable+108));
const raw=decompress(main);let entries=[],i=0,maxIno=0;
while(i<raw.length){
 if(!raw[i]){i++;continue;}
 let start=i;assert.equal(raw.toString('ascii',i,i+6),'070701');
 let value=n=>parseInt(raw.toString('ascii',i+6+n*8,i+14+n*8),16);
 let size=value(6),ns=value(11);maxIno=Math.max(maxIno,value(0));
 let name=raw.toString('utf8',i+110,i+110+ns-1);
 let dataStart=(i+110+ns+3)&~3; i=(dataStart+size+3)&~3;
 entries.push({name,header:Buffer.from(raw.subarray(start,start+110)),data:Buffer.from(raw.subarray(dataStart,dataStart+size))});
 if(name==='TRAILER!!!')break;
}
assert.equal(entries.filter(e=>e.name==='init').length,1);
assert(!entries.some(e=>e.name==='susfs_guard_lkm.ko'));
entries.find(e=>e.name==='init').data=init;
let header=Buffer.from(entries.find(e=>e.name==='kernelsu.ko').header);
header.write((maxIno+1).toString(16).padStart(8,'0'),6,'ascii');
header.write('000081a4',14,'ascii'); // regular file, 0644
entries.splice(entries.length-1,0,{name:'susfs_guard_lkm.ko',header,data:ko});
let chunks=[];for(let e of entries){let n=Buffer.from(e.name+'\0');e.header.write(e.data.length.toString(16).padStart(8,'0'),54,'ascii');e.header.write(n.length.toString(16).padStart(8,'0'),94,'ascii');chunks.push(e.header,n,Buffer.alloc((4-(110+n.length)%4)%4),e.data,Buffer.alloc((4-e.data.length%4)%4));}
let archive=Buffer.concat(chunks);fs.writeFileSync('build/main-susfs.cpio',archive);
let lz4=path.resolve('tools/lz4.exe');
cp.execFileSync(lz4,['-l','-9','-f','build/main-susfs.cpio','build/main-susfs.lz4'],{stdio:'inherit'});
const packed=fs.readFileSync('build/main-susfs.lz4');assert(decompress(packed).equals(archive),'Compression verification failed');
const total=packed.length+rec.length,newDtb=page+align(total),newTable=newDtb+align(u(2100)),newCfg=newTable+align(u(2112));
assert(newCfg+u(2124)<img.length-4096);
const oldFooter=img.subarray(-64);assert.equal(oldFooter.toString('ascii',0,4),'AVBf');
const avb=Buffer.from(img.subarray(Number(oldFooter.readBigUInt64BE(20)),Number(oldFooter.readBigUInt64BE(20)+oldFooter.readBigUInt64BE(28))));
assert.equal(avb.toString('ascii',0,4),'AVB0');assert.equal(avb.readUInt32BE(28),0,'This script only handles already unsigned AVB metadata');assert.equal(Number(avb.readBigUInt64BE(12)),0);
let result=Buffer.alloc(img.length);img.copy(result,0,0,page);result.writeUInt32LE(total,24);packed.copy(result,page);rec.copy(result,page+packed.length);
img.copy(result,newDtb,oldDtb,oldDtb+u(2100));img.copy(result,newTable,oldTable,oldTable+u(2112));img.copy(result,newCfg,oldCfg,oldCfg+u(2124));
result.writeUInt32LE(packed.length,newTable);result.writeUInt32LE(0,newTable+4);
result.writeUInt32LE(rec.length,newTable+108);result.writeUInt32LE(packed.length,newTable+112);
const dataEnd=align(newCfg+u(2124));assert(dataEnd+avb.length<result.length-page);
const descStart=256+Number(avb.readBigUInt64BE(96)),descEnd=descStart+Number(avb.readBigUInt64BE(104));let updated=0;
for(let j=descStart;j<descEnd;){let tag=avb.readBigUInt64BE(j),len=Number(avb.readBigUInt64BE(j+8));assert(j+16+len<=descEnd);
 if(tag===2n){
  let pn=avb.readUInt32BE(j+56),sn=avb.readUInt32BE(j+60),dn=avb.readUInt32BE(j+64);
  assert.equal(avb.toString('utf8',j+132,j+132+pn),'vendor_boot');
  assert.equal(avb.toString('ascii',j+24,j+56).split('\0')[0],'sha256');assert.equal(dn,32);
  let salt=avb.subarray(j+132+pn,j+132+pn+sn),hash=crypto.createHash('sha256').update(salt).update(result.subarray(0,dataEnd)).digest();
  avb.writeBigUInt64BE(BigInt(dataEnd),j+16);hash.copy(avb,j+132+pn+sn);updated++;
 }j+=16+len;
}
assert.equal(updated,1);
avb.copy(result,dataEnd);let footer=Buffer.from(oldFooter);footer.writeBigUInt64BE(BigInt(dataEnd),12);footer.writeBigUInt64BE(BigInt(dataEnd),20);footer.copy(result,result.length-64);
fs.writeFileSync(output,result);
console.log(JSON.stringify({output,bytes:result.length,mainBytes:packed.length,sha256:crypto.createHash('sha256').update(result).digest('hex')}));

assert.equal(crypto.createHash('sha256').update(result).digest('hex'),'bfce2aa1ddf73affad31adc240f5f9acaa42bd191ffda62232936563c9941475','Rebuilt image differs from the device-tested R2');
cp.execFileSync(process.execPath,[path.join(__dirname,'verify.cjs')],{stdio:'inherit'});
