import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--no-sandbox'],...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE}:{})});
const page=await browser.newPage({acceptDownloads:true});
page.on('dialog',d=>d.accept());
page.on('pageerror',error=>console.error('Browser page error:',error.message));
page.on('requestfailed',req=>console.error('Browser request failed:',req.url(),req.failure()?.errorText));
try{
 const root=new URL('/',process.env.TEST_URL??'http://127.0.0.1:4174/app').toString();
 await page.goto(root,{waitUntil:'networkidle'});
 assert.match(await page.title(),/ShareShield Nexus/,'Nexus branding must appear in the document title');
 assert.equal(await page.getByRole('heading',{name:/A real workflow/}).count(),1,'Presentation page must describe the live demonstration');
 await page.getByRole('link',{name:'Launch guided demo'}).click();
 await page.getByRole('region',{name:'Guided demonstration'}).waitFor({state:'visible',timeout:20000});
 assert.equal(await page.getByRole('region',{name:'Guided demonstration'}).count(),1,'Guided demo deep link must open tour');
 assert.equal(await page.getByRole('button',{name:'Load the demo PDF'}).count(),1,'Guided tour must offer a real synthetic sample');
 await page.getByRole('button',{name:'Close demo tour'}).click();
 assert.equal(await page.getByRole('region',{name:'Guided demonstration'}).count(),0,'Tour must close without changing document state');
 assert.equal(await page.locator('.app-header .demo-tour-toggle').getAttribute('aria-expanded'),'false');

 assert.equal(await page.getByRole('button',{name:'Open Priorities',exact:true}).count(),1,'Priority button must be visible on first load');
 assert.equal(await page.getByRole('button',{name:'Open Priorities anywhere'}).count(),1,'Floating priorities control must exist');
 await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));
 await page.getByRole('button',{name:'Open Priorities anywhere'}).click();
 assert.equal(await page.getByRole('dialog',{name:'Sensitive information priorities'}).count(),1,'Floating priority button opens modal when scrolled');
 await page.getByRole('button',{name:'Close priorities'}).click();
 await page.evaluate(()=>window.scrollTo(0,0));

 await page.getByRole('button',{name:'Open Priorities',exact:true}).click();
 const emptyPriorityDialog=page.getByRole('dialog',{name:'Sensitive information priorities'});
 assert.equal(await emptyPriorityDialog.count(),1,'Priority overlay must open without uploading a file');
 for(const tier of ['HIGH','MEDIUM','LOW'])assert.equal(await emptyPriorityDialog.getByRole('region',{name:tier+' priority'}).count(),1);
 await page.getByRole('button',{name:'Close priorities'}).click();

 await page.locator('input[type="file"]').setInputFiles({
   name:'fictional-identity.txt',mimeType:'text/plain',
   buffer:Buffer.from('Name: Sample Person\nEmail: fictional@example.test\nPassword: DummySecret4829\nStudent ID: TEST2026A\n')
 });
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 await page.locator('.finding-card').first().waitFor({timeout:20000});
 assert.equal(await page.getByRole('region',{name:'Pre-export coverage preview'}).count(),1,'Coverage checkpoint must exist after analysis');
 assert.ok((await page.getByRole('region',{name:'Pre-export coverage preview'}).textContent())?.includes('High findings covered'));

 assert.equal(await page.locator('.finding-card input:checked').count(),0,'No OCR candidates must be auto-selected');
 assert.equal(await page.locator('.finding-box').count(),0,'Document should not start covered in masks');
 await page.locator('.findings-panel .priority-trigger').click();
 const dialog=page.getByRole('dialog',{name:'Sensitive information priorities'});
 assert.equal(await dialog.count(),1,'Priority overlay opens on demand');
 await dialog.locator('.priority-dialog-row').filter({hasText:'CREDENTIAL OR SECRET'}).getByRole('button',{name:'View findings'}).click();
 assert.equal(await page.locator('.finding-card').count(),1);
 await page.getByRole('button',{name:'Show all findings'}).click();
 await page.getByRole('button',{name:'Select all',exact:true}).click();
 if(await page.getByRole('button',{name:/Review .* uncertain OCR regions/}).count()){
  await page.getByRole('button',{name:/Review .* uncertain OCR regions/}).click();
  await page.getByRole('button',{name:'Select all',exact:true}).click();
 }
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
 await page.getByRole('button',{name:'REVIEW GUIDE',exact:true}).click();
 assert.ok((await page.getByRole('dialog',{name:'Review Guide'}).textContent()).includes('rule-based'));
 await page.getByRole('button',{name:'medical',exact:true}).click();
 assert.ok((await page.locator('.guide-answer').textContent()).includes('Grade: A+'));
 await page.getByRole('button',{name:'Close Review Guide'}).click();
 await page.setViewportSize({width:390,height:844});
 await page.getByRole('button',{name:'Open Priorities anywhere'}).click();
 assert.equal(await page.getByRole('dialog').count(),1);
 await page.getByRole('button',{name:'Close priorities'}).click();
 await page.setViewportSize({width:1280,height:900});
 await page.getByRole('button',{name:/Clear workspace/}).click();
 await page.locator('input[type="file"]').setInputFiles({name:'context.txt',mimeType:'text/plain',buffer:Buffer.from('PAN: ABCDE1234F\nEmail: optional@example.test\nBlood Group: A+\nGrade: A+\nCGPA: 9.2')});
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 await page.locator('.finding-card').first().waitFor();
 await page.getByRole('button',{name:'Open Priorities',exact:true}).click();
 for(const tier of ['HIGH','MEDIUM','LOW']){
  const rows=page.getByRole('region',{name:tier+' priority'}).locator('.priority-index');
  assert.equal(await rows.first().textContent(),'#1');
 }
 await page.getByRole('button',{name:'Close priorities'}).click();
 await page.getByLabel('Sharing purpose').selectOption('medical');
 assert.ok((await page.locator('.finding-card').filter({has:page.getByRole('heading',{name:'BLOOD GROUP',exact:true})}).textContent()).includes('MEDIUM'));
 await page.locator('.finding-card').filter({hasText:'PAN CANDIDATE'}).locator('input').check();
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor();
 assert.equal((await page.locator('.report-heading h2').textContent()).trim(),'SCOPED CLEAR');
 const optionalBytes=await page.evaluate(async()=>await (await fetch(document.querySelector('.report-heading a').href)).text());
 assert.ok(optionalBytes.includes('optional@example.test')&&optionalBytes.includes('Blood Group: A+'));
 assert.ok(!optionalBytes.includes('ABCDE1234F'));
 await page.getByLabel('Sharing purpose').selectOption('public');
 assert.equal(await page.locator('.report').count(),0,'Context changes invalidate previous clearance');
 await page.getByRole('button',{name:'Redact & verify export'}).click();
 await page.locator('.report').waitFor();
 assert.equal((await page.locator('.report-heading h2').textContent()).trim(),'FLAG','Public health exposure remains mandatory');
 console.log('PASS purpose changes, tier-local ranks, optional disclosure and mandatory health clearance');
 // Exercise the existing synthetic printed PDF, source preview and actual
 // rasterized downloadable PDF. This does not validate handwritten accuracy.
 await page.getByRole('button',{name:/Clear workspace/}).click();
 const {PDFDocument,StandardFonts}=await import('pdf-lib');
 const fixture=await PDFDocument.create(),font=await fixture.embedFont(StandardFonts.Helvetica);
 for(let i=0;i<2;i++){const p=fixture.addPage([595,420]);['FICTIONAL REVIEW SAMPLE '+(i+1),'Email: demo.person@example.test','PAN: ABCDE1234F','Password: DemoSecret_4829','Public note: share the summary.'].forEach((line,j)=>p.drawText(line,{x:48,y:365-j*48,size:16,font}));}
 await page.locator('input[type="file"]').setInputFiles({name:'fictional-two-pages.pdf',mimeType:'application/pdf',buffer:Buffer.from(await fixture.save())});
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
 assert.equal(await page.getByLabel('Preview page').locator('option').count(),2);
 assert.ok(await page.locator('.preview-area img').count()>0,'Original PDF preview must render');
 await page.getByRole('button',{name:'Mark region',exact:true}).click();
 await page.locator('.preview-area').scrollIntoViewIfNeeded();
 const rect=await page.locator('.preview-area').boundingBox();assert.ok(rect);
 await page.mouse.move(rect.x+30,rect.y+30);await page.mouse.down();await page.mouse.move(rect.x+120,rect.y+80,{steps:8});await page.mouse.up();
 await page.getByLabel('Region 1 x',{exact:true}).fill('35');
 await page.getByLabel('Region 1 width',{exact:true}).fill('100');
 assert.equal(await page.getByLabel('Region 1 x',{exact:true}).inputValue(),'35');
 assert.equal(await page.getByLabel('Region 1 width',{exact:true}).inputValue(),'100');
 await page.getByRole('button',{name:'Remove region 1',exact:true}).click();
 assert.equal(await page.locator('.manual-editor').count(),0);
 await page.getByRole('button',{name:'Mark region',exact:true}).click();
 console.log('PASS add, move, resize and delete manual region');
 await page.getByRole('button',{name:/Redact & verify export/}).click();
 await page.locator('.report').waitFor({timeout:90000});
 assert.ok(await page.locator('iframe[title*="Actual exported PDF"]').count()===1,'Actual exported PDF preview required');
 const statusPdf=(await page.locator('.report-heading h2').textContent())?.trim();
 assert.equal(statusPdf,'FLAG','Known unselected High exposures must flag even if OCR fails');
 await page.getByRole('button',{name:'Select all',exact:true}).click();
 await page.getByRole('button',{name:/Redact & verify export/}).click();
 await page.locator('.report').waitFor({timeout:90000});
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
 await writeFile('/tmp/shareshield-browser-redacted.pdf',pdfBytes);
 assert.equal(pdfBytes.subarray(0,5).toString('utf8'),'%PDF-');
 const {getDocument}=await import('pdfjs-dist/legacy/build/pdf.mjs');
 const pdfTask=getDocument({data:new Uint8Array(pdfBytes),useSystemFonts:true});
 const rebuilt=await pdfTask.promise;
 assert.equal(rebuilt.numPages,2);
 const exportedText=(await (await rebuilt.getPage(1)).getTextContent()).items.map(item=>'str' in item?item.str:'').join('');
 assert.equal(exportedText,'','Rasterized exported PDF must not retain searchable source text objects');
 await pdfTask.destroy();
 console.log('PASS browser PDF export blob is independently reopened without searchable text');

 // Release acceptance: synthetic DOCX and both supported image inputs.
 // Block external model downloads to exercise the fail-cautious offline path.
 const traffic=[];
 page.on('request',request=>{
   const url=request.url();
   if(/^https?:/i.test(url))traffic.push({method:request.method(),url,body:request.postData()});
 });
 await page.route('**/*',route=>{
   const url=new URL(route.request().url());
   return url.origin===new URL(root).origin?route.continue():route.abort();
 });
 const exportBytes=async()=>{
   const href=await page.locator('.report-heading a[download]').getAttribute('href');
   assert.ok(href?.startsWith('blob:'),'Exports must use a browser-local blob');
   return Buffer.from(await page.evaluate(async h=>{
     const bytes=new Uint8Array(await (await fetch(h)).arrayBuffer());
     let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
     return btoa(binary);
   },href),'base64');
 };
 await page.getByRole('button',{name:/Clear workspace/}).click();
 const {createTextOnlyDocx,readDocx}=await import('../../src/docx.ts');
 const docxSecret='nexus-word@example.test';
 const docx=createTextOnlyDocx('Email: '+docxSecret+'\nPAN: ABCDE1234F\nPublic note: release evaluation.');
 await page.locator('input[type="file"]').setInputFiles({
   name:'fictional-review.docx',
   mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
   buffer:Buffer.from(docx)
 });
 await page.getByRole('button',{name:/Analyze pending files/}).click();
 await page.locator('.finding-card').first().waitFor({timeout:30000});
 await page.getByRole('button',{name:'Select all',exact:true}).click();
 await page.getByRole('button',{name:/Redact & verify export/}).click();
 await page.locator('.report').waitFor({timeout:30000});
 assert.equal((await page.locator('.report-heading h2').textContent()).trim(),'UNVERIFIED','Text-only Word reconstruction always requires manual review');
 const docxOutput=await readDocx(await exportBytes());
 assert.ok(docxOutput.includes('[REDACTED]')&&docxOutput.includes('Public note: release evaluation.'));
 assert.ok(!docxOutput.includes(docxSecret)&&!docxOutput.includes('ABCDE1234F'),'Actual regenerated Word document must omit approved values');
 console.log('PASS synthetic DOCX export independently reopened; text-only limitation retained');

 // Force the documented unsupported QR path; do not mistake no QR decoder for clearance.
 await page.evaluate(()=>Object.defineProperty(window,'BarcodeDetector',{value:undefined,configurable:true}));
 for(const mimeType of ['image/png','image/jpeg']){
   await page.getByRole('button',{name:/Clear workspace/}).click();
   const base64Image=await page.evaluate(type=>{
     const c=document.createElement('canvas');c.width=1000;c.height=360;
     const ctx=c.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,c.width,c.height);
     ctx.fillStyle='#dc2626';ctx.fillRect(36,36,80,34);
     ctx.fillStyle='#111827';ctx.font='32px Arial';
     ctx.fillText('Email: nexus-image@example.test',40,115);
     ctx.fillText('PAN: ABCDE1234F',40,170);
     ctx.fillText('Public note: fictional evaluation.',40,290);
     return c.toDataURL(type,0.95).split(',')[1];
   },mimeType);
   await page.locator('input[type="file"]').setInputFiles({name:'fictional-review.'+(mimeType==='image/png'?'png':'jpeg'),mimeType,buffer:Buffer.from(base64Image,'base64')});
   await page.getByRole('button',{name:/Analyze pending files/}).click();
   await page.locator('.preview-area img').waitFor({timeout:90000});
   const selectAll=page.getByRole('button',{name:'Select all',exact:true});
   if(await selectAll.count()&&await selectAll.isEnabled())await selectAll.click();
   await page.getByRole('button',{name:'Mark region',exact:true}).click();
   const area=page.locator('.preview-area');await area.scrollIntoViewIfNeeded();
   const bounds=await area.boundingBox();assert.ok(bounds);
   await page.mouse.move(bounds.x+bounds.width*.08,bounds.y+bounds.height*.10);
   await page.mouse.down();
   await page.mouse.move(bounds.x+bounds.width*.75,bounds.y+bounds.height*.55,{steps:10});
   await page.mouse.up();
   await page.getByLabel('Region 1 x',{exact:true}).fill('20');
   await page.getByLabel('Region 1 y',{exact:true}).fill('20');
   await page.getByLabel('Region 1 width',{exact:true}).fill('820');
   await page.getByLabel('Region 1 height',{exact:true}).fill('190');
   await page.getByRole('button',{name:/Redact & verify export/}).click();
   await page.locator('.report').waitFor({timeout:90000});
   const status=(await page.locator('.report-heading h2').textContent()).trim();
   assert.notEqual(status,'SCOPED CLEAR','Unavailable QR decoding must not yield clearance');
   const imageOutput=await exportBytes();
   assert.equal(imageOutput.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Image export must be a newly encoded PNG');
   const pixels=await page.evaluate(async bytes=>{
     const image=await createImageBitmap(new Blob([Uint8Array.from(atob(bytes),c=>c.charCodeAt(0))],{type:'image/png'}));
     const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
     const ctx=c.getContext('2d');ctx.drawImage(image,0,0);image.close();
     const region=ctx.getImageData(30,30,800,170).data;
     let black=0;for(let i=0;i<region.length;i+=4)if(region[i]===0&&region[i+1]===0&&region[i+2]===0&&region[i+3]===255)black++;
     return {width:c.width,height:c.height,black,total:region.length/4,untouched:[...ctx.getImageData(950,330,1,1).data]};
   },imageOutput.toString('base64'));
   assert.equal(pixels.width,1000);assert.equal(pixels.height,360);
   assert.equal(pixels.black,pixels.total,'Every checked pixel inside the manual region must really be replaced in the exported bytes');
   assert.ok(pixels.untouched.slice(0,3).every(v=>v>=245),'Unselected white pixels outside the redaction must remain intact');
   console.log('PASS '+mimeType+' input; actual PNG bytes independently decoded, manual region checked, unsupported QR never cleared');
   await page.getByRole('button',{name:'Mark region',exact:true}).click();
 }
 assert.ok(traffic.length>0,'Network monitor must observe model or application traffic');
 for(const request of traffic){
   assert.ok(['GET','HEAD'].includes(request.method),'Document processing must not send HTTP write requests: '+request.method);
   assert.equal(request.body,null,'Document processing must not send HTTP request bodies');
   assert.ok(!/nexus-(word|image)(%40|@)|ABCDE1234F/i.test(request.url),'Synthetic source identifiers must not appear in HTTP URLs');
 }
 console.log('PASS observed synthetic DOCX/image processing generated no HTTP writes, request bodies or fixture identifiers in URLs');
}finally{await page.close();await browser.close();}
