import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * "More homes are on the way", from V2 (components/properties/
 * coming-soon-banner.tsx). For now it stands in for the listings on
 * /properties and in the landing page's featured section.
 *
 * The artwork's left side is left empty on purpose so the copy is real text,
 * sharp at any size and editable here. From desktop up the copy sits on that
 * space; on phones it sits under the photo, which crops to the unveiled house.
 * The card background matches the artwork's off-white so the two read as one
 * surface where the image meets the text.
 */
export function ComingSoonBanner({
  className,
  headingLevel: Heading = "h2",
}: {
  className?: string;
  /** h2 on its own page; h3 inside a section that already has an h2. */
  headingLevel?: "h2" | "h3";
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl bg-[#fbf8f0] lg:aspect-[1942/809]",
        className,
      )}
    >
      <Image
        src="/banner-coming-soon.webp"
        alt="A hand lifting a teal silk cloth to unveil a modern home at golden hour"
        width={1942}
        height={809}
        sizes="(min-width: 1536px) 1468px, 100vw"
        className="aspect-[4/3] w-full object-cover object-right sm:aspect-[16/9] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full lg:object-center"
      />

      <div className="relative px-6 pt-7 pb-8 sm:px-10 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[38%] lg:flex-col lg:justify-center lg:p-0 lg:pl-[4.7%]">
        <p className="t-overline text-brand-600">Coming soon</p>
        <Heading className="t-h2 text-deep-950 mt-3 max-w-md text-balance">
          Exciting new homes are on the way.
        </Heading>
        <p className="t-lead text-deep-950/70 mt-3 max-w-sm">
          New verified homes are about to list on Afram. Check back soon to be among the first to
          see them.
        </p>
      </div>
    </div>
  );
}
