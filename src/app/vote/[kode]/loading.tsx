export default function PublicVoteLoading() {
  return (
    <div className="min-h-screen bg-[#F1F5FB] p-4 sm:p-8 flex items-center justify-center">
      <div className="w-full max-w-2xl space-y-5 animate-pulse">
        <div className="h-40 rounded-3xl bg-[#0A1F4D]/20" />
        <div className="h-28 rounded-3xl bg-white" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-32 rounded-2xl bg-white" />
          <div className="h-32 rounded-2xl bg-white" />
        </div>
      </div>
    </div>
  );
}

