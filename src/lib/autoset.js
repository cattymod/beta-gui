const waitFor = (fn, timeout = 5000) =>
  new Promise((resolve, reject) => {
    const start = Date.now();

    const observer = new MutationObserver(() => {
      const result = fn();

      if (result) {
        observer.disconnect();
        resolve(result);
      } else if (Date.now() - start > timeout) {
        observer.disconnect();
        reject();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true
    });

    const result = fn();

    if (result) {
      observer.disconnect();
      resolve(result);
    }

    setTimeout(() => {
      observer.disconnect();
      reject();
    }, timeout);
  });

export async function autoset() {
  const edit = await waitFor(() =>
    [...document.querySelectorAll('span')].find(
      e => e.textContent.trim() === 'Edit'
    )
  );

  (edit.closest('button,[role="button"]') || edit).click();

  const advanced = await waitFor(() =>
    [...document.querySelectorAll('li')].find(
      e => e.textContent.trim() === 'Advanced Settings'
    )
  );

  advanced.click();

  const dialog = await waitFor(() =>
    document.querySelector(
      '[role="dialog"][aria-label="Advanced Settings"]'
    )
  );

  const size = [...dialog.querySelectorAll('div')].find(
    e =>
      e.textContent.includes('Custom Stage Size:') &&
      e.querySelectorAll('input[type="number"]').length === 2
  );

  if (!size) throw Error('Stage size inputs not found');

  const inputs = size.querySelectorAll('input[type="number"]');
  const setter = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    'value'
  ).set;

  [640, 360].forEach((v, i) => {
    const input = inputs[i];

    input.focus();
    setter.call(input, String(v));

    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));

    input.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true
      })
    );

    input.dispatchEvent(
      new KeyboardEvent('keyup', {
        key: 'Enter',
        code: 'Enter',
        keyCode: 13,
        which: 13,
        bubbles: true
      })
    );
  });

  const fencing = [...dialog.querySelectorAll('label')].find(
    e => e.textContent.trim() === 'Remove Fencing'
  );

  if (!fencing) throw Error('Remove Fencing not found');

  const checkbox = fencing.querySelector('input[type="checkbox"]');

  if (!checkbox.checked) checkbox.click();

  const overlay = dialog.closest('.ReactModal__Overlay');

  if (!overlay) throw Error('Overlay not found');

  overlay.dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true })
  );

  overlay.dispatchEvent(
    new MouseEvent('mouseup', { bubbles: true })
  );

  overlay.click();
}
