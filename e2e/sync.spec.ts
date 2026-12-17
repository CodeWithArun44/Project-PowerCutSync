import { expect, test, type Page } from '@playwright/test';

function makeSyncCode(): string {
  const suffix = Math.random().toString(36).slice(2, 10);
  return `PowerCutE2ESyncCode_${suffix}_0123456789`;
}

async function pairDevice(page: Page, code: string): Promise<void> {
  await page.getByTestId('pair-btn').click();
  await page.getByTestId('sync-code-input').fill(code);
  await page.getByTestId('apply-code-btn').click();
  await expect(page.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });
}

test.describe('PowerCut Sync E2E', () => {
  test('two clients edit the same note offline, reconnect, and both edits survive', async ({
    browser,
  }) => {
    const syncCode = makeSyncCode();
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await pageA.goto('/');
    await pageB.goto('/');
    await pairDevice(pageA, syncCode);
    await pairDevice(pageB, syncCode);

    // Create shared note on A and verify B receives it
    await pageA.getByTestId('new-note-btn').click();
    await pageA.getByTestId('note-title-input').fill('Shared Offline Note');
    await expect(pageB.getByText('Shared Offline Note')).toBeVisible({ timeout: 10_000 });

    // Power cut both devices
    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();
    await expect(pageA.getByTestId('sync-status')).toHaveText('Offline');
    await expect(pageB.getByTestId('sync-status')).toHaveText('Offline');

    // Edit the same note concurrently on both devices
    const editorA = pageA.locator('.cm-content');
    await editorA.click();
    await pageA.keyboard.type('EditFromDeviceA ');

    const editorB = pageB.locator('.cm-content');
    await editorB.click();
    await pageB.keyboard.type('EditFromDeviceB ');

    // Restore sync on both devices
    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();
    await expect(pageA.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });
    await expect(pageB.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });

    await expect(editorA).toContainText('EditFromDeviceA', { timeout: 10_000 });
    await expect(editorA).toContainText('EditFromDeviceB', { timeout: 10_000 });
    await expect(editorB).toContainText('EditFromDeviceA', { timeout: 10_000 });
    await expect(editorB).toContainText('EditFromDeviceB', { timeout: 10_000 });

    await ctxA.close();
    await ctxB.close();
  });

  test('concurrent to-do add, complete, and reorder converge across two clients', async ({
    browser,
  }) => {
    const syncCode = makeSyncCode();
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await pageA.goto('/');
    await pageB.goto('/');
    await pairDevice(pageA, syncCode);
    await pairDevice(pageB, syncCode);

    await pageA.getByTestId('new-todo-input').fill('Alpha');
    await pageA.getByTestId('add-todo-btn').click();
    await pageA.getByTestId('new-todo-input').fill('Beta');
    await pageA.getByTestId('add-todo-btn').click();

    await expect(pageB.getByTestId('todos-list')).toContainText('Alpha', { timeout: 10_000 });
    await expect(pageB.getByTestId('todos-list')).toContainText('Beta', { timeout: 10_000 });

    // Disconnect both
    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();

    // On A: move Beta up and add Gamma
    await pageA.getByRole('button', { name: 'Move "Beta" up' }).click();
    await pageA.getByTestId('new-todo-input').fill('Gamma');
    await pageA.getByTestId('add-todo-btn').click();

    // On B: complete Alpha and add Delta
    await pageB.getByRole('checkbox', { name: /Mark "Alpha"/ }).check();
    await pageB.getByTestId('new-todo-input').fill('Delta');
    await pageB.getByTestId('add-todo-btn').click();

    // Reconnect both
    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();
    await expect(pageA.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });
    await expect(pageB.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });

    const textsA = await pageA.locator('.todo-text').allInnerTexts();
    const textsB = await pageB.locator('.todo-text').allInnerTexts();
    expect(textsA).toEqual(textsB);
    expect(textsA).toEqual(expect.arrayContaining(['Alpha', 'Beta', 'Gamma', 'Delta']));
    expect(textsA.indexOf('Beta')).toBeLessThan(textsA.indexOf('Alpha'));
    await expect(pageA.getByRole('checkbox', { name: /Mark "Alpha"/ })).toBeChecked();

    await ctxA.close();
    await ctxB.close();
  });

  test('delete on one device while editing on another hides note on both after sync', async ({
    browser,
  }) => {
    const syncCode = makeSyncCode();
    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    await pageA.goto('/');
    await pageB.goto('/');
    await pairDevice(pageA, syncCode);
    await pairDevice(pageB, syncCode);

    await pageA.getByTestId('new-note-btn').click();
    await pageA.getByTestId('note-title-input').fill('Ephemeral Note');
    await expect(pageB.getByText('Ephemeral Note')).toBeVisible({ timeout: 10_000 });

    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();

    // A deletes, B edits
    await pageA.getByTestId('delete-note-btn').click();
    await pageB.locator('.cm-content').click();
    await pageB.keyboard.type('Still editing offline');

    // Reconnect
    await pageA.getByTestId('power-cut-btn').click();
    await pageB.getByTestId('power-cut-btn').click();
    await expect(pageA.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });
    await expect(pageB.getByTestId('sync-status')).toHaveText('Synced', { timeout: 10_000 });

    await expect(pageA.getByText('Ephemeral Note')).toHaveCount(0);
    await expect(pageB.getByText('Ephemeral Note')).toHaveCount(0);

    await ctxA.close();
    await ctxB.close();
  });

  test('offline reload keeps all data and rejects invalid pairing codes', async ({ page }) => {
    await page.goto('/');

    // Invalid pairing code rejected in modal
    await page.getByTestId('pair-btn').click();
    await page.getByTestId('sync-code-input').fill('short-bad-code');
    await page.getByTestId('apply-code-btn').click();
    await expect(page.getByTestId('pairing-error')).toBeVisible();
    await page.keyboard.press('Escape');

    // Power cut offline, create note + todo, reload
    await page.getByTestId('power-cut-btn').click();
    await page.getByTestId('new-note-btn').click();
    await page.getByTestId('note-title-input').fill('Offline Reload Note');
    await page.locator('.cm-content').click();
    await page.keyboard.type('Persisted across reload');
    await page.getByTestId('new-todo-input').fill('Offline Reload Todo');
    await page.getByTestId('add-todo-btn').click();

    // Wait briefly for y-indexeddb flush, then reload
    await page.waitForTimeout(300);
    await page.reload();

    await expect(page.getByText('Offline Reload Note')).toBeVisible({ timeout: 10_000 });
    await expect(page.locator('.cm-content')).toContainText('Persisted across reload');
    await expect(page.getByTestId('todos-list')).toContainText('Offline Reload Todo');
  });
});
