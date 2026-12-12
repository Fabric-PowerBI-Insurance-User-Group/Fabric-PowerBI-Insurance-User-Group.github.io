import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';
import { dataset, employerName } from './benefits/model';

describe('Mission Control synthetic preview', () => {
  it('displays workbook-derived totals and labels the preview', () => {
    render(<App />);
    expect(screen.getByText('Synthetic demo data')).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('owner-only authorization are not connected');
    expect(within(screen.getByRole('button', { name: /Unique employees/ })).getByText('58')).toBeVisible();
    expect(within(screen.getByRole('button', { name: /Election records/ })).getByText('290')).toBeVisible();
  });

  it('preserves a multidimensional filter through record and signal navigation', () => {
    render(<App />);
    const employer = dataset.employers[0];
    fireEvent.click(screen.getByText('Employer', { selector: 'span' }));
    fireEvent.click(screen.getByRole('checkbox', { name: employerName(employer.id) }));
    const expected = dataset.elections.filter((election) => election.employerId === employer.id).length;
    expect(within(screen.getByRole('button', { name: /Election records/ })).getByText(String(expected))).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Election Records' }));
    expect(screen.getByRole('heading', { name: `Election Records (${expected})` })).toBeVisible();
    expect(screen.getByRole('button', { name: `Remove Employer: ${employerName(employer.id)}` })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Signal Center' }));
    expect(screen.getByRole('heading', { name: 'Signal Center' })).toBeVisible();
    expect(screen.getByRole('button', { name: `Remove Employer: ${employerName(employer.id)}` })).toBeVisible();
    fireEvent.click(screen.getAllByRole('button', { name: /View election for/ })[0]);
    expect(screen.getByRole('region', { name: 'Selected election details' })).toBeVisible();
  });

  it('changes grouping without changing the population and drills into a status', () => {
    render(<App />);
    fireEvent.change(screen.getByLabelText('View as'), { target: { value: 'Employer' } });
    expect(within(screen.getByRole('button', { name: /Election records/ })).getByText('290')).toBeVisible();
    fireEvent.click(within(screen.getByRole('region', { name: 'Election summary' })).getByRole('button', { name: /Confirmed/ }));
    expect(screen.getByText('Drill-down: Confirmed')).toBeVisible();
    expect(screen.getByRole('heading', { name: /Election Records \(/ })).toBeVisible();
  });

  it('lets users select elections with no carrier without treating waivers as confirmed', () => {
    render(<App />);
    fireEvent.click(screen.getByText('Insurance Carrier', { selector: 'span' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'No carrier' }));
    const count = dataset.elections.filter((election) => !election.carrier).length;
    expect(within(screen.getByRole('button', { name: /Election records/ })).getByText(String(count))).toBeVisible();
    expect(within(screen.getByRole('region', { name: 'Election summary' })).getByRole('button', { name: /Confirmed/ })).toHaveTextContent('0');
    expect(screen.getByRole('button', { name: 'Remove Carrier: No carrier' })).toBeVisible();
  });
});
