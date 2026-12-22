export default function DoctorsLoading() {
  return (
    <div className="container mx-auto px-4 py-8 animate-pulse bg-background text-foreground">
      <div className="text-center mb-8">
        <div className="w-36 h-6 bg-muted rounded-full mx-auto mb-4" />
        <div className="w-56 h-10 bg-muted rounded-xl mx-auto mb-3" />
        <div className="w-80 h-5 bg-muted/60 rounded-lg mx-auto" />
      </div>
      <div className="flex gap-2 mb-8 max-w-xl mx-auto">
        <div className="flex-1 h-12 bg-muted rounded-xl" />
        <div className="w-28 h-12 bg-muted rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-surface rounded-2xl overflow-hidden border border-border">
            <div className="h-36 bg-muted" />
            <div className="p-4">
              <div className="w-3/4 h-4 bg-muted rounded mb-2" />
              <div className="w-1/2 h-3 bg-muted/60 rounded" />
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="bg-surface rounded-2xl p-5 border border-border">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-muted rounded-xl" />
              <div className="flex-1">
                <div className="w-24 h-5 bg-muted rounded mb-1" />
                <div className="w-32 h-3 bg-muted/60 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
