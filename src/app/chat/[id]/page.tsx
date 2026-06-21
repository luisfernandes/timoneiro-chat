import { notFound } from "next/navigation";
import { getBrandProfile } from "@/lib/store";
import ChatClient from "./ChatClient";

export const runtime = "nodejs";
// Profiles are generated on demand; never statically pre-render.
export const dynamic = "force-dynamic";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const brand = await getBrandProfile(id);
  if (!brand) notFound();

  return <ChatClient brand={brand} />;
}
