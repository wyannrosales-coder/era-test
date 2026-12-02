import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { CSSProperties } from "react";
import type { MapMarker } from "./PropertyMap";
import { PLACE_CATEGORIES, cssUrl } from "./placeCategories";
import { useExitParallax } from "../../lib/useExitParallax";
import pin from "../../assets/property/icon-location-pin.svg";
import searchIcon from "../../assets/property/location/icon-search.svg";
import closeIcon from "../../assets/property/location/icon-close.svg";
import type { PropertyContent } from "./propertyContent";
import { fetchPlaceExtra } from "../../lib/placePhoto";
import type { PlaceExtra } from "../../lib/placePhoto";
import "./PropertyLocation.css";

// The map library is large: it loads only as the section nears the screen
const PropertyMap = lazy(() => import("./PropertyMap"));

/** Straight-line distance (km) between two points. */
function distanceKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
) {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** "450 m", "2.4 km", "18 km" */
function formatDistance(km: number) {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
}

/** Near enough to walk: "6 min walk" (about 4.5 km/h, in a straight line). */
const walkTime = (km: number) =>
  km <= 2 ? `${Math.max(1, Math.round(km / 0.075))} min walk` : "";

/** Door-to-door estimates for a campus, from the straight line plus a street detour (all approximate). */
function commute(km: number) {
  const road = km * 1.3;
  const walkMin = road / 0.075;
  const bikeMin = road / 0.25;
  const transitMin = 6 + road / 0.45;
  const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.max(1, Math.round(m))} min`);
  return { walk: walkMin <= 45 ? fmt(walkMin) : null, bike: bikeMin <= 60 ? fmt(bikeMin) : null, transit: fmt(transitMin) };
}

/** The distances the list can be limited to (km); null is any. */
const DISTANCES: { km: number | null; label: string }[] = [
  { km: null, label: "Any" },
  { km: 0.5, label: "500 m" },
  { km: 1, label: "1 km" },
  { km: 2, label: "2 km" },
  { km: 5, label: "5 km" },
];

/** When nothing limits the distance, the map frames the places this close (km), if any. */
const FRAME_KM = 2.5;

type ListedPlace = MapMarker & { source: string; km: number; walk: string };

const iconStyle = (icon: string) =>
  ({ "--icon": cssUrl(icon) }) as CSSProperties;

/**
 * Location (Figma 1080:5903): the address, then the neighbourhood map. Every notable place
 * nearby is marked on it from the start, with its category's icon; places close together
 * gather into numbered clusters until zoomed in. Over the map's top, chips filter by kind of
 * place (any number at once) and the list beside the map, nearest first, filters further by
 * distance and name. Pointing at a place in the list lights its marker, and choosing one
 * moves the map to it and opens its card (photo, address, directions).
 *
 * Phones: the map stays in the page, with the list as a sheet over its foot that drags between
 * peek (the ways to campus), half and full.
 */
export default function PropertyLocation({
  id,
  content,
}: {
  id: string;
  content: PropertyContent;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const picks = useRef(0);
  const mapBoxRef = useRef<HTMLDivElement>(null);
  /** The map's code is fetched once the section is within a screen or two of view. */
  const [mapNear, setMapNear] = useState(false);
  useExitParallax(sectionRef);

  /** The kinds of place chosen (content category names); none means all of them. */
  const [kinds, setKinds] = useState<string[]>([]);
  const [maxKm, setMaxKm] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  /** The place under the pointer in the list, and the one chosen. */
  const [hover, setHover] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [focus, setFocus] = useState<{ id: string; n: number } | null>(null);
  /** Google's photo and credit for the places opened so far (by place id). */
  const [extras, setExtras] = useState<Record<string, PlaceExtra>>({});
  /** Larger screens: the list is shown beside the map (it can be folded away). */
  const [listOpen, setListOpen] = useState(true);
  const [phone, setPhone] = useState(
    () => window.matchMedia("(max-width: 700px)").matches,
  );
  const [narrow, setNarrow] = useState(
    () => window.matchMedia("(max-width: 1000px)").matches,
  );
  /** Phones: the list is a sheet over the map's foot, at one of three heights (dragged by its handle). */
  const [sheet, setSheet] = useState<"peek" | "half" | "full">("peek");
  const [dragH, setDragH] = useState<number | null>(null);
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null);
  const PEEK_H = 204;
  const sheetHeights = () => {
    const box = mapBoxRef.current?.clientHeight ?? 640;
    return { peek: PEEK_H, half: Math.round(box * 0.58), full: box - 60 };
  };

  useEffect(() => {
    const phoneQuery = window.matchMedia("(max-width: 700px)");
    const narrowQuery = window.matchMedia("(max-width: 1000px)");
    const update = () => {
      setPhone(phoneQuery.matches);
      setNarrow(narrowQuery.matches);
    };
    phoneQuery.addEventListener("change", update);
    narrowQuery.addEventListener("change", update);
    return () => {
      phoneQuery.removeEventListener("change", update);
      narrowQuery.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    const el = mapBoxRef.current;
    if (!el || mapNear) return;
    const io = new IntersectionObserver(
      ([e]) => e.isIntersecting && setMapNear(true),
      { rootMargin: "150% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [mapNear]);

  // The chat button steps aside while the sheet is fully open
  useEffect(() => {
    const open = phone && sheet === "full";
    document.body.classList.toggle("map-is-full", open);
    return () => document.body.classList.remove("map-is-full");
  }, [phone, sheet]);

  // Every place, with its kind and distance
  const everything = useMemo<ListedPlace[]>(() => {
    const list: ListedPlace[] = [];
    PLACE_CATEGORIES.forEach((kind) => {
      content.mapPlaces
        .find((c) => c.name === kind.source)
        ?.places.forEach((place, index) => {
          const km = distanceKm(content.mapCenter, place);
          list.push({
            id: `${kind.source}-${index}`,
            source: kind.source,
            category: kind.name,
            icon: kind.icon,
            place,
            km,
            distance: formatDistance(km),
            walk: walkTime(km),
          });
        });
    });
    return list;
  }, [content]);

  // The kinds this property has places for, with how many each has under the distance and
  // name chosen (so a chip shows what picking it adds)
  const needle = query.trim().toLowerCase();
  const withinReach = useMemo(
    () =>
      everything.filter(
        (p) =>
          (maxKm === null || p.km <= maxKm) &&
          (!needle ||
            `${p.place.name} ${p.place.address} ${p.category}`
              .toLowerCase()
              .includes(needle)),
      ),
    [everything, maxKm, needle],
  );
  const kindsHere = useMemo(
    () =>
      PLACE_CATEGORIES.filter((k) =>
        everything.some((p) => p.source === k.source),
      ),
    [everything],
  );

  // What's shown on the map and in the list, nearest first
  const visible = useMemo(
    () =>
      withinReach
        .filter((p) => !kinds.length || kinds.includes(p.source))
        .sort((a, b) => a.km - b.km),
    [withinReach, kinds],
  );
  const filtered = kinds.length > 0 || maxKm !== null || needle !== "";

  // The chosen place's own photo from Google (nothing when the server has no Google key)
  useEffect(() => {
    const p = selected ? everything.find((e) => e.id === selected) : undefined;
    if (!p) return;
    let live = true;
    fetchPlaceExtra({ name: p.place.name, address: p.place.address, lat: p.place.lat, lng: p.place.lng }).then((x) => {
      if (live && (x.photo || x.mapsUri)) setExtras((all) => (all[p.id] ? all : { ...all, [p.id]: x }));
    });
    return () => {
      live = false;
    };
  }, [selected, everything]);

  // A chosen place that a filter has taken away is no longer chosen
  useEffect(() => {
    if (selected && !visible.some((p) => p.id === selected)) setSelected(null);
  }, [visible, selected]);

  const toggleKind = (source: string) =>
    setKinds((k) =>
      k.includes(source) ? k.filter((s) => s !== source) : [...k, source],
    );
  const clearFilters = () => {
    setKinds([]);
    setMaxKm(null);
    setQuery("");
  };

  // The sheet: drag the handle, or tap it to step through the heights
  const snapTo = (h: number) => {
    const hs = sheetHeights();
    const nearest = (Object.entries(hs) as ["peek" | "half" | "full", number][]).sort(
      (a, b) => Math.abs(a[1] - h) - Math.abs(b[1] - h),
    )[0][0];
    setSheet(nearest);
    setDragH(null);
  };
  const onGripDown = (e: ReactPointerEvent) => {
    const hs = sheetHeights();
    drag.current = { y: e.clientY, h: hs[sheet], moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onGripMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = d.y - e.clientY;
    if (Math.abs(dy) > 6) d.moved = true;
    if (d.moved) {
      const hs = sheetHeights();
      setDragH(Math.min(hs.full, Math.max(hs.peek, d.h + dy)));
    }
  };
  const onGripUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (d.moved && dragH !== null) snapTo(dragH);
    else setSheet((s) => (s === "peek" ? "half" : s === "half" ? "full" : "peek"));
  };

  const choose = (placeId: string) => {
    if (phone) setSheet("peek");
    setSelected(placeId);
    setFocus({ id: placeId, n: ++picks.current });
  };

  // A marker clicked on the map: mark its place in the list and bring it into view
  const onMarkerClick = (placeId: string) => {
    setSelected(placeId);
    const list = listRef.current;
    const item = list?.querySelector<HTMLElement>(`[data-place="${placeId}"]`);
    if (list && item) {
      const top =
        item.getBoundingClientRect().top -
        list.getBoundingClientRect().top +
        list.scrollTop;
      if (
        top < list.scrollTop ||
        top + item.offsetHeight > list.scrollTop + list.clientHeight
      )
        list.scrollTo({ top: top - 48, behavior: "smooth" });
    }
  };

  // The list starts from its top again when the filters change
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [kinds, maxKm, needle]);

  const panelWidth = narrow ? 320 : 400;
  const panelShown = phone || listOpen;
  // The corner of the map the list and chips cover, kept clear when framing places
  const inset = useMemo(
    () =>
      phone
        ? { left: 0, top: 64, bottom: PEEK_H + 12 }
        : { left: listOpen ? panelWidth + 8 : 0, top: 72 },
    [phone, listOpen, panelWidth],
  );

  // What the map frames: the places this close to the property (or, with a distance chosen,
  // all that are shown), so it opens on the neighbourhood rather than the far-off campuses
  const framePoints = useMemo(() => {
    if (maxKm !== null) return visible.map((p) => p.place);
    const near = visible.filter((p) => p.km <= FRAME_KM);
    return (near.length ? near : visible.slice(0, 5)).map((p) => p.place);
  }, [visible, maxKm]);
  const frameKey = `${[...kinds].sort().join(",")}|${maxKm}|${needle}|${phone}|${listOpen}`;

  // The nearest campuses, with how long they take to reach
  const campuses = useMemo(
    () => everything.filter((p) => p.source === "Education").sort((a, b) => a.km - b.km).slice(0, 4),
    [everything],
  );
  const route = useMemo(() => {
    const p = selected ? everything.find((e) => e.id === selected) : undefined;
    return p ? { lat: p.place.lat, lng: p.place.lng } : null;
  }, [selected, everything]);

  const highlight = hover ?? selected;
  const heading = `${visible.length} ${visible.length === 1 ? "place" : "places"} nearby`;

  return (
    <section
      ref={sectionRef}
      className="property-location exit-parallax"
      id={id}
    >
      <div className="property-location__content" data-exit-content>
        <div className="property-location__header">
          <h2 className="type-h2 property-location__title">Location</h2>
          <p className="type-body-l property-location__address">
            <img
              loading="lazy"
              decoding="async"
              src={pin}
              width={24}
              height={24}
              alt=""
            />
            {content.address}
          </p>
        </div>

        <div
          ref={mapBoxRef}
          className={`property-location__map${panelShown && !phone ? " has-panel" : ""}`}
          style={{ "--panel-w": `${panelWidth}px` } as CSSProperties}
        >
          <Suspense fallback={null}>
            {mapNear && (
              <PropertyMap
                brand={content.brand}
                place={content.place}
                address={content.address.replace(/^[^,]+,\s*/, "")}
                center={content.mapCenter}
                markers={visible}
                frameKey={frameKey}
                framePoints={framePoints}
                inset={inset}
                highlight={highlight}
                focus={focus}
                route={route}
                extras={extras}
                onMarkerClick={onMarkerClick}
              />
            )}
          </Suspense>

          {/* Filter by kind of place: any number at once */}
          <div
            className="place-chips"
            role="group"
            aria-label="Show places of these kinds"
            data-lenis-prevent
          >
            <button
              type="button"
              className={`place-chip${kinds.length === 0 ? " is-on" : ""}`}
              aria-pressed={kinds.length === 0}
              onClick={() => setKinds([])}
            >
              All
              <span className="place-chip__count">{withinReach.length}</span>
            </button>
            {kindsHere.map((k) => {
              const count = withinReach.filter(
                (p) => p.source === k.source,
              ).length;
              const on = kinds.includes(k.source);
              return (
                <button
                  key={k.source}
                  type="button"
                  className={`place-chip${on ? " is-on" : ""}${count === 0 && !on ? " is-empty" : ""}`}
                  aria-pressed={on}
                  aria-label={`${k.name}, ${count} ${count === 1 ? "place" : "places"}`}
                  onClick={() => toggleKind(k.source)}
                >
                  <i
                    className="place-icon"
                    style={iconStyle(k.icon)}
                    aria-hidden
                  />
                  {k.name}
                  <span className="place-chip__count">{count}</span>
                </button>
              );
            })}
          </div>

          {!phone && !listOpen && (
            <button
              type="button"
              className="place-fold place-fold--show"
              onClick={() => setListOpen(true)}
            >
              Show list
              <span className="place-chip__count">{visible.length}</span>
            </button>
          )}

          {panelShown && (
            <aside
              className={`place-panel${dragH !== null ? " is-dragging" : ""}`}
              data-sheet={sheet}
              style={
                phone
                  ? ({ "--sheet-h": `${dragH ?? sheetHeights()[sheet]}px` } as CSSProperties)
                  : undefined
              }
              aria-label="Places near the property"
            >
              {phone && (
                <div
                  className="place-sheet__grip"
                  role="button"
                  tabIndex={0}
                  aria-label={sheet === "full" ? "Lower the list" : "Raise the list"}
                  onPointerDown={onGripDown}
                  onPointerMove={onGripMove}
                  onPointerUp={onGripUp}
                  onPointerCancel={onGripUp}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSheet((s) => (s === "peek" ? "half" : s === "half" ? "full" : "peek"));
                    }
                  }}
                >
                  <span />
                </div>
              )}
              <header className="place-panel__head">
                <div>
                  <h3 className="place-panel__title" aria-live="polite">
                    {heading}
                  </h3>
                  <p className="place-panel__sub">Nearest first</p>
                </div>
                {filtered && (
                  <button
                    type="button"
                    className="place-panel__clear"
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                )}
                {!phone && (
                  <button
                    type="button"
                    className="place-panel__fold"
                    aria-label="Hide the list"
                    onClick={() => setListOpen(false)}
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      src={closeIcon}
                      width={24}
                      height={24}
                      alt=""
                    />
                  </button>
                )}
              </header>

              {campuses.length > 0 && (
                <section className="commute" aria-label="Getting to campus">
                  <h4 className="commute__title">Getting to campus</h4>
                  <ul className="commute__list" data-lenis-prevent>
                    {campuses.map((c) => {
                      const t = commute(c.km);
                      return (
                        <li key={c.id}>
                          <button
                            type="button"
                            className={`commute__pill${c.id === selected ? " is-on" : ""}`}
                            onClick={() => choose(c.id)}
                          >
                            <span className="commute__name">{c.place.name}</span>
                            <span className="commute__times">
                              {t.walk ? <span>Walk {t.walk}</span> : null}
                              {t.bike ? <span>Cycle {t.bike}</span> : null}
                              <span>Transit ~{t.transit}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  <p className="commute__note">Estimates from the straight-line distance.</p>
                </section>
              )}

              <label className="place-search">
                <img
                  loading="lazy"
                  decoding="async"
                  src={searchIcon}
                  width={20}
                  height={20}
                  alt=""
                />
                <input
                  type="search"
                  placeholder="Search places"
                  aria-label="Search places by name"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>

              <div
                className="place-distance"
                role="radiogroup"
                aria-label="Distance from the property"
              >
                <span className="place-distance__label">Within</span>
                {DISTANCES.map((d) => (
                  <button
                    key={d.label}
                    type="button"
                    role="radio"
                    aria-checked={maxKm === d.km}
                    className={`place-distance__option${maxKm === d.km ? " is-on" : ""}`}
                    onClick={() => setMaxKm(d.km)}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              {/* Scrolls on its own: the page's smooth scroll leaves the wheel to it */}
              <ul ref={listRef} className="place-list" data-lenis-prevent>
                {visible.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      data-place={p.id}
                      className={`place-row${p.id === highlight ? " is-lit" : ""}${p.id === selected ? " is-selected" : ""}`}
                      aria-current={p.id === selected}
                      onPointerEnter={() => setHover(p.id)}
                      onPointerLeave={() =>
                        setHover((h) => (h === p.id ? null : h))
                      }
                      onFocus={() => setHover(p.id)}
                      onBlur={() => setHover((h) => (h === p.id ? null : h))}
                      onClick={() => choose(p.id)}
                    >
                      <span className="place-row__thumb">
                        {(extras[p.id]?.photo ?? p.place.image) ? (
                          <img
                            src={extras[p.id]?.photo ?? p.place.image}
                            width={64}
                            height={64}
                            alt=""
                            loading="lazy"
                          />
                        ) : (
                          <i
                            className="place-icon"
                            style={iconStyle(p.icon)}
                            aria-hidden
                          />
                        )}
                      </span>
                      <span className="place-row__body">
                        <span className="place-row__name">{p.place.name}</span>
                        <span className="place-row__meta">
                          <i
                            className="place-icon place-icon--small"
                            style={iconStyle(p.icon)}
                            aria-hidden
                          />
                          {p.category}
                          <span className="place-row__dot" aria-hidden>
                            ·
                          </span>
                          {p.distance}
                          {p.walk && (
                            <>
                              <span className="place-row__dot" aria-hidden>
                                ·
                              </span>
                              {p.walk}
                            </>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
              {visible.length === 0 && (
                <div className="place-empty">
                  <p>No places match.</p>
                  <button type="button" onClick={clearFilters}>
                    Clear filters
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>
      <div className="exit-shade" aria-hidden />
    </section>
  );
}
