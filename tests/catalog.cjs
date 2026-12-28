const { chromium } = require("playwright")
const assert = require("node:assert/strict")
const origin = "http://127.0.0.1:8003"

async function checkCatalog() {
  const browser = await chromium.launch({channel: "chrome"})
  try {
    const context = await browser.newContext({viewport:{width:360,height:800},reducedMotion:"reduce"})
    const map = await context.newPage()
    await map.goto(origin + "/sitemap/")
    await map.locator(".cookie-panel button").first().click()
    await map.locator(".site-map").waitFor()
    const paths = new Set(await map.locator(".site-map a[href^='/']").evaluateAll(nodes=>nodes.map(a=>a.pathname)))
    paths.add("/sitemap/")
    const queue = [...paths]
    const missing = new Set()
    const failures = []
    await Promise.all([0,1,2].map(async index=>{
      const page = await context.newPage()
      page.on("pageerror",error=>failures.push([page.url(),error.message]))
      while(queue.length) {
        const path = queue.shift()
        try {
          const response = await page.goto(origin+path)
          assert.ok([200,304].includes(response.status()))
          await page.locator("main h1").first().waitFor({state:"attached",timeout:6000})
          if(index%2) await page.locator("button[lang=tt]").click()
          await page.evaluate(()=>document.fonts.ready)
          assert.doesNotMatch(await page.locator("main h1").first().innerText(),/не найдена|не удалось загрузить|табылмады|йөкләп булмады/i)
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),"overflow")
          for(const link of await page.locator("a[href^='/']").evaluateAll(nodes=>nodes.map(a=>a.pathname))) {
            if(!paths.has(link) && !/^\/(media|attachments|documents\/\d+)\//.test(link)) missing.add(link)
          }
        } catch(error) {failures.push([path,error.message.slice(0,120)])}
      }
    }))
    console.log({pages:paths.size,missing:[...missing],failures})
    assert.ok(paths.size>=94 && !missing.size && !failures.length)
  } finally {await browser.close()}
}
checkCatalog().catch(error=>{console.error(error);process.exitCode=1})
