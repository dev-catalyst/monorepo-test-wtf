import '@testing-library/jest-dom';
import { render } from '@testing-library/react';

import Page from '../src/app/page';

describe('Page', () => {
  it('should render the Home component', () => {
    const { baseElement } = render(<Page />);
    expect(baseElement).toBeInTheDocument();
  });
});
