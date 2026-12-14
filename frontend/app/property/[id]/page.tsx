import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPropertyById, mockProperties } from '../../lib/mockData';
import PropertyDetailClient from './PropertyDetailClient';

export function generateStaticParams() {
  return mockProperties.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const p = getPropertyById(id);
  return p ? { title: `${p.title} · ${p.location} — Elena`, description: p.description } : {};
}

export default async function PropertyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const property = getPropertyById(id);
  if (!property) notFound();
  const idx = mockProperties.findIndex((p) => p.id === id);
  const next = mockProperties[(idx + 1) % mockProperties.length];
  return <PropertyDetailClient property={property} next={{ id: next.id, title: next.title }} />;
}
