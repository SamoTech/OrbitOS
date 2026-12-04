import {
  fitWindow,
  readWindowLayouts,
  saveWindowBounds,
  writeWindowLayouts,
} from '@/lib/windowLayouts';
import windowsProvider from '@/system/launcher/providers/windows';

afterEach(() => localStorage.clear());

test('restores a saved placement within a smaller viewport', () => {
  const placement = saveWindowBounds(
    { position: { x: 640, y: 0 }, size: { width: 640, height: 736 } },
    { width: 1280, height: 736 },
  );
  expect(fitWindow(placement, { width: 1000, height: 636 })).toEqual({
    position: { x: 500, y: 0 },
    size: { width: 500, height: 636 },
  });
  expect(fitWindow(placement, { width: 100, height: 80 })).toEqual({
    position: { x: 0, y: 0 },
    size: { width: 100, height: 80 },
  });
});

test('reads layouts for the current browser account and ignores invalid bounds', () => {
  const valid = { id: 'notes', bounds: { x: 0, y: 0, width: 0.5, height: 1 } };
  expect(
    writeWindowLayouts('alice', [
      {
        name: 'Writing',
        windows: [
          valid,
          { id: 'bad', bounds: { x: 0, y: 0, width: -1, height: 1 } },
        ],
      },
    ]),
  ).toBe(true);
  expect(readWindowLayouts('alice')).toEqual([
    { name: 'Writing', windows: [valid] },
  ]);
  expect(readWindowLayouts('bob')).toEqual([]);
});

test('launcher restores an existing minimized window and ignores stale results', () => {
  const app = { id: 'notes', name: 'Notes', isMinimized: true };
  const dispatch = jest.fn();
  const [item] = windowsProvider.search('Notes', { openApps: [app] });
  expect(item.subtitle).toBe('launcher.kinds.minimizedWindow');
  item.run({ dispatch, openApps: [] });
  expect(dispatch).not.toHaveBeenCalled();
  item.run({ dispatch, openApps: [app] });
  expect(dispatch).toHaveBeenCalledWith({
    type: 'RESTORE_APP',
    payload: { appId: 'notes' },
  });
  expect(windowsProvider.restore({ id: 'notes' }, { openApps: [] })).toBeNull();
});
