import fs from 'node:fs/promises';
import path from 'node:path';
import { useLoaderData } from 'react-router';
import { AboutPage } from '../components/pages/AboutPage/AboutPage';

export async function loader() {
  const candidates = [
    path.resolve(process.cwd(), 'LICENSES.md'),
    path.resolve(process.cwd(), '../../LICENSES.md'),
  ];
  for (const filePath of candidates) {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return { licensesMarkdown: content };
    } catch {
      // Try next candidate
    }
  }
  return {
    licensesMarkdown:
      'Wicked Ones (CC0 1.0). Based on Blades in the Dark (CC BY 3.0) by John Harper / One Seven Design.',
  };
}

/** Route module for /about. */
export default function AboutRoute() {
  const { licensesMarkdown } = useLoaderData<typeof loader>();
  return <AboutPage licensesMarkdown={licensesMarkdown} />;
}
