type FalFile = { url?: string };
type FalResponse = { requestId?: string; images?: FalFile[]; video?: FalFile; videos?: FalFile[] };
const endpoints = { textToImage: 'fal-ai/flux-pro/v1.1', textToVideo: 'fal-ai/wan/v2.2-a14b/text-to-video', imageToVideo: 'fal-ai/wan/v2.2-a14b/image-to-video' } as const;
export type GenerationKind = keyof typeof endpoints;
export const generationCost: Record<GenerationKind, number> = { textToImage: 1, textToVideo: 5, imageToVideo: 6 };
export async function runFalGeneration(kind: GenerationKind, prompt: string, inputImageUrl?: string) {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error('FAL_KEY is not configured');
  const input = kind === 'imageToVideo' ? { prompt, image_url: inputImageUrl } : { prompt };
  const res = await fetch(`https://queue.fal.run/${endpoints[kind]}`, { method: 'POST', headers: { Authorization: `Key ${key}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ input }) });
  if (!res.ok) throw new Error(await res.text());
  const queued = await res.json() as { request_id?: string; requestId?: string; status_url?: string; response_url?: string };
  const requestId = queued.request_id ?? queued.requestId;
  let data: FalResponse | undefined;
  for (let i = 0; i < 90; i++) {
    await new Promise(r => setTimeout(r, 2000));
    const statusUrl = queued.status_url ?? `https://queue.fal.run/${endpoints[kind]}/requests/${requestId}/status`;
    const status = await fetch(statusUrl, { headers: { Authorization: `Key ${key}` } });
    const body = await status.json() as { status?: string; response_url?: string };
    if (body.status === 'COMPLETED') {
      const responseUrl = body.response_url ?? queued.response_url ?? `https://queue.fal.run/${endpoints[kind]}/requests/${requestId}`;
      const out = await fetch(responseUrl, { headers: { Authorization: `Key ${key}` } });
      data = await out.json() as FalResponse;
      break;
    }
    if (body.status === 'FAILED') throw new Error('Provider generation failed');
  }
  const url = data?.images?.[0]?.url ?? data?.video?.url ?? data?.videos?.[0]?.url;
  if (!url) throw new Error('Provider returned no downloadable asset');
  return { url, requestId };
}
