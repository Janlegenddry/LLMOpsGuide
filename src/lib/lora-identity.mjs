export function view({artifact='lowrank',model='pair',route='new',tool=true}={}){
 const unsupported=artifact==='head'||artifact==='embed',load=!(unsupported&&route==='new');
 const requestModels={base:'x',omitted:null,bare:'style',pair:'x:style',unknown:'x:missing',wrong:'style:style',uri:'s3://bucket/model:style'};
 const name=requestModels[model],valid=route==='new'?!['unknown','wrong'].includes(model):true;
 const selected=load&&valid&&route==='new'&&['bare','pair','uri'].includes(model)?'style':null;
 const second=tool&&load&&valid?selected:null;
 const synthetic=load&&valid?artifact==='head'?'base-head (unsupported artifact)':selected?'adapter-selected':'base-selected':'blocked';
 return {artifact,model,route,tool,unsupported,load,valid,name,selected,second,synthetic,classifierCaution:artifact==='classifier',status:!load?'load-error':!valid?'404':'accepted'};
}
