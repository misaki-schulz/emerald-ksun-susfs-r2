const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
function decompress(d){
 const b=Buffer.alloc(160*1024*1024); let i=4,o=0;
 assert.equal(d.readUInt32LE(),0x184c2102);
 function len(x){if(x===15){let n;do{n=d[i++];x+=n}while(n===255)}return x}
 while(i<d.length){
  let size=d.readUInt32LE(i);i+=4;
  if(!size)break;
  let end=i+size;assert(end<=d.length);
  while(i<end){let token=d[i++],l=len(token>>4);assert(i+l<=end&&o+l<=b.length);d.copy(b,o,i,i+l);o+=l;i+=l;if(i===end)break;
   let offset=d.readUInt16LE(i);i+=2;assert(offset>0&&offset<=o);let m=4+len(token&15);assert(o+m<=b.length);for(let j=0;j<m;j++){b[o]=b[o-offset];o++}
  }assert.equal(i,end);
 }return b.subarray(0,o)
}
function unpack(d){
 let i=0,files=new Map();while(i<d.length){
  if(!d[i]){i++;continue;}
  assert(/^07070[12]$/.test(d.toString('ascii',i,i+6)),'unexpected CPIO magic at '+i);
  let value=j=>parseInt(d.toString('ascii',i+6+8*j,i+14+8*j),16);
  let n=value(11),s=value(6),mode=value(1);i+=110;
  let name=d.toString('utf8',i,i+n-1).replace(/^\.\//,'');i=(i+n+3)&~3;assert(i+s<=d.length);
  if(name!=='TRAILER!!!')files.set(name,{mode:mode.toString(8),data:d.subarray(i,i+s)});i=(i+s+3)&~3;
 }return files;
}
function read(name){
 const f=fs.readFileSync(name),u=i=>f.readUInt32LE(i);
 assert(f.toString('ascii',0,8)==='VNDRBOOT'&&u(8)===4&&u(2116)===2&&u(2120)===108);
 const page=u(12),align=n=>Math.ceil(n/page)*page,dt=page+align(u(24)),tbl=dt+align(u(2100)),cfg=tbl+align(u(2112));
 let parts=[];for(let i=0;i<2;i++){let j=tbl+i*108,start=page+u(j+4);parts.push(f.subarray(start,start+u(j)));console.log(i,u(j),u(j+8),f.toString('ascii',j+12,j+44).split('\x00')[0],parts[i].subarray(0,4).toString('hex'));}
 console.log(name, f.length);
 return {main:parts[0],rec:parts[1],dtb:f.subarray(dt,dt+u(2100)),cfg:f.subarray(cfg,cfg+u(2124)),len:f.length}
}

module.exports={read,unpack,decompress};
