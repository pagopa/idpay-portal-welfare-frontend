import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PaginationControls from '../PaginationControls';

const renderPagination = (page: number) => {
  const onPageChange = jest.fn();
  render(
    <PaginationControls
      page={page}
      pageSize={10}
      totalElements={20}
      totalPages={2}
      rowsPerPageLabel="Rows per page"
      onPageChange={onPageChange}
      onPageSizeChange={jest.fn()}
    />
  );
  return onPageChange;
};

test('pagination buttons have accessible names and support Tab, Enter and Space', async () => {
  const user = userEvent.setup();
  const onPageChange = renderPagination(0);
  const previous = screen.getByRole('button', { name: 'components.pagination.previousPage' });
  const next = screen.getByRole('button', { name: 'components.pagination.nextPage' });

  expect(previous).toBeDisabled();
  expect(next).toBeEnabled();
  await act(async () => {
    await user.tab();
  });
  expect(screen.getByRole('combobox')).toHaveFocus();
  await act(async () => {
    await user.tab();
  });
  expect(next).toHaveFocus();
  await act(async () => {
    await user.keyboard('{Enter}');
  });
  expect(onPageChange).toHaveBeenLastCalledWith(1);
  await act(async () => {
    await user.keyboard(' ');
  });
  expect(onPageChange).toHaveBeenCalledTimes(2);
  expect(onPageChange).toHaveBeenLastCalledWith(1);
});

test('the previous button works from the last page and the next button is disabled', async () => {
  const user = userEvent.setup();
  const onPageChange = renderPagination(1);
  const previous = screen.getByRole('button', { name: 'components.pagination.previousPage' });
  const next = screen.getByRole('button', { name: 'components.pagination.nextPage' });

  expect(previous).toBeEnabled();
  expect(next).toBeDisabled();
  fireEvent.click(next);
  expect(onPageChange).not.toHaveBeenCalled();
  await act(async () => {
    await user.tab();
    await user.tab();
  });
  expect(previous).toHaveFocus();
  await act(async () => {
    await user.keyboard('{Enter}');
  });
  expect(onPageChange).toHaveBeenCalledWith(0);
});
