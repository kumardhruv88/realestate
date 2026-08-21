import { api } from "../../lib/api";
import { notFound } from "next/navigation";
import PropertyDetailClient from "./PropertyDetailClient";

// Server component — fetch at request time
export default async function PropertyPage({
  params
}: { params: Promise<{ id: string }> }) {
  let property = null;
  const { id } = await params;
  
  try {
    property = await api.properties.getById(id);
  } catch (error) {
    console.error("Failed to fetch property", error);
    notFound();
  }
  
  if (!property) notFound();
  
  return <PropertyDetailClient property={property} />;
}
