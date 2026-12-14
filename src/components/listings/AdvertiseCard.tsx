import Link from "next/link";

/** House ad for the sidebar sponsor slot, shown until a real sponsor is booked. */
export default function AdvertiseCard() {
  return (
    <div className="bg-gradient-to-br from-[#FFF8F5] to-[#FFF0EA] border-[1.5px] border-[#FFD5C7] rounded-[14px] p-5 text-center">
      <div className="text-[2rem] mb-2" aria-hidden>🐾</div>
      <h3 className="font-[family-name:var(--font-nunito)] font-extrabold text-[.95rem] text-ptext mb-1.5">
        Vet, groomer or pet shop?
      </h3>
      <p className="text-[.8rem] text-ptext-mid leading-[1.6] mb-3.5">
        Reach pet owners while they plan their pet&apos;s stay.
      </p>
      <Link href="/advertise" className="block bg-o hover:bg-o-dark text-white font-bold text-[.82rem] py-2.5 rounded-lg transition-colors">
        Advertise Here →
      </Link>
    </div>
  );
}
