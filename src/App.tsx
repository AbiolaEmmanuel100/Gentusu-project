import React, { useState } from 'react';
import {
  Film,
  Layers,
  Upload,
  Sparkles,
  Play,
  Code2,
  CheckCircle2,
  Clock,
  Trash2,
  Wand2,
} from 'lucide-react';

type Mode = 'motion_transfer' | 'object_swap';

interface MotionClip {
  id: string;
  title: string;
  duration: string;
  tag: string;
  url: string;
}

interface StylePreset {
  id: string;
  name: string;
  badge: string;
  gradient: string;
}

interface GenerationJob {
  id: string;
  mode: Mode;
  style: string;
  status: 'queued' | 'extracting_motion' | 'rendering' | 'completed';
  createdAt: string;
  payload: Record<string, unknown>;
}

const MOTION_LIBRARY: MotionClip[] = [
  { id: 'm1', title: 'Whip Pan Street Walk', duration: '6s', tag: 'Camera', url: 'preset://whip-pan-walk.mp4' },
  { id: 'm2', title: 'Neon Dance Loop', duration: '8s', tag: 'Pose', url: 'preset://neon-dance.mp4' },
  { id: 'm3', title: 'Push-In Product Reveal', duration: '5s', tag: 'Dolly', url: 'preset://product-reveal.mp4' },
];

const STYLE_PRESETS: StylePreset[] = [
  { id: 'cel', name: 'Hand-Painted Cel', badge: '2D', gradient: 'from-amber-500/30 to-rose-500/30' },
  { id: 'clay', name: 'Stop-Motion Clay', badge: 'Tactile', gradient: 'from-emerald-500/30 to-teal-500/30' },
  { id: 'retro3d', name: 'Retro 3D Toy', badge: 'CG', gradient: 'from-indigo-500/30 to-cyan-500/30' },
  { id: 'noir', name: '35mm Film Noir', badge: 'Cinema', gradient: 'from-zinc-500/30 to-neutral-800/60' },
];

