import { randomBytes } from 'node:crypto';
import { expect, test } from '@playwright/test';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { testMongoUri } from './database.mjs';

test.use({ locale: 'en-US', viewport: { width: 1280, height: 800 } });

test('arranges two windows, finds a minimized window, and reopens a saved layout', async ({
  page,
}) => {
  const username = `layout-${randomBytes(6).toString('hex')}`;
  const email = `${username}@example.test`;
  const password = randomBytes(16).toString('hex');
  const connection = await mongoose
    .createConnection(testMongoUri, { serverSelectionTimeoutMS: 5_000 })
    .asPromise();
  const users = connection.collection('users');

  try {
    await users.insertOne({
      username,
      email,
      passwordHash: await bcrypt.hash(password, 12),
      isActive: true,
      roles: ['user'],
      createdAt: new Date(),
    });
    const login = await page.request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(login.ok()).toBe(true);
    await page.goto('/');

    await page.getByTestId('desktop-icon-calculator').dblclick();
    await page.getByTestId('desktop-icon-notes').dblclick();
    const notes = page.getByTestId('app-window-notes');
    const calculator = page.getByTestId('app-window-calculator');
    const snap = notes.getByRole('button', { name: 'Snap layout' });
    await snap.focus();
    await snap.press('Enter');
    const other = notes.getByLabel('Other window');
    await other.selectOption('calculator');
    await notes.getByRole('button', { name: 'Apply layout' }).press('Enter');

    await expect(notes).toHaveCSS('left', '0px');
    await expect(notes).toHaveCSS('width', '640px');
    await expect(calculator).toHaveCSS('left', '640px');
    await expect(calculator).toHaveCSS('width', '640px');

    await notes.getByRole('button', { name: 'Minimize window' }).click();
    await expect(notes).toBeHidden();
    await page.locator('body').press('Control+Space');
    const search = page.getByRole('combobox');
    await search.fill('Notes');
    await expect(
      page.getByRole('option', { name: 'Notes Minimized window' }),
    ).toBeVisible();
    await search.press('Enter');
    await expect(notes).toBeVisible();
    await expect(notes).toHaveCSS('left', '0px');

    const layouts = page.getByRole('button', { name: 'Window layouts' });
    await layouts.click();
    const dialog = page.getByRole('dialog', { name: 'Window layouts' });
    await dialog.getByLabel('Layout name').fill('Writing');
    await dialog.getByRole('button', { name: 'Save layout' }).click();
    await expect(dialog.getByRole('status')).toHaveText('Layout saved.');

    await page.setViewportSize({ width: 1000, height: 700 });
    await page.reload();
    await expect(notes).toBeHidden();
    await layouts.click();
    await dialog.getByRole('button', { name: 'Restore Writing' }).click();
    await expect(notes).toHaveCSS('width', '500px');
    await expect(notes).toHaveCSS('height', '636px');
    await expect(calculator).toHaveCSS('left', '500px');

    await layouts.click();
    await dialog.getByRole('button', { name: 'Delete Writing' }).click();
    await expect(dialog.getByText('No saved layouts yet.')).toBeVisible();
  } finally {
    try {
      await users.deleteOne({ email });
    } finally {
      await connection.close();
    }
  }
});
