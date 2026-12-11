import { useLiveQuery } from 'dexie-react-hooks';
import { getSetting } from './db.js';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';

export default function App() {
  const onboarded = useLiveQuery(() => getSetting('onboarded'), [], 'loading');

  if (onboarded === 'loading') return null;
  if (!onboarded) return <Onboarding />;
  return <Home />;
}
