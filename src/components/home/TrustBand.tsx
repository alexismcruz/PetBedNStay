interface Props {
  listingCount: number;
  stateCount: number;
}

export default function TrustBand({ listingCount, stateCount }: Props) {
  const items = [
    { icon: "🆓", title: "Free to Search",     body: `No account, no subscription — browse all ${listingCount} listings for free` },
    { icon: "🤝", title: "No Booking Fees",    body: "You deal with the business directly, so we never add a fee on top" },
    { icon: "⭐", title: "Check Reviews Fast", body: "Every listing links to Google and Yelp so you can read up before you book" },
    { icon: "🗺️", title: `${stateCount} States`, body: "Kennels, pet hotels, and sitters from coast to coast" },
  ];

  return (
    <div className="bg-g py-[52px] px-6">
      <div className="max-w-[1000px] mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-center">
        {items.map((item) => (
          <div key={item.title}>
            <div className="text-[2rem] mb-2.5">{item.icon}</div>
            <h3 className="font-[family-name:var(--font-nunito)] font-extrabold text-white text-[1rem] mb-1.5">{item.title}</h3>
            <p className="text-[.83rem] text-white/75 leading-[1.6]">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
