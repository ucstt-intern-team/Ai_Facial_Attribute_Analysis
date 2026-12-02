type FaceFrameGuideProps = {
  instruction?: string;
};

export default function FaceFrameGuide({
  instruction = "Keep your full face inside the green guide",
}: FaceFrameGuideProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-full border border-emerald-300/30 bg-[#06130d]/75 px-3 py-1.5 text-[10px] font-medium text-emerald-100 shadow-sm backdrop-blur-sm">
        <span className="mr-1.5 inline-block size-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(74,222,128,0.9)]" />
        {instruction}
      </div>
      <div className="absolute left-1/2 top-[52%] h-[78%] aspect-[0.78] -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-emerald-400/90 bg-emerald-300/[0.025] shadow-[0_0_24px_rgba(74,222,128,0.22)]" />
    </div>
  );
}
