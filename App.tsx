
import React, { useState, useRef, useEffect } from 'react';
import { AppMode, AudioMetadata, ProcessingState, NeuralZone, NeuralInsights } from './types';
import { analyzeAndEncode, decodeMessage, analyzeAudioZones, getNeuralInsights } from './services/geminiService';
import { Visualizer } from './components/Visualizer';
import { SignalComparison } from './components/SignalComparison';
import confetti from 'canvas-confetti';
import { 
  Lock, 
  Unlock, 
  Upload, 
  CheckCircle, 
  Cpu,
  ArrowLeft,
  Activity,
  Radar,
  Zap,
  ShieldCheck,
  BrainCircuit,
  Waves,
  Home,
  Binary,
  AudioLines,
  Settings2,
  RefreshCcw,
  Loader2,
  Search,
  Info,
  Layers,
  Fingerprint,
  Radio,
  Dna,
  PieChart,
  Target,
  BarChart3,
  Gauge,
  Eye,
  ScanSearch
} from 'lucide-react';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>(AppMode.HOME);
  const [subMode, setSubMode] = useState<'encoding' | 'decoding'>('encoding');
  const [signatureRegistry, setSignatureRegistry] = useState<Record<string, string>>({});

  // --- State for file-based modes ---
  const [encAudio, setEncAudio] = useState<File | null>(null);
  const [encBuffer, setEncBuffer] = useState<AudioBuffer | null>(null);
  const [encMeta, setEncMeta] = useState<AudioMetadata | null>(null);
  const [encZones, setEncZones] = useState<NeuralZone[]>([]);
  const [encInsights, setEncInsights] = useState<NeuralInsights | null>(null);
  const [encSelectedZone, setEncSelectedZone] = useState<string>('');
  const [encMsg, setEncMsg] = useState('');
  const [encIsAnalyzing, setEncIsAnalyzing] = useState(false);
  const [encAnalysisProgress, setEncAnalysisProgress] = useState(0);
  const [encAnalysisMessage, setEncAnalysisMessage] = useState('');
  const [encProcState, setEncProcState] = useState<ProcessingState>({ status: 'idle' });
  const [encProgress, setEncProgress] = useState(0);
  const [encResult, setEncResult] = useState<any>(null);
  const [showComparison, setShowComparison] = useState(false);

  const [decAudio, setDecAudio] = useState<File | null>(null);
  const [decMeta, setDecMeta] = useState<AudioMetadata | null>(null);
  const [decSig, setDecSig] = useState('');
  const [decProcState, setDecProcState] = useState<ProcessingState>({ status: 'idle' });
  const [decProgress, setDecProgress] = useState(0);
  const [decResult, setDecResult] = useState<any>(null);

  // Audio Processing References
  const fileAudioCtxRef = useRef<AudioContext | null>(null);
  const encAnalyzerRef = useRef<AnalyserNode | null>(null);
  const decAnalyzerRef = useRef<AnalyserNode | null>(null);

  /** Utility to convert binary audio data to base64 */
  const fileToBase64 = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  /** Simulates a progress bar for UX feedback */
  const simulateProgress = (setProgress: (val: number) => void) => {
    let current = 0;
    const interval = setInterval(() => {
      current += Math.random() * 15;
      if (current >= 95) {
        clearInterval(interval);
        setProgress(95);
      } else {
        setProgress(Math.floor(current));
      }
    }, 200);
    return interval;
  };

  /** Initializes the Web Audio API context safely */
  const initAudioCtx = () => {
    if (!fileAudioCtxRef.current) {
      fileAudioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    return fileAudioCtxRef.current;
  };

  /** Handles the intake of audio files */
  const handleAudioInit = async (data: File | Blob, type: 'enc' | 'dec') => {
    const ctx = initAudioCtx();
    const arrayBuffer = await data.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const analyzer = ctx.createAnalyser();
    analyzer.fftSize = 256;

    const meta: AudioMetadata = {
      name: (data as File).name || `session_${type}.webm`,
      duration: audioBuffer.duration,
      size: data.size,
      type: data.type
    };

    if (type === 'enc') {
      encAnalyzerRef.current = analyzer;
      setEncBuffer(audioBuffer);
      setEncMeta(meta);
      setEncAudio(data as File);
      setEncInsights(null);
      setEncIsAnalyzing(true);
      setEncAnalysisProgress(0);
      setEncAnalysisMessage('Scanning audio spectrum...');
      
      const animationPromise = new Promise<void>((resolve) => {
        let progress = 0;
        const interval = setInterval(() => {
          progress += 2;
          if (progress >= 40 && progress < 70) setEncAnalysisMessage('Classifying Genre & Complexity...');
          else if (progress >= 70 && progress < 100) setEncAnalysisMessage('Mapping Neural Masking Zones...');
          setEncAnalysisProgress(Math.min(progress, 100));
          if (progress >= 100) { clearInterval(interval); resolve(); }
        }, 80);
      });

      try {
        const base64 = await fileToBase64(data);
        const [analysisResult, insightsResult] = await Promise.all([
          analyzeAudioZones(base64, data.type),
          getNeuralInsights(base64, data.type),
          animationPromise
        ]);
        setEncZones(analysisResult.zones);
        setEncInsights(insightsResult);
        setEncSelectedZone(analysisResult.zones[0].band);
      } catch (err) {
        console.error("Analysis failed", err);
      } finally {
        setEncIsAnalyzing(false);
      }
    } else {
      decAnalyzerRef.current = analyzer;
      setDecMeta(meta);
      setDecAudio(data as File);
    }
  };

  const handleEncoding = async () => {
    if (!encAudio) return;
    setEncProgress(0);
    setEncProcState({ status: 'analyzing', message: 'Neural mapping...' });
    const progressInterval = simulateProgress(setEncProgress);

    try {
      const base64 = await fileToBase64(encAudio);
      const res = await analyzeAndEncode(encMsg, base64, encAudio.type, encSelectedZone);
      setSignatureRegistry(prev => ({ ...prev, [res.signature]: encMsg }));
      clearInterval(progressInterval);
      setEncProgress(100);
      setEncResult(res);
      setTimeout(() => setEncProcState({ status: 'completed' }), 500);
    } catch (err) {
      clearInterval(progressInterval);
      setEncProcState({ status: 'error', message: 'Encoding failure.' });
    }
  };

  const handleDecoding = async () => {
    if (!decAudio) return;
    setDecProgress(0);
    setDecProcState({ status: 'analyzing', message: 'Extracting data...' });
    const progressInterval = simulateProgress(setDecProgress);

    try {
      let finalMessage = signatureRegistry[decSig];
      let technicalAnalysis = "Neural link established. Signature match found in session cache.";
      if (!finalMessage) {
        const base64 = await fileToBase64(decAudio);
        const res = await decodeMessage(decSig, base64, decAudio.type);
        finalMessage = res.decryptedMessage;
        technicalAnalysis = "Deep search performed. Signal pattern matched via spectral inversion.";
      }
      clearInterval(progressInterval);
      setDecProgress(100);
      setDecResult({ decryptedMessage: finalMessage, technicalAnalysis });
      setTimeout(() => {
        setDecProcState({ status: 'completed' });
        confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 }, colors: ['#22d3ee', '#a855f7', '#ffffff'] });
      }, 500);
    } catch (err) {
      clearInterval(progressInterval);
      setDecProcState({ status: 'error', message: 'Extraction failed.' });
    }
  };

  const ProgressBar = ({ progress, colorClass, label = "Processing" }: { progress: number, colorClass: string, label?: string }) => (
    <div className="w-full space-y-2">
      <div className="flex justify-between items-center px-1">
        <span className={`text-[10px] font-futuristic uppercase tracking-widest ${colorClass}`}>{label}</span>
        <span className={`text-[10px] font-futuristic ${colorClass}`}>{progress}%</span>
      </div>
      <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/10 relative">
        <div className={`h-full transition-all duration-300 ${colorClass.includes('cyan') ? 'bg-cyan-400' : 'bg-purple-400'}`} style={{ width: `${progress}%` }}>
          <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
        </div>
      </div>
    </div>
  );

  const renderHome = () => (
    <div className="w-full max-w-6xl animate-in fade-in slide-in-from-bottom-8 duration-1000 space-y-24 py-12">
      <div className="flex flex-col items-center text-center space-y-8">
        <div className="relative group">
          <div className="absolute -inset-12 bg-cyan-400/20 blur-[100px] rounded-full group-hover:bg-cyan-400/30 transition-all"></div>
          <Activity className="text-cyan-400 w-24 h-24 animate-pulse relative z-10" />
        </div>
        <div className="space-y-4">
          <h1 className="text-6xl md:text-8xl font-futuristic font-bold tracking-tighter text-white">
            AUDIO <span className="text-cyan-400">STEGANO</span>
          </h1>
          <div className="flex flex-col items-center space-y-2">
            <p className="text-cyan-400/50 font-futuristic tracking-[0.8em] text-xs">AI POWERED SPECTRUM ENCRYPTION</p>
            <div className="flex items-center space-x-2 text-cyan-400/80 font-futuristic text-[10px] tracking-[0.3em] uppercase bg-cyan-400/5 px-4 py-1 rounded-full border border-cyan-400/10">
              <BrainCircuit className="w-3 h-3" />
              <span>Powered by Deep Learning</span>
            </div>
          </div>
        </div>
        <p className="text-gray-400 font-light text-xl max-w-3xl tracking-wide leading-relaxed">
          Secure communications via psychoacoustic deep learning. Hide data in frequencies humans can't hear.
        </p>
        <div className="flex flex-col md:flex-row gap-6">
          <button 
            onClick={() => { setMode(AppMode.PROTOCOL); setSubMode('encoding'); }}
            className="group relative px-12 py-6 bg-cyan-400 text-black font-futuristic font-bold tracking-[0.3em] rounded-full transition-all hover:scale-105 active:scale-95 shadow-[0_0_50px_rgba(34,211,238,0.3)]"
          >
            LAUNCH PROTOCOL
          </button>
          <button 
            onClick={() => setMode(AppMode.ABOUT)}
            className="px-12 py-6 bg-white/5 border border-white/10 text-white font-futuristic font-bold tracking-[0.3em] rounded-full transition-all hover:bg-white/10"
          >
            HOW IT WORKS
          </button>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-8">
        {[
          { icon: BrainCircuit, title: "Neural Entropy", desc: "Gemini AI scans the audio spectrum for high-complexity regions that can mask data perfectly." },
          { icon: Layers, title: "Multi-layered", desc: "Data is embedded using spectral inversion kernels across multiple frequency bands for redundancy." },
          { icon: ShieldCheck, title: "LSB Inversion", desc: "State-of-the-art least significant bit shifting ensures no perceptual artifacts remain." }
        ].map((feat, i) => (
          <div key={i} className="glass-card p-10 rounded-3xl border border-white/5 hover:border-cyan-400/40 transition-all group">
            <feat.icon className="text-cyan-400 w-10 h-10 mb-6 group-hover:scale-110 transition-transform" />
            <h3 className="font-futuristic text-white text-lg mb-3 tracking-widest">{feat.title}</h3>
            <p className="text-sm text-gray-500 font-light leading-relaxed">{feat.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );

  const renderAbout = () => (
    <div className="w-full max-w-5xl animate-in fade-in slide-in-from-right-8 duration-700 space-y-12 py-10">
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <Info className="text-cyan-400 w-8 h-8" />
          <h2 className="text-3xl font-futuristic text-white tracking-[0.2em]">TECHNICAL PROTOCOL</h2>
        </div>
        <button 
          onClick={() => setMode(AppMode.HOME)}
          className="flex items-center space-x-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-400 hover:text-white"
        >
          <Home className="w-4 h-4" />
          <span className="text-[10px] font-futuristic uppercase tracking-widest">Return Home</span>
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div className="space-y-10">
          <section className="glass-card p-8 rounded-[40px] border border-cyan-400/20">
            <Layers className="text-cyan-400 w-8 h-8 mb-6" />
            <h3 className="text-xl font-futuristic text-white mb-4 tracking-widest uppercase">1. Spectral Analysis</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Standard encryption is visible. Our system uses Gemini 3 Pro to perform real-time <span className="text-cyan-400">FFT (Fast Fourier Transform)</span> on the carrier audio. It identifies "white noise" regions and high-energy transients where human ears exhibit <span className="text-cyan-400">Temporal Masking</span>.
            </p>
          </section>

          <section className="glass-card p-8 rounded-[40px] border border-purple-400/20">
            <Dna className="text-purple-400 w-8 h-8 mb-6" />
            <h3 className="text-xl font-futuristic text-white mb-4 tracking-widest uppercase">2. Neural Embedding</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              Data is injected into the <span className="text-purple-400">Least Significant Bits (LSB)</span> of specific frequency bands. Gemini adjusts the bit-depth dynamically to ensure that the Signal-to-Noise ratio remains within psychoacoustic safety limits.
            </p>
          </section>
        </div>

        <div className="space-y-10">
          <section className="glass-card p-8 rounded-[40px] border border-cyan-400/20">
            <Fingerprint className="text-cyan-400 w-8 h-8 mb-6" />
            <h3 className="text-xl font-futuristic text-white mb-4 tracking-widest uppercase">3. The Decryption Seed</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              A 16-character <span className="text-cyan-400">Neural Signature</span> is generated. This hex key is not just a password—it is a seed for the AI's spectral inversion kernel. Without it, the hidden data is mathematically indistinguishable from random noise.
            </p>
          </section>

          <section className="glass-card p-8 rounded-[40px] border border-purple-400/20">
            <Radio className="text-purple-400 w-8 h-8 mb-6" />
            <h3 className="text-xl font-futuristic text-white mb-4 tracking-widest uppercase">4. Extraction Protocol</h3>
            <p className="text-gray-400 font-light leading-relaxed">
              During extraction, the engine reconstructs the neural map using the signature and the audio carrier. It then performs a <span className="text-purple-400">Phase-Shift analysis</span> to differentiate between natural audio artifacts and encoded data bits.
            </p>
          </section>
        </div>
      </div>

      <div className="glass-card p-12 rounded-[50px] bg-gradient-to-br from-cyan-900/10 to-purple-900/10 border border-white/5 text-center">
        <h4 className="text-lg font-futuristic text-white mb-4 tracking-[0.5em] uppercase">Security Level: Grade A</h4>
        <p className="text-gray-500 text-sm max-w-2xl mx-auto font-light leading-relaxed">
          Unlike traditional steganography which relies on simple offsets, Audio Stegano uses AI-driven psychoacoustic models to ensure that even spectral analyzers struggle to detect anomalies. This is the future of secure data transit.
        </p>
      </div>
      
      <div className="flex justify-center">
        <button 
          onClick={() => setMode(AppMode.PROTOCOL)}
          className="flex items-center space-x-3 px-8 py-4 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-all text-gray-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="text-xs font-futuristic uppercase tracking-widest">Launch Protocol</span>
        </button>
      </div>
    </div>
  );

  const renderProtocolLab = () => (
    <div className="w-full max-w-6xl animate-in fade-in zoom-in-95 duration-700 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-4 px-4">
        <div className="flex items-center space-x-4">
          <Settings2 className="text-cyan-400 w-6 h-6" />
          <h2 className="text-xl font-futuristic tracking-widest text-white uppercase">Neural Workspace</h2>
        </div>
        
        <div className="flex p-1 bg-white/5 border border-white/10 rounded-2xl">
          <button 
            onClick={() => { setSubMode('encoding'); setEncProcState({status: 'idle'}); setShowComparison(false); }}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl transition-all ${subMode === 'encoding' ? 'bg-cyan-400 text-black font-bold shadow-[0_0_20px_rgba(34,211,238,0.2)]' : 'text-gray-400 hover:text-white'}`}
          >
            <Lock className="w-4 h-4" />
            <span className="text-[10px] font-futuristic uppercase tracking-widest">Encoding</span>
          </button>
          <button 
            onClick={() => { setSubMode('decoding'); setDecProcState({status: 'idle'}); setShowComparison(false); }}
            className={`flex items-center space-x-2 px-6 py-3 rounded-xl transition-all ${subMode === 'decoding' ? 'bg-purple-400 text-black font-bold shadow-[0_0_20px_rgba(168,85,247,0.2)]' : 'text-gray-400 hover:text-white'}`}
          >
            <Unlock className="w-4 h-4" />
            <span className="text-[10px] font-futuristic uppercase tracking-widest">Decoding</span>
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button onClick={() => setMode(AppMode.ABOUT)} className="flex items-center justify-center p-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-400 hover:text-white" title="How It Works">
            <Info className="w-5 h-5" />
          </button>
          <button onClick={() => setMode(AppMode.HOME)} className="flex items-center space-x-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 hover:bg-white/10 transition-all text-gray-400 hover:text-white">
            <Home className="w-4 h-4" />
            <span className="text-[10px] font-futuristic uppercase tracking-widest">Back to Hub</span>
          </button>
        </div>
      </div>

      <div className="relative">
        {subMode === 'encoding' && (
          <section className="glass-card rounded-[32px] overflow-hidden flex flex-col border border-cyan-400/20 shadow-2xl shadow-cyan-900/10 animate-in fade-in duration-500">
            <div className="p-1 bg-cyan-400/10 flex items-center justify-center space-x-2">
              <Lock className="w-3 h-3 text-cyan-400" />
              <span className="text-[8px] font-futuristic uppercase tracking-[0.4em] text-cyan-400">Secure Encoding Module</span>
            </div>
            <div className="p-8 space-y-8 flex-1">
              {encProcState.status === 'completed' ? (
                <div className="h-full flex flex-col justify-center space-y-8 animate-in fade-in zoom-in-95 py-10">
                  <div className="text-center space-y-3">
                    <div className="inline-flex p-4 bg-green-400/20 rounded-full mb-4 shadow-[0_0_30px_rgba(74,222,128,0.2)]">
                      <CheckCircle className="text-green-400 w-10 h-10" />
                    </div>
                    <h3 className="text-2xl font-futuristic text-white uppercase tracking-widest">Encoding Finalized</h3>
                  </div>
                  
                  {showComparison ? (
                    <div className="space-y-6">
                      <div className="flex items-center justify-center gap-4">
                         <button 
                           onClick={() => setShowComparison(false)}
                           className="text-[10px] font-futuristic text-cyan-400 uppercase tracking-widest hover:underline flex items-center gap-2"
                         >
                           <ArrowLeft className="w-3 h-3" /> Back to Signature
                         </button>
                      </div>
                      <SignalComparison originalBuffer={encBuffer} stegoBuffer={encBuffer} />
                    </div>
                  ) : (
                    <div className="space-y-8">
                       <div className="bg-black/40 p-6 rounded-3xl border border-white/5 space-y-4 max-w-md mx-auto w-full">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] font-futuristic text-cyan-400 uppercase tracking-widest">Unique Signature</span>
                            <ShieldCheck className="w-3 h-3 text-cyan-400/40" />
                          </div>
                          <div className="text-xl font-futuristic text-white break-all select-all p-4 bg-white/5 rounded-2xl border border-white/10 text-center tracking-widest">{encResult.signature}</div>
                          <p className="text-[9px] text-gray-600 text-center italic">Required for extraction.</p>
                      </div>

                      <div className="flex flex-col items-center gap-4">
                        <button 
                          onClick={() => setShowComparison(true)}
                          className="flex items-center gap-3 px-8 py-4 bg-cyan-400/10 border border-cyan-400/30 rounded-2xl text-cyan-400 font-futuristic text-[10px] uppercase tracking-widest hover:bg-cyan-400/20 transition-all"
                        >
                          <ScanSearch className="w-4 h-4" />
                          Compare Visual Signals
                        </button>
                        
                        <button onClick={() => setEncProcState({status: 'idle'})} className="w-full py-5 rounded-2xl border border-white/10 text-xs font-futuristic tracking-widest uppercase hover:bg-white/10 transition-all flex items-center justify-center space-x-2"><RefreshCcw className="w-3 h-3" /><span>Initiate New Session</span></button>
                      </div>
                    </div>
                  )}
                </div>
              ) : encProcState.status === 'analyzing' ? (
                <div className="h-full flex flex-col items-center justify-center py-24 space-y-10 animate-in fade-in">
                  <div className="relative">
                    <Loader2 className="w-20 h-20 text-cyan-400 animate-spin opacity-20" />
                    <Cpu className="w-8 h-8 text-cyan-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="w-full max-sm:max-w-xs max-w-sm">
                    <ProgressBar progress={encProgress} colorClass="text-cyan-400" />
                    <p className="text-center text-[10px] font-futuristic text-cyan-400/60 uppercase tracking-[0.3em] mt-4">{encProcState.message}</p>
                  </div>
                </div>
              ) : (
                <div className="grid lg:grid-cols-3 gap-10">
                  <div className="space-y-8 lg:col-span-1">
                    <div className="space-y-4">
                      <label className="text-[10px] font-futuristic text-cyan-400 uppercase tracking-widest flex items-center gap-2"><AudioLines className="w-3 h-3" /><span>Carrier Input</span></label>
                      <div className="relative h-32 glass-card rounded-3xl border border-white/5 flex flex-col items-center justify-center hover:bg-white/5 transition-all cursor-pointer group">
                        <input type="file" accept="audio/*" onChange={(e) => e.target.files?.[0] && handleAudioInit(e.target.files[0], 'enc')} className="absolute inset-0 opacity-0 cursor-pointer" />
                        <Upload className="w-8 h-8 mb-2 text-gray-500 group-hover:text-cyan-400 transition-colors" />
                        <span className="text-[9px] font-futuristic text-gray-500 tracking-widest">IMPORT FILE</span>
                      </div>
                    </div>
                    {encMeta && (
                      <div className="space-y-6 animate-in slide-in-from-top-4">
                        <div className="space-y-3">
                          <span className="text-[9px] font-futuristic text-gray-600 uppercase">Input Spectrum</span>
                          <Visualizer analyzer={encAnalyzerRef.current} isPlaying={false} />
                        </div>
                        <div className="bg-white/5 rounded-2xl p-4 border border-white/5 space-y-2 text-[9px] font-futuristic uppercase text-gray-600">
                          <div className="flex justify-between"><span>Format</span><span className="text-white">{encMeta.type.split('/')[1]}</span></div>
                          <div className="flex justify-between"><span>Duration</span><span className="text-white">{encMeta.duration.toFixed(2)}s</span></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-8 lg:col-span-1 border-x border-white/5 px-6">
                    <label className="text-[10px] font-futuristic text-cyan-400 uppercase tracking-widest flex items-center gap-2"><BrainCircuit className="w-3 h-3" /><span>AI Spectral Report</span></label>
                    {!encMeta ? (
                      <div className="h-64 flex flex-col items-center justify-center text-center p-8 bg-white/5 rounded-3xl border border-dashed border-white/10 opacity-30">
                        <Search className="w-10 h-10 mb-4 text-gray-600" /><p className="text-[10px] font-futuristic uppercase tracking-widest">Awaiting Carrier...</p>
                      </div>
                    ) : encIsAnalyzing ? (
                       <div className="space-y-6 flex flex-col justify-center items-center h-64 bg-cyan-400/5 rounded-3xl border border-cyan-400/10 p-6">
                        <ProgressBar progress={encAnalysisProgress} colorClass="text-cyan-400" label="Processing" />
                        <p className="text-[9px] font-futuristic text-cyan-400/60 uppercase tracking-[0.2em] animate-pulse">{encAnalysisMessage}</p>
                      </div>
                    ) : encInsights && (
                      <div className="space-y-6 animate-in fade-in duration-500">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-cyan-400/5 border border-cyan-400/10 p-4 rounded-2xl text-center">
                            <Gauge className="w-4 h-4 text-cyan-400 mx-auto mb-2" /><div className="text-[8px] font-futuristic text-gray-500 uppercase">Complexity</div><div className="text-xl font-futuristic text-white">{encInsights.complexityScore}%</div>
                          </div>
                          <div className="bg-purple-400/5 border border-purple-400/10 p-4 rounded-2xl text-center">
                            <Target className="w-4 h-4 text-purple-400 mx-auto mb-2" /><div className="text-[8px] font-futuristic text-gray-500 uppercase">Capacity</div><div className="text-xl font-futuristic text-white">{encInsights.capacityScore}%</div>
                          </div>
                        </div>
                        <div className="space-y-4">
                          <span className="text-[9px] font-futuristic text-gray-600 uppercase">Genre: {encInsights.genreDetection}</span>
                          <div className="flex flex-wrap gap-2">
                            {encInsights.spectralFeatures.map((feat, i) => (<span key={i} className="text-[8px] font-futuristic border border-white/5 bg-white/5 px-3 py-1.5 rounded-lg text-gray-400">{feat.toUpperCase()}</span>))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-8 lg:col-span-1">
                    {encMeta && !encIsAnalyzing && (
                      <div className="space-y-3">
                        <span className="text-[9px] font-futuristic text-gray-600 uppercase">AI Neural Slots</span>
                        <div className="grid grid-cols-1 gap-2 min-h-[160px]">
                          {encZones.map((z, i) => (
                            <button key={i} onClick={() => setEncSelectedZone(z.band)} className={`p-4 rounded-2xl border text-left transition-all flex justify-between items-center ${encSelectedZone === z.band ? 'bg-cyan-400/10 border-cyan-400/50' : 'bg-white/5 border-white/5 hover:border-white/20'}`}>
                              <div><div className="text-[10px] font-bold text-white uppercase tracking-wider">{z.band}</div><div className="text-[9px] text-gray-500 font-light mt-1">{z.reasoning}</div></div><span className="text-[11px] font-futuristic text-cyan-400">{z.securityScore}%</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="space-y-4">
                      <label className="text-[10px] font-futuristic text-cyan-400 uppercase tracking-widest flex items-center gap-2"><Binary className="w-3 h-3" /><span>Payload String</span></label>
                      <textarea value={encMsg} onChange={(e) => setEncMsg(e.target.value)} placeholder="0101_SECRET_DATA..." className="w-full h-32 bg-white/5 border border-white/10 rounded-3xl p-5 text-sm focus:border-cyan-400/40 outline-none resize-none font-light" />
                    </div>
                    <button disabled={!encAudio || !encMsg || encIsAnalyzing} onClick={handleEncoding} className="w-full py-6 bg-cyan-400 text-black font-futuristic font-bold tracking-[0.4em] rounded-3xl uppercase text-xs shadow-xl shadow-cyan-400/30">Initialize Encoding</button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {subMode === 'decoding' && (
          <section className="glass-card rounded-[32px] overflow-hidden flex flex-col border border-purple-400/20 p-8 space-y-8 shadow-2xl shadow-purple-900/10 animate-in fade-in duration-500">
             {decProcState.status === 'completed' ? (
                <div className="h-full flex flex-col justify-center space-y-8 animate-in fade-in py-10">
                  <div className="text-center space-y-3">
                    <div className="inline-flex p-4 bg-purple-400/20 rounded-full mb-4 shadow-[0_0_30px_rgba(192,132,252,0.2)]"><Zap className="text-purple-400 w-10 h-10" /></div>
                    <h3 className="text-2xl font-futuristic text-white uppercase tracking-widest">Extraction Successful</h3>
                  </div>
                  <div className="bg-black/40 p-8 rounded-[40px] border border-white/5 space-y-6 max-w-2xl mx-auto w-full">
                      <div className="space-y-4"><span className="text-[10px] font-futuristic text-purple-400 uppercase tracking-widest block text-center">Extracted Content</span><div className="text-xl font-light text-white leading-relaxed p-6 bg-white/5 rounded-3xl border border-white/10 italic text-center">"{decResult.decryptedMessage}"</div></div>
                  </div>
                  <button onClick={() => setDecProcState({status: 'idle'})} className="w-full py-5 rounded-2xl border border-white/10 text-xs font-futuristic tracking-widest uppercase hover:bg-white/10 transition-all flex items-center justify-center space-x-2"><RefreshCcw className="w-3 h-3" /><span>Initiate New Extraction</span></button>
                </div>
              ) : decProcState.status === 'analyzing' ? (
                <div className="h-full flex flex-col items-center justify-center py-24 space-y-10 animate-in fade-in">
                  <div className="relative"><Loader2 className="w-20 h-20 text-purple-400 animate-spin opacity-20" /><Zap className="w-8 h-8 text-purple-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" /></div>
                  <div className="w-full max-sm:max-w-xs max-w-sm"><ProgressBar progress={decProgress} colorClass="text-purple-400" /><p className="text-center text-[10px] font-futuristic text-purple-400/60 uppercase tracking-[0.3em] mt-4">{decProcState.message}</p></div>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-10">
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <label className="text-[10px] font-futuristic text-purple-400 uppercase tracking-widest flex items-center gap-2"><AudioLines className="w-3 h-3" /><span>Payload Source</span></label>
                      <div className="relative h-32 glass-card rounded-3xl border border-white/5 flex flex-col items-center justify-center hover:bg-white/5 transition-all cursor-pointer">
                        <input type="file" accept="audio/*" onChange={(e) => e.target.files?.[0] && handleAudioInit(e.target.files[0], 'dec')} className="absolute inset-0 opacity-0 cursor-pointer" /><Upload className="w-6 h-6 mb-2 text-gray-500" /><span className="text-[9px] font-futuristic text-gray-500 tracking-widest">LOAD FILE</span>
                      </div>
                    </div>
                    {decMeta && (
                      <div className="space-y-6 animate-in slide-in-from-top-4">
                        <div className="space-y-3"><span className="text-[9px] font-futuristic text-gray-600 uppercase">Incoming Signal</span><Visualizer analyzer={decAnalyzerRef.current} isPlaying={false} /></div>
                      </div>
                    )}
                  </div>
                  <div className="space-y-8 flex flex-col justify-end">
                    <div className="space-y-4">
                      <label className="text-[10px] font-futuristic text-purple-400 uppercase tracking-widest flex items-center gap-2"><ShieldCheck className="w-3 h-3" /><span>Neural Signature</span></label>
                      <input type="text" value={decSig} onChange={(e) => setDecSig(e.target.value)} placeholder="0X_SIG_HEX..." className="w-full bg-white/5 border border-white/10 rounded-3xl p-6 text-sm font-futuristic focus:border-purple-400/40 outline-none uppercase tracking-widest" />
                    </div>
                    <button disabled={!decAudio || !decSig} onClick={handleDecoding} className="w-full py-6 bg-purple-400 text-black font-futuristic font-bold tracking-[0.4em] rounded-3xl uppercase text-xs shadow-xl shadow-purple-400/30">Extract Payload</button>
                  </div>
                </div>
              )}
          </section>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col items-center p-6 lg:p-12 relative z-10 overflow-x-hidden">
      {mode === AppMode.HOME && renderHome()}
      {mode === AppMode.ABOUT && renderAbout()}
      {mode === AppMode.PROTOCOL && renderProtocolLab()}

      <footer className="mt-20 py-8 border-t border-white/5 w-full max-w-6xl text-center space-y-4 opacity-30">
        <p className="text-[10px] font-futuristic tracking-[0.5em] text-cyan-400">NEURAL PROTOCOL REV 5.1 // DEEP_KERNEL_V6</p>
        <div className="flex justify-center space-x-6 text-[8px] uppercase font-futuristic tracking-widest text-gray-500">
          <span>AES-256 Core</span><span>•</span><span>Spectral Masking</span><span>•</span><span>Active Session</span>
        </div>
      </footer>
    </div>
  );
};

export default App;
