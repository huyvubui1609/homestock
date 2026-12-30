import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { PrivacyPolicyView } from '@/components/legal/privacy-policy-view';
import '@/i18n';

describe('PrivacyPolicyView', () => {
  it('renders the privacy policy and critical sections', () => {
    render(createElement(PrivacyPolicyView));

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Chính sách quyền riêng tư',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Máy ảnh \/ Camera/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Thông báo \/ Web Push/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/xuất dữ liệu ra file CSV/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/xóa tài khoản vĩnh viễn/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/không bán dữ liệu/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'Thông tin liên hệ và phản hồi',
      }),
    ).toBeInTheDocument();
  });

  it('calls the back callback', () => {
    const handleBack = vi.fn();
    render(createElement(PrivacyPolicyView, { onBack: handleBack }));

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }));

    expect(handleBack).toHaveBeenCalledOnce();
  });

  it('provides section navigation', () => {
    render(createElement(PrivacyPolicyView));

    expect(
      screen.getByRole('navigation', {
        name: 'Mục lục chính sách quyền riêng tư',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: '7. Thông tin liên hệ và phản hồi' }),
    ).toHaveAttribute('href', '#contact');
  });
});
