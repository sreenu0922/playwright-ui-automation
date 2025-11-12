import { test } from '@playwright/test';
import { getEnv } from '../utils/env';
import { LoginPage } from '../pages/loginPage';
import { DashboardPage } from '../pages/dashboardPage';
import { DropdownPage } from '../pages/dropdownPage';

const env = getEnv('dev');

test.describe('UI End-to-End Test Flow', () => {
  test('Certificate → Login → Dashboard → Dropdown → Download', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const dashboardPage = new DashboardPage(page);
    const dropdownPage = new DropdownPage(page);

    await loginPage.goto(env.baseUrl);
    await loginPage.handleCertificatePopup();
    await loginPage.login(env.username, env.password);

    await dashboardPage.navigateToSection('link ');
    // await switchToNewTab(page);
    // await loginPage.handleCertificatePopup();
    await dropdownPage.selectDropdownValue('Transation', env.downloadDropdownOption);
    // await dropdownPage.downloadReport();
  });
});
