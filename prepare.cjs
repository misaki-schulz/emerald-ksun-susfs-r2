const fs=require('fs'),path=require('path'),crypto=require('crypto'),cp=require('child_process'),assert=require('assert');
process.chdir(__dirname);
async function download(url,file,expected){
 if(fs.existsSync(file)){
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),expected,'Existing file checksum mismatch: '+file);
  console.log('Verified '+file);return;
 }
 const response=await fetch(url,{redirect:'follow'});
 if(!response.ok)throw new Error('Download failed '+response.status+' for '+file);
 const data=Buffer.from(await response.arrayBuffer());
 assert.equal(crypto.createHash('sha256').update(data).digest('hex'),expected,'Downloaded checksum mismatch: '+file);
 fs.writeFileSync(file,data,{flag:'wx'});console.log('Downloaded and verified '+file);
}
async function main(){
 if(process.platform!=='win32'||process.arch!=='x64')throw new Error('This package uses Windows x64 LZ4. See README.');
 for(const dir of ['.cache','inputs','tools'])fs.mkdirSync(dir,{recursive:true});
 await download('https://github.com/lz4/lz4/releases/download/v1.12.0/lz4_win64_v1_12_0.zip','.cache/lz4.zip','afd1c07c5ee0affedcd5b5e91f77b896797daaaac259480205bdbb7199179496');
 await download('https://github.com/KernelSU-Next/KernelSU-Next/releases/download/v3.4.2/android16-6.12_susfs_guard_lkm.ko','inputs/susfs_guard_lkm.ko','4599d9e1fa0f47c81de7bbb04480a0c7816c3f0244374be58e95c0f4b77058cb');
 if(!fs.existsSync('tools/lz4.exe')){
  cp.execFileSync('tar.exe',['-xf',path.resolve('.cache/lz4.zip'),'-C',path.resolve('tools')],{stdio:'inherit'});
 }
 assert(fs.existsSync('tools/lz4.exe'),'LZ4 extraction failed');
 cp.execFileSync(path.resolve('tools/lz4.exe'),['--version'],{stdio:'inherit'});
 console.log('Assets ready. Supply the input vendor_boot described in README, then run node build.cjs.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
