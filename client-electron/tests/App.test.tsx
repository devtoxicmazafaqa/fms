// @ts-nocheck
import React from 'react';
import { render } from '@testing-library/react';
import TopBar from '../src/renderer/components/TopBar';

test('renders TopBar with Config button', () => {
  const { getByText } = render(<TopBar onConfig={()=>{}} onLogo={()=>{}} />);
  expect(getByText('Config')).toBeDefined();
});
