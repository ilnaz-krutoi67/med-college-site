const {chromium, firefox, webkit} = require("playwright");
const assert = require("node:assert/strict");
const origin = "http://127.0.0.1:" + (process.env.TEST_PORT || "8003");

async function run(channel,width){
 const browser=await (channel==="firefox"?firefox:channel==="webkit"?webkit:chromium).launch(["chrome","msedge"].includes(channel)?{channel}:{})
 try {
 const p=await browser.newPage({viewport:{width,height:820},reducedMotion:"reduce"})
 p.setDefaultTimeout(10000)
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 let blockedExternal = 0
 p.on('console',e=>{
   if(e.type()!=='error')return
   if(/http:\/\/[a-z]+\.kis\.v2\.scr\.kaspersky-labs\.com\//.test(e.text()) && /Content[ -]Security[ -]Policy/.test(e.text()))blockedExternal++
   else errors.push(e.text().split('?')[0].slice(0,120))
 })
 const check=async path=>{
   const res=await p.goto(origin+path)
   assert.ok([200,304].includes(res.status()),path)
   await p.locator("main h1").first().waitFor({state:"attached"})
   await p.evaluate(async () => {
     await document.fonts.ready
     for(const font of document.fonts) if(font.status==='error')throw Error(font.family)
   })
   assert.doesNotMatch(await p.locator("main h1").first().innerText(),/не найдена|не удалось загрузить/i)
   if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))errors.push(path+" overflow")
 }
 await check('/contacts/')
 assert.match(await p.locator('.feedback').innerText(),/Предпросмотр/)
 await p.locator('.cookie-panel button').first().click()
 await p.locator('[name=name]').fill('Проверка')
 await p.locator('[name=email]').fill('test@example.org')
 await p.locator('[name=topic]').selectOption('study')
 await p.locator('[name=message]').fill('Тест')
 await p.locator('[name=consent]').check()
 const sum=(await p.locator('.captcha label').innerText()).match(/\d+/g).reduce((a,b)=>a+Number(b),0)
 await p.locator('[name=answer]').fill(String(sum))
 await p.locator('.feedback .btn').click()
 await p.getByText('Проверка пройдена.',{exact:false}).waitFor()
 await p.locator('button[lang=tt]').click()
 const pref=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('college-preferences')))
 assert.equal((await pref()).language,undefined)
 await check('/cookies/')
 assert.equal(await p.locator('html').getAttribute('lang'),'tt')
 await p.locator('.legal-links button').click()
 await p.locator('.cookie-panel button').last().click()
 assert.equal((await pref()).language,'tt')
 await p.locator('button[lang=ru]').click()
 for(const path of ['/sveden/teachers/','/partners/','/sitemap/','/students/schedule/','/privacy/','/terms/','/consent/','/news/','/announcements/','/documents/','/admission/','/']){

   await check(path)
 }
 await p.locator('.menu-btn').click()
 assert.equal(await p.locator('.group-grid section').count(),10)
 await p.keyboard.press("Escape")
 await p.locator('.tools .icon-btn').click()
 await p.locator('dialog input').fill('расписание')
 await p.locator('.results a').first().waitFor()
 await p.keyboard.press("Escape")
 await p.locator('.access').click()
 assert.equal(await p.locator('.access').getAttribute('aria-pressed'),'true')
 for(const path of ['/sitemap/','/contacts/','/documents/','/sveden/common/','/']) await check(path)
 if(channel==='chrome')await p.screenshot({path:'output/playwright/accessible.png'})
 console.log(channel, browser.version(), {blockedExternal,errors})
 assert.equal(errors.length,0)
 }finally{await browser.close()}
}
Promise.all([run("chrome",1360),run("msedge",375),run("firefox",1024),run("webkit",390)]).catch(e=>{console.error(e);process.exitCode=1})
