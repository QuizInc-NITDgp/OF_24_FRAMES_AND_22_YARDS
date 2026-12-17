import gsap from "gsap";
import type { RefObject } from "react";

export function playClapperTimeline(
  rootRef: RefObject<HTMLElement | null>,
  addContentSteps?: (tl: gsap.core.Timeline) => void
) {
  if (!rootRef.current) return () => {};

  const ctx = gsap.context(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    tl.set(".clapper-top", {
      rotate: 0,
      transformOrigin: "left bottom",
    })
      .to(".clapper-top", {
        rotate: -22,
        duration: 0.28,
        ease: "power2.out",
      })
      .to(".clapper-top", {
        rotate: 0,
        duration: 0.36,
        ease: "bounce.out",
      });

    if (addContentSteps) {
      addContentSteps(tl);
    }
  }, rootRef);

  return () => ctx.revert();
}
