"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { TrendPoint } from "@/lib/insights";

type Props = { data: TrendPoint[]; caption: string; height?: number };

/** Space the chart takes besides its plot: legend row above, "View as table" toggle below. */
const CHROME = 92;

const TrendChart = dynamic(() => import("./trend-chart").then((m) => m.TrendChart), {
  ssr: false,
  loading: () => null,
});

/**
 * The trend chart, loaded only when it is about to scroll into view. The chart library is the
 * largest script in the app (~120 KB), so on phones and slow 3G/4G it no longer delays the first
 * paint or the moment the page responds to taps. The reserved space keeps the layout still.
 */
export function LazyTrendChart({ data, caption, height = 260 }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShow(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (data.length < 2) {
    return <p className="muted" style={{ padding: "8px 24px 22px", margin: 0, fontSize: 14 }}>The trend appears after two monthly reviews.</p>;
  }

  return (
    <div ref={ref} style={{ minHeight: height + CHROME }} aria-busy={!show}>
      {show ? <TrendChart data={data} caption={caption} height={height} /> : <span className="visually-hidden">{caption}</span>}
    </div>
  );
}
