import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const page=await browser.newPage({acceptDownloads:true});
page.on('pageerror',error=>console.error('Browser page error:',error.message));
page.on('requestfailed',req=>console.error('Browser request failed:',req.url(),req.failure()?.errorText));
try{
 await page.goto('http://127.0.0.1:4174/app',{waitUntil:'networkidle'});
 assert.equal(await page.getByRole('button',{name:'Open Priorities'}).count(),1,'Priority button must be visible on first load');
 assert.equal(await page.getByRole('button',{name:'Open Priorities anywhere'}).count(),1,'Floating priorities control must exist');
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.getByRole('button',{name:'Open Priorities anywhere'}).click();
 assert.equal(await page.getByRole('dialog',{name:'Sensitive information priorities'}).count(),1,'Floating priority button opens modal when scrolled');
 await page.getByRole('button',{name:'Close priorities'}).click();
 await page.evaluate(()=>window.scrollTo(0,0));

 await page.getByRole('button',{name:'Open Priorities'}).click();
 const emptyPriorityDialog=page.getByRole('dialog',{name:'Sensitive information priorities'});
 assert.equal(await emptyPriorityDialog.count(),1,'Priority overlay must open without uploading a file');
 assert.equal(await emptyPriorityDialog.locator('.priority-dialog-row').count(),16,'All 16 priority categories must be listed before upload');
 await page.getByRole('button',{name:'Close priorities'}).click();

 await page.locator('input[type="file"]').setInputFiles({
   name:'fictional-identity.txt',mimeType:'text/plain',
   buffer:Buffer.from('Name: Sample Person\nEmail: fictional@example.test\nPassword: DummySecret4829\nStudent ID: TEST2026A\n')
 });
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 await page.locator('.finding-card').first().waitFor({timeout:20000});
 assert.equal(await page.locator('.finding-card input:checked').count(),0,'No OCR candidates must be auto-selected');
 assert.equal(await page.locator('.finding-box').count(),0,'Document should not start covered in masks');
 await page.locator('.findings-panel .priority-trigger').click();
 const dialog=page.getByRole('dialog',{name:'Sensitive information priorities'});
 assert.equal(await dialog.count(),1,'Priority overlay opens on demand');
 assert.equal(await dialog.locator('.priority-dialog-row').count()>=16,true,'All user-defined priorities visible');
 assert.ok((await dialog.textContent()).includes('Aadhaar number'),'Priority #1 must be Aadhaar');
 assert.ok((await dialog.textContent()).includes('PAN number'),'Priority #2 must be PAN');
 await dialog.locator('.priority-dialog-row').nth(2).getByRole('button',{name:'View findings'}).click();
 assert.ok(await page.locator('.priority-filter').textContent().then(s=>s?.includes('#3')),'Priority button filters credentials');
 assert.equal(await page.locator('.finding-card').count(),1,'Priority filtering must not hide selections elsewhere');
 await page.getByRole('button',{name:'Show all findings'}).click();
 await page.getByRole('button',{name:'Select all'}).click();
 assert.equal(await page.locator('.finding-card input:checked').count()>=3,true,'Explicit approval selects candidates');

 const priorities=await page.locator('.finding-card .priority-label').allTextContents();
 assert.ok(priorities.length>=3,'User-defined priority labels must be visible');
 const order=priorities.map(s=>Number(s.match(/#(\d+)/)?.[1]??99));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b),'Findings should appear in numerical priority order');
 assert.ok(order.includes(3)&&order.includes(10)&&order.includes(13),'Credential, student ID, email rankings must remain visible');
 console.log('PASS user-defined numbered PII review priorities');

 assert.ok(await page.locator('.finding-card').count()>=3,'Expected email/password/student-ID candidates');
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor({timeout:20000});
 const status=(await page.locator('.report-heading h2').textContent())?.trim()??'';
 assert.equal(status,'SCOPED CLEAR','Text-only synthetic output should pass configured checks');
 const downloadEvent=page.waitForEvent('download');
 await page.getByRole('link',{name:/Download scoped-checked file/}).click();
 const download=await downloadEvent;
 const file=await download.path();
 assert.ok(file,'Downloaded export must exist');
 const exported=(await readFile(file)).toString('utf8');
 assert.ok(exported.includes('[REDACTED]'),'Redaction placeholders required');
 for(const secret of ['fictional@example.test','DummySecret4829','TEST2026A'])
   assert.ok(!exported.includes(secret),'Downloaded export must not contain '+secret);
 console.log('PASS browser redaction and reopened downloaded-file inspection');
 await page.getByRole('button',{name:'Clear selection'}).click();
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor({timeout:20000});
 const unsafe=(await page.locator('.report-heading h2').textContent())?.trim()??'';
 assert.notEqual(unsafe,'SCOPED CLEAR','Export with zero approved redactions must not be safe');
 console.log('PASS browser zero-selection cannot clear');
 // Exercise the existing synthetic printed PDF, source preview and actual
 // rasterized downloadable PDF. This does not validate handwritten accuracy.
 await page.getByRole('button',{name:/Clear workspace/}).click();
 await page.getByRole('button',{name:/Load synthetic PDF/}).click();
 await page.getByLabel('Printed OCR language').selectOption('eng');
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 const pdfState=await Promise.race([
   page.locator('.finding-card').first().waitFor({timeout:60000}).then(()=> 'findings'),
   page.locator('.document-work [role="alert"]').first().waitFor({timeout:60000}).then(()=> 'error')
 ]).catch(()=> 'timeout');
 if(pdfState!=='findings'){
   const status=await page.locator('.document-item small').allTextContents();
   const errors=await page.locator('.document-work [role="alert"]').allTextContents();
   throw Error('PDF analysis failed: '+JSON.stringify({pdfState,status,errors,processing:await page.locator('.processing').allTextContents()}));
 }
 assert.ok(await page.locator('.preview-area img').count()>0,'Original PDF preview must render');
 await page.getByRole('button',{name:/Redact & verify export/}).click();
 await page.locator('.report').waitFor({timeout:90000});
 assert.ok(await page.locator('iframe[title*="Actual exported PDF"]').count()===1,'Actual exported PDF preview required');
 const statusPdf=(await page.locator('.report-heading h2').textContent())?.trim();
 assert.ok(['FLAG','UNVERIFIED','SCOPED CLEAR'].includes(statusPdf),'Verification state must be explicit');
 const link=page.locator('.report-heading a[download]');
 assert.equal(await link.count(),1,'Exported PDF must have a downloadable link');
 const exportHref=await link.getAttribute('href');
 assert.ok(exportHref?.startsWith('blob:'),'Exported PDF must use a local blob URL');
 // Headless Chromium PDF viewer may suppress download events for blob PDFs.
 // Read the exact same bytes addressed by the download link, independent of
 // the redaction overlay or original PDF source.
 const base64=await page.evaluate(async href=>{
   const blob=await (await fetch(href)).blob();
   return await new Promise((resolve,reject)=>{
     const reader=new FileReader();
     reader.onerror=()=>reject(reader.error);
     reader.onload=()=>resolve(String(reader.result).split(',')[1]);
     reader.readAsDataURL(blob);
   });
 },exportHref);
 const pdfBytes=Buffer.from(base64,'base64');
 assert.equal(pdfBytes.subarray(0,5).toString('utf8'),'%PDF-');
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const pdfTask=getDocument({data:new Uint8Array(pdfBytes),useSystemFonts:true});
 const rebuilt=await pdfTask.promise;
 const exportedText=(await (await rebuilt.getPage(1)).getTextContent()).items.map(item=>'str' in item?item.str:'').join('');
 assert.equal(exportedText,'','Rasterized exported PDF must not retain searchable source text objects');
 await pdfTask.destroy();
 console.log('PASS browser PDF export blob is independently reopened without searchable text');
}finally{await page.close();await browser.close();}