export default function App() {
  const [mode, setMode] = useState<Mode>('motion_transfer');
  const [sourceVideoUrl, setSourceVideoUrl] = useState<string>(MOTION_LIBRARY[0].url);
  const [refImages, setRefImages] = useState<string[]>([
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&q=80',
  ]);
  const [selectedStyle, setSelectedStyle] = useState<string>(STYLE_PRESETS[0].id);
  const [prompt, setPrompt] = useState<string>('Keep exact timing, crisp rim lighting, clean motion edges.');
  const [maskPrompt, setMaskPrompt] = useState<string>('Replace the jacket and sunglasses');
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [showPayloadModal, setShowPayloadModal] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const buildPayload = () => ({
    mode,
    sourceVideoUrl,
    referenceImages: refImages,
    stylePreset: selectedStyle,
    prompt,
    ...(mode === 'object_swap' ? { maskPrompt } : {}),
  });

  const handleAddRefSlot = () => {
    if (refImages.length >= 4) return;
    const sampleUrls = [
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&q=80',
      'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&q=80',
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=300&q=80',
    ];
    const nextUrl = sampleUrls[refImages.length % sampleUrls.length];
    setRefImages((prev) => [...prev, nextUrl]);
  };

  const handleRemoveRef = (index: number) => {
    setRefImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleVideoFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSourceVideoUrl(URL.createObjectURL(file));
  };

  const handleGenerate = async () => {
    const payload = buildPayload();
    setIsSubmitting(true);
    setApiNotice(null);

    const jobId = `job_${Date.now().toString().slice(-6)}`;
    const newJob: GenerationJob = {
      id: jobId,
      mode,
      style: selectedStyle,
      status: 'queued',
      createdAt: new Date().toLocaleTimeString(),
      payload,
    };
    setJobs((prev) => [newJob, ...prev]);

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data?.message) {
        setApiNotice(data.message);
      }
    } catch {
      setApiNotice('Running in local UI preview mode (Worker endpoint not attached yet).');
    }

    setTimeout(() => {
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'extracting_motion' } : j)));
    }, 900);
    setTimeout(() => {
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'rendering' } : j)));
    }, 2000);
    setTimeout(() => {
      setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, status: 'completed' } : j)));
      setIsSubmitting(false);
    }, 3400);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-semibold tracking-tight text-sm sm:text-base">Genjutsu Studio</h1>
              <p className="text-xs text-zinc-400">Cloudflare Workers + React Starter</p>
            </div>
          </div>

          <button
            onClick={() => setShowPayloadModal(true)}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-medium transition"
          >
            <Code2 className="w-4 h-4 text-violet-400" />
            Inspect JSON Payload
          </button>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-wider text-zinc-400 font-medium">Pipeline Mode</span>
              <span className="text-xs text-violet-400">Lite MVP</span>
            </div>
            <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-1 rounded-xl border border-zinc-800/80">
              <button
                onClick={() => setMode('motion_transfer')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition ${
                  mode === 'motion_transfer'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Film className="w-4 h-4" />
                Motion Transfer
              </button>
              <button
                onClick={() => setMode('object_swap')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition ${
                  mode === 'object_swap'
                    ? 'bg-fuchsia-600 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Layers className="w-4 h-4" />
                Object Swap
              </button>
            </div>
          </div>

          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">1. Source Video / Motion Library</h2>
              <label className="cursor-pointer inline-flex items-center gap-1.5 text-xs text-violet-400 hover:text-violet-300">
                <Upload className="w-3.5 h-3.5" />
                Upload MP4
                <input type="file" accept="video/*" onChange={handleVideoFile} className="hidden" />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {MOTION_LIBRARY.map((clip) => {
                const active = sourceVideoUrl === clip.url;
                return (
                  <button
                    key={clip.id}
                    onClick={() => setSourceVideoUrl(clip.url)}
                    className={`text-left p-3 rounded-xl border transition ${
                      active
                        ? 'border-violet-500 bg-violet-500/10'
                        : 'border-zinc-800 bg-zinc-950/70 hover:border-zinc-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
                      <span>{clip.tag}</span>
                      <span>{clip.duration}</span>
                    </div>
                    <div className="text-xs font-medium text-zinc-100 truncate">{clip.title}</div>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-zinc-500 truncate">Active source: {sourceVideoUrl}</p>
          </div>

          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">2. Reference Images (Max 4)</h2>
              {refImages.length < 4 && (
                <button
                  onClick={handleAddRefSlot}
                  className="text-xs px-2.5 py-1 rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-200"
                >
                  + Add Sample Ref
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {refImages.map((img, idx) => (
                <div key={idx} className="relative group rounded-xl overflow-hidden border border-zinc-800 aspect-square bg-zinc-950">
                  <img src={img} alt={`Reference ${idx + 1}`} className="w-full h-full object-cover" />
                  <button
                    onClick={() => handleRemoveRef(idx)}
                    aria-label="Remove reference"
                    className="absolute top-1.5 right-1.5 p-1 rounded-md bg-zinc-950/80 text-zinc-300 opacity-0 group-hover:opacity-100 transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">3. Style Preset</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {STYLE_PRESETS.map((preset) => {
                const active = selectedStyle === preset.id;
                return (
                  <button
                    key={preset.id}
                    onClick={() => setSelectedStyle(preset.id)}
                    className={`p-3 rounded-xl border text-left bg-gradient-to-br ${preset.gradient} transition ${
                      active ? 'border-white ring-1 ring-white/40' : 'border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-zinc-950/70 text-zinc-200">
                      {preset.badge}
                    </span>
                    <div className="text-xs font-semibold mt-2 text-white">{preset.name}</div>
                  </button>
                );
              })}
            </div>

            {mode === 'object_swap' && (
              <div className="pt-2">
                <label className="block text-xs text-zinc-400 mb-1.5">Object Swap Mask Target</label>
                <input
                  value={maskPrompt}
                  onChange={(e) => setMaskPrompt(e.target.value)}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-fuchsia-500"
                  placeholder="e.g. Replace the backpack with a glowing cube"
                />
              </div>
            )}

            <div className="pt-2">
              <label className="block text-xs text-zinc-400 mb-1.5">Optional Override Prompt</label>
              <textarea
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            onClick={handleGenerate}
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2 transition shadow-lg shadow-violet-950/40"
          >
            <Wand2 className="w-4 h-4" />
            {isSubmitting ? 'Dispatching to /api/generate...' : 'Generate Shot'}
          </button>

          {apiNotice && (
            <div className="text-xs text-zinc-300 bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2.5">
              {apiNotice}
            </div>
          )}
        </section>

        <section className="lg:col-span-5">
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-4 space-y-4 h-full">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Generation Queue</h2>
              <span className="text-xs text-zinc-400">{jobs.length} runs</span>
            </div>

            {jobs.length === 0 ? (
              <div className="border border-dashed border-zinc-800 rounded-xl p-8 text-center text-zinc-500 text-sm space-y-2">
                <Play className="w-6 h-6 mx-auto text-zinc-600" />
                <p>No renders yet. Configure a shot and click Generate Shot.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {jobs.map((job) => (
                  <div key={job.id} className="rounded-xl bg-zinc-950 border border-zinc-800 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-zinc-300">{job.id}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                        {job.status === 'completed' ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                        )}
                        {job.status.replace('_', ' ')}
                      </span>
                    </div>
                    <div className="text-xs text-zinc-400 flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800">{job.mode}</span>
                      <span>Style: {job.style}</span>
                      <span className="ml-auto">{job.createdAt}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      {showPayloadModal && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">POST /api/generate Payload</h3>
              <button onClick={() => setShowPayloadModal(false)} className="text-xs text-zinc-400 hover:text-white">
                Close
              </button>
            </div>
            <pre className="text-xs bg-zinc-950 border border-zinc-800 rounded-xl p-3 overflow-x-auto text-violet-300">
              {JSON.stringify(buildPayload(), null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
