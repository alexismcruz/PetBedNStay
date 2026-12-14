const REASONS = [
  { emoji: "🔍", title: "Free to Search",       body: "Browse hundreds of pet hotels, kennels, and sitters — no account or fees required." },
  { emoji: "📞", title: "Contact Directly",     body: "Call, email, or visit the facility yourself before you commit. There's no middleman." },
  { emoji: "📍", title: "Local & Nationwide",   body: "Whether you need boarding in your own city or across the country, start your search here." },
  { emoji: "⭐", title: "See Their Reputation", body: "Every listing links to Google and Yelp so you can read what customers are saying before you book." },
  { emoji: "🏨", title: "Hotels & Sitters",     body: "Full-service pet hotels, neighborhood kennels, and home-based sitters, all in one place." },
  { emoji: "🐾", title: "Dogs, Cats & More",    body: "Every place is different, so ask each facility about your pet's breed, size, and needs." },
];

export default function WhyPetOwners() {
  return (
    <section className="bg-cream py-20 px-6">
      <div className="max-w-[1200px] mx-auto">
        <div className="text-center mb-12">
          <span className="inline-block text-[.75rem] font-bold uppercase tracking-[.1em] text-o mb-2.5">Why PetBedNStay</span>
          <h2 className="font-[family-name:var(--font-nunito)] font-black text-ptext" style={{ fontSize: "clamp(1.6rem,3vw,2.2rem)" }}>
            Why Pet Owners Use PetBedNStay 🐾
          </h2>
          <p className="text-ptext-mid mt-2.5">Finding safe, trusted care for your pet shouldn&apos;t be hard.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {REASONS.map((r) => (
            <div key={r.title} className="bg-white border-[1.5px] border-pborder rounded-[14px] p-7">
              <div className="w-[52px] h-[52px] rounded-[14px] bg-g-pale flex items-center justify-center text-[1.5rem] mb-4">{r.emoji}</div>
              <h3 className="font-[family-name:var(--font-nunito)] font-extrabold text-[1.05rem] text-ptext mb-2">{r.title}</h3>
              <p className="text-[.9rem] text-ptext-mid leading-[1.7]">{r.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
