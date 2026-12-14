import { Suspense } from "react";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { MapPin } from "lucide-react";
import { db } from "@/lib/db";
import { haversineDistance, getBoundingBox } from "@/lib/geo";
import { toSlug, typeLabel, getPlaceholderPhoto, US_STATES } from "@/lib/utils";
import SearchFilters from "@/components/search/SearchFilters";
import MapWrapper from "@/components/map/MapWrapper";
import FavoriteButton from "@/components/listings/FavoriteButton";
import AdvertiseCard from "@/components/listings/AdvertiseCard";
import type { SearchParams } from "@/types";

export const metadata: Metadata = {
  title: "Browse Pet Hotels & Sitters",
  description: "Search and filter pet hotels and sitters across all 50 US states.",
  robots: { index: false, follow: true },
};

const PAGE_SIZE = 24;

const LISTING_INCLUDE = {
  images: true,
  amenities: true,
  reviews: { where: { isApproved: true }, select: { rating: true } },
} satisfies Prisma.ListingInclude;

type SearchListing = Prisma.ListingGetPayload<{ include: typeof LISTING_INCLUDE }> & { distanceMiles?: number };
interface SearchData { listings: SearchListing[]; total: number; page: number; totalPages: number }

async function getListings(params: SearchParams): Promise<SearchData> {
  const page = Math.max(1, parseInt(params.page ?? "1") || 1);
  const skip = (page - 1) * PAGE_SIZE;

  const where: Prisma.ListingWhereInput = { isActive: true };
  const and: Prisma.ListingWhereInput[] = [];
  if (params.state)              where.stateSlug = params.state;
  if (params.type)               where.type       = params.type as Prisma.ListingWhereInput["type"];
  if (params.tier)               where.tier       = params.tier as Prisma.ListingWhereInput["tier"];
  if (params.hasReviews === "1") where.reviews    = { some: { isApproved: true } };
  if (params.petType)            where.amenities  = { some: { name: { contains: params.petType, mode: "insensitive" } } };
  if (params.priceMax) {
    const max = parseFloat(params.priceMax);
    and.push({ OR: [{ priceMin: null }, { priceMin: { lte: max } }] });
  }
  if (params.q) {
    and.push({ OR: [
      { name:        { contains: params.q, mode: "insensitive" } },
      { city:        { contains: params.q, mode: "insensitive" } },
      { state:       { contains: params.q, mode: "insensitive" } },
      { stateSlug:   { contains: params.q, mode: "insensitive" } },
      { description: { contains: params.q, mode: "insensitive" } },
    ] });
  }
  if (and.length) where.AND = and;

  if (params.lat && params.lng) {
    const userLat = parseFloat(params.lat);
    const userLng = parseFloat(params.lng);
    const radius  = parseInt(params.radius ?? "25");
    const box     = getBoundingBox(userLat, userLng, radius);
    where.lat = { gte: box.latMin, lte: box.latMax };
    where.lng = { gte: box.lngMin, lte: box.lngMax };

    const all = await db.listing.findMany({
      where,
      include: LISTING_INCLUDE,
      orderBy: [{ tier: "desc" }, { isVerified: "desc" }],
    });

    const withDist = all
      .filter((l) => l.lat != null && l.lng != null)
      .map((l) => ({ ...l, distanceMiles: haversineDistance(userLat, userLng, l.lat!, l.lng!) }))
      .sort((a, b) => a.distanceMiles - b.distanceMiles);

    return { listings: withDist.slice(skip, skip + PAGE_SIZE), total: withDist.length, page, totalPages: Math.ceil(withDist.length / PAGE_SIZE) };
  }

  const [listings, total] = await Promise.all([
    db.listing.findMany({
      where,
      include: LISTING_INCLUDE,
      orderBy: [{ tier: "desc" }, { isVerified: "desc" }, { createdAt: "desc" }],
      skip,
      take: PAGE_SIZE,
    }),
    db.listing.count({ where }),
  ]);

  return { listings, total, page, totalPages: Math.ceil(total / PAGE_SIZE) };
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params    = await searchParams;
  const isNearMe   = !!(params.lat && params.lng);
  const stateLabel = params.state ? (US_STATES.find((s) => s.slug === params.state)?.name ?? params.state) : null;

  if (params.q && params.state && !params.lat) {
    const citySlug = toSlug(params.q.trim());
    const cityExists = await db.listing.findFirst({
      where: { isActive: true, stateSlug: params.state, citySlug },
      select: { id: true },
    }).catch(() => null);
    // redirect() works by throwing, so it must stay outside any try/catch
    if (cityExists) redirect(`/${params.state}/${citySlug}`);
  }

  let data: SearchData = { listings: [], total: 0, page: 1, totalPages: 0 };
  let loadFailed = false;
  try {
    data = await getListings(params);
  } catch (err) {
    console.error("[search] failed to load listings:", err);
    loadFailed = true;
  }

  const mapListings = data.listings
    .filter((l) => l.lat && l.lng)
    .map((l) => ({ id: l.id, name: l.name, lat: l.lat, lng: l.lng, city: l.city, state: l.state, slug: l.slug, tier: l.tier }));

  function buildUrl(p: number) {
    const qs = new URLSearchParams();
    if (params.q)          qs.set("q",          params.q);
    if (params.state)      qs.set("state",      params.state);
    if (params.type)       qs.set("type",       params.type);
    if (params.tier)       qs.set("tier",       params.tier);
    if (params.hasReviews) qs.set("hasReviews", params.hasReviews);
    if (params.petType)    qs.set("petType",    params.petType);
    if (params.priceMax)   qs.set("priceMax",   params.priceMax);
    if (params.lat)        qs.set("lat",        params.lat);
    if (params.lng)        qs.set("lng",        params.lng);
    if (params.radius)     qs.set("radius",     params.radius);
    qs.set("page", String(p));
    return `/search?${qs.toString()}`;
  }

  // Featured listings (tier FEATURED/PREMIUM) for spotlight row
  const featuredSpotlight = data.listings.filter((l) => l.tier === "FEATURED" || l.tier === "PREMIUM").slice(0, 3);

  return (
    <div className="bg-cream min-h-screen">
      {/* Green search header */}
      <div className="bg-g px-6 py-7">
        <div className="max-w-[1300px] mx-auto">
          <h1 className="font-[family-name:var(--font-nunito)] font-black text-[1.5rem] text-white mb-4">
            🔍 Find Pet Boarding & Sitters
          </h1>
          <Suspense>
            <SearchFilters />
          </Suspense>
        </div>
      </div>

      {/* Body */}
      <div className="max-w-[1300px] mx-auto px-6 py-7 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-7 items-start">

        {/* Results */}
        <div className="min-w-0">
          {/* Toolbar */}
          <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
            <div className="text-[.92rem] text-ptext-mid">
              Showing <strong className="text-ptext">{data.total.toLocaleString()} listings</strong>
              {stateLabel ? ` in ${stateLabel}` : ""}
              {isNearMe ? ` within ${params.radius ?? "25"} miles` : ""}
            </div>
          </div>

          {/* Featured spotlight */}
          {featuredSpotlight.length > 0 && (
            <div className="bg-gradient-to-br from-[#FFF8F5] to-[#FFFAF7] border-[1.5px] border-[#FFD5C7] rounded-[14px] p-5 mb-5">
              <div className="flex items-center gap-2 mb-3.5">
                <span className="bg-o text-white text-[.7rem] font-bold uppercase tracking-[.08em] px-2.5 py-1 rounded">Featured</span>
                <span className="text-[.82rem] text-ptext-soft">Featured businesses{stateLabel ? ` in ${stateLabel}` : ""}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {featuredSpotlight.map((l) => {
                  const photo = l.images?.[0]?.url ?? getPlaceholderPhoto(l.id, l.type);
                  return (
                    <Link key={l.id} href={`/listing/${l.slug}`}
                      className="bg-white border border-[#FFD5C7] rounded-[10px] p-3.5 flex gap-3 items-start hover:shadow-[0_4px_16px_rgba(244,132,95,.15)] hover:-translate-y-px transition-all no-underline text-inherit">
                      <div className="w-11 h-11 rounded-lg bg-g-pale relative shrink-0 overflow-hidden">
                        <Image src={photo} alt={l.name} fill className="object-cover" sizes="44px" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[.85rem] text-ptext truncate">{l.name}</div>
                        <div className="text-[.75rem] text-ptext-soft mt-0.5">{l.city}, {l.state}</div>
                        <div className="text-[.72rem] font-bold text-o mt-1">⭐ Featured · {typeLabel(l.type)}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Listing rows */}
          {data.listings.length === 0 ? (
            <div className="text-center py-20 text-ptext-soft">
              <div className="text-5xl mb-4">🐾</div>
              <p className="text-lg font-semibold text-ptext">{loadFailed ? "We couldn't load listings right now" : "No listings found"}</p>
              <p className="text-sm mt-1">
                {loadFailed ? "Please refresh the page in a moment" : isNearMe ? "Try increasing the radius or clearing Near me" : "Try adjusting your search filters"}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {data.listings.map((l) => {
                const photo = l.images?.[0]?.url ?? getPlaceholderPhoto(l.id, l.type);
                const isFeatured = l.tier === "FEATURED" || l.tier === "PREMIUM";
                const reviews = l.reviews ?? [];
                const avg = reviews.length > 0
                  ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
                  : null;

                return (
                  <Link
                    key={l.id}
                    href={`/listing/${l.slug}`}
                    className={`bg-white rounded-[14px] border-[1.5px] grid grid-cols-[110px_1fr] sm:grid-cols-[180px_1fr_auto] min-h-[130px] overflow-hidden hover:shadow-[0_8px_32px_rgba(45,106,79,.14)] hover:-translate-y-0.5 transition-all no-underline text-inherit ${
                      isFeatured ? "border-o shadow-[0_0_0_3px_rgba(244,132,95,.10)]" : "border-pborder hover:border-g-light"
                    }`}
                  >
                    {/* Photo */}
                    <div className="relative bg-g-pale self-stretch">
                      <Image src={photo} alt={l.name} fill className="object-cover" sizes="180px" />
                      {isFeatured && (
                        <div className="absolute top-2 left-2 bg-o text-white text-[.65rem] font-bold uppercase px-2 py-0.5 rounded">⭐ Featured</div>
                      )}
                      <FavoriteButton listingId={l.id} className="absolute bottom-2 right-2" />
                    </div>

                    {/* Body */}
                    <div className="p-4 flex flex-col justify-center min-w-0">
                      <div className="text-[.72rem] font-bold uppercase tracking-[.08em] text-g-light mb-1">{typeLabel(l.type)}</div>
                      <div className="font-[family-name:var(--font-nunito)] font-extrabold text-[1.05rem] text-ptext mb-1">{l.name}</div>
                      <div className="flex items-center gap-1 text-[.83rem] text-ptext-soft mb-2.5">
                        <MapPin className="h-3 w-3" />
                        {l.city}, {l.state}
                        {l.distanceMiles !== undefined && <span> · {l.distanceMiles.toFixed(1)} mi</span>}
                      </div>
                      {l.amenities?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {l.amenities.slice(0, 4).map((a) => (
                            <span key={a.id} className="bg-g-pale text-g text-[.71rem] font-semibold px-2 py-0.5 rounded-full">{a.name}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Right */}
                    <div className="hidden sm:flex px-5 py-4 flex-col items-end justify-center gap-2.5 border-l border-pborder shrink-0">
                      {avg ? (
                        <div className="text-right">
                          <div className="text-y text-[.88rem]">{"★".repeat(Math.round(parseFloat(avg)))}{"☆".repeat(5 - Math.round(parseFloat(avg)))}</div>
                          <div className="font-bold text-[.92rem] text-ptext">{avg}</div>
                          <div className="text-[.75rem] text-ptext-soft">{reviews.length} reviews</div>
                        </div>
                      ) : null}
                      {l.priceMin ? (
                        <div className="font-[family-name:var(--font-nunito)] font-black text-[1.05rem] text-g">
                          ${l.priceMin}<span className="text-[.72rem] font-normal text-ptext-soft font-[family-name:var(--font-inter)]">/night</span>
                        </div>
                      ) : null}
                      <div className="bg-g text-white text-[.82rem] font-bold px-4 py-2 rounded-lg">View →</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {data.totalPages > 1 && (() => {
            const cur   = data.page;
            const total = data.totalPages;

            function getPages(): (number | null)[] {
              if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
              if (cur <= 4)         return [1, 2, 3, 4, 5, null, total];
              if (cur >= total - 3) return [1, null, total - 4, total - 3, total - 2, total - 1, total];
              return [1, null, cur - 1, cur, cur + 1, null, total];
            }

            return (
              <div className="flex justify-center items-center gap-1.5 mt-9 pb-9">
                {cur > 1
                  ? <a href={buildUrl(cur - 1)} className="w-9 h-9 flex items-center justify-center rounded-lg border-[1.5px] border-pborder bg-white text-[.88rem] font-semibold text-ptext-mid hover:bg-g hover:border-g hover:text-white transition-colors">‹</a>
                  : <span className="w-9 h-9 flex items-center justify-center rounded-lg border border-pborder/50 text-[.88rem] text-ptext-soft/40">‹</span>}

                {getPages().map((p, i) =>
                  p === null
                    ? <span key={`e${i}`} className="px-1 text-ptext-soft text-sm select-none">…</span>
                    : <a key={p} href={buildUrl(p)}
                        className={`w-9 h-9 flex items-center justify-center rounded-lg border-[1.5px] text-[.88rem] font-semibold transition-colors ${
                          p === cur ? "bg-g border-g text-white font-extrabold" : "border-pborder bg-white text-ptext-mid hover:bg-g hover:border-g hover:text-white"
                        }`}>
                        {p}
                      </a>
                )}

                {cur < total
                  ? <a href={buildUrl(cur + 1)} className="w-9 h-9 flex items-center justify-center rounded-lg border-[1.5px] border-pborder bg-white text-[.88rem] font-semibold text-ptext-mid hover:bg-g hover:border-g hover:text-white transition-colors">›</a>
                  : <span className="w-9 h-9 flex items-center justify-center rounded-lg border border-pborder/50 text-[.88rem] text-ptext-soft/40">›</span>}
              </div>
            );
          })()}
        </div>

        {/* Map + ad slot */}
        <aside className="hidden lg:flex flex-col gap-4 sticky top-[110px]">
          {mapListings.length > 0 && (
            <div className="h-[420px] rounded-[14px] overflow-hidden border-[1.5px] border-pborder">
              <MapWrapper listings={mapListings} />
            </div>
          )}
          <AdvertiseCard />
        </aside>
      </div>
    </div>
  );
}
