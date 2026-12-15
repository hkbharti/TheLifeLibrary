import type { MetadataRoute } from 'next';
import { getProjectsForViewer } from '../lib/projects';
import { getNotesForViewer } from '../lib/vault';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.HUB_WEB_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${baseUrl}/projects`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${baseUrl}/vault`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${baseUrl}/books`, lastModified: now, changeFrequency: 'weekly', priority: 0.75 },
    { url: `${baseUrl}/habits`, lastModified: now, changeFrequency: 'daily', priority: 0.75 },
    { url: `${baseUrl}/resume`, lastModified: now, changeFrequency: 'monthly', priority: 0.9 },
    { url: `${baseUrl}/search`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
  ];

  const [projectResult, notes] = await Promise.all([
    getProjectsForViewer(false).catch(() => ({ projects: [], fromDatabase: false })),
    getNotesForViewer(false).catch(() => null),
  ]);

  const projectRoutes: MetadataRoute.Sitemap = projectResult.projects.map((p) => ({
    url: `${baseUrl}/projects/${p.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  const noteRoutes: MetadataRoute.Sitemap = (notes ?? []).map((n) => ({
    url: `${baseUrl}/vault/${n.slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  return [...staticRoutes, ...projectRoutes, ...noteRoutes];
}
