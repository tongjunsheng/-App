/* PDF text never leaves the device. Prefer native PDFKit / Vision on iOS. */
(function(){
  'use strict';
  let loading;
  function native(){return window.webkit?.messageHandlers?.yiGuide}
  async function moduleFromB64(data){
    const u=URL.createObjectURL(new Blob([Uint8Array.from(atob(data), c=>c.charCodeAt(0))],{type:'text/javascript'}));
    try{return await import(u)}finally{URL.revokeObjectURL(u)}
  }
  async function pdfjs(){
    if(!window.YiPDFData)await new Promise((resolve,reject)=>{
      const script=document.createElement('script');script.src='tour/pdf-vendor.js';
      script.onload=resolve;script.onerror=()=>reject(Error('本地 PDF 组件缺失，请先运行 copy-web 或粘贴文字。'));
      document.head.append(script);
    });
    const [pdf,worker]=window.YiPDFData;
    globalThis.pdfjsWorker=await moduleFromB64(worker);
    return moduleFromB64(pdf);
  }
  async function read(file,status){
    if(file.size>20*1024*1024)throw Error('单次最多读取 20 MB，请分成几份。');
    if(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf')return {text:await file.text(),missing:[]};
    status('正在读取 PDF，扫描件在 iPhone 上会多花一点时间。');
    let pages=[];
    if(native()){
      const s=await new Promise((resolve,reject)=>{
        const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('文件读取失败'));r.readAsDataURL(file)
      });
      pages=await native().postMessage({kind:'pdf',data:s});
    }else{
      const lib=await (loading||=pdfjs().catch(e=>{loading=null;throw e}));
      const task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,disableFontFace:true,useWorkerFetch:false,useWasm:false});
      try{
        const doc=await task.promise;
        if(doc.numPages>100)throw Error('每次最多读取 100 页，请拆分文件。');
        for(let i=1;i<=doc.numPages;i++){
          status('读取第 '+i+' / '+doc.numPages+' 页');
          const page=await doc.getPage(i), t=await page.getTextContent();
          pages.push(t.items.map(e=>e.str==null?'':e.str+(e.hasEOL?'\n':'')).join(''));
          page.cleanup()
        }
      }finally{await task.destroy()}
    }
    const missing=[];
    const text=pages.map((s,i)=>{
      s=s.trim().replace(/[\u0000-\u0008]/g,'').replace(/([\u3400-\u9fff])[\t ]+(?=[\u3400-\u9fff])/g,'$1');
      if(!s||!/[a-zA-Z\u3400-\u9fff]/.test(s))missing.push(i+1);
      return s.replace(/([一-鿿，、])\r?\n(?=[一-鿿])/g,'$1')
    }).join('\n').trim();
    if(!text||missing.length===pages.length)throw Error('未读到文字。扫描件请用新版 iPhone 应用识别，或粘贴文字。');
    return {text,missing};
  }
  async function translate(texts,progress){
    if(native())return native().postMessage({kind:'translation',texts});
    if(!window.Translator)throw Error('当前环境没有系统翻译。可用本地句库、粘贴双语稿或配置 AI。');
    const t=await window.Translator.create({sourceLanguage:'zh',targetLanguage:'en'});
    try{const results=[];for(const s of texts){results.push(await t.translate(s));progress(results.length+' / '+texts.length)}return results}finally{t.destroy()}
  }
  window.YiReader={read,translate};
})();
