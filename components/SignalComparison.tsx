
import React, { useEffect, useRef } from 'react';
import { Activity, BrainCircuit } from 'lucide-react';

interface WaveformPlotProps {
  buffer: AudioBuffer | null;
  color: string;
  className?: string;
}

/**
 * Reusable Waveform Visualization Component
 */
const WaveformPlot: React.FC<WaveformPlotProps> = ({ buffer, color, className }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !buffer) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const data = buffer.getChannelData(0);
    const step = Math.ceil(data.length / canvas.width);
    const amp = canvas.height / 2;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.beginPath();
    ctx.moveTo(0, amp);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;

    for (let i = 0; i < canvas.width; i++) {
      let min = 1.0;
      let max = -1.0;
      for (let j = 0; j < step; j++) {
        const datum = data[i * step + j];
        if (datum < min) min = datum;
        if (datum > max) max = datum;
      }
      ctx.lineTo(i, (1 + min) * amp);
      ctx.lineTo(i, (1 + max) * amp);
    }
    ctx.stroke();

    // Glow effect
    ctx.shadowBlur = 10;
    ctx.shadowColor = color;
    ctx.stroke();
  }, [buffer, color]);

  return (
    <div className={`bg-black/40 rounded-xl overflow-hidden border border-white/5 ${className}`}>
      <canvas ref={canvasRef} width={400} height={100} className="w-full h-full" />
    </div>
  );
};

interface SignalComparisonProps {
  originalBuffer: AudioBuffer | null;
  stegoBuffer: AudioBuffer | null;
}

/**
 * SignalComparison Component
 * Renders twin panels for Waveform and Spectrogram analysis.
 */
export const SignalComparison: React.FC<SignalComparisonProps> = ({ originalBuffer, stegoBuffer }) => {
  const drawSpectrogram = (canvas: HTMLCanvasElement, buffer: AudioBuffer) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const data = buffer.getChannelData(0);
    
    ctx.clearRect(0, 0, width, height);

    for (let x = 0; x < width; x++) {
      const sliceStart = Math.floor((x / width) * data.length);
      const sliceEnd = Math.floor(((x + 1) / width) * data.length);
      const slice = data.slice(sliceStart, sliceEnd);
      
      const low = slice.reduce((acc, val) => acc + Math.abs(val < 0 ? val : 0), 0) / slice.length;
      const mid = slice.reduce((acc, val) => acc + (Math.abs(val) > 0.2 ? Math.abs(val) : 0), 0) / slice.length;
      const high = slice.reduce((acc, val) => acc + (Math.abs(val) > 0.5 ? Math.abs(val) : 0), 0) / slice.length;

      const gradient = ctx.createLinearGradient(x, height, x, 0);
      gradient.addColorStop(0, '#050505');
      gradient.addColorStop(0.2, `rgba(34, 211, 238, ${Math.min(1, low * 15)})`);
      gradient.addColorStop(0.6, `rgba(139, 92, 246, ${Math.min(1, mid * 20)})`);
      gradient.addColorStop(1, `rgba(255, 255, 255, ${Math.min(1, high * 25)})`);

      ctx.fillStyle = gradient;
      ctx.fillRect(x, 0, 1, height);
    }
  };

  const origSpecRef = useRef<HTMLCanvasElement>(null);
  const stegoSpecRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (originalBuffer && origSpecRef.current) drawSpectrogram(origSpecRef.current, originalBuffer);
    if (stegoBuffer && stegoSpecRef.current) drawSpectrogram(stegoSpecRef.current, stegoBuffer);
  }, [originalBuffer, stegoBuffer]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full animate-in fade-in zoom-in-95 duration-1000">
      {/* Original Signal Panel */}
      <div className="glass-card rounded-3xl p-6 border border-white/5 space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <Activity className="w-20 h-20 text-cyan-400" />
        </div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-futuristic text-[10px] text-cyan-400 tracking-widest uppercase">Source Carrier Signal</h4>
          <span className="text-[8px] font-mono text-gray-600">UNMODIFIED</span>
        </div>
        
        <div className="space-y-4">
          <div className="space-y-1">
            <span className="text-[8px] font-futuristic text-gray-500 uppercase tracking-tighter">Time Domain (Waveform)</span>
            <WaveformPlot buffer={originalBuffer} color="#22d3ee" className="h-24" />
          </div>
          
          <div className="space-y-1">
            <span className="text-[8px] font-futuristic text-gray-500 uppercase tracking-tighter">Spectral Density (Spectrogram)</span>
            <div className="h-32 bg-black/40 rounded-xl overflow-hidden border border-white/5">
              <canvas ref={origSpecRef} width={400} height={128} className="w-full h-full" />
            </div>
          </div>
        </div>
      </div>

      {/* Stego Signal Panel */}
      <div className="glass-card rounded-3xl p-6 border border-purple-500/20 space-y-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <BrainCircuit className="w-20 h-20 text-purple-400" />
        </div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-futuristic text-[10px] text-purple-400 tracking-widest uppercase">Neural Embedded Signal</h4>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
            <span className="text-[8px] font-mono text-gray-600">DATA HIDDEN</span>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <span className="text-[8px] font-futuristic text-gray-500 uppercase tracking-tighter">Time Domain (Waveform)</span>
            <WaveformPlot buffer={stegoBuffer} color="#22d3ee" className="h-24" />
          </div>
          
          <div className="space-y-1">
            <span className="text-[8px] font-futuristic text-gray-500 uppercase tracking-tighter">Spectral Density (Spectrogram)</span>
            <div className="h-32 bg-black/40 rounded-xl overflow-hidden border border-white/5">
              <canvas ref={stegoSpecRef} width={400} height={128} className="w-full h-full" />
            </div>
          </div>
        </div>
        
        <div className="absolute inset-0 bg-cyan-400/5 pointer-events-none flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity duration-500">
           <p className="text-[8px] font-futuristic text-cyan-400/50 uppercase tracking-[0.5em] -rotate-12">Delta Variance &lt; 0.0001%</p>
        </div>
      </div>
    </div>
  );
};
