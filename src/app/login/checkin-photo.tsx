import { getImageProps } from "next/image";
import photo from "./checkin-team.jpg";
import photoNarrow from "./checkin-team-narrow.jpg";

/** Sample scores shown on the photo. Purely illustrative, so screen readers skip them. */
const SAMPLE = [
  { label: "Output Quality", value: 88 },
  { label: "Attendance", value: 95 },
  { label: "Teamwork", value: 90 },
];

/**
 * The login hero photo. The wide crop has a "Monthly check-in" card painted into its lower right; a
 * live card is laid exactly over it so the text stays sharp at every size. Phones get a tighter crop
 * of the two people, with the live card at full size overlapping the photo's bottom edge.
 */
export function CheckinPhoto() {
  const common = {
    alt: "A Crystal Group shift supervisor and a team member going through a monthly check-in on a tablet in a −18°C cold store",
    loading: "eager",
    fetchPriority: "high",
  } as const;
  const { props: { srcSet: narrowSet } } = getImageProps({ ...common, src: photoNarrow, sizes: "100vw" });
  const { props } = getImageProps({ ...common, src: photo, sizes: "(max-width: 900px) 100vw, 880px" });

  return (
    <figure className="story-photo">
      <div className="story-photo-frame">
        <picture>
          <source media="(max-width: 700px)" srcSet={narrowSet} />
          {/* eslint-disable-next-line jsx-a11y/alt-text -- alt comes from getImageProps */}
          <img {...props} />
        </picture>
      </div>
      <div className="checkin-card" aria-hidden="true">
        <strong>Monthly check-in</strong>
        {SAMPLE.map((row) => (
          <div className="checkin-row" key={row.label}>
            <span>{row.label}</span>
            <span className="checkin-bar"><span style={{ width: `${row.value}%` }} /></span>
            <b>{row.value}%</b>
          </div>
        ))}
      </div>
    </figure>
  );
}
