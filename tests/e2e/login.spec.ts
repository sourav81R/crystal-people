import { expect, test } from "@playwright/test";
test("login page presents a labeled email and password form",async({page})=>{
  await page.goto("/login");
  await expect(page.getByRole("heading",{name:"Sign in to Crystal People"})).toBeVisible();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});
