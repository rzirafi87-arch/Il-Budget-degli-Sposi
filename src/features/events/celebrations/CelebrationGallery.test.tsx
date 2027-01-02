import { fireEvent, render, screen } from '@testing-library/react';
import CelebrationGallery from './CelebrationGallery';
import { celebrationImages } from './images';

it('shows the photo of the chosen format first and moves through the others', () => {
  const images = celebrationImages['gender-reveal']!;
  render(<CelebrationGallery type="gender-reveal" scenario="hall" locale="it" />);
  expect(screen.getByRole('img')).toHaveAttribute('alt', images[2].alt.it);
  fireEvent.click(screen.getByRole('button', { name: 'Foto successiva' }));
  expect(screen.getByRole('img')).toHaveAttribute('alt', images[0].alt.it);
  fireEvent.click(screen.getByRole('button', { name: 'Vai alla foto 3' }));
  expect(screen.getByRole('img')).toHaveAttribute('alt', images[1].alt.it);
});
it('renders nothing for events without photos', () => {
  const { container } = render(<CelebrationGallery type={"unknown-event" as never} locale="en" />);
  expect(container).toBeEmptyDOMElement();
});
