// Existing transport/UI tests isolate durable I/O; durable-documents covers real adapters.
exports.boundaries=()=>({
  "@react-native-async-storage/async-storage":{__esModule:true,default:{getItem:async()=>null,setItem:async()=>{},getAllKeys:async()=>[],multiGet:async()=>[],multiRemove:async()=>{}}},
  '@/lib/documents/reads':{
    readSavedDocument:async()=>{throw Error('Unexpected document read');},
    readTailoredLibrary:async()=>{throw Error('Unexpected library read');},
    readOriginalLibrary:async()=>{throw Error('Unexpected original read');},
    deviceLibraryMessage:'Showing this device’s saved list. Reconnect to check for newer changes.',
    DocumentReadError:class extends Error {constructor(message,status){super(message);this.status=status;}},
  },
  '@/lib/documents/privateCache':{privateEpoch:()=>0,privateWriteAllowed:()=>true,privateWrite:(_owner,_epoch,write)=>Promise.resolve().then(write),readPrivateCopy:async()=>null,savePrivateCopy:async()=>{},blockPrivateCache:()=>{}},
  '@/lib/documents/artifacts':{pdfArtifact:async()=>null},
  '@/lib/documents/fileCache.native':{readDeviceFile:async()=>null,retainDeviceFile:async(_target,file)=>file},
  '@/lib/documents/fileCache.web':{readDeviceFile:async()=>null,retainDeviceBlob:async(target,blob)=>{const uri=URL.createObjectURL(blob);return {uri,filename:target.filename,revision:target.revision,pageCount:target.pageCount,dispose:async()=>URL.revokeObjectURL(uri)};}},
});
