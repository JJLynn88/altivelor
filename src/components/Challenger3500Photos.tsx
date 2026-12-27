import photos from '@/lib/challenger-3500-photos.json';

function PhotoGrid({ adjacent }: { adjacent: boolean }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {photos.filter(photo => photo.adjacent === adjacent).map(photo => (
        <figure key={photo.id}>
          <img src={`/media/cabins/challenger-3500/${photo.id}.jpg`}
            alt={photo.label} width={photo.width} height={photo.height}
            loading="lazy" className="aspect-[4/3] w-full bg-black/25 object-contain" />
          <figcaption className="mt-2 space-y-1 text-sm">
            <p>{photo.label}</p>
            {adjacent && <p className="text-[hsl(var(--gold))]">Representative of a related model</p>}
            <a href={photo.source} className="break-words text-xs text-white/80 underline underline-offset-2">{photo.attribution}</a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function Challenger3500Photos() {
  return (
    <section aria-labelledby="challenger-photos" className="bg-[hsl(var(--navy))] px-6 py-12 text-[hsl(var(--ivory))] lg:px-12">
      <div className="mx-auto max-w-[1344px]">
        <h2 id="challenger-photos" className="mb-5 font-heading text-3xl">Challenger 3500 photography</h2>
        <PhotoGrid adjacent={false} />
        <p className="mt-8 text-sm text-white/80">No licensed Challenger 3500 interior photograph is on file yet. Related-model photography follows for scale reference only.</p>
        <h3 className="mb-4 mt-6 font-heading text-2xl">Related model · Challenger 300 interiors</h3>
        <PhotoGrid adjacent />
      </div>
    </section>
  );
}
