import { Given, Then, When } from '@cucumber/cucumber';
import { runtimeConfig } from '../config/config';
import { CustomWorld } from '../hooks/hooks';

// Step definitions bind Gherkin language to reusable page-object actions.
Given('I am on the login page', async function (this: CustomWorld) {
  await this.getLoginPage().navigateToLoginPage();
});

When('I enter valid username and password', async function (this: CustomWorld) {
  const loginPage = this.getLoginPage();
  await loginPage.enterUsername(runtimeConfig.username);
  await loginPage.enterPassword(runtimeConfig.password);
});

When('I enter invalid username and password', async function (this: CustomWorld) {
  const loginPage = this.getLoginPage();
  await loginPage.enterUsername('invalid_user');
  await loginPage.enterPassword('incorrect_password');
});

When('I click the login button', async function (this: CustomWorld) {
  await this.getLoginPage().clickLogin();
});

When('I submit the login form', async function (this: CustomWorld) {
  await this.getLoginPage().clickLogin();
});

Then('I should be successfully logged in', async function (this: CustomWorld) {
  await this.getLoginPage().verifySuccessfulLogin();
});

Then('I should see a login error message', async function (this: CustomWorld) {
  await this.getLoginPage().verifyLoginError();
});
