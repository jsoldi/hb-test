import 'dotenv/config';
import { Hyperbrowser } from "@hyperbrowser/sdk";
import { chromium, Page } from "playwright";

async function login(page: Page, input: { email: string, password: string }): Promise<string> {
    const timeout = 5 * 60 * 1000;
    const url = 'https://www.fifa.com';

    await page.goto(url, { timeout: 30000 });

    const acceptCookies = await page.waitForSelector('#onetrust-accept-btn-handler', { timeout: 15000 }).catch(() => { });
    console.log(`Starting URL loaded.`);

    if (acceptCookies) {
        await acceptCookies.click();
        await page.waitForTimeout(3000);
        console.log(`Cookies accepted.`);
    }

    const bannerCloseButton = page.locator('div.pop-up_closeIcon__etsqq');

    if (await bannerCloseButton.isVisible()) {
        await bannerCloseButton.click();
        console.log(`Closed pop-up banner.`);
        await page.waitForTimeout(1000);
    }

    const userButtonLocator = page.locator('button[aria-label="My Account"]');
    await userButtonLocator.click();
    console.log(`Clicked My Account button.`);
    await page.waitForTimeout(1000);

    const signInButtonLocator = page.locator('a[label="Sign In"]');
    const href = await signInButtonLocator.getAttribute('href');
    console.log(`Sign In href: ${href}`);
    await page.goto(href!);

    await page.waitForLoadState('load', { timeout: 30000 }).catch(() => { });
    await page.waitForTimeout(2500);
    console.log(`Clicked Sign In button.`);
    await page.waitForTimeout(1500);

    await page.fill('input#email', input.email);
    await page.fill('input#password', input.password);
    console.log(`Filled login form.`);
    await page.waitForTimeout(1500);
    await page.click('button#loginFormSubmitBtn');
    console.log(`Submitted login form.`);
    await page.waitForTimeout(4000);

    const start = Date.now();
    const loginButtonLocator = page.locator('button#loginFormSubmitBtn');
    const errorLocator = page.locator('#error-container .inputErrorMsg');
    console.log(`Waiting for login to complete...`);

    while (await loginButtonLocator.isVisible()) {
        if (Date.now() - start > timeout) {
            throw new Error('Login timeout exceeded');
        }

        if (await errorLocator.isVisible()) {
            const errorText = await errorLocator.textContent();
            return errorText ?? 'Unknown login error';
        }

        await page.waitForTimeout(3000);
    }

    console.log(`Login completed.`);
    await page.waitForLoadState('load', { timeout: 10000 }).catch(() => { });
    await page.waitForTimeout(5000);
    console.log(`Page loaded after login.`);
    return await page.title();
}

async function main() {
    const hbClient = new Hyperbrowser({ apiKey: process.env.HYPERBROWSER_API_KEY! });
    const hbSession = await hbClient.sessions.create({ useStealth: true });

    try {
        const browser = await chromium.connectOverCDP(hbSession.wsEndpoint);
        const context = browser.contexts()[0];
        const page = context.pages()[0];
        const result = await login(page, { 
            email: 'bobtrupkins@gmail.com',
            password: 'jiIoe0_3jwlfwahj'
        });

        console.log('Login result:', result);
    } catch (e) {
        console.error('Error during login:', e);
    } finally {
        await hbClient.sessions.stop(hbSession.id);
    }
}

main();
