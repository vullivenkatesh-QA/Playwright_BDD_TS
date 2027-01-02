# Feature files use Gherkin to describe behavior in readable Given/When/Then steps.
Feature: Login functionality

  @smoke
  Scenario: Successful login with valid credentials
    Given I am on the login page
    When I enter valid username and password
    And I submit the login form
    Then I should be successfully logged in

  @regression
  Scenario: Login with invalid credentials
    Given I am on the login page
    When I enter invalid username and password
    And I click the login button
    Then I should see a login error message
