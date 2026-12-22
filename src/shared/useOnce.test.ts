import { createOnce } from './useOnce';

const succeed = () => Promise.resolve();
const fail = () => Promise.reject(new Error('disque plein'));

test('double tap : le second appel est ignoré, même avant la fin du premier', async () => {
  const action = jest.fn(succeed);
  const once = createOnce(jest.fn());
  await Promise.all([once(action, jest.fn()), once(action, jest.fn())]);
  expect(action).toHaveBeenCalledTimes(1);
});
test('après un échec, on peut réessayer', async () => {
  const onBusy = jest.fn();
  const onFailure = jest.fn();
  const retry = jest.fn(succeed);
  const once = createOnce(onBusy);
  await once(fail, onFailure);
  expect(onFailure).toHaveBeenCalledTimes(1);
  expect(onBusy.mock.calls).toEqual([[true], [false]]);
  await once(retry, onFailure);
  expect(retry).toHaveBeenCalledTimes(1);
  expect(onFailure).toHaveBeenCalledTimes(1);
});
test('après une réussite, reste verrouillé pendant que l’écran se ferme', async () => {
  const onBusy = jest.fn();
  const again = jest.fn(succeed);
  const once = createOnce(onBusy);
  await once(succeed, jest.fn());
  await once(again, jest.fn());
  expect(again).not.toHaveBeenCalled();
  expect(onBusy.mock.calls).toEqual([[true]]);
});
test('l’échec est transmis, pour en afficher le message', async () => {
  const onFailure = jest.fn();
  await createOnce(jest.fn())(fail, onFailure);
  expect(onFailure).toHaveBeenCalledWith(new Error('disque plein'));
});
test('écran qui reste ouvert : double tap ignoré, puis verrou levé après la réussite', async () => {
  const onBusy = jest.fn();
  const action = jest.fn(succeed);
  const once = createOnce(onBusy, true);
  await Promise.all([once(action, jest.fn()), once(action, jest.fn())]);
  expect(action).toHaveBeenCalledTimes(1);
  expect(onBusy.mock.calls).toEqual([[true], [false]]);
  await once(action, jest.fn());
  expect(action).toHaveBeenCalledTimes(2);
});
