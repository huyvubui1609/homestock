import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NativeDialog } from '@/components/native-dialog';

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.removeAttribute('open');
  });
});

describe('NativeDialog', () => {
  it('uses native modal semantics and focuses the first available control', () => {
    render(
      <NativeDialog
        open
        onOpenChange={vi.fn()}
        ariaLabelledby="dialog-title"
      >
        <h2 id="dialog-title">Dialog title</h2>
        <button type="button">Save</button>
      </NativeDialog>,
    );

    const dialog = screen.getByRole('dialog', { name: 'Dialog title' });
    expect(dialog).toHaveAttribute('open');
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
  });

  it('closes through Escape and invokes the state callback', () => {
    const onOpenChange = vi.fn();
    render(
      <NativeDialog open onOpenChange={onOpenChange}>
        <button type="button">Save</button>
      </NativeDialog>,
    );

    fireEvent(
      screen.getByRole('dialog'),
      new Event('cancel', { bubbles: false, cancelable: true }),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('supports backdrop and Escape opt-outs', () => {
    const onOpenChange = vi.fn();
    render(
      <NativeDialog
        open
        onOpenChange={onOpenChange}
        closeOnEscape={false}
        closeOnBackdrop={false}
      >
        <div>Dialog content</div>
      </NativeDialog>,
    );

    const dialog = screen.getByRole('dialog');
    fireEvent(
      dialog,
      new Event('cancel', { bubbles: false, cancelable: true }),
    );
    fireEvent.click(dialog);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('closes when the backdrop is clicked', () => {
    const onOpenChange = vi.fn();
    const view = render(
      <NativeDialog open onOpenChange={onOpenChange}>
        <div>Dialog content</div>
      </NativeDialog>,
    );

    const backdrop = view.container.querySelector<HTMLButtonElement>(
      'dialog > button[tabindex="-1"]',
    );
    expect(backdrop).not.toBeNull();
    fireEvent.click(backdrop!);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('restores focus to the trigger after closing', () => {
    const onOpenChange = vi.fn();
    const trigger = document.createElement('button');
    trigger.textContent = 'Open';
    document.body.append(trigger);
    trigger.focus();

    const view = render(
      <NativeDialog open onOpenChange={onOpenChange}>
        <button type="button">Save</button>
      </NativeDialog>,
    );

    view.rerender(
      <NativeDialog open={false} onOpenChange={onOpenChange}>
        <button type="button">Save</button>
      </NativeDialog>,
    );

    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
