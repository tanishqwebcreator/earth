interface LoadingScreenProps {
  visible: boolean;
}

export function LoadingScreen({ visible }: LoadingScreenProps) {
  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#040814] transition-opacity duration-700 ${
        visible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!visible}
    >
      <div className="relative w-16 h-16 mb-6">
        <div className="absolute inset-0 rounded-full border border-sky-400/25" />
        <div className="absolute inset-0 rounded-full border-t-2 border-sky-400 animate-spin" />
        <div className="absolute inset-3 rounded-full bg-gradient-to-br from-sky-500/40 to-blue-900/60" />
      </div>
      <p className="font-display text-lg font-semibold tracking-tight text-white">
        Our Amazing Planet Earth
      </p>
      <p className="text-xs text-slate-400 mt-1.5 font-mono">Preparing 3D globe and maps…</p>
    </div>
  );
}
