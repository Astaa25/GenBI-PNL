export default function PublicAbsenLoading() {
  return (
    <div className="min-h-screen bg-[#F1F5FB] p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-xl space-y-5 animate-pulse">
        <div className="h-36 rounded-3xl bg-[#0A1F4D]/20" />
        <div className="h-52 rounded-3xl bg-white" />
        <div className="grid grid-cols-3 gap-3">
          <div className="h-20 rounded-2xl bg-white" />
          <div className="h-20 rounded-2xl bg-white" />
          <div className="h-20 rounded-2xl bg-white" />
        </div>
      </div>
    </div>
  );
}

