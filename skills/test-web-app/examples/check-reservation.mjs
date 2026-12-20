import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { chromium } from "playwright"

const html = await readFile(new URL("bookings.html", import.meta.url), "utf8")
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })

try {
  const page = await browser.newPage({ serviceWorkers: "block" })
  const url = "http://bookings.test/"
  await page.route("**/*", route => {
    if (route.request().url() !== url) return route.abort()
    return route.fulfill({ contentType: "text/html", body: html })
  })
  await page.goto(url)

  const desk = name => page.getByRole("listitem").filter({
    has: page.getByText(name, { exact: true })
  })
  const reed = desk("Reed")
  const dune = desk("Dune")
  const statuses = async () => ({
    Reed: await reed.getByRole("status").innerText(),
    Dune: await dune.getByRole("status").innerText()
  })

  assert.deepEqual(await statuses(), { Reed: "Available", Dune: "Available" })
  await reed.getByRole("button", { name: "Reserve", exact: true }).click()
  await reed.getByRole("status").filter({ hasText: /^Reserved$/ }).waitFor({ timeout: 3000 })
  const expected = { Reed: "Reserved", Dune: "Available" }
  assert.deepEqual(await statuses(), expected)
  await page.reload()
  assert.deepEqual(await statuses(), expected, "Only Reed should be reserved after reload")
  console.log("Verified both desks before and after reload.")
} finally {
  await browser.close()
}
