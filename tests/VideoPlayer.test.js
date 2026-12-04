import { fireEvent, render, screen } from '@testing-library/react';
import { I18nProvider } from '@/context/I18nContext';
import VideoPlayer from '@/pages/apps/videoplayer';

jest.mock('@/context/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

jest.mock('@/context/ThemeContext', () => ({
  useTheme: () => ({ theme: { app: {} } }),
}));

const createObjectURL = jest.fn();
const revokeObjectURL = jest.fn();
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

beforeAll(() => {
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
});

afterAll(() => {
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

beforeEach(() => {
  jest.clearAllMocks();
  createObjectURL.mockImplementation((file) => `blob:${file.name}`);
});

function player(isMinimized = false) {
  return (
    <I18nProvider>
      <VideoPlayer isMinimized={isMinimized} />
    </I18nProvider>
  );
}

function chooseFile(name) {
  const file = new File(['video'], name, { type: 'video/webm' });
  fireEvent.change(screen.getByLabelText('Open video'), {
    target: { files: [file] },
  });
  return file;
}

it('opens a device file with native video controls and releases each object URL', () => {
  const { unmount } = render(player());

  const file = chooseFile('first.webm');
  expect(createObjectURL).toHaveBeenCalledWith(file);
  const video = screen.getByLabelText('Video Player');
  expect(video).toHaveAttribute('src', 'blob:first.webm');
  expect(video).toHaveAttribute('controls');
  expect(screen.getByText('first.webm')).toBeVisible();

  chooseFile('second.webm');
  expect(screen.getByLabelText('Video Player')).toHaveAttribute(
    'src',
    'blob:second.webm',
  );
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:first.webm');
  unmount();
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:second.webm');
});

it('pauses the same video when minimized and keeps it selected on restore', () => {
  const { rerender } = render(player());
  chooseFile('clip.webm');
  const video = screen.getByLabelText('Video Player');
  const pause = jest.spyOn(video, 'pause').mockImplementation(() => {});

  rerender(player(true));
  expect(pause).toHaveBeenCalledTimes(1);
  rerender(player());
  expect(screen.getByLabelText('Video Player')).toBe(video);
  expect(revokeObjectURL).not.toHaveBeenCalled();
});

it('reports a playback error and lets the user choose a different video', () => {
  render(player());
  chooseFile('broken.webm');
  fireEvent.error(screen.getByLabelText('Video Player'));

  expect(screen.getByRole('alert')).toHaveTextContent('could not be played');
  expect(screen.queryByLabelText('Video Player')).not.toBeInTheDocument();
  expect(revokeObjectURL).toHaveBeenCalledWith('blob:broken.webm');

  chooseFile('clip.webm');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByLabelText('Video Player')).toHaveAttribute(
    'src',
    'blob:clip.webm',
  );
});
