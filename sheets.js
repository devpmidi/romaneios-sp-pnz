/* Google Sheets API + Google Identity Services: no secrets in GitHub Pages. */
'use strict';
const CareDB=(()=>{
 const MAIN='Care_Solicitacoes',AUDIT='Care_Historico';
 const HEAD=['ID','Protocolo','Pedido','Cliente','Data solicitação','Data compra','Data entrada','Tipo','Situação operacional','Estorno (valor informado)','Status do estorno','Data estorno','Vendedor','Loja','Nota fiscal','Postagem ativa','Rastreio devolução','Rastreio reenvio','Última atualização','Revisão','Registro completo JSON'];
 const AH=['Data/hora','Ação','ID','Protocolo','Revisão','Detalhe'];
 let cfg={clientId:'',sheetId:''},token='',expires=0,meta=null;
 try{cfg={...cfg,...JSON.parse(localStorage.getItem('qvestido-care-config')||'{}')}}catch{}
 const quote=s=>"'"+s.replaceAll("'","''")+"'";
 const validId=s=>/^[A-Za-z0-9_-]{20,}$/.test(s);
 function configure(c,s){c=c.trim();s=s.trim();let match=s.match(/\/spreadsheets\/d\/([A-Za-z0-9_-]+)/);if(match)s=match[1];if(!/^\d+-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(c))throw Error('Informe o ID do cliente OAuth da aplicação Web.');if(!validId(s))throw Error('Informe o ID ou link correto da planilha.');cfg={clientId:c,sheetId:s};localStorage.setItem('qvestido-care-config',JSON.stringify(cfg));disconnect();}
 function disconnect(){token='';expires=0;meta=null;}
 function connected(){return !!token&&Date.now()<expires-30000}
 async function login(){if(!cfg.clientId||!cfg.sheetId)throw Error('Configure o cliente OAuth e o ID da planilha primeiro.');if(!window.google?.accounts?.oauth2)throw Error('A biblioteca de login do Google não está disponível. Recarregue a página.');
  await new Promise((resolve,reject)=>{let complete=false;let client=google.accounts.oauth2.initTokenClient({client_id:cfg.clientId,scope:'https://www.googleapis.com/auth/spreadsheets',include_granted_scopes:false,callback:r=>{complete=true;if(r.error||!r.access_token){reject(Error(r.error_description||r.error||'Acesso não autorizado.'));return;}token=r.access_token;expires=Date.now()+Number(r.expires_in||3600)*1000;resolve();},error_callback:e=>{if(!complete)reject(Error('Login não concluído: '+(e.type||'janela fechada')));}});client.requestAccessToken({prompt:'select_account'});});
  try{await ensureTabs()}catch(e){disconnect();throw e}
 }
 async function api(path='',opts={}){
  if(!connected())throw Error('Sessão Google expirada. Conecte novamente.');
  const res=await fetch('https://sheets.googleapis.com/v4/spreadsheets/'+encodeURIComponent(cfg.sheetId)+path,{...opts,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(opts.headers||{})}});
  if(res.status===401){disconnect();throw Error('Sessão Google expirada. Conecte novamente.');}
  const body=await res.json().catch(()=>({}));if(!res.ok)throw Error(body.error?.message||'Erro Google Sheets HTTP '+res.status);return body;
 }
 const range=(tab,cell)=>encodeURIComponent(quote(tab)+'!'+cell);
 async function values(tab,cell='A:U'){return (await api('/values/'+range(tab,cell)+'?valueRenderOption=UNFORMATTED_VALUE')).values||[]}
 async function set(tab,cell,rows){return api('/values/'+range(tab,cell)+'?valueInputOption=RAW',{method:'PUT',body:JSON.stringify({range:quote(tab)+'!'+cell,majorDimension:'ROWS',values:rows})})}
 async function append(tab,cell,rows){return api('/values/'+range(tab,cell)+':append?valueInputOption=RAW&insertDataOption=INSERT_ROWS',{method:'POST',body:JSON.stringify({majorDimension:'ROWS',values:rows})})}
 async function ensureTabs(){
   meta=await api('?fields=spreadsheetId,properties(title),sheets(properties(sheetId,title,gridProperties))');
   let existing=meta.sheets.map(s=>s.properties.title);let requests=[];
   for(let name of [MAIN,AUDIT])if(!existing.includes(name))requests.push({addSheet:{properties:{title:name,gridProperties:{rowCount:name===MAIN?1500:1500,columnCount:name===MAIN?HEAD.length:AH.length,frozenRowCount:1}}}});
   if(requests.length){await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests})});meta=await api('?fields=spreadsheetId,properties(title),sheets(properties(sheetId,title,gridProperties))');}
   for(let [name,heads] of [[MAIN,HEAD],[AUDIT,AH]]){let rows=await values(name,'A1:'+String.fromCharCode(64+heads.length)+'1');if(!rows[0]?.length){await set(name,'A1:'+String.fromCharCode(64+heads.length)+'1',[heads]);let id=meta.sheets.find(s=>s.properties.title===name).properties.sheetId;await api(':batchUpdate',{method:'POST',body:JSON.stringify({requests:[{repeatCell:{range:{sheetId:id,startRowIndex:0,endRowIndex:1,startColumnIndex:0,endColumnIndex:heads.length},cell:{userEnteredFormat:{backgroundColor:{red:.42,green:.31,blue:.24},textFormat:{foregroundColor:{red:1,green:1,blue:1},bold:true},wrapStrategy:'WRAP'}},fields:'userEnteredFormat'}}]})});}else if(JSON.stringify(rows[0])!==JSON.stringify(heads))throw Error('A aba '+name+' já existe com colunas diferentes; não será sobrescrita. Use uma planilha vazia ou corrija o cabeçalho.');}
 }
 function row(r){const p=[...(r.postings||[])].reverse().find(x=>x.status==='Ativo');const data=JSON.stringify(r);if(data.length>47000)throw Error('Registro muito grande para uma célula. Exporte e arquive o histórico antes de editar.');return [r.id,r.protocol||'',r.order||'',r.customer||'',r.date||'',r.purchaseDate||'',r.confDate||'',r.type||'',r.status||'',r.recordedRefund??'',r.refundStatus||'',r.refundDate||'',r.responsible||'',r.store||'',r.nf||'',p?.code||'',r.tracking||'',r.resentTracking||'',r.updatedAt||'',r.rev||0,data]}
 async function list(){let a=await values(MAIN,'A:U');let result=[];for(let i=1;i<a.length;i++){let r=a[i];if(!r[0])continue;if(!r[20])throw Error('Registro incompleto na linha '+(i+1)+' da aba '+MAIN+'. A planilha não foi alterada.');try{let rec=JSON.parse(r[20]);if(rec.id!==r[0])throw 0;result.push({row:i+1,record:rec})}catch{throw Error('JSON inválido na linha '+(i+1)+' da aba '+MAIN+'.');}}return result;}
 async function addAudit(action,r,detail=''){try{await append(AUDIT,'A:F',[[new Date().toISOString(),action,r?.id||'',r?.protocol||'',r?.rev||0,detail]]);return true}catch(e){return false}}
 async function save(record){let rows=await list(),found=rows.find(x=>x.record.id===record.id);let r=JSON.parse(JSON.stringify(record));if(found&&(Number(found.record.rev)!==Number(r.rev)))throw Error('O registro mudou na planilha. Atualize e abra novamente antes de salvar.');if(!found&&r.rev>0)throw Error('Registro não encontrado. Atualize a lista.');
  if(!r.protocol&&!r.imported){r.protocol='QV-'+new Date().getFullYear()+'-'+crypto.randomUUID().slice(0,8).toUpperCase()}
  if(found)for(let p of found.record.postings||[]){let n=(r.postings||[]).find(x=>x.id===p.id);if(!n||n.code!==p.code||n.issued!==p.issued||n.expires!==p.expires)throw Error('O histórico de autorizações deve ser preservado.');}
  r.rev=(found?found.record.rev:0)+1;r.updatedAt=new Date().toISOString();
  if(found)await set(MAIN,'A'+found.row+':U'+found.row,[row(r)]);else await append(MAIN,'A:U',[row(r)]);
  let audited=await addAudit(found?'Atualização':'Cadastro',r,r.status);return {record:r,audited};
 }
 async function importAll(data,progress){
  if(data.schemaVersion!==2||!Array.isArray(data.requests))throw Error('Selecione a Base_Privada_QVestido_Care.json criada para este sistema.');
  let all=data.requests;let seen=new Set();for(let r of all){if(!r||typeof r.id!=='string'||!r.id.startsWith('imp-')||!Array.isArray(r.sourceRows)||!Array.isArray(r.items)||seen.has(r.id))throw Error('Base de importação inválida ou com ID repetido.');seen.add(r.id);row(r);}
  const known=new Set((await list()).map(x=>x.record.id));let todo=all.filter(x=>!known.has(x.id));let done=0;for(let i=0;i<todo.length;i+=20){const batch=todo.slice(i,i+20).map(r=>({...r,rev:1,updatedAt:new Date().toISOString()}));await append(MAIN,'A:U',batch.map(row));done+=batch.length;progress(done,todo.length);await new Promise(r=>setTimeout(r,350));}
  await addAudit('Importação histórica',null,done+' recebidos; '+(all.length-todo.length)+' já existentes.');return {inserted:done,skipped:all.length-todo.length};
 }
 return {get config(){return {...cfg}},get title(){return meta?.properties?.title||''},configure,login,disconnect,connected,list,save,importAll};
})();
