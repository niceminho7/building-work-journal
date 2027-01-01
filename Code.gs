const P = PropertiesService.getScriptProperties();
const HEAD = ['근무일','근무내용','사진 링크','최초 작성일시','최종 수정일시','사진 정보(자동)'];
function setup() {
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    let sheetId = P.getProperty('SHEET_ID');
    if (!sheetId) { const s = SpreadsheetApp.create('상가관리 근무일지'); sheetId = s.getId(); P.setProperty('SHEET_ID', sheetId); }
    const ss = SpreadsheetApp.openById(sheetId); ss.setSpreadsheetTimeZone('Asia/Seoul');
    let sh = ss.getSheetByName('근무일지');
    if (!sh) { sh = ss.getSheets()[0]; sh.setName('근무일지'); }
    initSheet_(sh, HEAD); sh.hideColumns(6); sh.setColumnWidth(1,110); sh.setColumnWidth(2,420); sh.setColumnWidth(3,320);
    let hist = ss.getSheetByName('수정이력'); if (!hist) hist = ss.insertSheet('수정이력');
    initSheet_(hist, HEAD); hist.hideColumns(6); hist.setColumnWidth(2,420); hist.setColumnWidth(3,320);
    if (!P.getProperty('FOLDER_ID')) P.setProperty('FOLDER_ID', DriveApp.createFolder('상가관리 근무일지 사진').getId());
    if (!P.getProperty('KEY')) P.setProperty('KEY', Utilities.getUuid().replace(/-/g,'') + Utilities.getUuid().replace(/-/g,''));
    console.log('연결키: ' + P.getProperty('KEY')); console.log('구글시트: ' + ss.getUrl());
    console.log('사진 폴더: https://drive.google.com/drive/folders/' + P.getProperty('FOLDER_ID'));
  } finally { lock.releaseLock(); }
}
function initSheet_(sh, head) {
  if (!sh.getLastRow()) { sh.getRange(1,1,1,head.length).setValues([head]).setBackground('#173e39').setFontColor('#ffffff').setFontWeight('bold'); sh.setFrozenRows(1); }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function doGet() { return out_({ok:false,error:'POST 요청만 허용됩니다.'}); }
function doPost(e) {
  try {
    const x=JSON.parse(e.postData.contents); const key=P.getProperty('KEY');
    if (!key || typeof x.key !== 'string' || x.key !== key) return out_({ok:false,error:'연결키가 맞지 않습니다. setup 실행 로그를 확인하세요.'});
    const ss=SpreadsheetApp.openById(P.getProperty('SHEET_ID')); const sh=ss.getSheetByName('근무일지');
    if (x.action==='ping') return out_({ok:true,sheetUrl:ss.getUrl(),folderUrl:'https://drive.google.com/drive/folders/'+P.getProperty('FOLDER_ID')});
    if (x.action==='month') {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month)) throw Error('월 형식이 잘못되었습니다.');
      return out_({ok:true, records:rows_(sh).filter(r=>String(r[0]).slice(0,7)===x.month).map(record_)});
    }
    if (!validDate_(x.date)) throw Error('날짜가 잘못되었습니다.');
    if (x.action==='photo') {
      const row=rows_(sh).find(r=>r[0]===x.date); const rec=row&&record_(row);
      if (!rec || !rec.photos.some(p=>p.id===x.id)) throw Error('해당 날짜에 등록된 사진이 아닙니다.');
      const b=DriveApp.getFileById(x.id).getBlob(); return out_({ok:true,data:'data:image/jpeg;base64,'+Utilities.base64Encode(b.getBytes())});
    }
    if (x.action==='save') return out_(save_(ss,sh,x));
    throw Error('지원하지 않는 요청입니다.');
  } catch(err) { return out_({ok:false,error:String(err.message||err).slice(0,300)}); }
}
function rows_(sh){ return sh.getLastRow()<2?[]:sh.getRange(2,1,sh.getLastRow()-1,6).getDisplayValues(); }
function record_(r){ let photos=[]; try{photos=JSON.parse(r[5]||'[]');}catch(e){} return {date:r[0],text:r[1],created:r[3],updated:r[4],photos:photos}; }
function validDate_(s){ if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false; const d=new Date(s+'T00:00:00Z'); return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===s; }
function plain_(s){ return /^[=+\-@']/.test(s)?"'"+s:s; }
function save_(ss,sh,x){
  if (typeof x.text!=='string'||!x.text.trim()||x.text.length>10000) throw Error('근무내용을 1~10,000자로 입력하세요.');
  if(!Array.isArray(x.keep)||!Array.isArray(x.newPhotos)||x.keep.length+x.newPhotos.length>5) throw Error('사진은 최대 5장입니다.');
  const lock=LockService.getScriptLock(); lock.waitLock(30000);
  const uploaded=[]; let committed=false;
  try{
    const rows=rows_(sh); const index=rows.findIndex(r=>r[0]===x.date); const old=index<0?null:record_(rows[index]);
    if ((old?old.updated:'')!==(x.expected||'')) return {ok:false,conflict:true,error:'다른 기기에서 이미 수정했습니다. 월을 다시 불러온 뒤 수정해 주세요.'};
    let photos=(old?old.photos:[]).filter(p=>x.keep.indexOf(p.id)>=0);
    if(photos.length!==new Set(x.keep).size) throw Error('기존 사진 정보가 잘못되었습니다.');
    const folder=DriveApp.getFolderById(P.getProperty('FOLDER_ID'));
    x.newPhotos.forEach((p,i)=>{
      if(typeof p.data!=='string'||!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p.data)||p.data.length>1800000)throw Error('사진 크기 또는 형식이 잘못되었습니다.');
      const name=x.date+'_'+Utilities.getUuid().slice(0,8)+'.jpg';
      const file=folder.createFile(Utilities.newBlob(Utilities.base64Decode(p.data.split(',')[1]),'image/jpeg',name));
      uploaded.push(file); photos.push({id:file.getId(),name:name,url:file.getUrl()});
    });
    const stamp=Utilities.formatDate(new Date(),'Asia/Seoul','yyyy-MM-dd HH:mm:ss.SSS');
    const rec={date:x.date,text:x.text.trim(),created:old?old.created:stamp,updated:stamp,photos:photos};
    const vals=[rec.date,plain_(rec.text),photos.map(p=>p.url).join('\n'),rec.created,rec.updated,JSON.stringify(photos)];
    const row=index<0?sh.getLastRow()+1:index+2; sh.getRange(row,1,1,6).setNumberFormat('@').setValues([vals]).setWrap(true).setVerticalAlignment('top');
    SpreadsheetApp.flush(); committed=true;
    let warning=''; try{ const h=ss.getSheetByName('수정이력'); h.getRange(h.getLastRow()+1,1,1,6).setNumberFormat('@').setValues([vals]).setWrap(true); SpreadsheetApp.flush(); }catch(e){warning='근무일지는 저장됐지만 수정이력 기록에 실패했습니다.';}
    return {ok:true,record:rec,warning:warning};
  } finally { if(!committed)uploaded.forEach(f=>{try{f.setTrashed(true);}catch(e){}}); lock.releaseLock(); }
}
