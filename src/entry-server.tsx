import { renderToString } from 'react-dom/server';
import App from './App.tsx';

export function render(route = '/'): string {
  return renderToString(<App initialRoute={route} />);
}
