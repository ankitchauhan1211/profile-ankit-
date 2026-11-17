import { Fragment } from "react";

export default function Marquee({ items, label = "Tech stack" }) {
  const group = (hidden) => (
    <div className="marquee-group" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <Fragment key={`${item}-${i}`}>
          <span>{item}</span>
          <span className="star">✶</span>
        </Fragment>
      ))}
    </div>
  );

  return (
    <div className="marquee" aria-label={label}>
      <div className="marquee-track">
        {group(false)}
        {group(true)}
      </div>
    </div>
  );
}
