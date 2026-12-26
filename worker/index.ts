export interface Env {
  FAL_API_KEY?: string;
  REPLICATE_API_TOKEN?: string;
}

const jsonHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (url.pathname === '/api/generate' && request.method === 'POST') {
      try {
        const body = (await request.json()) as {
          mode: 'motion_transfer' | 'object_swap';
          sourceVideoUrl: string;
          referenceImages: string[];
          stylePreset?: string;
          prompt?: string;
          maskPrompt?: string;
        };

        if (!env.FAL_API_KEY && !env.REPLICATE_API_TOKEN) {
          return new Response(
            JSON.stringify({
              status: 'simulated',
              jobId: `job_${Date.now()}`,
              message:
                'Worker connected. Add FAL_API_KEY or REPLICATE_API_TOKEN in Cloudflare Secrets to run live renders.',
              received: body,
            }),
            { status: 200, headers: jsonHeaders }
          );
        }

        const falRes = await fetch('https://queue.fal.run/fal-ai/kling-video/v1.6/pro/image-to-video', {
          method: 'POST',
          headers: {
            Authorization: `Key ${env.FAL_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            prompt: body.prompt || body.stylePreset || 'cinematic motion transfer',
            image_url: body.referenceImages?.[0],
          }),
        });

        const data = await falRes.json();
        return new Response(JSON.stringify(data), { status: falRes.status, headers: jsonHeaders });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: (err as Error).message }),
          { status: 500, headers: jsonHeaders }
        );
      }
    }

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ ok: true, service: 'genjutsu-studio-worker' }), {
        headers: jsonHeaders,
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};
