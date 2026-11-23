const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),assert=require('node:assert/strict');
module.exports=function load(entry,mocks={}) {
 const modules=new Map(),root=path.resolve(__dirname,'../..');
 function read(file) {
  if(modules.has(file))return modules.get(file).exports;
  const compiled=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}});
  assert.equal(compiled.diagnostics.length,0,file);
  const mod={exports:{}};modules.set(file,mod);
  new Function('require','module','exports',compiled.outputText)(name=>{
   if(Object.hasOwn(mocks,name))return mocks[name];
   if(name.startsWith('@/')||name.startsWith('.')){const base=name.startsWith('@/')?name.slice(2):path.join(path.dirname(file),name);return read(base+['.ts','.tsx'].find(ext=>fs.existsSync(path.join(root,base+ext))));}
   return require(name);
  },mod,mod.exports);
  return mod.exports;
 }
 return read(entry);
};
