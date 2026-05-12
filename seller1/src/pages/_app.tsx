
import { useRouter } from 'next/router';
import { MemoryRouter } from 'react-router-dom';

import App from '../App';

export default function NextApp() {
  const router = useRouter();

  return (
    <MemoryRouter initialEntries={[router.asPath || '/']}>
      <App />
    </MemoryRouter>
  );
}
